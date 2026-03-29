# KUBER - Multi-Company AI-Driven Business Operating System

## Overview
KUBER is a comprehensive ERP/business OS for Indian SMEs, built as a React/Vite web application with an Express API server and PostgreSQL database. It supports multi-company management, GST-compliant invoicing, CRM, inventory, HR, Leave Management, Payroll, Attendance, and AI-powered features.

## Architecture

### Monorepo Structure (pnpm workspaces)
- `artifacts/erp-web` — React + Vite frontend (served at `/`)
- `artifacts/api-server` — Express.js REST API (served at `/api`)
- `lib/api-spec` — OpenAPI spec (source of truth for all API contracts)
- `lib/api-client-react` — Auto-generated TanStack Query hooks from OpenAPI spec
- `lib/db` — Drizzle ORM schema and database client
- `scripts` — Seed scripts and utilities

### Key Tech Stack
- **Frontend**: React 18, Vite, TailwindCSS, shadcn/ui, TanStack Query, Wouter (routing), Recharts
- **Backend**: Express.js, Drizzle ORM, PostgreSQL
- **Auth**: Cookie-based session (no JWT) — `kuber_uid` cookie
- **API Client**: Auto-generated via Orval from OpenAPI spec (`lib/api-spec/openapi.yaml`)
- **AI**: OpenAI via Replit AI Integrations (`lib/integrations-openai-ai-server`)

## Database Schema
All tables are in `lib/db/src/schema/`:
- `users` — User accounts
- `companies` — Multi-company support
- `userCompanies` — User-to-company membership (many-to-many)
- `branches` — Company branches (name, code, address, city, state, phone, email, isActive)
- `warehouses` — Warehouses linked to branches (branchId FK, nullable)
- `contacts` — CRM contacts (customers, suppliers, leads, vendors); has `branchId` FK
- `products` — Product master (inventory items + services)
- `inventoryLogs` — Stock movement history; has `branchId` FK
- `sales` + `saleItems` — Invoices with line items; `sales` has `branchId` FK
- `purchases` + `purchaseItems` — Purchase orders with line items; `purchases` has `branchId` FK
- `expenses` — Operational expense records; has `branchId` FK
- `employees` — HR staff directory; has `branchId` FK
- `leads` — Lead records; has `branchId` FK
- **Leave Management** (`leave.ts`):
  - `leaveTypesTable` — Types (Casual, Sick, Paid, Unpaid, etc.)
  - `leaveDefinitionsTable` — Accrual rules, limits, carry forward settings
  - `leavePolicyRolesTable` — Role-based leave allowances
  - `leavePolicyStaffTable` — Per-staff leave overrides
  - `leaveRequestsTable` — Leave applications (status: pending/approved/rejected)
  - `leaveApprovalsTable` — Multi-level approval log
  - `leaveBalancesTable` — Per employee per type per year balance
  - `holidayCalendarTable` — Company/branch-wise holidays
  - `leaveCarryForwardTable` — Automated carry forward records
- **HR Extensions** (`hr.ts`):
  - `attendanceTable` — Manual/biometric attendance records
  - `salaryComponentsTable` — Allowances/deductions config
  - `payrollRecordsTable` — Processed payroll records per employee per month
  - `staffWorkloadTable` — Task allocation with approval workflow
  - `employeeBankInfoTable` — Bank account details per employee

## Authentication
- **Login**: POST `/api/auth/login` with `{email, password}`
- **Session**: Cookie `kuber_uid` set on login (httpOnly)
- **Me**: GET `/api/auth/me` to check logged-in user
- **Demo credentials**: `demo@kuber.in` / `demo123`

## Multi-Company
- User can belong to multiple companies
- Active company stored in `localStorage` as `kuber_active_company`
- All company-scoped API routes: `/api/companies/:companyId/...`
- Switch company: POST `/api/companies/:companyId/switch`

## Frontend Pages
All pages at `artifacts/erp-web/src/pages/`:
- `login.tsx` — Login form (KUBER branding)
- `dashboard.tsx` — KPI cards + bar chart + recent sales
- `contacts.tsx` — CRM contacts table + create/delete
- `products.tsx` — Full product module with tabs
- `inventory.tsx` — Full 8-tab inventory module
- `sales.tsx` — Invoice list + create invoice with line items
- `purchases.tsx` — Purchase order list (view only)
- `expenses.tsx` — Expense records + create/delete; branch filter + branch select in form
- `employees.tsx` — HR staff cards + onboard/remove; branch filter + branch select in form
- `branches.tsx` — Branch Management: card grid, create/edit/delete branches with code, address, city, state, phone, email; shows warehouseCount per branch
- `warehouses.tsx` — Warehouse Management: card grid, create/edit/delete warehouses, link to a branch; branch filter dropdown
- `company-setup.tsx` — Full company profile: Business Info, Tax & Legal (GSTIN/PAN/CIN/MSME), Address, Bank Details, Invoice Settings
- `users.tsx` — User Management (Super Admin only): create managers, assign roles, activate/deactivate, see module permissions per role
- **Leave Management**:
  - `leave-types.tsx` — Configure leave types with color coding
  - `leave-definitions.tsx` — Accrual rules, limits, carry forward
  - `apply-leave.tsx` — Self-service leave application + recent requests
  - `leave-approvals.tsx` — Multi-level approval workflow
  - `holiday-calendar.tsx` — Yearly holiday setup by month/type
- **HR Operations**:
  - `attendance.tsx` — Manual attendance entry with status tracking
  - `payroll.tsx` — Payroll processing, components config, reports
  - `staff-workload.tsx` — Task allocation, history, approval workflow
