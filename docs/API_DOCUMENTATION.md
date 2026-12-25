# API Documentation
Base URL: `http://localhost:5050/api` · Auth: `Authorization: Bearer <JWT>` on everything except login/health.
Responses: `{ success, message?, data? }`. Lists on clients/leads support `search, status, priority, page, limit`.

| Area | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/login`, `POST /auth/register` (Admin), `GET /auth/me`, `PUT /auth/change-password` |
| Dashboard | `GET /dashboard` (KPIs, chart data, recent items) |
| Clients | `GET/POST /clients`, `GET/PUT/DELETE /clients/:id`, `POST /clients/:id/notes` |
| Leads | `GET/POST /leads`, `GET/PUT/DELETE /leads/:id`, `POST /leads/:id/convert` |
| Deals | `GET/POST /deals`, `GET/PUT/DELETE /deals/:id`, `PATCH /deals/:id/stage` |
| Tasks | `GET/POST /tasks`, `PUT/DELETE /tasks/:id` |
| Employees | `GET/POST /employees`, `PUT /employees/:id` (Admin/Manager), `DELETE /employees/:id` (Admin) |
| Invoices | `GET/POST /invoices`, `GET/DELETE /invoices/:id` (draft only), `PATCH /invoices/:id/status`, `POST /invoices/:id/payments` |
| Catalog | `GET/POST /catalog/products`, `PUT/DELETE /catalog/products/:id`, same for `/catalog/services` |
| Tickets | `GET/POST /tickets`, `GET/PUT/DELETE /tickets/:id`, `POST /tickets/:id/comments` |
| Meetings | `GET/POST /meetings`, `PUT /meetings/:id`, `PATCH /meetings/:id/cancel` |
| Communications | `GET/POST /communications` |
| Contacts | `GET/POST /contacts`, `DELETE /contacts/:id` |
| Documents | `GET /documents`, `POST /documents` (multipart `file`, PDF/DOCX/XLSX/JPG/PNG ≤10MB), `DELETE /documents/:id` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Settings | `GET/PUT /settings` |
| Activity | `GET /activity-logs` |
| Reports | `GET /reports/:type?from=&to=` (clients, leads, deals, invoices, payments, tasks, tickets) |

Invoice create body: `{ client_id, issue_date, due_date, tax_percent, discount_percent, items:[{item_name, quantity, unit_price}] }`.

## New in this version
- `GET /invoices/:id/pdf` — downloads a generated PDF of the invoice (streams `application/pdf`).
- `PATCH /employees/:id/status` — body `{ status: 'active' | 'inactive' }`, quick toggle (Admin/Manager only).
- Overdue auto-alerts: a background job (runs on server start, then every 30 minutes) flags tasks
  past `due_date` as `Overdue` and invoices past `due_date` with a pending balance as `Overdue`,
  creating rows in `notifications` for the assigned employee (tasks) or all Admins/Managers (invoices).
  No new endpoint — it's internal; see `backend/utils/overdueScheduler.js`.
