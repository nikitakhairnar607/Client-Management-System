// Usage: npm run db:setup  (reads backend/.env). Creates DB + tables + demo data.
require('dotenv').config({ path: require('path').join(__dirname, '..', 'backend', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  try {
    await conn.query('DROP DATABASE IF EXISTS client_management_system');
    await conn.query(fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8'));
    await conn.query(fs.readFileSync(path.join(__dirname, 'sample_data.sql'), 'utf8'));
    console.log('Database created and demo data loaded.');
  } catch (e) {
    console.error('Setup failed:', e.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();
