const { pool } = require('../config/db');

exports.getTasks = async (req, res, next) => {
  try {
    const { status = '', priority = '', search = '' } = req.query;
    const conditions = [];
    const params = [];
    if (status) { conditions.push('t.status = ?'); params.push(status); }
    if (priority) { conditions.push('t.priority = ?'); params.push(priority); }
    if (search) { conditions.push('t.title LIKE ?'); params.push(`%${search}%`); }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT t.*, u.name AS assigned_employee_name, c.full_name AS client_name
       FROM tasks t
       LEFT JOIN employees e ON t.assigned_employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       LEFT JOIN clients c ON t.client_id = c.id
       ${whereClause} ORDER BY t.due_date ASC`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createTask = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.title) return res.status(400).json({ success: false, message: 'title is required.' });
    const [result] = await pool.query(
      `INSERT INTO tasks (title, description, assigned_employee_id, client_id, lead_id, deal_id, priority, due_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.title, b.description || null, b.assigned_employee_id || null, b.client_id || null,
       b.lead_id || null, b.deal_id || null, b.priority || 'medium', b.due_date || null, b.status || 'Pending']
    );
    res.status(201).json({ success: true, message: 'Task created successfully.', taskId: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const b = req.body;
    const [existing] = await pool.query('SELECT id FROM tasks WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Task not found.' });
    await pool.query(
      `UPDATE tasks SET title=?, description=?, assigned_employee_id=?, client_id=?, lead_id=?, deal_id=?,
       priority=?, due_date=?, status=? WHERE id=?`,
      [b.title, b.description || null, b.assigned_employee_id || null, b.client_id || null,
       b.lead_id || null, b.deal_id || null, b.priority, b.due_date || null, b.status, req.params.id]
    );
    res.json({ success: true, message: 'Task updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const [existing] = await pool.query('SELECT id FROM tasks WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Task not found.' });
    await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Task deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