- **AI Features**:
  - `ai-recruitment.tsx` — Resume screening, JD matching, hiring score
  - `ai-attendance.tsx` — Late patterns, absenteeism prediction, work analytics
  - `ai-leave.tsx` — Conflict detection, abuse flags, auto planner
  - `ai-payroll.tsx` — Tax prediction, benchmarking, error detection
  - `ai-productivity.tsx` — Efficiency score, burnout alerts, workload distribution

### Shared Branch Components (`artifacts/erp-web/src/components/BranchFilter.tsx`)
- `BranchFilter` — Dropdown to filter a list by branch (renders only if branches exist)
- `BranchSelect` — Form field to assign a record to a branch (renders only if branches exist)

## API Routes (all under `/api`)
- `/auth/login`, `/auth/me`, `/auth/logout`
- `/companies`, `/companies/:id/switch`
- `/companies/:id/contacts`, `/companies/:id/leads`
- `/companies/:id/products`
- `/companies/:id/inventory` — stock list; supports `?branchId=` filter
- `/companies/:id/inventory/adjust` — manual adjustment
- `/companies/:id/inventory/opening-stock` — opening stock entry
- `/companies/:id/inventory/receive-po` — goods receipt
- `/companies/:id/inventory/transfer` — stock transfer
- `/companies/:id/inventory/costing` — product costing analysis
- `/companies/:id/stock-movements` — full movement log (filterable)
- `/companies/:id/product-serials` — serial/IMEI tracking (CRUD + bulk import)
- `/companies/:id/sales` — supports `?branchId=` filter
- `/companies/:id/purchases` — supports `?branchId=` filter
- `/companies/:id/expenses` — supports `?branchId=` filter
- `/companies/:id/employees` — supports `?branchId=` filter
- `/companies/:id/dashboard`
- `/companies/:id/branches` — full CRUD; GET returns `warehouseCount` per branch
- `/companies/:id/warehouses` — full CRUD; GET supports `?branchId=` filter; response includes `branchName`
- **Leave Management**:
  - `/companies/:id/leave-types` (CRUD)
  - `/companies/:id/leave-definitions` (CRUD)
  - `/companies/:id/leave-policy/roles` + `/staff`
  - `/companies/:id/leave-requests` (apply, approve, reject, adjust)
  - `/companies/:id/leave-balances` + `/forward`
  - `/companies/:id/holidays` (CRUD)
  - `/companies/:id/carry-forward`
- **HR Operations**:
  - `/companies/:id/attendance` (CRUD)
  - `/companies/:id/salary-components` (CRUD)
  - `/companies/:id/payroll` + `/process` + `/:id/finalize`
  - `/companies/:id/workload` (CRUD + approve/reject/complete)
  - `/employees/:id/bank-info` (GET + POST/PATCH)
- **AI**:
  - `/companies/:id/ai/recruitment/screen` — Resume screening
  - `/companies/:id/ai/attendance/insights` — Attendance intelligence
  - `/companies/:id/ai/leave/insights` — Leave intelligence
  - `/companies/:id/ai/payroll/insights` — Payroll analytics
  - `/companies/:id/ai/productivity/insights` — Productivity engine

## Role-Based Access Control (RBAC)
Roles: `super_admin`, `admin`, `project_manager`, `account_manager`, `contact_manager`, `product_manager`, `inventory_manager`, `purchase_manager`, `ca`, `hr_manager`
- Permissions utility: `artifacts/erp-web/src/lib/permissions.ts`
- `canAccess(role, module, moduleAccess?)` — checks per-user moduleAccess first, falls back to role defaults
- Sidebar items filtered by user role + `moduleAccess`

## GST Compliance Module
Full GST compliance tracking at `/gst` with 6 tabs:
- **Dashboard** — Compliance score (heuristic), GST payable vs ITC, pending returns, E-Way bill stats, TDS summary
- **Returns** — Track GSTR-1, GSTR-3B, GSTR-2B, GSTR-9, GSTR-9C filing status with ARN, amounts, due dates; "Mark Filed" action
- **GST Ledger** — Electronic cash/credit/liability ledger entries by tax type (CGST/SGST/IGST/Cess)
- **ITC Tracker** — Input Tax Credit entries with supplier GSTIN, match status, per-tax-type breakdown, status workflow (pending→available→utilized/reversed)
- **E-Way Bills** — Generate E-Way bills with transport details, auto-calculate validity by distance, cancel with reason
- **TDS** — TDS deductions by section (192/194C/194J etc), deposit recording with challan number/BSR code

DB Tables: `gst_ledger_entries`, `gst_returns`, `itc_entries`, `eway_bills`, `tds_entries`
API: `GET/POST /companies/:id/gst/dashboard|ledger|returns|itc|eway-bills` and `/companies/:id/tds`
Access: super_admin, admin, ca roles by default

## Sidebar Navigation
The sidebar now has collapsible groups under HR Module:
- **Leave Management**: Leave Types, Definitions, Apply Leave, Approvals, Holiday Calendar
- **HR Operations**: Attendance, Payroll, Staff Workload
- **AI Features**: AI Recruitment, AI Attendance, AI Leave, AI Payroll, AI Productivity

## Seeded Demo Data
Run `pnpm --filter @workspace/scripts run seed` to populate:
- Demo user: `demo@kuber.in` / `demo123` — role: `super_admin`
- Two companies: Sharma Traders Pvt Ltd + Delhi Tech Solutions

## Color Theme
- Sidebar: `hsl(222 47% 11%)` — dark slate
- Primary: `hsl(221 83% 53%)` — blue
- Background: light gray/white

## Workflows
- `artifacts/api-server: API Server` — Express backend on port 8080
- `artifacts/erp-web: web` — Vite dev server (auto-assigned port)
