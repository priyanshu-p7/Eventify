const express = require('express');
const router = express.Router();
const {
  sendRegisterOtp,
  verifyRegisterOtp,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  sendOtpValidation,
  verifyOtpValidation,
  loginValidation,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/send-register-otp', sendOtpValidation, sendRegisterOtp);
router.post('/verify-register-otp', verifyOtpValidation, verifyRegisterOtp);
router.post('/login', loginValidation, login);
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
