import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { db, employeesTable, attendanceTable, leaveRequestsTable, payrollRecordsTable, staffWorkloadTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

router.post("/companies/:companyId/ai/recruitment/screen", async (req, res) => {
  const { jobDescription, resumeText, candidateName } = req.body;
  if (!jobDescription || !resumeText) return res.status(400).json({ error: "Job description and resume required" });
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert HR recruiter. Analyze the resume against the job description and provide a structured JSON response with: matchScore (0-100), hiringScore (0-100), skills (array of matched skills), gaps (array of missing skills), summary (2-3 sentence assessment), recommendation (hire/maybe/reject).",
        },
        {
          role: "user",
          content: `Job Description:\n${jobDescription}\n\nResume:\n${resumeText}\n\nCandidate: ${candidateName || "Unknown"}`,
        },
      ],
      response_format: { type: "json_object" },
    });
    const result = JSON.parse(completion.choices[0].message.content || "{}");
    return res.json({ candidateName, ...result });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/companies/:companyId/ai/attendance/insights", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  try {
    const attendanceRows = await db.select().from(attendanceTable).where(eq(attendanceTable.companyId, companyId)).orderBy(desc(attendanceTable.date)).limit(100);
    const employees = await db.select().from(employeesTable).where(eq(employeesTable.companyId, companyId)).limit(20);
    const summary = {
      totalRecords: attendanceRows.length,
      lateCount: attendanceRows.filter(a => (a.lateMinutes || 0) > 0).length,
      absentCount: attendanceRows.filter(a => a.status === "absent").length,
      presentCount: attendanceRows.filter(a => a.status === "present").length,
    };
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an HR attendance intelligence system. Analyze attendance data and return JSON with: latePatterns (string), absenteeismRisk (string), workPatternSummary (string), alerts (array of alert strings), recommendations (array of strings).",
        },
        {
          role: "user",
          content: `Attendance summary for ${employees.length} employees: ${JSON.stringify(summary)}. Provide insights.`,
        },
      ],
      response_format: { type: "json_object" },
    });
    const insights = JSON.parse(completion.choices[0].message.content || "{}");
    return res.json({ summary, insights });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/companies/:companyId/ai/leave/insights", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  try {
    const leaveRows = await db.select().from(leaveRequestsTable).where(eq(leaveRequestsTable.companyId, companyId)).orderBy(desc(leaveRequestsTable.appliedAt)).limit(50);
    const summary = {
      total: leaveRows.length,
      pending: leaveRows.filter(l => l.status === "pending").length,
      approved: leaveRows.filter(l => l.status === "approved").length,
      rejected: leaveRows.filter(l => l.status === "rejected").length,
    };
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an HR leave intelligence system. Analyze leave data and return JSON with: conflictAlerts (array), abuseFlags (array), approvalSuggestions (string), planningSuggestions (array), teamCoverageRisk (string).",
        },
        {
          role: "user",
          content: `Leave summary: ${JSON.stringify(summary)}. ${leaveRows.length} leave requests found. Provide intelligent insights.`,
        },
      ],
      response_format: { type: "json_object" },
    });
    const insights = JSON.parse(completion.choices[0].message.content || "{}");
    return res.json({ summary, insights });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/companies/:companyId/ai/payroll/insights", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  try {
    const payrollRows = await db.select().from(payrollRecordsTable).where(eq(payrollRecordsTable.companyId, companyId)).orderBy(desc(payrollRecordsTable.createdAt)).limit(50);
    const totalGross = payrollRows.reduce((sum, r) => sum + parseFloat(r.grossSalary || "0"), 0);
    const totalNet = payrollRows.reduce((sum, r) => sum + parseFloat(r.netSalary || "0"), 0);
    const summary = { totalRecords: payrollRows.length, totalGross, totalNet, avgNet: payrollRows.length ? totalNet / payrollRows.length : 0 };
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an AI payroll analyst. Analyze payroll data and return JSON with: taxPrediction (string), errorFlags (array), benchmarkInsights (string), automationSuggestions (array), complianceAlerts (array).",
        },
        {
          role: "user",
          content: `Payroll summary: ${JSON.stringify(summary)}. Provide payroll intelligence insights.`,
        },
      ],
      response_format: { type: "json_object" },
    });
    const insights = JSON.parse(completion.choices[0].message.content || "{}");
    return res.json({ summary, insights });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/companies/:companyId/ai/productivity/insights", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  try {
    const workloadRows = await db.select().from(staffWorkloadTable).where(eq(staffWorkloadTable.companyId, companyId)).orderBy(desc(staffWorkloadTable.createdAt)).limit(50);
    const summary = {
      total: workloadRows.length,
      completed: workloadRows.filter(w => w.status === "completed").length,
      pending: workloadRows.filter(w => w.status === "pending").length,
      overdue: workloadRows.filter(w => w.status === "pending" && w.dueDate && new Date(w.dueDate) < new Date()).length,
    };
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an AI productivity engine. Analyze workload data and return JSON with: efficiencyScore (0-100), burnoutAlerts (array), distributionSuggestions (array), productivityTrends (string), topPerformers (array), improvementAreas (array).",
        },
        {
          role: "user",
          content: `Workload summary: ${JSON.stringify(summary)}. Provide productivity insights.`,
        },
      ],
      response_format: { type: "json_object" },
    });
    const insights = JSON.parse(completion.choices[0].message.content || "{}");
    return res.json({ summary, insights });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
