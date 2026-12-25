# Nexus CRM – Client Management System

React (Vite, Tailwind) + Express + MySQL CRM that runs fully on localhost (Windows 10/11).

## ✨ What's new in this version
- **UI/UX:** animated dashboard counters, global search bar (navbar), command palette (press `Ctrl+K` anywhere), colored client/user avatars, drag-and-drop document upload, breadcrumbs on every page.
- **Business value:** lead scoring (0–100, auto-calculated), sales forecast chart on the dashboard, client health score, duplicate-client detection on create, bulk select/delete/export on the Clients page.
- **Engagement:** email notifications for new leads and OTP codes (Nodemailer — logs to the backend console if SMTP isn't configured, so it works with zero setup), WhatsApp click-to-chat button next to any client phone number, birthday/anniversary reminders (checked every 30 minutes), `@Name` mentions in client notes that notify that teammate.
- **Professional:** Activity Log page (full audit trail UI), two-factor email-OTP login (toggle per-account in Settings), one-click database backup download, Hindi/English language toggle (navbar).
- **Polish:** installable PWA (works offline for the app shell), print-friendly client profile view + PDF export, company logo upload (shown on the login page).

Run `npm run db:migrate` instead of `npm run db:setup` if you're upgrading an existing install and want to keep your data — it only adds the new columns (2FA flag, client birthday/anniversary) without dropping anything.

## Requirements
- Node.js 18+ (https://nodejs.org)
- XAMPP (MySQL running) – https://www.apachefriends.org
- VS Code (optional)

## Setup (5 steps)
1. **Start MySQL**: open XAMPP Control Panel → click *Start* next to MySQL.
2. **Open the project** in VS Code (`File → Open Folder`), then open the terminal (`Ctrl+``).
3. **Configure env**: copy `backend/.env.example` to `backend/.env` (default values match XAMPP: user `root`, empty password). Change `JWT_SECRET` to any long random text.
4. **Install everything**: `npm run install:all`
5. **Create the database + demo data**: `npm run db:setup`
   (Alternative: in phpMyAdmin → Import → `database/database.sql`, then `database/sample_data.sql`.)

## Run
- Both together: `npm run dev`
- Or separately: `npm run start:backend` and `npm run start:frontend`

Frontend: http://localhost:5173  ·  Backend: http://localhost:5050  ·  API: http://localhost:5050/api

## Demo logins
| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | Admin@123 |
| Manager | manager@demo.com | Manager@123 |
| Sales Executive | sales@demo.com | Sales@123 |

## Troubleshooting
- **"Access denied for user root"** → set `DB_PASSWORD` in `backend/.env` to your MySQL root password.
- **"connect ECONNREFUSED 3306"** → MySQL isn't running in XAMPP.
- **Port 5050/5173 in use** → change `PORT` in `backend/.env` (and the proxy target in `frontend/vite.config.js`).
- **Blank dashboard / 401** → log out and log in again; confirm the backend terminal shows "MySQL database connected".
- **`db:setup` drops and recreates the database** – don't run it on data you want to keep. Use `db:migrate` instead when upgrading.
- **Not receiving the 2FA email / OTP code** → by default SMTP isn't configured, so the code is printed in the **backend terminal** instead (look for "DEV EMAIL"). Set `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` in `backend/.env` to send real emails.
- **"Download Backup" fails in Settings** → the backend calls `mysqldump`; on Windows/XAMPP set `MYSQLDUMP_PATH` in `backend/.env` to the full path, e.g. `C:/xampp/mysql/bin/mysqldump.exe`.

## What is implemented vs. not
See `docs/PROJECT_DOCUMENTATION.md` (honest status per module) and `docs/API_DOCUMENTATION.md`.
