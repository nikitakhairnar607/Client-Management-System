const { pool } = require('../config/db');
const { sendMail } = require('../utils/mailer');

// Simple 0–100 lead score so Sales can tell at a glance which leads are worth
// chasing first. Deterministic and rule-based (no ML needed for this scale):
// pipeline stage carries the most weight, then deal size, source quality and priority.
function computeLeadScore(lead) {
  const statusScore = {
    New: 10, Contacted: 25, Qualified: 40, 'Proposal Sent': 55,
    Negotiation: 70, Converted: 100, Lost: 0,
  }[lead.status] ?? 10;

  const valueScore = Math.min(20, Math.floor(Number(lead.estimated_value || 0) / 10000) * 2);

  const sourceScore = {
    Referral: 10, Website: 7, 'Trade Show': 5, 'Cold Call': 3, 'Social Media': 4,
  }[lead.source] ?? 3;

  const priorityScore = { high: 10, medium: 5, low: 0 }[lead.priority] ?? 5;

  return Math.max(0, Math.min(100, statusScore + valueScore + sourceScore + priorityScore));
}

exports.getLeads = async (req, res, next) => {
  try {
    const { search = '', status = '', priority = '', page = 1, limit = 10 } = req.query;
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(l.lead_name LIKE ? OR l.company LIKE ? OR l.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      conditions.push('l.status = ?');
      params.push(status);
    }
    if (priority) {
      conditions.push('l.priority = ?');
      params.push(priority);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Number(page) - 1) * Number(limit);

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM leads l ${whereClause}`, params);
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT l.*, u.name AS assigned_employee_name FROM leads l
       LEFT JOIN employees e ON l.assigned_employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       ${whereClause} ORDER BY l.created_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const data = rows.map((r) => ({ ...r, lead_score: computeLeadScore(r) }));

    res.json({ success: true, data, pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

exports.getLeadById = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM leads WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Lead not found.' });
    res.json({ success: true, data: { ...rows[0], lead_score: computeLeadScore(rows[0]) } });
  } catch (err) {
    next(err);
  }
};

async function notifyNewLead(lead, assignedEmployeeId) {
  let recipients = [];
  if (assignedEmployeeId) {
    const [rows] = await pool.query(
      `SELECT u.email, u.name FROM employees e JOIN users u ON e.user_id = u.id WHERE e.id = ?`,
      [assignedEmployeeId]
    );
    recipients = rows;
  } else {
    const [rows] = await pool.query(
      `SELECT u.email, u.name FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name IN ('Admin', 'Manager') AND u.status = 'active'`
    );
    recipients = rows;
  }

  for (const r of recipients) {
    await sendMail({
      to: r.email,
      subject: `New lead: ${lead.lead_name}`,
      text: `A new lead "${lead.lead_name}" (${lead.company || 'no company'}) was just added, estimated value Rs. ${lead.estimated_value || 0}.`,
      html: `<p>A new lead <b>${lead.lead_name}</b> (${lead.company || 'no company'}) was just added.</p><p>Estimated value: Rs. ${lead.estimated_value || 0}</p>`,
    });
  }
}

exports.createLead = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.lead_name) return res.status(400).json({ success: false, message: 'lead_name is required.' });
    const [result] = await pool.query(
      `INSERT INTO leads (lead_name, company, email, phone, source, status, priority, assigned_employee_id, estimated_value, follow_up_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.lead_name, b.company || null, b.email || null, b.phone || null, b.source || null,
       b.status || 'New', b.priority || 'medium', b.assigned_employee_id || null,
       b.estimated_value || 0, b.follow_up_date || null, b.notes || null]
    );

    // Fire-and-forget: a slow/missing SMTP server should never block the API response.
    notifyNewLead(b, b.assigned_employee_id).catch((err) =>
      console.error('New-lead email notification failed:', err.message)
    );

    res.status(201).json({ success: true, message: 'Lead created successfully.', leadId: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.updateLead = async (req, res, next) => {
  try {
    const b = req.body;
    const [existing] = await pool.query('SELECT id FROM leads WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Lead not found.' });

    await pool.query(
      `UPDATE leads SET lead_name=?, company=?, email=?, phone=?, source=?, status=?, priority=?,
       assigned_employee_id=?, estimated_value=?, follow_up_date=?, notes=? WHERE id=?`,
      [b.lead_name, b.company || null, b.email || null, b.phone || null, b.source || null,
       b.status, b.priority, b.assigned_employee_id || null, b.estimated_value || 0,
       b.follow_up_date || null, b.notes || null, req.params.id]
    );
    res.json({ success: true, message: 'Lead updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteLead = async (req, res, next) => {
  try {
    const [existing] = await pool.query('SELECT id FROM leads WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Lead not found.' });
    await pool.query('DELETE FROM leads WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Lead deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/leads/:id/convert  -> creates a client from the lead
exports.convertLead = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query('SELECT * FROM leads WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      conn.release();
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }
    const lead = rows[0];
    if (lead.status === 'Converted') {
      conn.release();
      return res.status(400).json({ success: false, message: 'Lead has already been converted.' });
    }

    await conn.beginTransaction();

    const [clientResult] = await conn.query(
      `INSERT INTO clients (full_name, company_name, email, phone, source, assigned_employee_id, status, priority, notes)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
      [lead.lead_name, lead.company, lead.email, lead.phone, lead.source, lead.assigned_employee_id, lead.priority, lead.notes]
    );

    await conn.query('UPDATE leads SET status = ?, converted_client_id = ? WHERE id = ?', [
      'Converted', clientResult.insertId, req.params.id,
    ]);

    await conn.commit();
    conn.release();

    res.json({ success: true, message: 'Lead converted to client successfully.', clientId: clientResult.insertId });
  } catch (err) {
    await conn.rollback();
    conn.release();
    next(err);
  }
};
