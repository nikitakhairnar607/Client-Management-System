// Simple in-memory store for one-time login codes. Codes expire after 10
// minutes and are single-use. This resets if the backend restarts, which is
// fine for a local-dev 2FA flow (the person just logs in again).
const codes = new Map(); // userId -> { code, expiresAt }

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
}

function createCode(userId) {
  const code = generateCode();
  codes.set(userId, { code, expiresAt: Date.now() + 10 * 60 * 1000 });
  return code;
}

function verifyCode(userId, code) {
  const entry = codes.get(userId);
  if (!entry) return { valid: false, reason: 'No code was requested or it already expired.' };
  if (Date.now() > entry.expiresAt) {
    codes.delete(userId);
    return { valid: false, reason: 'This code has expired. Please log in again.' };
  }
  if (entry.code !== String(code)) return { valid: false, reason: 'Incorrect code.' };
  codes.delete(userId);
  return { valid: true };
}

module.exports = { createCode, verifyCode };
