const { pool } = require('../config/db');
const path = require('path');
const fs = require('fs');

/* ---------------- MEETINGS ---------------- */
exports.getMeetings = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, c.full_name AS client_name, l.lead_name FROM meetings m
       LEFT JOIN clients c ON m.client_id = c.id
       LEFT JOIN leads l ON m.lead_id = l.id
       ORDER BY m.meeting_date ASC`
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.createMeeting = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.title || !b.meeting_date) return res.status(400).json({ success: false, message: 'title and meeting_date are required.' });
    const [result] = await pool.query(
      `INSERT INTO meetings (title, client_id, lead_id, meeting_date, location, meeting_type, agenda, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.title, b.client_id || null, b.lead_id || null, b.meeting_date, b.location || null,
       b.meeting_type || null, b.agenda || null, b.notes || null, b.status || 'Scheduled']
    );
    res.status(201).json({ success: true, message: 'Meeting scheduled.', meetingId: result.insertId });
  } catch (err) { next(err); }
};

exports.updateMeeting = async (req, res, next) => {
  try {
    const b = req.body;
    await pool.query(
      `UPDATE meetings SET title=?, client_id=?, lead_id=?, meeting_date=?, location=?, meeting_type=?,
       agenda=?, notes=?, status=? WHERE id=?`,
      [b.title, b.client_id || null, b.lead_id || null, b.meeting_date, b.location || null,
       b.meeting_type || null, b.agenda || null, b.notes || null, b.status, req.params.id]
    );
    res.json({ success: true, message: 'Meeting updated.' });
  } catch (err) { next(err); }
};

exports.cancelMeeting = async (req, res, next) => {
  try {
    await pool.query("UPDATE meetings SET status='Cancelled' WHERE id=?", [req.params.id]);
    res.json({ success: true, message: 'Meeting cancelled.' });
  } catch (err) { next(err); }
};

/* ---------------- COMMUNICATIONS ---------------- */
exports.getCommunications = async (req, res, next) => {
  try {
    const { client_id, lead_id } = req.query;
    const conditions = [];
    const params = [];
    if (client_id) { conditions.push('cm.client_id = ?'); params.push(client_id); }
    if (lead_id) { conditions.push('cm.lead_id = ?'); params.push(lead_id); }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT cm.*, u.name AS employee_name FROM communications cm
       LEFT JOIN employees e ON cm.employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       ${whereClause} ORDER BY cm.communication_date DESC`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.createCommunication = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.type) return res.status(400).json({ success: false, message: 'type is required.' });
    const [result] = await pool.query(
      `INSERT INTO communications (client_id, lead_id, employee_id, type, notes, communication_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [b.client_id || null, b.lead_id || null, req.user.employee_id || null, b.type, b.notes || null,
       b.communication_date || new Date()]
    );
    res.status(201).json({ success: true, message: 'Communication logged.', communicationId: result.insertId });
  } catch (err) { next(err); }
};

/* ---------------- CONTACTS ---------------- */
exports.getContacts = async (req, res, next) => {
  try {
    const { client_id } = req.query;
    const params = [];
    let where = '';
    if (client_id) { where = 'WHERE client_id = ?'; params.push(client_id); }
    const [rows] = await pool.query(`SELECT * FROM contacts ${where} ORDER BY created_at DESC`, params);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.createContact = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.client_id || !b.name) return res.status(400).json({ success: false, message: 'client_id and name are required.' });
    const [result] = await pool.query(
      `INSERT INTO contacts (client_id, name, designation, department, email, phone, is_primary)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [b.client_id, b.name, b.designation || null, b.department || null, b.email || null, b.phone || null, b.is_primary ? 1 : 0]
    );
    res.status(201).json({ success: true, message: 'Contact added.', contactId: result.insertId });
  } catch (err) { next(err); }
};

exports.deleteContact = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM contacts WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Contact deleted.' });
  } catch (err) { next(err); }
};

/* ---------------- DOCUMENTS ---------------- */
exports.uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const { client_id, lead_id, deal_id, category } = req.body;
    const [result] = await pool.query(
      `INSERT INTO documents (client_id, lead_id, deal_id, file_name, file_path, file_type, category, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [client_id || null, lead_id || null, deal_id || null, req.file.originalname,
       `/uploads/${req.file.filename}`, path.extname(req.file.originalname), category || null, req.user.id]
    );
    res.status(201).json({ success: true, message: 'Document uploaded.', documentId: result.insertId, filePath: `/uploads/${req.file.filename}` });
  } catch (err) { next(err); }
};

