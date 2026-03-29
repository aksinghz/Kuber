import { Router, type IRouter } from "express";
import {
  db, teamsTable, teamMembersTable, projectsTable, projectMembersTable,
  tasksTable, taskAssigneesTable, projectCustomFieldsTable, taskCustomFieldValuesTable,
  usersTable, userCompaniesTable
} from "@workspace/db";
import { eq, and, desc, asc, lte, gte } from "drizzle-orm";

const router: IRouter = Router();

async function getUid(req: any): Promise<number | null> {
  const uid = req.cookies?.["kuber_uid"];
  return uid ? parseInt(uid) : null;
}

async function assertCompanyAccess(userId: number, companyId: number): Promise<boolean> {
  const access = await db.select().from(userCompaniesTable)
    .where(and(eq(userCompaniesTable.userId, userId), eq(userCompaniesTable.companyId, companyId)))
    .limit(1);
  return access.length > 0;
}

/** Verify a team belongs to this company */
async function assertTeamOwnership(teamId: number, companyId: number): Promise<boolean> {
  const team = await db.select({ id: teamsTable.id }).from(teamsTable)
    .where(and(eq(teamsTable.id, teamId), eq(teamsTable.companyId, companyId))).limit(1);
  return team.length > 0;
}

/** Verify a project belongs to this company */
async function assertProjectOwnership(projectId: number, companyId: number): Promise<boolean> {
  const project = await db.select({ id: projectsTable.id }).from(projectsTable)
    .where(and(eq(projectsTable.id, projectId), eq(projectsTable.companyId, companyId))).limit(1);
  return project.length > 0;
}

/** Verify a task belongs to this company */
async function assertTaskOwnership(taskId: number, companyId: number): Promise<boolean> {
  const task = await db.select({ id: tasksTable.id }).from(tasksTable)
    .where(and(eq(tasksTable.id, taskId), eq(tasksTable.companyId, companyId))).limit(1);
  return task.length > 0;
}

/** Verify a custom field belongs to this company+project */
async function assertFieldOwnership(fieldId: number, projectId: number, companyId: number): Promise<boolean> {
  const field = await db.select({ id: projectCustomFieldsTable.id }).from(projectCustomFieldsTable)
    .where(and(
      eq(projectCustomFieldsTable.id, fieldId),
      eq(projectCustomFieldsTable.projectId, projectId),
      eq(projectCustomFieldsTable.companyId, companyId)
    )).limit(1);
  return field.length > 0;
}

/** Verify a team member record belongs to a team in this company */
async function assertTeamMemberOwnership(memberId: number, teamId: number, companyId: number): Promise<boolean> {
  const rows = await db.select({ id: teamMembersTable.id })
    .from(teamMembersTable)
    .innerJoin(teamsTable, and(
      eq(teamMembersTable.teamId, teamsTable.id),
      eq(teamsTable.companyId, companyId)
    ))
    .where(and(eq(teamMembersTable.id, memberId), eq(teamMembersTable.teamId, teamId)))
    .limit(1);
  return rows.length > 0;
}

/** Verify a project member record belongs to a project in this company */
async function assertProjectMemberOwnership(memberId: number, projectId: number, companyId: number): Promise<boolean> {
  const rows = await db.select({ id: projectMembersTable.id })
    .from(projectMembersTable)
    .innerJoin(projectsTable, and(
      eq(projectMembersTable.projectId, projectsTable.id),
      eq(projectsTable.companyId, companyId)
    ))
    .where(and(eq(projectMembersTable.id, memberId), eq(projectMembersTable.projectId, projectId)))
    .limit(1);
  return rows.length > 0;
}

// ============================================================
// TEAMS
// ============================================================

router.get("/companies/:companyId/teams", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const teams = await db.select().from(teamsTable)
    .where(eq(teamsTable.companyId, companyId))
    .orderBy(asc(teamsTable.name));

  const result = await Promise.all(teams.map(async (team) => {
    const members = await db.select({
      id: teamMembersTable.id,
      teamId: teamMembersTable.teamId,
      userId: teamMembersTable.userId,
      role: teamMembersTable.role,
      createdAt: teamMembersTable.createdAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    }).from(teamMembersTable)
      .leftJoin(usersTable, eq(teamMembersTable.userId, usersTable.id))
      .where(eq(teamMembersTable.teamId, team.id));
    return { ...team, members };
  }));

  return res.json(result);
});

