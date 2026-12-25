const { pool } = require('../config/db');

// Finds tasks past due_date that aren't Completed/Overdue yet, flips them to
// Overdue, and pushes an in-app notification to the assigned employee's user.
async function flagOverdueTasks() {
  const [tasks] = await pool.query(
    `SELECT t.id, t.title, t.due_date, u.id AS user_id
     FROM tasks t
     LEFT JOIN employees e ON t.assigned_employee_id = e.id
     LEFT JOIN users u ON e.user_id = u.id
     WHERE t.due_date < CURDATE() AND t.status NOT IN ('Completed', 'Overdue')`
  );

  for (const task of tasks) {
    await pool.query("UPDATE tasks SET status = 'Overdue' WHERE id = ?", [task.id]);
    if (task.user_id) {
      await pool.query(
        'INSERT INTO notifications (user_id, title, message, type, is_read) VALUES (?, ?, ?, ?, 0)',
        [task.user_id, 'Task Overdue', `"${task.title}" was due on ${new Date(task.due_date).toLocaleDateString()} and is now overdue.`, 'task_overdue']
      );
    }
  }
  return tasks.length;
}

// Finds invoices past due_date with a pending balance that aren't already
// marked Overdue/Paid/Cancelled, flips them to Overdue, and notifies Admins/Managers.
async function flagOverdueInvoices() {
  const [invoices] = await pool.query(
    `SELECT id, invoice_number, pending_amount, due_date FROM invoices
     WHERE due_date < CURDATE() AND pending_amount > 0 AND status NOT IN ('Overdue', 'Paid', 'Cancelled')`
  );

  if (invoices.length === 0) return 0;

  const [admins] = await pool.query(
    `SELECT u.id FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name IN ('Admin', 'Manager') AND u.status = 'active'`
  );

  for (const inv of invoices) {
    await pool.query("UPDATE invoices SET status = 'Overdue' WHERE id = ?", [inv.id]);
    for (const admin of admins) {
      await pool.query(
        'INSERT INTO notifications (user_id, title, message, type, is_read) VALUES (?, ?, ?, ?, 0)',
        [admin.id, 'Invoice Overdue', `${inv.invoice_number} has a pending balance and is now overdue.`, 'invoice_overdue']
      );
    }
  }
  return invoices.length;
}

// Notifies all active Admins/Managers about clients whose birthday or
// anniversary is today. Dedupes by checking whether a matching notification
// was already created today, so this is safe to run on every scheduler tick.
async function flagBirthdaysAndAnniversaries() {
  const [clients] = await pool.query(
    `SELECT id, full_name, date_of_birth, anniversary_date FROM clients
     WHERE (date_of_birth IS NOT NULL AND MONTH(date_of_birth) = MONTH(CURDATE()) AND DAY(date_of_birth) = DAY(CURDATE()))
        OR (anniversary_date IS NOT NULL AND MONTH(anniversary_date) = MONTH(CURDATE()) AND DAY(anniversary_date) = DAY(CURDATE()))`
  );
  if (clients.length === 0) return 0;

  const [recipients] = await pool.query(
    `SELECT u.id FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name IN ('Admin', 'Manager') AND u.status = 'active'`
  );

  let count = 0;
  for (const client of clients) {
    const isBirthday = client.date_of_birth &&
      new Date(client.date_of_birth).getMonth() === new Date().getMonth() &&
      new Date(client.date_of_birth).getDate() === new Date().getDate();
    const title = isBirthday ? 'Client Birthday Today' : 'Client Anniversary Today';
    const message = `It's ${client.full_name}'s ${isBirthday ? 'birthday' : 'anniversary'} today — consider reaching out!`;

    for (const recipient of recipients) {
      const [existing] = await pool.query(
        `SELECT id FROM notifications WHERE user_id = ? AND title = ? AND message = ? AND DATE(created_at) = CURDATE()`,
        [recipient.id, title, message]
      );
      if (existing.length === 0) {
        await pool.query(
          'INSERT INTO notifications (user_id, title, message, type, is_read) VALUES (?, ?, ?, ?, 0)',
          [recipient.id, title, message, isBirthday ? 'birthday' : 'anniversary']
        );
        count++;
      }
    }
  }
  return count;
}

async function runOverdueCheck() {
  try {
    const taskCount = await flagOverdueTasks();
    const invoiceCount = await flagOverdueInvoices();
    const celebrationCount = await flagBirthdaysAndAnniversaries();
    if (taskCount || invoiceCount || celebrationCount) {
      console.log(`⏰ Scheduled check: ${taskCount} task(s), ${invoiceCount} invoice(s) overdue, ${celebrationCount} birthday/anniversary alert(s).`);
    }
  } catch (err) {
    console.error('Scheduled check failed:', err.message);
  }
}

// Runs once on startup, then on an interval (default every 30 minutes).
function startOverdueScheduler(intervalMinutes = 30) {
  runOverdueCheck();
  setInterval(runOverdueCheck, intervalMinutes * 60 * 1000);
}

module.exports = { startOverdueScheduler, runOverdueCheck };
