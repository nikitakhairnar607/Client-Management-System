const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

exports.getEmployees = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.id, e.designation, e.department, e.joining_date, e.status,
              u.id AS user_id, u.name, u.email, u.phone, r.name AS role_name
       FROM employees e
       JOIN users u ON e.user_id = u.id
       JOIN roles r ON u.role_id = r.id
       ORDER BY e.created_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createEmployee = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { name, email, password, role_id, phone, designation, department, joining_date } = req.body;
    if (!name || !email || !password || !role_id) {
      conn.release();
      return res.status(400).json({ success: false, message: 'name, email, password, role_id are required.' });
    }

    await conn.beginTransaction();
    const hashed = await bcrypt.hash(password, 10);
    const [userResult] = await conn.query(
      'INSERT INTO users (name, email, password, role_id, phone) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashed, role_id, phone || null]
    );
    const [empResult] = await conn.query(
      'INSERT INTO employees (user_id, designation, department, joining_date) VALUES (?, ?, ?, ?)',
      [userResult.insertId, designation || null, department || null, joining_date || null]
    );
    await conn.commit();
    conn.release();

    res.status(201).json({ success: true, message: 'Employee created successfully.', employeeId: empResult.insertId });
  } catch (err) {
    await conn.rollback();
    conn.release();
    next(err);
  }
};

exports.updateEmployee = async (req, res, next) => {
  try {
    const { designation, department, status, name, phone } = req.body;
    const [rows] = await pool.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Employee not found.' });

    await pool.query('UPDATE employees SET designation=?, department=?, status=? WHERE id=?', [
      designation, department, status, req.params.id,
    ]);
    await pool.query('UPDATE users SET name=?, phone=?, status=? WHERE id=?', [
      name, phone, status, rows[0].user_id,
    ]);

    res.json({ success: true, message: 'Employee updated successfully.' });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/employees/:id/status  { status: 'active' | 'inactive' }  — quick activate/deactivate toggle
exports.toggleEmployeeStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({ success: false, message: "status must be 'active' or 'inactive'." });
    }
    const [rows] = await pool.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Employee not found.' });

    await pool.query('UPDATE employees SET status = ? WHERE id = ?', [status, req.params.id]);
    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, rows[0].user_id]);

    res.json({ success: true, message: `Employee ${status === 'active' ? 'activated' : 'deactivated'} successfully.` });
  } catch (err) {
    next(err);
  }
};

exports.deleteEmployee = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Employee not found.' });
    await pool.query('DELETE FROM users WHERE id = ?', [rows[0].user_id]); // cascades to employees
    res.json({ success: true, message: 'Employee deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
