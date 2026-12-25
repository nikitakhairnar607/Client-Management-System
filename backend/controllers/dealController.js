const { pool } = require('../config/db');

exports.getDeals = async (req, res, next) => {
  try {
    const { stage = '', search = '' } = req.query;
    const conditions = [];
    const params = [];
    if (stage) {
      conditions.push('d.stage = ?');
      params.push(stage);
    }
    if (search) {
      conditions.push('d.title LIKE ?');
      params.push(`%${search}%`);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT d.*, c.full_name AS client_name, l.lead_name, u.name AS assigned_employee_name
       FROM deals d
       LEFT JOIN clients c ON d.client_id = c.id
       LEFT JOIN leads l ON d.lead_id = l.id
       LEFT JOIN employees e ON d.assigned_employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       ${whereClause} ORDER BY d.created_at DESC`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getDealById = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM deals WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Deal not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.createDeal = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.title) return res.status(400).json({ success: false, message: 'title is required.' });
    const [result] = await pool.query(
      `INSERT INTO deals (title, client_id, lead_id, stage, value, probability, expected_close_date, assigned_employee_id, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.title, b.client_id || null, b.lead_id || null, b.stage || 'New Opportunity', b.value || 0,
       b.probability || 0, b.expected_close_date || null, b.assigned_employee_id || null, b.notes || null]
    );
    res.status(201).json({ success: true, message: 'Deal created successfully.', dealId: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.updateDeal = async (req, res, next) => {
  try {
    const b = req.body;
    const [existing] = await pool.query('SELECT id FROM deals WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Deal not found.' });
    await pool.query(
      `UPDATE deals SET title=?, client_id=?, lead_id=?, stage=?, value=?, probability=?,
       expected_close_date=?, assigned_employee_id=?, notes=? WHERE id=?`,
      [b.title, b.client_id || null, b.lead_id || null, b.stage, b.value || 0, b.probability || 0,
       b.expected_close_date || null, b.assigned_employee_id || null, b.notes || null, req.params.id]
    );
    res.json({ success: true, message: 'Deal updated successfully.' });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/deals/:id/stage  -> used by the kanban board drag-and-drop
exports.updateDealStage = async (req, res, next) => {
  try {
    const { stage } = req.body;
    const validStages = ['New Opportunity', 'Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost'];
    if (!validStages.includes(stage)) {
      return res.status(400).json({ success: false, message: 'Invalid stage value.' });
    }
    const [existing] = await pool.query('SELECT id FROM deals WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Deal not found.' });
    await pool.query('UPDATE deals SET stage = ? WHERE id = ?', [stage, req.params.id]);
    res.json({ success: true, message: 'Deal stage updated.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteDeal = async (req, res, next) => {
  try {
    const [existing] = await pool.query('SELECT id FROM deals WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Deal not found.' });
    await pool.query('DELETE FROM deals WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Deal deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
