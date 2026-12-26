
const { pool } = require('../config/db');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [[{ totalClients }]] = await pool.query(
      'SELECT COUNT(*) AS totalClients FROM clients'
    );

    const [[{ activeClients }]] = await pool.query(
      "SELECT COUNT(*) AS activeClients FROM clients WHERE status='active'"
    );

    const [[{ newClientsThisMonth }]] = await pool.query(
      "SELECT COUNT(*) AS newClientsThisMonth FROM clients WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())"
    );

    const [[{ totalLeads }]] = await pool.query(
      'SELECT COUNT(*) AS totalLeads FROM leads'
    );

    const [[{ pendingFollowups }]] = await pool.query(
      "SELECT COUNT(*) AS pendingFollowups FROM leads WHERE follow_up_date >= CURDATE() AND status NOT IN ('Converted','Lost')"
    );

    const [[{ totalDeals }]] = await pool.query(
      'SELECT COUNT(*) AS totalDeals FROM deals'
    );

    const [[{ wonDeals }]] = await pool.query(
      "SELECT COUNT(*) AS wonDeals FROM deals WHERE stage='Won'"
    );

    const [[{ lostDeals }]] = await pool.query(
      "SELECT COUNT(*) AS lostDeals FROM deals WHERE stage='Lost'"
    );

    const [[{ totalRevenue }]] = await pool.query(
      'SELECT COALESCE(SUM(paid_amount),0) AS totalRevenue FROM invoices'
    );

    const [[{ pendingPayments }]] = await pool.query(
      'SELECT COALESCE(SUM(pending_amount),0) AS pendingPayments FROM invoices'
    );

    // Monthly revenue - last 6 months (TiDB compatible)
    const [monthlyRevenue] = await pool.query(`
      SELECT
        DATE_FORMAT(MIN(issue_date), '%b %Y') AS month,
        SUM(paid_amount) AS revenue
      FROM invoices
      WHERE issue_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY YEAR(issue_date), MONTH(issue_date)
      ORDER BY YEAR(issue_date), MONTH(issue_date) ASC
    `);

    // Client growth - last 6 months (TiDB compatible)
    const [clientGrowth] = await pool.query(`
      SELECT
        DATE_FORMAT(MIN(created_at), '%b %Y') AS month,
        COUNT(*) AS clients
      FROM clients
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY YEAR(created_at), MONTH(created_at)
      ORDER BY YEAR(created_at), MONTH(created_at) ASC
    `);

    // Lead status breakdown
    const [leadConversion] = await pool.query(`
      SELECT status, COUNT(*) AS count
      FROM leads
      GROUP BY status
    `);

    // Deal stage breakdown
    const [dealStatus] = await pool.query(`
      SELECT stage, COUNT(*) AS count,
             COALESCE(SUM(value),0) AS value
      FROM deals
      GROUP BY stage
    `);

    // Sales performance by employee
    const [salesPerformance] = await pool.query(`
      SELECT
        u.name AS employee,
        COALESCE(SUM(d.value),0) AS total_value,
        COUNT(d.id) AS deal_count
      FROM deals d
      JOIN employees e ON d.assigned_employee_id = e.id
      JOIN users u ON e.user_id = u.id
      WHERE d.stage = 'Won'
      GROUP BY u.name
    `);

    // Sales forecast - weighted pipeline value
    const [forecastPipeline] = await pool.query(`
      SELECT
        DATE_FORMAT(MIN(expected_close_date), '%b %Y') AS month,
        COALESCE(SUM(value * probability / 100), 0) AS forecast
      FROM deals
      WHERE stage NOT IN ('Won', 'Lost')
        AND expected_close_date IS NOT NULL
        AND expected_close_date >= CURDATE()
        AND expected_close_date <= DATE_ADD(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY YEAR(expected_close_date), MONTH(expected_close_date)
      ORDER BY YEAR(expected_close_date), MONTH(expected_close_date) ASC
    `);

    // Actual won sales by month
    const [forecastActual] = await pool.query(`
      SELECT
        DATE_FORMAT(MIN(expected_close_date), '%b %Y') AS month,
        COALESCE(SUM(value), 0) AS actual
      FROM deals
      WHERE stage = 'Won'
        AND expected_close_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY YEAR(expected_close_date), MONTH(expected_close_date)
      ORDER BY YEAR(expected_close_date), MONTH(expected_close_date) ASC
    `);

    const salesForecast = [
      ...forecastActual.map((r) => ({
        month: r.month,
        actual: Number(r.actual),
        forecast: 0
      })),
      ...forecastPipeline.map((r) => ({
        month: r.month,
        actual: 0,
        forecast: Number(r.forecast)
      }))
    ];

    // Recent records
    const [recentClients] = await pool.query(`
      SELECT id, full_name, company_name, status, created_at
      FROM clients
      ORDER BY created_at DESC
      LIMIT 5
    `);

    const [recentDeals] = await pool.query(`
      SELECT id, title, stage, value
      FROM deals
      ORDER BY created_at DESC
      LIMIT 5
    `);

    const [recentActivities] = await pool.query(`
      SELECT al.*, u.name AS user_name
      FROM activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT 10
    `);

    const [upcomingMeetings] = await pool.query(`
      SELECT *
      FROM meetings
      WHERE meeting_date >= NOW()
        AND status = 'Scheduled'
      ORDER BY meeting_date ASC
      LIMIT 5
    `);

    const [todaysTasks] = await pool.query(`
      SELECT *
      FROM tasks
      WHERE due_date = CURDATE()
        AND status != 'Completed'
      ORDER BY priority DESC
    `);

    res.json({
      success: true,
      kpis: {
        totalClients,
        activeClients,
        newClientsThisMonth,
        totalLeads,
        pendingFollowups,
        totalDeals,
        wonDeals,
        lostDeals,
        totalRevenue,
        pendingPayments
      },
      charts: {
        monthlyRevenue,
        clientGrowth,
        leadConversion,
        dealStatus,
        salesPerformance,
        salesForecast
      },
      recent: {
        recentClients,
        recentDeals,
        recentActivities,
        upcomingMeetings,
        todaysTasks
      }
    });

  } catch (err) {
    next(err);
  }
};
