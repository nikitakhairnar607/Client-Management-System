const { pool } = require('../config/db');

// PRODUCTS
exports.getProducts = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.createProduct = async (req, res, next) => {
  try {
    const { name, category, description, price, status } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'name is required.' });
    const [result] = await pool.query(
      'INSERT INTO products (name, category, description, price, status) VALUES (?, ?, ?, ?, ?)',
      [name, category || null, description || null, price || 0, status || 'active']
    );
    res.status(201).json({ success: true, message: 'Product created.', productId: result.insertId });
  } catch (err) { next(err); }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const { name, category, description, price, status } = req.body;
    const [existing] = await pool.query('SELECT id FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    await pool.query('UPDATE products SET name=?, category=?, description=?, price=?, status=? WHERE id=?',
      [name, category, description, price, status, req.params.id]);
    res.json({ success: true, message: 'Product updated.' });
  } catch (err) { next(err); }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) { next(err); }
};

// SERVICES
exports.getServices = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM services ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.createService = async (req, res, next) => {
  try {
    const { name, category, description, price, status } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'name is required.' });
    const [result] = await pool.query(
      'INSERT INTO services (name, category, description, price, status) VALUES (?, ?, ?, ?, ?)',
      [name, category || null, description || null, price || 0, status || 'active']
    );
    res.status(201).json({ success: true, message: 'Service created.', serviceId: result.insertId });
  } catch (err) { next(err); }
};

exports.updateService = async (req, res, next) => {
  try {
    const { name, category, description, price, status } = req.body;
    const [existing] = await pool.query('SELECT id FROM services WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Service not found.' });
    await pool.query('UPDATE services SET name=?, category=?, description=?, price=?, status=? WHERE id=?',
      [name, category, description, price, status, req.params.id]);
    res.json({ success: true, message: 'Service updated.' });
  } catch (err) { next(err); }
};

exports.deleteService = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM services WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Service deleted.' });
  } catch (err) { next(err); }
};