router.post("/companies/:companyId/teams", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const { name, description, color } = req.body;
  if (!name) return res.status(400).json({ error: "Team name required" });

  const [team] = await db.insert(teamsTable).values({
    companyId, name, description, color: color || "#6366f1",
  }).returning();

  await db.insert(teamMembersTable).values({ teamId: team.id, userId: uid, role: "owner" });

  return res.status(201).json({ ...team, members: [{ teamId: team.id, userId: uid, role: "owner" }] });
});

router.patch("/companies/:companyId/teams/:teamId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const teamId = parseInt(req.params.teamId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertTeamOwnership(teamId, companyId)) return res.status(404).json({ error: "Team not found" });

  const { name, description, color } = req.body;
  const [team] = await db.update(teamsTable).set({
    ...(name !== undefined && { name }),
    ...(description !== undefined && { description }),
    ...(color !== undefined && { color }),
    updatedAt: new Date(),
  }).where(and(eq(teamsTable.id, teamId), eq(teamsTable.companyId, companyId))).returning();

  return res.json(team);
});

router.delete("/companies/:companyId/teams/:teamId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const teamId = parseInt(req.params.teamId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertTeamOwnership(teamId, companyId)) return res.status(404).json({ error: "Team not found" });

  await db.delete(teamsTable).where(and(eq(teamsTable.id, teamId), eq(teamsTable.companyId, companyId)));
  return res.json({ success: true });
});

// Team members
router.post("/companies/:companyId/teams/:teamId/members", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const teamId = parseInt(req.params.teamId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertTeamOwnership(teamId, companyId)) return res.status(404).json({ error: "Team not found" });

  const { userId, role } = req.body;
  if (!userId) return res.status(400).json({ error: "userId required" });

  // Validate userId belongs to this company to prevent cross-tenant linkage
  if (!await assertCompanyAccess(parseInt(userId), companyId)) {
    return res.status(403).json({ error: "User does not belong to this company" });
  }

  const existing = await db.select().from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId))).limit(1);
  if (existing.length > 0) return res.status(409).json({ error: "User already a member" });

  const [member] = await db.insert(teamMembersTable).values({
    teamId, userId, role: role || "member",
  }).returning();
  return res.status(201).json(member);
});

router.delete("/companies/:companyId/teams/:teamId/members/:memberId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const teamId = parseInt(req.params.teamId);
  const memberId = parseInt(req.params.memberId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertTeamMemberOwnership(memberId, teamId, companyId)) return res.status(404).json({ error: "Member not found" });

  await db.delete(teamMembersTable).where(and(
    eq(teamMembersTable.id, memberId),
    eq(teamMembersTable.teamId, teamId)
  ));
  return res.json({ success: true });
});

// ============================================================
// PROJECTS
// ============================================================

router.get("/companies/:companyId/projects", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const projects = await db.select().from(projectsTable)
    .where(eq(projectsTable.companyId, companyId))
    .orderBy(desc(projectsTable.createdAt));

  const result = await Promise.all(projects.map(async (project) => {
    const taskCount = await db.select({ id: tasksTable.id }).from(tasksTable)
      .where(eq(tasksTable.projectId, project.id));
    const members = await db.select({
      id: projectMembersTable.id,
      projectId: projectMembersTable.projectId,
      userId: projectMembersTable.userId,
      teamId: projectMembersTable.teamId,
      role: projectMembersTable.role,
      userName: usersTable.name,
    }).from(projectMembersTable)
      .leftJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
      .where(eq(projectMembersTable.projectId, project.id));
    return { ...project, taskCount: taskCount.length, members };
  }));

  return res.json(result);
});

router.post("/companies/:companyId/projects", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const { name, description, teamId, color } = req.body;
  if (!name) return res.status(400).json({ error: "Project name required" });

  // Verify teamId belongs to this company if provided
  if (teamId && !await assertTeamOwnership(teamId, companyId)) {
    return res.status(400).json({ error: "Team not found in this company" });
  }

  const [project] = await db.insert(projectsTable).values({
    companyId, name, description, color: color || "#6366f1",
    teamId: teamId || null,
    createdByUserId: uid,
  }).returning();

  await db.insert(projectMembersTable).values({ projectId: project.id, userId: uid, role: "owner" });

  return res.status(201).json({ ...project, taskCount: 0, members: [] });
});

