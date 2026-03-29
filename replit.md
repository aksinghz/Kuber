# KUBER - Multi-Company AI-Driven Business Operating System

## Overview
KUBER is a comprehensive Enterprise Resource Planning (ERP) and business operating system designed for Indian Small and Medium-sized Enterprises (SMEs). It offers multi-company management, GST-compliant invoicing, Customer Relationship Management (CRM), inventory control, Human Resources (HR) functionalities (including Leave Management, Payroll, and Attendance), Accounts & Finance, and integrated AI-powered features. The project aims to provide a robust, all-in-one solution to streamline business operations for Indian SMEs.

## User Preferences
I prefer detailed explanations of complex AI-driven insights and financial reports. I want iterative development with clear communication before significant changes are implemented. I prioritize a modular approach to new features, ensuring they integrate seamlessly without disrupting existing functionalities. Do not make changes to the folder `lib/api-spec`.

## System Architecture

### Core Architecture
KUBER employs a monorepo structure using `pnpm workspaces`. The system is divided into:
-   **Frontend**: A React 18 application built with Vite, utilizing TailwindCSS, `shadcn/ui` for UI components, TanStack Query for data fetching, Wouter for routing, and Recharts for data visualization.
-   **Backend**: An Express.js REST API server leveraging Drizzle ORM for database interactions with PostgreSQL.
-   **API Specification**: OpenAPI is the single source of truth for all API contracts, with auto-generated TanStack Query hooks for the frontend.

### UI/UX Decisions
The application uses a distinct color theme:
-   **Sidebar**: Dark slate (`hsl(222 47% 11%)`)
-   **Primary Accent**: Blue (`hsl(221 83% 53%)`)
-   **Background**: Light gray/white

The user interface includes common components like `BranchFilter` and `BranchSelect` for multi-branch support.

### Technical Implementations & Features
-   **Authentication**: Cookie-based session management (`kuber_uid`).
-   **Multi-Company Support**: Users can belong to multiple companies, with an active company managed via `localStorage`. All company-scoped API routes are prefixed with `/api/companies/:companyId/`.
-   **Role-Based Access Control (RBAC)**: Supports roles such as `super_admin`, `admin`, `project_manager`, `account_manager`, `contact_manager`, `product_manager`, `inventory_manager`, `purchase_manager`, `ca`, and `hr_manager`. Permissions are managed using `artifacts/erp-web/src/lib/permissions.ts`.
-   **Database Schema**: A comprehensive PostgreSQL schema defines tables for users, companies, branches, warehouses, contacts (CRM), products, inventory logs, sales, purchases, expenses, employees, and leads. Extensive modules are implemented for Leave Management, HR Extensions (attendance, payroll, workload), Accounts & Finance (income, bank accounts, chart of accounts), and Project Management (teams, projects, tasks, custom fields).
-   **GST Compliance Module**: Features a dedicated section for GST compliance, including a dashboard, returns tracking (GSTR-1, GSTR-3B, etc.), GST Ledger, ITC Tracker, E-Way Bill generation, and TDS management.
-   **AI Features**: Integrated AI capabilities for HR functions including recruitment (resume screening, JD matching), attendance analysis (late patterns, absenteeism prediction), leave management (conflict detection, auto planner), payroll (tax prediction, error detection), and productivity insights.
-   **API Monitor Dashboard**: Real-time API health monitoring at `/admin/api-monitor`. Shows request volume by module/action, hourly traffic charts, active users, and a recent-requests log from the activity_logs table. Auto-refreshes every 30 seconds. Backend: `GET /api/admin/api-metrics`.
-   **Database Backup System**: Database stats and backup management at `/admin/db-backup`. Shows table-level row counts and sizes from `pg_stat_user_tables`. "Create Backup" generates a manifest and allows JSON export. Backend: `GET /api/admin/db-stats`, `POST /api/admin/backup`.
-   **Project Management**: Includes features for team management, project creation with multiple views (List, Kanban Board, Custom Fields), task assignment, and custom field definitions for projects. All project routes enforce strict tenant isolation: company-scoped ownership checks for every resource (teams, projects, tasks, custom fields, members); userId inputs validated against `user_companies` before insert. Note: join tables (team_members, project_members, task_assignees, task_custom_field_values) intentionally omit redundant `company_id` column — ownership is enforced via parent-resource lookup (e.g., team → companyId) in every mutation path.

### System Design Choices
-   **Monorepo**: Facilitates code sharing and consistency across frontend, backend, and shared libraries.
-   **API-First Approach**: OpenAPI specification ensures strict contracts between frontend and backend.
-   **Modular Design**: Each major business function (CRM, Inventory, HR, Finance, AI, Projects, GST) is implemented as a distinct module with its own API routes and frontend pages.
-   **Data Seeding**: A script `pnpm --filter @workspace/scripts run seed` and an API endpoint `/api/companies/:id/seed-demo-data` are available for populating demo data.

## External Dependencies
-   **Database**: PostgreSQL
-   **AI Integration**: OpenAI (GPT-4o) via Replit AI Integrations proxy.
-   **Frontend Libraries**: React, Vite, TailwindCSS, shadcn/ui, TanStack Query, Wouter, Recharts.
-   **Backend Libraries**: Express.js, Drizzle ORM, Orval (for OpenAPI client generation).