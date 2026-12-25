const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { sendMail } = require('../utils/mailer');
const { createCode, verifyCode } = require('../utils/otpStore');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role_id: user.role_id, role_name: user.role_name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const [rows] = await pool.query(
      `SELECT u.*, r.name AS role_name FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = ?`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const user = rows[0];

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'This account has been deactivated.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // If this user has 2FA enabled, stop here and email a one-time code
    // instead of a token. The frontend then calls /auth/verify-otp.
    if (user.two_factor_enabled) {
      const code = createCode(user.id);
      await sendMail({
        to: user.email,
        subject: 'Your Nexus CRM login code',
        text: `Your one-time login code is ${code}. It expires in 10 minutes.`,
        html: `<p>Your one-time login code is <b style="font-size:20px">${code}</b>.</p><p>It expires in 10 minutes.</p>`,
      });
      return res.json({ success: true, requiresOtp: true, userId: user.id, message: 'A one-time code was sent to your email.' });
    }

    await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);
    await pool.query(
      'INSERT INTO activity_logs (user_id, module, action, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [user.id, 'auth', 'Login', user.id, `${user.name} logged in.`]
    );

    const token = generateToken(user);
    delete user.password;

    res.json({ success: true, message: 'Login successful.', token, user });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/verify-otp  { userId, code }
exports.verifyOtp = async (req, res, next) => {
  try {
    const { userId, code } = req.body;
    if (!userId || !code) return res.status(400).json({ success: false, message: 'userId and code are required.' });

    const result = verifyCode(Number(userId), code);
    if (!result.valid) return res.status(401).json({ success: false, message: result.reason });

    const [rows] = await pool.query(
      `SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`,
      [userId]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    const user = rows[0];

    await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);
    await pool.query(
      'INSERT INTO activity_logs (user_id, module, action, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [user.id, 'auth', 'Login', user.id, `${user.name} logged in (2FA).`]
    );

    const token = generateToken(user);
    delete user.password;

    res.json({ success: true, message: 'Login successful.', token, user });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/2fa  { enabled: true|false }
exports.toggleTwoFactor = async (req, res, next) => {
  try {
    const { enabled } = req.body;
    await pool.query('UPDATE users SET two_factor_enabled = ? WHERE id = ?', [enabled ? 1 : 0, req.user.id]);
    res.json({ success: true, message: `Two-factor login ${enabled ? 'enabled' : 'disabled'}.` });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register  (admin creates a user)
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role_id, phone } = req.body;
    if (!name || !email || !password || !role_id) {
      return res.status(400).json({ success: false, message: 'name, email, password, role_id are required.' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'A user with this email already exists.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role_id, phone) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashed, role_id, phone || null]
    );

    res.status(201).json({ success: true, message: 'User registered successfully.', userId: result.insertId });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
exports.getProfile = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.avatar, u.status, u.two_factor_enabled, u.last_login, r.name AS role_name
       FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`,
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user: rows[0] });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password are required.' });
    }
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const user = rows[0];
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
};