router.get("/companies/:companyId/projects/:projectId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const [project] = await db.select().from(projectsTable)
    .where(and(eq(projectsTable.id, projectId), eq(projectsTable.companyId, companyId)));
  if (!project) return res.status(404).json({ error: "Project not found" });

  const members = await db.select({
    id: projectMembersTable.id,
    projectId: projectMembersTable.projectId,
    userId: projectMembersTable.userId,
    teamId: projectMembersTable.teamId,
    role: projectMembersTable.role,
    userName: usersTable.name,
  }).from(projectMembersTable)
    .leftJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
    .where(eq(projectMembersTable.projectId, projectId));

  return res.json({ ...project, members });
});

router.patch("/companies/:companyId/projects/:projectId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });

  const { name, description, teamId, status, color } = req.body;

  if (teamId && !await assertTeamOwnership(teamId, companyId)) {
    return res.status(400).json({ error: "Team not found in this company" });
  }

  const [project] = await db.update(projectsTable).set({
    ...(name !== undefined && { name }),
    ...(description !== undefined && { description }),
    ...(teamId !== undefined && { teamId }),
    ...(status !== undefined && { status }),
    ...(color !== undefined && { color }),
    updatedAt: new Date(),
  }).where(and(eq(projectsTable.id, projectId), eq(projectsTable.companyId, companyId))).returning();

  return res.json(project);
});

router.delete("/companies/:companyId/projects/:projectId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });

  await db.delete(projectsTable)
    .where(and(eq(projectsTable.id, projectId), eq(projectsTable.companyId, companyId)));
  return res.json({ success: true });
});

// Project members
router.post("/companies/:companyId/projects/:projectId/members", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });

  const { userId, teamId, role } = req.body;

  if (teamId && !await assertTeamOwnership(teamId, companyId)) {
    return res.status(400).json({ error: "Team not found in this company" });
  }

  // Validate userId belongs to this company to prevent cross-tenant linkage
  if (userId && !await assertCompanyAccess(parseInt(userId), companyId)) {
    return res.status(403).json({ error: "User does not belong to this company" });
  }

  const [member] = await db.insert(projectMembersTable).values({
    projectId, userId: userId || null, teamId: teamId || null, role: role || "member",
  }).returning();
  return res.status(201).json(member);
});

router.delete("/companies/:companyId/projects/:projectId/members/:memberId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  const memberId = parseInt(req.params.memberId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectMemberOwnership(memberId, projectId, companyId)) return res.status(404).json({ error: "Member not found" });

  await db.delete(projectMembersTable).where(and(
    eq(projectMembersTable.id, memberId),
    eq(projectMembersTable.projectId, projectId)
  ));
  return res.json({ success: true });
});

// ============================================================
// TASKS
// ============================================================

