const { pool } = require('../config/db');

exports.getTickets = async (req, res, next) => {
  try {
    const { status = '', priority = '', search = '' } = req.query;
    const conditions = [];
    const params = [];
    if (status) { conditions.push('t.status = ?'); params.push(status); }
    if (priority) { conditions.push('t.priority = ?'); params.push(priority); }
    if (search) { conditions.push('t.subject LIKE ?'); params.push(`%${search}%`); }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT t.*, c.full_name AS client_name, u.name AS assigned_employee_name
       FROM support_tickets t
       LEFT JOIN clients c ON t.client_id = c.id
       LEFT JOIN employees e ON t.assigned_employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       ${whereClause} ORDER BY t.created_at DESC`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.getTicketById = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM support_tickets WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    const [comments] = await pool.query(
      `SELECT tc.*, u.name AS user_name FROM ticket_comments tc LEFT JOIN users u ON tc.user_id = u.id
       WHERE ticket_id = ? ORDER BY tc.created_at ASC`, [req.params.id]
    );
    res.json({ success: true, data: { ...rows[0], comments } });
  } catch (err) { next(err); }
};

exports.createTicket = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.subject) return res.status(400).json({ success: false, message: 'subject is required.' });
    const [result] = await pool.query(
      `INSERT INTO support_tickets (client_id, subject, description, category, priority, status, assigned_employee_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [b.client_id || null, b.subject, b.description || null, b.category || null,
       b.priority || 'medium', b.status || 'Open', b.assigned_employee_id || null]
    );
    res.status(201).json({ success: true, message: 'Ticket created.', ticketId: result.insertId });
  } catch (err) { next(err); }
};

exports.updateTicket = async (req, res, next) => {
  try {
    const b = req.body;
    const [existing] = await pool.query('SELECT id FROM support_tickets WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    await pool.query(
      `UPDATE support_tickets SET subject=?, description=?, category=?, priority=?, status=?,
       assigned_employee_id=?, resolution_notes=? WHERE id=?`,
      [b.subject, b.description || null, b.category || null, b.priority, b.status,
       b.assigned_employee_id || null, b.resolution_notes || null, req.params.id]
    );
    res.json({ success: true, message: 'Ticket updated.' });
  } catch (err) { next(err); }
};

exports.addComment = async (req, res, next) => {
  try {
    const { comment } = req.body;
    if (!comment) return res.status(400).json({ success: false, message: 'comment is required.' });
    const [result] = await pool.query(
      'INSERT INTO ticket_comments (ticket_id, user_id, comment) VALUES (?, ?, ?)',
      [req.params.id, req.user.id, comment]
    );
    res.status(201).json({ success: true, message: 'Comment added.', commentId: result.insertId });
  } catch (err) { next(err); }
};

exports.deleteTicket = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM support_tickets WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Ticket deleted.' });
  } catch (err) { next(err); }
};
