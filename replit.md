# Kuber - Multi-Company AI-Driven Business Operating System

## Overview
Kuber is a comprehensive ERP/business OS for Indian SMEs, built as a React/Vite web application with an Express API server and PostgreSQL database. It supports multi-company management, GST-compliant invoicing, CRM, inventory, HR, and more.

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

## Database Schema
All tables are in `lib/db/src/schema/index.ts`:
- `users` — User accounts
- `companies` — Multi-company support
- `userCompanies` — User-to-company membership (many-to-many)
- `contacts` — CRM contacts (customers, suppliers, leads, vendors)
- `products` — Product master (inventory items + services)
- `inventoryLogs` — Stock movement history
- `sales` + `saleItems` — Invoices with line items
- `purchases` + `purchaseItems` — Purchase orders with line items
- `expenses` — Operational expense records
- `employees` — HR staff directory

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
- `login.tsx` — Login form
- `dashboard.tsx` — KPI cards + bar chart + recent sales
- `contacts.tsx` — CRM contacts table + create/delete
- `products.tsx` — Full product module with tabs: Products (All/Single/Variant/Combo/Service), Brand List, Category List (with sub-categories), Model List. Fields: SKU, Unit, Brand, Category/Sub-Cat, Model, Alert Qty, Image URL, Purchase/Selling/Min Selling Price, GST/Tax, Description
- `inventory.tsx` — Full 8-tab inventory module: Stock List (with info dialog), Product Movement log, Stock Adjustments (add/subtract/set), Opening Stock (multi-row entry), Receive PO (goods receipt), Product Costing & Margin Analysis, Stock Transfers, Product Serials (add/bulk-import/status tracking)
- `sales.tsx` — Invoice list + create invoice with line items
- `purchases.tsx` — Purchase order list (view only)
- `expenses.tsx` — Expense records + create/delete
- `employees.tsx` — HR staff cards + onboard/remove
- `company-setup.tsx` — Full company profile: Business Info, Tax & Legal (GSTIN/PAN/CIN/MSME), Address, Bank Details, Invoice Settings
- `users.tsx` — User Management (Super Admin only): create managers, assign roles, activate/deactivate, see module permissions per role

## API Routes (all under `/api`)
- `/auth/login`, `/auth/me`, `/auth/logout`
- `/companies`, `/companies/:id/switch`
- `/companies/:id/contacts`
- `/companies/:id/products`
- `/companies/:id/inventory` — stock list
- `/companies/:id/inventory/adjust` — manual adjustment
- `/companies/:id/inventory/opening-stock` — opening stock entry
- `/companies/:id/inventory/receive-po` — goods receipt
- `/companies/:id/inventory/transfer` — stock transfer
- `/companies/:id/inventory/costing` — product costing analysis
- `/companies/:id/stock-movements` — full movement log (filterable)
- `/companies/:id/product-serials` — serial/IMEI tracking (CRUD + bulk import)
- `/companies/:id/sales`
- `/companies/:id/purchases`
- `/companies/:id/expenses`
- `/companies/:id/employees`
- `/companies/:id/dashboard`

## Role-Based Access Control (RBAC)
Roles: `super_admin`, `admin`, `project_manager`, `account_manager`, `contact_manager`, `product_manager`, `inventory_manager`, `purchase_manager`, `ca`, `hr_manager`
- Permissions utility: `artifacts/erp-web/src/lib/permissions.ts`
- `canAccess(role, module, moduleAccess?)` — checks per-user moduleAccess first, falls back to role defaults
- Sidebar items filtered by user role + `moduleAccess` — only shows what the user is allowed
- **Per-user module access**: `moduleAccess` JSON column on users table — stores explicit list of allowed modules for each user
- When creating/editing a user, a checkbox grid lets Super Admin pick exactly which modules to grant (pre-fills from role defaults, fully customizable)
- "User Management" nav item only visible to `super_admin`; route is guarded by `SuperAdminGuard` in App.tsx
- User creation/management API requires `super_admin` cookie; returns 403 otherwise
- DB columns added to users table: `isActive` (boolean), `profileImage` (text), `moduleAccess` (JSON array)

## Seeded Demo Data
Run `pnpm --filter @workspace/scripts run seed` to populate:
- Demo user: `demo@kuber.in` / `demo123` — role: `super_admin`
- Two companies: Sharma Traders Pvt Ltd + Delhi Tech Solutions
- 5 contacts, 6 products, 3 employees, 3 sales, 4 expenses

## Custom Fetch
`lib/api-client-react/src/custom-fetch.ts` — all API calls include `credentials: "include"` for cookie-based auth.

## Color Theme
- Sidebar: `hsl(222 47% 11%)` — dark slate
- Primary: `hsl(221 83% 53%)` — blue
- Background: light gray/white

## Workflows
- `artifacts/api-server: API Server` — Express backend on port 8080
- `artifacts/erp-web: web` — Vite dev server (auto-assigned port)