router.get("/companies/:companyId/projects/:projectId/tasks", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });

  const { status, priority, assigneeId, dueBefore, dueAfter, sortBy, sortDir, customFieldId, customFieldValue } = req.query as any;
  const isDesc = sortDir === "desc";

  let conditions: any[] = [
    eq(tasksTable.projectId, projectId),
    eq(tasksTable.companyId, companyId),
  ];
  if (status) conditions.push(eq(tasksTable.status, status));
  if (priority) conditions.push(eq(tasksTable.priority, priority));
  if (dueBefore) conditions.push(lte(tasksTable.dueDate, new Date(dueBefore)));
  if (dueAfter) conditions.push(gte(tasksTable.dueDate, new Date(dueAfter)));

  // Build sort expression respecting sortDir for all sortable columns
  let sortExpr: any;
  if (sortBy === "priority") {
    sortExpr = isDesc ? desc(tasksTable.priority) : asc(tasksTable.priority);
  } else if (sortBy === "dueDate") {
    sortExpr = isDesc ? desc(tasksTable.dueDate) : asc(tasksTable.dueDate);
  } else if (sortBy === "title") {
    sortExpr = isDesc ? desc(tasksTable.title) : asc(tasksTable.title);
  } else if (sortBy === "status") {
    sortExpr = isDesc ? desc(tasksTable.status) : asc(tasksTable.status);
  } else if (sortBy === "createdAt") {
    sortExpr = isDesc ? desc(tasksTable.createdAt) : asc(tasksTable.createdAt);
  } else {
    // Default: sort by order (ascending), with createdAt as secondary
    sortExpr = isDesc ? desc(tasksTable.order) : asc(tasksTable.order);
  }

  const tasks = await db.select().from(tasksTable)
    .where(and(...conditions))
    .orderBy(sortExpr, asc(tasksTable.id));

  const result = await Promise.all(tasks.map(async (task) => {
    const assignees = await db.select({
      id: taskAssigneesTable.id,
      taskId: taskAssigneesTable.taskId,
      userId: taskAssigneesTable.userId,
      userName: usersTable.name,
      userEmail: usersTable.email,
    }).from(taskAssigneesTable)
      .leftJoin(usersTable, eq(taskAssigneesTable.userId, usersTable.id))
      .where(eq(taskAssigneesTable.taskId, task.id));

    const customValues = await db.select({
      id: taskCustomFieldValuesTable.id,
      taskId: taskCustomFieldValuesTable.taskId,
      fieldId: taskCustomFieldValuesTable.fieldId,
      value: taskCustomFieldValuesTable.value,
      fieldName: projectCustomFieldsTable.name,
      fieldType: projectCustomFieldsTable.fieldType,
    }).from(taskCustomFieldValuesTable)
      .leftJoin(projectCustomFieldsTable, eq(taskCustomFieldValuesTable.fieldId, projectCustomFieldsTable.id))
      .where(eq(taskCustomFieldValuesTable.taskId, task.id));

    return { ...task, assignees, customValues };
  }));

  // Post-query filtering for assignee and custom field value (requires joined data)
  let filtered = result;
  if (assigneeId) {
    const aid = parseInt(assigneeId);
    filtered = filtered.filter(t => t.assignees.some((a: any) => a.userId === aid));
  }
  if (customFieldId && customFieldValue !== undefined) {
    const fid = parseInt(customFieldId);
    filtered = filtered.filter(t =>
      t.customValues.some((cv: any) => cv.fieldId === fid && cv.value === customFieldValue)
    );
  }

  return res.json(filtered);
});

router.post("/companies/:companyId/projects/:projectId/tasks", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });

  const { title, description, status, priority, dueDate, assigneeIds, customValues } = req.body;
  if (!title) return res.status(400).json({ error: "Task title required" });

  const existing = await db.select({ id: tasksTable.id }).from(tasksTable)
    .where(and(eq(tasksTable.projectId, projectId), eq(tasksTable.companyId, companyId)));

  const [task] = await db.insert(tasksTable).values({
    projectId, companyId, title, description,
    status: status || "todo",
    priority: priority || "medium",
    dueDate: dueDate ? new Date(dueDate) : null,
    order: existing.length,
    createdByUserId: uid,
  }).returning();

  if (assigneeIds && assigneeIds.length > 0) {
    // Filter to only users that belong to this company
    const validAssignees = await Promise.all(
      assigneeIds.map(async (userId: number) => {
        const ok = await assertCompanyAccess(userId, companyId);
        return ok ? userId : null;
      })
    );
    const filteredAssignees = validAssignees.filter(Boolean) as number[];
    if (filteredAssignees.length > 0) {
      await db.insert(taskAssigneesTable).values(
        filteredAssignees.map((userId: number) => ({ taskId: task.id, userId }))
      );
    }
  }

  if (customValues && Object.keys(customValues).length > 0) {
    for (const [fieldId, value] of Object.entries(customValues)) {
      const fid = parseInt(fieldId);
      // Verify field belongs to this project/company
      if (await assertFieldOwnership(fid, projectId, companyId)) {
        await db.insert(taskCustomFieldValuesTable).values({
          taskId: task.id, fieldId: fid, value: String(value),
        });
      }
    }
  }

  return res.status(201).json({ ...task, assignees: [], customValues: [] });
});

