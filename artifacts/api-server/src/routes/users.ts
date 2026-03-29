import { Router, type IRouter } from "express";
import { db, usersTable, userCompaniesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

function requireSuperAdmin(req: any, res: any, next: any) {
  const uid = req.cookies?.["kuber_uid"];
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  db.select().from(usersTable).where(eq(usersTable.id, parseInt(uid))).limit(1).then(users => {
    if (!users.length || users[0].role !== "super_admin") {
      return res.status(403).json({ error: "Only Super Admin can manage users" });
    }
    (req as any).currentUser = users[0];
    next();
  }).catch(() => res.status(500).json({ error: "Server error" }));
}

// List all users for a company
router.get("/companies/:companyId/users", requireSuperAdmin, async (req, res) => {
  const companyId = parseInt(req.params.companyId);

  const memberships = await db.select({
    userId: userCompaniesTable.userId,
    role: userCompaniesTable.role,
  }).from(userCompaniesTable).where(eq(userCompaniesTable.companyId, companyId));

  const userIds = memberships.map(m => m.userId);

  if (userIds.length === 0) {
    const currentUser = (req as any).currentUser;
    return res.json([{
      id: currentUser.id,
      email: currentUser.email,
      name: currentUser.name,
      role: currentUser.role,
      profileImage: currentUser.profileImage,
      isActive: currentUser.isActive,
      moduleAccess: currentUser.moduleAccess ?? null,
      createdAt: currentUser.createdAt,
    }]);
  }

  const allUsers = await Promise.all(
    userIds.map(uid =>
      db.select({
        id: usersTable.id,
        email: usersTable.email,
        name: usersTable.name,
        role: usersTable.role,
        profileImage: usersTable.profileImage,
        isActive: usersTable.isActive,
        moduleAccess: usersTable.moduleAccess,
        createdAt: usersTable.createdAt,
      }).from(usersTable).where(eq(usersTable.id, uid)).limit(1)
    )
  );

  return res.json(allUsers.flat());
});

// Create a new user and add to the company
router.post("/companies/:companyId/users", requireSuperAdmin, async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, email, password, role = "admin", profileImage, moduleAccess } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required" });
  }

  const VALID_ROLES = [
    "super_admin", "admin", "project_manager", "account_manager", "contact_manager",
    "product_manager", "inventory_manager", "purchase_manager", "ca", "hr_manager"
  ];
  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: `Invalid role. Must be one of: ${VALID_ROLES.join(", ")}` });
  }

  const existing = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim())).limit(1);
  if (existing.length > 0) {
    return res.status(409).json({ error: "A user with this email already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  // null = use role defaults; only set explicit array if provided
  const moduleAccessValue = Array.isArray(moduleAccess) ? moduleAccess : null;
  const [newUser] = await db.insert(usersTable).values({
    email: email.toLowerCase().trim(),
    passwordHash,
    name: name.trim(),
    role,
    profileImage: profileImage || null,
    isActive: true,
    moduleAccess: moduleAccessValue,
    activeCompanyId: companyId,
  }).returning();

  await db.insert(userCompaniesTable).values({
    userId: newUser.id,
    companyId,
    role,
  });

  return res.status(201).json({
    id: newUser.id,
    email: newUser.email,
    name: newUser.name,
    role: newUser.role,
    profileImage: newUser.profileImage,
    isActive: newUser.isActive,
    moduleAccess: newUser.moduleAccess ?? null,
    createdAt: newUser.createdAt,
  });
});

// Update a user (role, status, profile)
router.patch("/companies/:companyId/users/:userId", requireSuperAdmin, async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const userId = parseInt(req.params.userId);
  const { name, role, isActive, profileImage, password, moduleAccess } = req.body;

  const currentUser = (req as any).currentUser;
  if (userId === currentUser.id && isActive === false) {
    return res.status(400).json({ error: "You cannot deactivate your own account" });
  }

  const targetUsers = await db.select({ role: usersTable.role }).from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  const targetIsSuperAdmin = targetUsers.length > 0 && targetUsers[0].role === "super_admin";

  const updates: Record<string, any> = { updatedAt: new Date() };
  if (name !== undefined) updates.name = name.trim();
  if (role !== undefined) updates.role = role;
  if (isActive !== undefined) updates.isActive = isActive;
  if (profileImage !== undefined) updates.profileImage = profileImage;
  if (password) updates.passwordHash = await bcrypt.hash(password, 10);
  if (moduleAccess !== undefined && !targetIsSuperAdmin) {
    // null means "reset to role defaults"; array (even empty) is an explicit override
    updates.moduleAccess = Array.isArray(moduleAccess) ? moduleAccess : null;
  }

  const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, userId)).returning();
  if (!updated) return res.status(404).json({ error: "User not found" });

  if (role !== undefined) {
    await db.update(userCompaniesTable).set({ role }).where(
      and(eq(userCompaniesTable.userId, userId), eq(userCompaniesTable.companyId, companyId))
    );
  }

  return res.json({
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    profileImage: updated.profileImage,
    isActive: updated.isActive,
    moduleAccess: updated.moduleAccess ?? null,
    createdAt: updated.createdAt,
  });
});

// Remove user from company (soft delete via isActive flag)
router.delete("/companies/:companyId/users/:userId", requireSuperAdmin, async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const userId = parseInt(req.params.userId);
  const currentUser = (req as any).currentUser;

  if (userId === currentUser.id) {
    return res.status(400).json({ error: "You cannot remove your own account" });
  }

  await db.update(usersTable).set({ isActive: false, updatedAt: new Date() }).where(eq(usersTable.id, userId));
  return res.json({ success: true, message: "User deactivated" });
});

export default router;
