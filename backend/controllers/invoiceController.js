const { pool } = require('../config/db');
const PDFDocument = require('pdfkit');

async function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const [rows] = await pool.query(
    'SELECT invoice_number FROM invoices WHERE invoice_number LIKE ? ORDER BY id DESC LIMIT 1',
    [`INV-${year}-%`]
  );
  let nextSeq = 1;
  if (rows.length > 0) {
    const lastSeq = parseInt(rows[0].invoice_number.split('-')[2], 10);
    nextSeq = lastSeq + 1;
  }
  return `INV-${year}-${String(nextSeq).padStart(4, '0')}`;
}

exports.getInvoices = async (req, res, next) => {
  try {
    const { status = '', search = '' } = req.query;
    const conditions = [];
    const params = [];
    if (status) { conditions.push('i.status = ?'); params.push(status); }
    if (search) { conditions.push('(i.invoice_number LIKE ? OR c.full_name LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT i.*, c.full_name AS client_name, c.company_name FROM invoices i
       JOIN clients c ON i.client_id = c.id
       ${whereClause} ORDER BY i.created_at DESC`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getInvoiceById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT i.*, c.full_name AS client_name, c.company_name, c.email, c.address, c.city, c.state
       FROM invoices i JOIN clients c ON i.client_id = c.id WHERE i.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Invoice not found.' });
    const [items] = await pool.query('SELECT * FROM invoice_items WHERE invoice_id = ?', [req.params.id]);
    const [payments] = await pool.query('SELECT * FROM payments WHERE invoice_id = ? ORDER BY payment_date DESC', [req.params.id]);
    res.json({ success: true, data: { ...rows[0], items, payments } });
  } catch (err) {
    next(err);
  }
};

// POST /api/invoices  { client_id, issue_date, due_date, tax_percent, discount_percent, items: [{item_name, quantity, unit_price, product_id, service_id}] }
exports.createInvoice = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const b = req.body;
    if (!b.client_id || !Array.isArray(b.items) || b.items.length === 0) {
      conn.release();
      return res.status(400).json({ success: false, message: 'client_id and at least one item are required.' });
    }

    const subtotal = b.items.reduce((sum, it) => sum + Number(it.quantity) * Number(it.unit_price), 0);
    const taxPercent = Number(b.tax_percent) || 0;
    const discountPercent = Number(b.discount_percent) || 0;
    const afterDiscount = subtotal - (subtotal * discountPercent) / 100;
    const totalAmount = afterDiscount + (afterDiscount * taxPercent) / 100;
    const invoiceNumber = await generateInvoiceNumber();

    await conn.beginTransaction();

    const [invResult] = await conn.query(
      `INSERT INTO invoices (invoice_number, client_id, issue_date, due_date, subtotal, tax_percent,
       discount_percent, total_amount, paid_amount, pending_amount, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      [invoiceNumber, b.client_id, b.issue_date || new Date().toISOString().slice(0, 10), b.due_date || null,
       subtotal, taxPercent, discountPercent, totalAmount, totalAmount, b.status || 'Draft', b.notes || null]
    );

    for (const item of b.items) {
      await conn.query(
        `INSERT INTO invoice_items (invoice_id, product_id, service_id, item_name, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [invResult.insertId, item.product_id || null, item.service_id || null, item.item_name,
         item.quantity, item.unit_price, item.quantity * item.unit_price]
      );
    }

    await conn.commit();
    conn.release();

    res.status(201).json({ success: true, message: 'Invoice created successfully.', invoiceId: invResult.insertId, invoiceNumber });
  } catch (err) {
    await conn.rollback();
    conn.release();
    next(err);
  }
};

exports.updateInvoiceStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const [existing] = await pool.query('SELECT id FROM invoices WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Invoice not found.' });
    await pool.query('UPDATE invoices SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: 'Invoice status updated.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteInvoice = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT status FROM invoices WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Invoice not found.' });
    if (rows[0].status !== 'Draft') {
      return res.status(400).json({ success: false, message: 'Only draft invoices can be deleted.' });
    }
    await pool.query('DELETE FROM invoices WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Invoice deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/invoices/:id/payments  { amount, payment_method, payment_date, notes }
exports.recordPayment = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { amount, payment_method, payment_date, notes } = req.body;
    const [rows] = await conn.query('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      conn.release();
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }
    const invoice = rows[0];
    const newPaid = Number(invoice.paid_amount) + Number(amount);
    const newPending = Math.max(Number(invoice.total_amount) - newPaid, 0);
    const newStatus = newPending === 0 ? 'Paid' : 'Partially Paid';

    await conn.beginTransaction();
    await conn.query(
      'INSERT INTO payments (invoice_id, amount, payment_method, payment_date, notes) VALUES (?, ?, ?, ?, ?)',
      [req.params.id, amount, payment_method || 'Cash', payment_date || new Date().toISOString().slice(0, 10), notes || null]
    );
    await conn.query('UPDATE invoices SET paid_amount=?, pending_amount=?, status=? WHERE id=?', [
      newPaid, newPending, newStatus, req.params.id,
    ]);
    await conn.commit();
    conn.release();

    res.status(201).json({ success: true, message: 'Payment recorded successfully.', newStatus, pendingAmount: newPending });
  } catch (err) {
    await conn.rollback();
    conn.release();
    next(err);
  }
};

// GET /api/invoices/:id/pdf  -> streams a generated PDF of the invoice
exports.downloadInvoicePdf = async (req, res, next) => {
  try {
    const [invRows] = await pool.query(
      `SELECT i.*, c.full_name AS client_name, c.company_name, c.email, c.phone,
              c.address, c.city, c.state, c.country, c.postal_code
       FROM invoices i JOIN clients c ON i.client_id = c.id WHERE i.id = ?`,
      [req.params.id]
    );
    if (invRows.length === 0) return res.status(404).json({ success: false, message: 'Invoice not found.' });
    const invoice = invRows[0];

    const [items] = await pool.query('SELECT * FROM invoice_items WHERE invoice_id = ?', [req.params.id]);

    const [settingsRows] = await pool.query(
      "SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('company_name','currency_symbol','company_address')"
    );
    const settings = {};
    settingsRows.forEach((r) => { settings[r.setting_key] = r.setting_value; });
    const companyName = settings.company_name || 'Nexus CRM';
    // PDFKit's built-in Helvetica font has no glyph for ₹ (or most non-ASCII symbols),
    // so the PDF always uses the plain-ASCII "Rs." label regardless of the configured symbol.
    const symbol = 'Rs. ';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoice_number}.pdf"`);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    doc.pipe(res);

    // Header
    doc.fontSize(20).fillColor('#4f46e5').text(companyName, { continued: false });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#64748b').text(settings.company_address || '');
    doc.moveDown(1);

    doc.fontSize(16).fillColor('#111827').text(`INVOICE ${invoice.invoice_number}`, { align: 'right' });
    doc.fontSize(10).fillColor('#64748b').text(`Issue Date: ${new Date(invoice.issue_date).toLocaleDateString()}`, { align: 'right' });
    if (invoice.due_date) doc.text(`Due Date: ${new Date(invoice.due_date).toLocaleDateString()}`, { align: 'right' });
    doc.text(`Status: ${invoice.status}`, { align: 'right' });
    doc.moveDown(1);

    // Bill to
    doc.fontSize(11).fillColor('#111827').text('Bill To:', 50);
    doc.fontSize(10).fillColor('#374151');
    doc.text(invoice.client_name);
    if (invoice.company_name) doc.text(invoice.company_name);
    if (invoice.address) doc.text(invoice.address);
    doc.text([invoice.city, invoice.state, invoice.postal_code].filter(Boolean).join(', '));
    if (invoice.email) doc.text(invoice.email);
    doc.moveDown(1.5);

    // Table header
    const tableTop = doc.y;
    doc.fontSize(10).fillColor('#ffffff');
    doc.rect(50, tableTop, 495, 22).fill('#4f46e5');
    doc.fillColor('#ffffff').text('Item', 58, tableTop + 6, { width: 220 });
    doc.text('Qty', 290, tableTop + 6, { width: 60, align: 'right' });
    doc.text('Unit Price', 350, tableTop + 6, { width: 90, align: 'right' });
    doc.text('Total', 450, tableTop + 6, { width: 85, align: 'right' });

    let y = tableTop + 22;
    doc.fillColor('#111827');
    items.forEach((it, idx) => {
      const rowH = 20;
      if (idx % 2 === 1) { doc.rect(50, y, 495, rowH).fill('#f8fafc'); doc.fillColor('#111827'); }
      doc.fontSize(9.5).text(it.item_name, 58, y + 5, { width: 220 });
      doc.text(String(it.quantity), 290, y + 5, { width: 60, align: 'right' });
      doc.text(`${symbol}${Number(it.unit_price).toLocaleString('en-IN')}`, 350, y + 5, { width: 90, align: 'right' });
      doc.text(`${symbol}${Number(it.line_total).toLocaleString('en-IN')}`, 450, y + 5, { width: 85, align: 'right' });
      y += rowH;
    });

    y += 10;
    doc.moveTo(350, y).lineTo(545, y).strokeColor('#e2e8f0').stroke();
    y += 8;

    const summaryLine = (label, value, bold) => {
      doc.fontSize(bold ? 11 : 10).fillColor(bold ? '#111827' : '#64748b');
      doc.text(label, 350, y, { width: 100 });
      doc.text(value, 450, y, { width: 85, align: 'right' });
      y += bold ? 20 : 16;
    };
    summaryLine('Subtotal', `${symbol}${Number(invoice.subtotal).toLocaleString('en-IN')}`);
    summaryLine(`Tax (${invoice.tax_percent}%)`, `${symbol}${(Number(invoice.total_amount) - Number(invoice.subtotal) + (Number(invoice.subtotal) * Number(invoice.discount_percent)) / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`);
    if (Number(invoice.discount_percent) > 0) summaryLine(`Discount (${invoice.discount_percent}%)`, `-${symbol}${((Number(invoice.subtotal) * Number(invoice.discount_percent)) / 100).toLocaleString('en-IN')}`);
    summaryLine('Total', `${symbol}${Number(invoice.total_amount).toLocaleString('en-IN')}`, true);
    summaryLine('Paid', `${symbol}${Number(invoice.paid_amount).toLocaleString('en-IN')}`);
    summaryLine('Balance Due', `${symbol}${Number(invoice.pending_amount).toLocaleString('en-IN')}`, true);

    if (invoice.notes) {
      doc.moveDown(2);
      doc.fontSize(10).fillColor('#64748b').text('Notes:', 50, y + 20);
      doc.fontSize(9.5).fillColor('#374151').text(invoice.notes, 50, y + 35, { width: 495 });
    }

    doc.fontSize(8).fillColor('#94a3b8').text('Generated by Nexus CRM', 50, 780, { align: 'center', width: 495 });

    doc.end();
  } catch (err) {
    next(err);
  }
};
