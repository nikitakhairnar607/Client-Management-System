// Usage: npm run db:migrate  (reads backend/.env). Applies migration_v3.sql
// to an EXISTING database without dropping any data — use this instead of
// db:setup when upgrading an install that already has real records in it.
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
    await conn.query(fs.readFileSync(path.join(__dirname, 'migration_v3.sql'), 'utf8'));
    console.log('Migration applied: 2FA + client birthday/anniversary columns added.');
  } catch (e) {
    console.error('Migration failed:', e.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();