exports.getDocuments = async (req, res, next) => {
  try {
    const { client_id, lead_id, deal_id } = req.query;
    const conditions = [];
    const params = [];
    if (client_id) { conditions.push('client_id = ?'); params.push(client_id); }
    if (lead_id) { conditions.push('lead_id = ?'); params.push(lead_id); }
    if (deal_id) { conditions.push('deal_id = ?'); params.push(deal_id); }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(`SELECT * FROM documents ${whereClause} ORDER BY created_at DESC`, params);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM documents WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Document not found.' });
    const filePath = path.join(__dirname, '..', rows[0].file_path.replace('/uploads/', 'uploads/'));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await pool.query('DELETE FROM documents WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Document deleted.' });
  } catch (err) { next(err); }
};

/* ---------------- NOTIFICATIONS ---------------- */
exports.getNotifications = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) { next(err); }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) { next(err); }
};

/* ---------------- SETTINGS ---------------- */
exports.getSettings = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT setting_key, setting_value FROM settings');
    const settings = {};
    rows.forEach((r) => { settings[r.setting_key] = r.setting_value; });
    res.json({ success: true, data: settings });
  } catch (err) { next(err); }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const updates = req.body; // { key: value, ... }
    for (const [key, value] of Object.entries(updates)) {
      await pool.query(
        'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
        [key, value, value]
      );
    }
    res.json({ success: true, message: 'Settings updated.' });
  } catch (err) { next(err); }
};

// GET /api/settings/public — no auth required; the Login page needs the
// company name/logo before anyone has a token.
exports.getPublicSettings = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('company_name','company_logo')"
    );
    const settings = {};
    rows.forEach((r) => { settings[r.setting_key] = r.setting_value; });
    res.json({ success: true, data: settings });
  } catch (err) { next(err); }
};

// POST /api/settings/logo  (multipart, field "logo") — stores the file and saves its path as a setting.
exports.uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const logoPath = `/uploads/${req.file.filename}`;
    await pool.query(
      "INSERT INTO settings (setting_key, setting_value) VALUES ('company_logo', ?) ON DUPLICATE KEY UPDATE setting_value = ?",
      [logoPath, logoPath]
    );
    res.json({ success: true, message: 'Logo uploaded.', logoPath });
  } catch (err) { next(err); }
};

// GET /api/settings/backup — streams a mysqldump of the whole database as a .sql download.
exports.downloadBackup = async (req, res, next) => {
  const { exec } = require('child_process');
  const dumpBin = process.env.MYSQLDUMP_PATH || 'mysqldump';
  const dbName = process.env.DB_NAME || 'client_management_system';
  const host = process.env.DB_HOST || 'localhost';
  const port = process.env.DB_PORT || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';

  const passFlag = password ? `-p${password}` : '';
  const cmd = `"${dumpBin}" -h ${host} -P ${port} -u ${user} ${passFlag} ${dbName}`;

  exec(cmd, { maxBuffer: 1024 * 1024 * 50 }, (error, stdout) => {
    if (error) {
      return res.status(500).json({
        success: false,
        message: `Backup failed: ${error.message}. Make sure mysqldump is installed and on your PATH, or set MYSQLDUMP_PATH in backend/.env (e.g. C:\\xampp\\mysql\\bin\\mysqldump.exe).`,
      });
    }
    const filename = `${dbName}_backup_${new Date().toISOString().slice(0, 10)}.sql`;
    res.setHeader('Content-Type', 'application/sql');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(stdout);
  });
};

/* ---------------- ACTIVITY LOGS ---------------- */
exports.getActivityLogs = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT al.*, u.name AS user_name FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id ORDER BY al.created_at DESC LIMIT 200`
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

/* ---------------- REPORTS ---------------- */
exports.getReport = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { from, to } = req.query;
    const dateFilter = from && to ? 'WHERE created_at BETWEEN ? AND ?' : '';
    const params = from && to ? [from, to] : [];

    const tableMap = {
      clients: 'clients', leads: 'leads', deals: 'deals', invoices: 'invoices',
      payments: 'payments', tasks: 'tasks', tickets: 'support_tickets',
    };
    const table = tableMap[type];
    if (!table) return res.status(400).json({ success: false, message: 'Invalid report type.' });

    const [rows] = await pool.query(`SELECT * FROM ${table} ${dateFilter} ORDER BY created_at DESC`, params);
    res.json({ success: true, type, count: rows.length, data: rows });
  } catch (err) { next(err); }
};
