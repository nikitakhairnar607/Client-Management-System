const { pool } = require('../config/db');
const PDFDocument = require('pdfkit');

// Simple 0–100 relationship-health score computed from status, payment
// history and recency of contact. Not a stored column — always derived live.
function computeHealthScore({ status, totalPaid, totalPending, lastCommunicationDate }) {
  let score = 50;

  if (status === 'active') score += 20;
  else score -= 30;

  if (Number(totalPending) > 0) score -= 15;
  else if (Number(totalPaid) > 0) score += 15;

  if (lastCommunicationDate) {
    const daysSince = (Date.now() - new Date(lastCommunicationDate).getTime()) / 86400000;
    if (daysSince <= 30) score += 15;
    else if (daysSince > 90) score -= 10;
  } else {
    score -= 5; // never contacted — mild penalty, not harsh
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

// GET /api/clients?search=&status=&priority=&page=1&limit=10&sortBy=created_at&order=DESC
exports.getClients = async (req, res, next) => {
  try {
    const { search = '', status = '', priority = '', page = 1, limit = 10 } = req.query;
    const sortBy = ['full_name', 'company_name', 'created_at', 'status', 'priority'].includes(req.query.sortBy)
      ? req.query.sortBy
      : 'created_at';
    const order = req.query.order === 'ASC' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(c.full_name LIKE ? OR c.company_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      conditions.push('c.status = ?');
      params.push(status);
    }
    if (priority) {
      conditions.push('c.priority = ?');
      params.push(priority);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Number(page) - 1) * Number(limit);

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM clients c ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT c.*, e.id AS employee_id, u.name AS assigned_employee_name,
              COALESCE(inv.total_paid, 0) AS total_paid,
              COALESCE(inv.total_pending, 0) AS total_pending,
              comm.last_communication_date
       FROM clients c
       LEFT JOIN employees e ON c.assigned_employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       LEFT JOIN (
         SELECT client_id, SUM(paid_amount) AS total_paid, SUM(pending_amount) AS total_pending
         FROM invoices GROUP BY client_id
       ) inv ON inv.client_id = c.id
       LEFT JOIN (
         SELECT client_id, MAX(communication_date) AS last_communication_date
         FROM communications WHERE client_id IS NOT NULL GROUP BY client_id
       ) comm ON comm.client_id = c.id
       ${whereClause}
       ORDER BY c.${sortBy} ${order}
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const data = rows.map((r) => ({
      ...r,
      health_score: computeHealthScore({
        status: r.status,
        totalPaid: r.total_paid,
        totalPending: r.total_pending,
        lastCommunicationDate: r.last_communication_date,
      }),
    }));

    res.json({
      success: true,
      data,
      pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/clients/check-duplicate?email=&phone=&excludeId=
exports.checkDuplicate = async (req, res, next) => {
  try {
    const { email, phone, excludeId } = req.query;
    if (!email && !phone) return res.json({ success: true, duplicate: null });

    const conditions = [];
    const params = [];
    if (email) { conditions.push('email = ?'); params.push(email); }
    if (phone) { conditions.push('phone = ?'); params.push(phone); }
    let where = `(${conditions.join(' OR ')})`;
    if (excludeId) { where += ' AND id != ?'; params.push(excludeId); }

    const [rows] = await pool.query(
      `SELECT id, full_name, email, phone FROM clients WHERE ${where} LIMIT 1`,
      params
    );
    res.json({ success: true, duplicate: rows[0] || null });
  } catch (err) {
    next(err);
  }
};

// GET /api/clients/:id
exports.getClientById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*, u.name AS assigned_employee_name FROM clients c
       LEFT JOIN employees e ON c.assigned_employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       WHERE c.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Client not found.' });

    const [contacts] = await pool.query('SELECT * FROM contacts WHERE client_id = ?', [req.params.id]);
    const [notes] = await pool.query(
      `SELECT n.*, u.name AS author_name FROM notes n LEFT JOIN users u ON n.created_by = u.id
       WHERE n.client_id = ? ORDER BY n.created_at DESC`,
      [req.params.id]
    );
    const [documents] = await pool.query('SELECT * FROM documents WHERE client_id = ? ORDER BY created_at DESC', [req.params.id]);
    const [communications] = await pool.query('SELECT * FROM communications WHERE client_id = ? ORDER BY communication_date DESC', [req.params.id]);
    const [invoices] = await pool.query(
      'SELECT id, invoice_number, total_amount, paid_amount, pending_amount, status, issue_date FROM invoices WHERE client_id = ? ORDER BY issue_date DESC',
      [req.params.id]
    );

    const totalPaid = invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
    const totalPending = invoices.reduce((s, i) => s + Number(i.pending_amount), 0);
    const health_score = computeHealthScore({
      status: rows[0].status,
      totalPaid,
      totalPending,
      lastCommunicationDate: communications[0]?.communication_date || null,
    });

    res.json({ success: true, data: { ...rows[0], contacts, notes, documents, communications, invoices, health_score } });
  } catch (err) {
    next(err);
  }
};

// POST /api/clients  (pass body.force=true to bypass the duplicate warning)
exports.createClient = async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.full_name) return res.status(400).json({ success: false, message: 'full_name is required.' });

    const force = b.force === true || b.force === 'true';
    if (!force && (b.email || b.phone)) {
      const conditions = [];
      const params = [];
      if (b.email) { conditions.push('email = ?'); params.push(b.email); }
      if (b.phone) { conditions.push('phone = ?'); params.push(b.phone); }
      const [dupRows] = await pool.query(
        `SELECT id, full_name, email, phone FROM clients WHERE ${conditions.join(' OR ')} LIMIT 1`,
        params
      );
      if (dupRows.length > 0) {
        return res.status(409).json({
          success: false,
          duplicate: dupRows[0],
          message: `A client with this email or phone already exists: ${dupRows[0].full_name}.`,
        });
      }
    }

    const [result] = await pool.query(
      `INSERT INTO clients
        (full_name, company_name, email, phone, alternate_phone, website, industry, client_type,
         address, city, state, country, postal_code, source, assigned_employee_id, status, priority,
         date_of_birth, anniversary_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.full_name, b.company_name || null, b.email || null, b.phone || null, b.alternate_phone || null,
        b.website || null, b.industry || null, b.client_type || null, b.address || null, b.city || null,
        b.state || null, b.country || null, b.postal_code || null, b.source || null,
        b.assigned_employee_id || null, b.status || 'active', b.priority || 'medium',
        b.date_of_birth || null, b.anniversary_date || null, b.notes || null,
      ]
    );

    await pool.query(
      'INSERT INTO activity_logs (user_id, module, action, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'clients', 'Created', result.insertId, `Created client ${b.full_name}`]
    );

    res.status(201).json({ success: true, message: 'Client created successfully.', clientId: result.insertId });
  } catch (err) {
    next(err);
  }
};

// PUT /api/clients/:id
exports.updateClient = async (req, res, next) => {
  try {
    const b = req.body;
    const [existing] = await pool.query('SELECT id FROM clients WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Client not found.' });

    await pool.query(
      `UPDATE clients SET full_name=?, company_name=?, email=?, phone=?, alternate_phone=?, website=?,
       industry=?, client_type=?, address=?, city=?, state=?, country=?, postal_code=?, source=?,
       assigned_employee_id=?, status=?, priority=?, date_of_birth=?, anniversary_date=?, notes=? WHERE id=?`,
      [
        b.full_name, b.company_name || null, b.email || null, b.phone || null, b.alternate_phone || null,
        b.website || null, b.industry || null, b.client_type || null, b.address || null, b.city || null,
        b.state || null, b.country || null, b.postal_code || null, b.source || null,
        b.assigned_employee_id || null, b.status, b.priority, b.date_of_birth || null,
        b.anniversary_date || null, b.notes || null, req.params.id,
      ]
    );

    await pool.query(
      'INSERT INTO activity_logs (user_id, module, action, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'clients', 'Updated', req.params.id, `Updated client #${req.params.id}`]
    );

    res.json({ success: true, message: 'Client updated successfully.' });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/clients/:id
exports.deleteClient = async (req, res, next) => {
  try {
    const [existing] = await pool.query('SELECT id FROM clients WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Client not found.' });

    await pool.query('DELETE FROM clients WHERE id = ?', [req.params.id]);
    await pool.query(
      'INSERT INTO activity_logs (user_id, module, action, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'clients', 'Deleted', req.params.id, `Deleted client #${req.params.id}`]
    );

    res.json({ success: true, message: 'Client deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/clients/bulk-delete  { ids: [1,2,3] }
exports.bulkDeleteClients = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'ids array is required.' });
    }
    await pool.query(`DELETE FROM clients WHERE id IN (${ids.map(() => '?').join(',')})`, ids);
    await pool.query(
      'INSERT INTO activity_logs (user_id, module, action, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'clients', 'Deleted', null, `Bulk deleted ${ids.length} client(s): #${ids.join(', #')}`]
    );
    res.json({ success: true, message: `${ids.length} client(s) deleted.` });
  } catch (err) {
    next(err);
  }
};

// POST /api/clients/:id/notes  — supports @Name mentions, which notify that employee's user.
exports.addClientNote = async (req, res, next) => {
  try {
    const { note } = req.body;
    if (!note) return res.status(400).json({ success: false, message: 'note is required.' });
    const [result] = await pool.query(
      'INSERT INTO notes (client_id, note, created_by) VALUES (?, ?, ?)',
      [req.params.id, note, req.user.id]
    );

    // Parse @Mentions and notify matching users (case-insensitive match on name).
    // Captures up to 3 consecutive capitalized words after the @ (how real names are
    // written: "@Priya Mehta please..."), then matches the longest prefix of that
    // capture against a known user's full name — so trailing capitalized words that
    // aren't part of the name (e.g. a sentence starting right after) don't block a match.
    const mentionMatches = [...note.matchAll(/@([A-Z][a-zA-Z]*(?:\s+[A-Z][a-zA-Z]*){0,2})/g)].map((m) => m[1].trim());
    if (mentionMatches.length > 0) {
      const [users] = await pool.query('SELECT id, name FROM users');
      const [clientRows] = await pool.query('SELECT full_name FROM clients WHERE id = ?', [req.params.id]);
      const clientName = clientRows[0]?.full_name || 'a client';
      const notified = new Set();
      for (const mention of mentionMatches) {
        const words = mention.split(/\s+/);
        let match = null;
        // Try the full captured phrase first, then progressively shorter prefixes,
        // so "@Priya Mehta Please" still resolves to the user named "Priya Mehta".
        for (let len = words.length; len >= 1 && !match; len--) {
          const candidate = words.slice(0, len).join(' ').toLowerCase();
          match = users.find((u) => u.name.toLowerCase() === candidate);
        }
        if (match && !notified.has(match.id) && match.id !== req.user.id) {
          notified.add(match.id);
          await pool.query(
            'INSERT INTO notifications (user_id, title, message, type, is_read) VALUES (?, ?, ?, ?, 0)',
            [match.id, 'You were mentioned', `${req.user.email} mentioned you in a note on ${clientName}.`, 'mention']
          );
        }
      }
    }

    res.status(201).json({ success: true, message: 'Note added.', noteId: result.insertId });
  } catch (err) {
    next(err);
  }
};

// GET /api/clients/:id/pdf — a clean one-page client profile summary
exports.downloadClientPdf = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*, u.name AS assigned_employee_name FROM clients c
       LEFT JOIN employees e ON c.assigned_employee_id = e.id
       LEFT JOIN users u ON e.user_id = u.id
       WHERE c.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Client not found.' });
    const client = rows[0];

    const [invoiceTotals] = await pool.query(
      'SELECT COALESCE(SUM(paid_amount),0) AS paid, COALESCE(SUM(pending_amount),0) AS pending FROM invoices WHERE client_id = ?',
      [req.params.id]
    );
    const [notes] = await pool.query('SELECT note, created_at FROM notes WHERE client_id = ? ORDER BY created_at DESC LIMIT 5', [req.params.id]);
    const [settingsRows] = await pool.query("SELECT setting_value FROM settings WHERE setting_key = 'company_name'");
    const companyName = settingsRows[0]?.setting_value || 'Nexus CRM';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${client.full_name.replace(/\s+/g, '_')}_profile.pdf"`);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    doc.pipe(res);

    doc.fontSize(18).fillColor('#4f46e5').text(companyName);
    doc.fontSize(10).fillColor('#94a3b8').text('Client Profile Summary');
    doc.moveDown(1.2);

    doc.fontSize(20).fillColor('#111827').text(client.full_name);
    if (client.company_name) doc.fontSize(12).fillColor('#64748b').text(client.company_name);
    doc.moveDown(0.8);

    const field = (label, value) => {
      doc.fontSize(10).fillColor('#94a3b8').text(label, { continued: true });
      doc.fillColor('#111827').text(`  ${value || '—'}`);
    };
    field('Email:', client.email);
    field('Phone:', client.phone);
    field('Industry:', client.industry);
    field('Status:', client.status);
    field('Priority:', client.priority);
    field('Location:', [client.city, client.state, client.country].filter(Boolean).join(', '));
    field('Assigned To:', client.assigned_employee_name);
    field('Client Since:', new Date(client.created_at).toLocaleDateString());
    doc.moveDown(1);

    doc.fontSize(12).fillColor('#111827').text('Financial Summary');
    doc.moveDown(0.3);
    // PDFKit's built-in Helvetica font has no glyph for ₹, so the PDF uses "Rs."
    field('Total Paid:', `Rs. ${Number(invoiceTotals[0].paid).toLocaleString('en-IN')}`);
    field('Pending Balance:', `Rs. ${Number(invoiceTotals[0].pending).toLocaleString('en-IN')}`);
    doc.moveDown(1);

    if (notes.length > 0) {
      doc.fontSize(12).fillColor('#111827').text('Recent Notes');
      doc.moveDown(0.3);
      notes.forEach((n) => {
        doc.fontSize(9.5).fillColor('#374151').text(`• ${n.note}`, { width: 495 });
        doc.fontSize(8).fillColor('#94a3b8').text(new Date(n.created_at).toLocaleDateString());
        doc.moveDown(0.3);
      });
    }

    if (client.notes) {
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor('#111827').text('General Notes');
      doc.fontSize(9.5).fillColor('#374151').text(client.notes, { width: 495 });
    }

    doc.fontSize(8).fillColor('#94a3b8').text('Generated by Nexus CRM', 50, 780, { align: 'center', width: 495 });
    doc.end();
  } catch (err) {
    next(err);
  }
};
