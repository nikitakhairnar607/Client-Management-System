# Project Status (honest)

## Verified by actually running (backend, against MariaDB 10.11 – MySQL-compatible)
Schema + demo data load, login (bcrypt + JWT), dashboard KPIs, client CRUD, lead→client conversion,
invoice creation + auto-numbering + **PDF generation** (visually checked), kanban stage update,
**overdue task/invoice auto-flagging + notifications** (confirmed on server startup), **employee
activate/deactivate toggle**, **document upload**, `npm run db:setup`. Frontend production build compiles.
**Not verified:** the full UI in a live browser session, role-based access checks end-to-end, on real
XAMPP/Windows.

## Fully implemented (backend + UI)
Auth/login/logout/change password, protected routes, dark mode, Dashboard (KPIs + 4 charts),
Clients (CRUD, search, filter, pagination, detail with notes), Leads (CRUD, convert), Deals
(drag-and-drop kanban), Tasks, Invoices (line items, tax/discount, payments, **PDF download & print**),
Employees (CRUD + **active/inactive toggle**), Products & Services, Support Tickets (**with comments
thread UI**), Settings, notifications bell, **Meetings (list + calendar view, schedule, cancel)**,
**Documents (upload/download/delete with file-type validation)**, **Communication Log (call/email/
WhatsApp, filter by client)**, **Reports (7 report types, date range, CSV export, Excel export, print)**,
**overdue task & invoice auto-alerts (background job every 30 min + on startup)**.

## Backend only (API works, no dedicated UI beyond what's listed above)
Contacts (API only — client detail page shows them read-only), activity-log viewer (API only).

## Not implemented
Lead pipeline (separate funnel) view, meeting participant multi-select UI, PDF report export (CSV/Excel
only), company logo upload, permission-table enforcement (roles enforced only on register/employee/
status routes), edit forms for invoices (create-only) and deals (stage drag only, no field edit), input
validation beyond required fields, automated tests, the ₹ symbol in generated PDFs (Helvetica has no
glyph for it, so PDFs print "Rs." instead — the web UI still shows ₹ everywhere).

## Known issues
- Communications log doesn't record which employee logged it (JWT lacks an employee id).
- Overdue scheduler runs every 30 minutes, not instantly — a task won't flip to "Overdue" the exact
  second it passes its due date.
- Reports endpoint filters by `created_at` only (not a smarter date field per table).
