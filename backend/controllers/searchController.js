const { pool } = require('../config/db');

// GET /api/search?q=...  — used by the navbar search bar and the Ctrl+K command palette.
exports.globalSearch = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 2) return res.json({ success: true, data: { clients: [], leads: [], invoices: [], deals: [] } });

    const like = `%${q}%`;

    const [clients] = await pool.query(
      `SELECT id, full_name, company_name, email FROM clients
       WHERE full_name LIKE ? OR company_name LIKE ? OR email LIKE ? OR phone LIKE ?
       LIMIT 5`,
      [like, like, like, like]
    );
    const [leads] = await pool.query(
      `SELECT id, lead_name, company, status FROM leads
       WHERE lead_name LIKE ? OR company LIKE ? OR email LIKE ?
       LIMIT 5`,
      [like, like, like]
    );
    const [invoices] = await pool.query(
      `SELECT i.id, i.invoice_number, i.total_amount, i.status, c.full_name AS client_name
       FROM invoices i JOIN clients c ON i.client_id = c.id
       WHERE i.invoice_number LIKE ? OR c.full_name LIKE ?
       LIMIT 5`,
      [like, like]
    );
    const [deals] = await pool.query(
      `SELECT id, title, stage, value FROM deals WHERE title LIKE ? LIMIT 5`,
      [like]
    );

    res.json({ success: true, data: { clients, leads, invoices, deals } });
  } catch (err) {
    next(err);
  }
};
