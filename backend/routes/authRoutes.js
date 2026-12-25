const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

router.post('/login', ctrl.login);
router.post('/verify-otp', ctrl.verifyOtp);
router.post('/register', protect, authorize('Admin'), ctrl.register);
router.get('/me', protect, ctrl.getProfile);
router.put('/change-password', protect, ctrl.changePassword);
router.put('/2fa', protect, ctrl.toggleTwoFactor);

module.exports = router;
