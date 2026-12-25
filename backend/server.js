require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const { testConnection } = require('./config/db');
const { startOverdueScheduler } = require('./utils/overdueScheduler');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const clientRoutes = require('./routes/clientRoutes');
const leadRoutes = require('./routes/leadRoutes');
const dealRoutes = require('./routes/dealRoutes');
const taskRoutes = require('./routes/taskRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const catalogRoutes = require('./routes/catalogRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const miscRoutes = require('./routes/miscRoutes');
const searchRoutes = require('./routes/searchRoutes');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'CRM API is running.', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/deals', dealRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/search', searchRoutes);
app.use('/api', miscRoutes); // meetings, communications, contacts, documents, notifications, settings, activity-logs, reports

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5050;

app.listen(PORT, () => {
  console.log(`🚀 CRM backend running at http://localhost:${PORT}`);
  console.log(`📡 API base: http://localhost:${PORT}/api`);
  testConnection();
  startOverdueScheduler(30); // checks for overdue tasks/invoices every 30 minutes
});
