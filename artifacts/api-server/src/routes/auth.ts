import { Router, type IRouter } from "express";
import { db, usersTable, companiesTable, userCompaniesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { logActivity } from "../middleware/activity-logger";

const router: IRouter = Router();

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password required" });
  }
  const user = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user.length) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const valid = await bcrypt.compare(password, user[0].passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  (req as any).session = { userId: user[0].id };
  req.res?.cookie("kuber_uid", user[0].id.toString(), { httpOnly: true, maxAge: 7 * 24 * 3600 * 1000, sameSite: "lax" });

  const ipAddress = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || null;
  const userAgent = req.headers["user-agent"] || null;
  void logActivity({ userId: user[0].id, action: "login", module: "auth", ipAddress, userAgent }).catch(() => {});

  return res.json({
    user: {
      id: user[0].id,
      email: user[0].email,
      name: user[0].name,
      role: user[0].role,
      activeCompanyId: user[0].activeCompanyId,
      createdAt: user[0].createdAt,
    },
    activeCompanyId: user[0].activeCompanyId
  });
});

router.post("/auth/logout", (req, res) => {
  const uid = req.cookies?.["kuber_uid"];
  const userId = uid ? parseInt(uid, 10) : null;
  const ipAddress = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || null;
  const userAgent = req.headers["user-agent"] || null;
  if (userId && !isNaN(userId)) {
    void logActivity({ userId, action: "logout", module: "auth", ipAddress, userAgent }).catch(() => {});
  }
  res.clearCookie("kuber_uid");
  res.json({ success: true, message: "Logged out" });
});

router.get("/auth/me", async (req, res) => {
  const uid = req.cookies?.["kuber_uid"];
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const user = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(uid))).limit(1);
  if (!user.length) return res.status(401).json({ error: "User not found" });
  return res.json({
    id: user[0].id,
    email: user[0].email,
    name: user[0].name,
    role: user[0].role,
    activeCompanyId: user[0].activeCompanyId,
    moduleAccess: user[0].moduleAccess ?? null,
    createdAt: user[0].createdAt,
  });
});

export default router;
