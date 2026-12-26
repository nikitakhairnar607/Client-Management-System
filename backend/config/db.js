
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const isTiDB = process.env.DB_HOST &&
  !['localhost', '127.0.0.1'].includes(process.env.DB_HOST);

const sslConfig = isTiDB
  ? {
      ca: fs.readFileSync(path.join(__dirname, '..', 'ca.pem')),
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true
    }
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'client_management_system',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
  ...(sslConfig ? { ssl: sslConfig } : {})
});

async function testConnection() {
  let conn;

  try {
    conn = await pool.getConnection();

    const [rows] = await conn.query(
      'SELECT VERSION() AS version, DATABASE() AS db'
    );

    console.log('MySQL/TiDB connected successfully.');
    console.log('Database:', rows[0].db);
    console.log('Server version:', rows[0].version);

    return true;
  } catch (err) {
    console.error('Database connection failed:', err.message);
    return false;
  } finally {
    if (conn) conn.release();
  }
}

module.exports = { pool, testConnection };