router.patch("/companies/:companyId/projects/:projectId/tasks/:taskId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  const taskId = parseInt(req.params.taskId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });
  if (!await assertTaskOwnership(taskId, companyId)) return res.status(404).json({ error: "Task not found" });

  const { title, description, status, priority, dueDate, order, assigneeIds, customValues } = req.body;
  const [task] = await db.update(tasksTable).set({
    ...(title !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(status !== undefined && { status }),
    ...(priority !== undefined && { priority }),
    ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
    ...(order !== undefined && { order }),
    updatedAt: new Date(),
  }).where(and(
    eq(tasksTable.id, taskId),
    eq(tasksTable.companyId, companyId),
    eq(tasksTable.projectId, projectId)
  )).returning();

  if (!task) return res.status(404).json({ error: "Task not found" });

  if (assigneeIds !== undefined) {
    await db.delete(taskAssigneesTable).where(eq(taskAssigneesTable.taskId, taskId));
    if (assigneeIds.length > 0) {
      await db.insert(taskAssigneesTable).values(
        assigneeIds.map((userId: number) => ({ taskId, userId }))
      );
    }
  }

  if (customValues) {
    for (const [fieldId, value] of Object.entries(customValues)) {
      const fid = parseInt(fieldId);
      // Verify field belongs to this project/company before updating
      if (!await assertFieldOwnership(fid, projectId, companyId)) continue;
      const existingVal = await db.select().from(taskCustomFieldValuesTable)
        .where(and(eq(taskCustomFieldValuesTable.taskId, taskId), eq(taskCustomFieldValuesTable.fieldId, fid)))
        .limit(1);
      if (existingVal.length > 0) {
        await db.update(taskCustomFieldValuesTable).set({ value: String(value), updatedAt: new Date() })
          .where(eq(taskCustomFieldValuesTable.id, existingVal[0].id));
      } else {
        await db.insert(taskCustomFieldValuesTable).values({ taskId, fieldId: fid, value: String(value) });
      }
    }
  }

  const assignees = await db.select({
    id: taskAssigneesTable.id,
    taskId: taskAssigneesTable.taskId,
    userId: taskAssigneesTable.userId,
    userName: usersTable.name,
    userEmail: usersTable.email,
  }).from(taskAssigneesTable)
    .leftJoin(usersTable, eq(taskAssigneesTable.userId, usersTable.id))
    .where(eq(taskAssigneesTable.taskId, taskId));

  return res.json({ ...task, assignees });
});

router.delete("/companies/:companyId/projects/:projectId/tasks/:taskId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  const taskId = parseInt(req.params.taskId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });
  if (!await assertTaskOwnership(taskId, companyId)) return res.status(404).json({ error: "Task not found" });

  await db.delete(tasksTable)
    .where(and(
      eq(tasksTable.id, taskId),
      eq(tasksTable.companyId, companyId),
      eq(tasksTable.projectId, projectId)
    ));
  return res.json({ success: true });
});

// ============================================================
// CUSTOM FIELDS
// ============================================================

router.get("/companies/:companyId/projects/:projectId/custom-fields", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });

  const fields = await db.select().from(projectCustomFieldsTable)
    .where(and(eq(projectCustomFieldsTable.projectId, projectId), eq(projectCustomFieldsTable.companyId, companyId)))
    .orderBy(asc(projectCustomFieldsTable.order));

  return res.json(fields);
});

router.post("/companies/:companyId/projects/:projectId/custom-fields", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertProjectOwnership(projectId, companyId)) return res.status(404).json({ error: "Project not found" });

  const { name, fieldType, options, isRequired } = req.body;
  if (!name) return res.status(400).json({ error: "Field name required" });

  const existing = await db.select({ id: projectCustomFieldsTable.id }).from(projectCustomFieldsTable)
    .where(eq(projectCustomFieldsTable.projectId, projectId));

  const [field] = await db.insert(projectCustomFieldsTable).values({
    projectId, companyId, name,
    fieldType: fieldType || "text",
    options: options || [],
    isRequired: isRequired || false,
    order: existing.length,
  }).returning();

  return res.status(201).json(field);
});

router.patch("/companies/:companyId/projects/:projectId/custom-fields/:fieldId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  const fieldId = parseInt(req.params.fieldId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertFieldOwnership(fieldId, projectId, companyId)) return res.status(404).json({ error: "Field not found" });

  const { name, fieldType, options, isRequired, isVisible, order } = req.body;
  const [field] = await db.update(projectCustomFieldsTable).set({
    ...(name !== undefined && { name }),
    ...(fieldType !== undefined && { fieldType }),
    ...(options !== undefined && { options }),
    ...(isRequired !== undefined && { isRequired }),
    ...(isVisible !== undefined && { isVisible }),
    ...(order !== undefined && { order }),
    updatedAt: new Date(),
  }).where(and(
    eq(projectCustomFieldsTable.id, fieldId),
    eq(projectCustomFieldsTable.projectId, projectId),
    eq(projectCustomFieldsTable.companyId, companyId)
  )).returning();

  return res.json(field);
});

router.delete("/companies/:companyId/projects/:projectId/custom-fields/:fieldId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  const projectId = parseInt(req.params.projectId);
  const fieldId = parseInt(req.params.fieldId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });
  if (!await assertFieldOwnership(fieldId, projectId, companyId)) return res.status(404).json({ error: "Field not found" });

  await db.delete(projectCustomFieldsTable).where(and(
    eq(projectCustomFieldsTable.id, fieldId),
    eq(projectCustomFieldsTable.projectId, projectId),
    eq(projectCustomFieldsTable.companyId, companyId)
  ));
  return res.json({ success: true });
});

// ============================================================
// PROJECT SEED (demo data)
// ============================================================

router.post("/companies/:companyId/seed-projects", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const existing = await db.select().from(projectsTable)
    .where(eq(projectsTable.companyId, companyId));
  if (existing.length > 0) return res.json({ skipped: true, message: "Projects already seeded" });

  // Get company users
  const companyUsers = await db.select({ userId: userCompaniesTable.userId, name: usersTable.name })
    .from(userCompaniesTable)
    .leftJoin(usersTable, eq(userCompaniesTable.userId, usersTable.id))
    .where(eq(userCompaniesTable.companyId, companyId));

  const userIds = companyUsers.map(u => u.userId);
  const u1 = userIds[0] || uid;
  const u2 = userIds[1] || uid;
  const u3 = userIds[2] || uid;

  // Create teams
  const [engineeringTeam] = await db.insert(teamsTable).values({
    companyId, name: "Engineering", description: "Product engineering and development", color: "#6366f1",
  }).returning();

  const [growthTeam] = await db.insert(teamsTable).values({
    companyId, name: "Growth & Marketing", description: "Marketing and customer acquisition", color: "#10b981",
  }).returning();

  // Add team members
  await db.insert(teamMembersTable).values([
    { teamId: engineeringTeam.id, userId: u1, role: "owner" },
    { teamId: engineeringTeam.id, userId: u2, role: "member" },
    { teamId: growthTeam.id, userId: u1, role: "member" },
    { teamId: growthTeam.id, userId: u3, role: "owner" },
  ]);

  // Create projects
  const [webProject] = await db.insert(projectsTable).values({
    companyId, teamId: engineeringTeam.id,
    name: "Website Redesign", description: "Complete overhaul of the company website with new design system",
    color: "#6366f1", status: "active", createdByUserId: uid,
  }).returning();

  const [mobileProject] = await db.insert(projectsTable).values({
    companyId, teamId: engineeringTeam.id,
    name: "Mobile App v2.0", description: "Next-generation mobile application with enhanced features",
    color: "#f59e0b", status: "active", createdByUserId: uid,
  }).returning();

  const [q2Project] = await db.insert(projectsTable).values({
    companyId, teamId: growthTeam.id,
    name: "Q2 Marketing Campaign", description: "Lead generation campaign for Q2 targets",
    color: "#10b981", status: "active", createdByUserId: uid,
  }).returning();

  // Add project members
  await db.insert(projectMembersTable).values([
    { projectId: webProject.id, userId: u1, role: "owner" },
    { projectId: webProject.id, userId: u2, role: "member" },
    { projectId: mobileProject.id, userId: u1, role: "owner" },
    { projectId: mobileProject.id, userId: u2, role: "member" },
    { projectId: q2Project.id, userId: u1, role: "member" },
    { projectId: q2Project.id, userId: u3, role: "owner" },
  ]);

  // Add custom fields to web project
  const [storyPointsField] = await db.insert(projectCustomFieldsTable).values({
    projectId: webProject.id, companyId, name: "Story Points", fieldType: "number", order: 0,
  }).returning();

  const [categoryField] = await db.insert(projectCustomFieldsTable).values({
    projectId: webProject.id, companyId, name: "Category",
    fieldType: "dropdown", options: ["Frontend", "Backend", "Design", "DevOps"], order: 1,
  }).returning();

  const [blockedField] = await db.insert(projectCustomFieldsTable).values({
    projectId: webProject.id, companyId, name: "Blocked", fieldType: "checkbox", order: 2,
  }).returning();

  // Seed tasks for web project
  const now = new Date();
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  const webTasks = [
    { title: "Design new landing page hero section", status: "done", priority: "high", dueDate: daysFromNow(-5), order: 0 },
    { title: "Implement design system tokens", status: "done", priority: "high", dueDate: daysFromNow(-3), order: 1 },
    { title: "Build navigation component library", status: "in_progress", priority: "high", dueDate: daysFromNow(2), order: 2 },
    { title: "Create responsive grid layout", status: "in_progress", priority: "medium", dueDate: daysFromNow(4), order: 3 },
    { title: "Optimize images and assets pipeline", status: "review", priority: "medium", dueDate: daysFromNow(1), order: 4 },
    { title: "Set up CI/CD for frontend", status: "todo", priority: "high", dueDate: daysFromNow(7), order: 5 },
    { title: "Write E2E tests for checkout flow", status: "todo", priority: "medium", dueDate: daysFromNow(10), order: 6 },
    { title: "Accessibility audit and fixes", status: "todo", priority: "low", dueDate: daysFromNow(14), order: 7 },
  ];

  for (const t of webTasks) {
    const [task] = await db.insert(tasksTable).values({
      ...t, projectId: webProject.id, companyId, createdByUserId: uid,
    }).returning();
    const assigneeId = Math.random() > 0.5 ? u1 : u2;
    await db.insert(taskAssigneesTable).values({ taskId: task.id, userId: assigneeId });
    await db.insert(taskCustomFieldValuesTable).values([
      { taskId: task.id, fieldId: storyPointsField.id, value: String(Math.floor(Math.random() * 8) + 1) },
      { taskId: task.id, fieldId: categoryField.id, value: ["Frontend", "Backend", "Design", "DevOps"][Math.floor(Math.random() * 4)] },
      { taskId: task.id, fieldId: blockedField.id, value: Math.random() > 0.8 ? "true" : "false" },
    ]);
  }

  // Seed tasks for mobile project
  const mobileTasks = [
    { title: "User authentication with biometrics", status: "done", priority: "high", dueDate: daysFromNow(-10), order: 0 },
    { title: "Push notification system", status: "in_progress", priority: "high", dueDate: daysFromNow(3), order: 1 },
    { title: "Offline mode data sync", status: "review", priority: "medium", dueDate: daysFromNow(0), order: 2 },
    { title: "Performance profiling and optimization", status: "todo", priority: "high", dueDate: daysFromNow(8), order: 3 },
    { title: "Dark mode implementation", status: "todo", priority: "low", dueDate: daysFromNow(15), order: 4 },
  ];

  for (const t of mobileTasks) {
    const [task] = await db.insert(tasksTable).values({
      ...t, projectId: mobileProject.id, companyId, createdByUserId: uid,
    }).returning();
    await db.insert(taskAssigneesTable).values({ taskId: task.id, userId: u2 });
  }

  // Seed tasks for Q2 campaign
  const campaignTasks = [
    { title: "Create campaign landing pages", status: "in_progress", priority: "high", dueDate: daysFromNow(2), order: 0 },
    { title: "Set up Google Ads campaigns", status: "todo", priority: "high", dueDate: daysFromNow(5), order: 1 },
    { title: "Email sequence automation", status: "review", priority: "medium", dueDate: daysFromNow(1), order: 2 },
    { title: "Influencer outreach list", status: "done", priority: "low", dueDate: daysFromNow(-2), order: 3 },
    { title: "Monthly performance report", status: "todo", priority: "medium", dueDate: daysFromNow(30), order: 4 },
  ];

  for (const t of campaignTasks) {
    const [task] = await db.insert(tasksTable).values({
      ...t, projectId: q2Project.id, companyId, createdByUserId: uid,
    }).returning();
    await db.insert(taskAssigneesTable).values({ taskId: task.id, userId: u3 });
  }

  return res.json({
    success: true,
    teams: 2, projects: 3, tasks: webTasks.length + mobileTasks.length + campaignTasks.length,
  });
});

export default router;
