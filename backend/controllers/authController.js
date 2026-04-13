const jwt = require('jsonwebtoken');
const { validationResult, body } = require('express-validator');
const User = require('../models/User');
const crypto = require('crypto');
const { sendEmail } = require('../utils/sendEmail');

// Generate JWT token
const generateToken = (userId, role) => {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

// Validation rules
const sendOtpValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .isIn(['attendee', 'organizer', 'admin'])
    .withMessage('Role must be valid'),
  body('college').trim().notEmpty().withMessage('College is required'),
];

const verifyOtpValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('code').notEmpty().withMessage('OTP Code is required'),
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// @desc    Step 1: Save details & send OTP to email
// @route   POST /api/auth/send-register-otp
const sendRegisterOtp = async (req, res) => {
  let otpCode;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, role, college, city, organizerType, organization, bio } = req.body;
    const lowerEmail = email.toLowerCase();

    // Check if user exists
    let user = await User.findOne({ email: lowerEmail });
    if (user && user.isEmailVerified) {
      return res.status(400).json({ message: 'User already exists and is verified' });
    }

    // Generate 6-digit OTP
    otpCode = crypto.randomInt(100000, 999999).toString();
    const hashedCode = crypto.createHash('sha256').update(otpCode).digest('hex');

    const userData = { 
      name, 
      email: lowerEmail, 
      password, 
      role, 
      college, 
      city,
      isEmailVerified: false,
      emailOtpCode: hashedCode,
      emailOtpExpire: Date.now() + 15 * 60 * 1000 // 15 mins
    };

    if (role === 'organizer') {
      userData.organizerType = organizerType || 'independent';
      userData.organization = organizerType === 'organization' ? organization : null;
      userData.bio = bio || null;
    }

    if (user && !user.isEmailVerified) {
      // Update existing unverified user
      user = await User.findByIdAndUpdate(user._id, userData, { new: true });
    } else {
      // Create new unverified user
      user = await User.create(userData);
    }

    // Send email
    const emailHtml = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 500px; margin: 0 auto; background: #0a0a0f; border-radius: 16px; overflow: hidden; border: 1px solid #1e1e2e;">
        <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">✉️ Email Verification</h1>
        </div>
        <div style="padding: 30px; color: #f0f0f5;">
          <p style="font-size: 16px; margin-bottom: 20px;">Welcome to Eventify! Please verify your email to complete registration.</p>
          <div style="background: #111118; border: 1px solid #1e1e2e; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 20px;">
            <p style="color: #9ca3b0; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 10px 0;">Your Verification OTP</p>
            <p style="font-size: 36px; font-weight: 800; color: #34d399; letter-spacing: 8px; margin: 0;">${otpCode}</p>
          </div>
          <p style="color: #9ca3b0; font-size: 14px;">This code expires in <strong style="color: #f0f0f5;">15 minutes</strong>.</p>
        </div>
      </div>
    `;

    await sendEmail({
      to: user.email,
      subject: '✉️ Eventify — Registration OTP',
      html: emailHtml,
    });

    res.status(200).json({ message: 'OTP sent to email. Please verify.' });
  } catch (error) {
    console.error('Send OTP error/bypassed:', error.message);
    // DEMO BYPASS: Since Render Free Tier blocks outbound SMTP, 
    // we bypass the email failure and provide the OTP directly in the response
    // so the registration flow doesn't break.
    res.status(200).json({ 
      message: `DEMO MODE: Email blocked by Render. Use OTP: ${otpCode}`,
      demoOtp: otpCode
    });
  }
};

// @desc    Step 2: Verify OTP and complete Registration
// @route   POST /api/auth/verify-register-otp
const verifyRegisterOtp = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, code } = req.body;
    const lowerEmail = email.toLowerCase();
    
    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

    const user = await User.findOne({
      email: lowerEmail,
      emailOtpCode: hashedCode,
      emailOtpExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Mark as verified
    user.isEmailVerified = true;
    user.emailOtpCode = null;
    user.emailOtpExpire = null;
    await user.save();

    // Generate JWT token finally
    const token = generateToken(user._id, user.role);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        college: user.college,
        city: user.city,
        organizerType: user.organizerType,
        organization: user.organization,
        bio: user.bio,
      },
      message: 'Registration successful!'
    });
  } catch (error) {
    console.error('Verify OTP error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if email is verified
    if (user.isEmailVerified === false) {
      return res.status(403).json({ message: 'Please complete your email verification first' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate token
    const token = generateToken(user._id, user.role);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        college: user.college,
        city: user.city,
        organizerType: user.organizerType,
        organization: user.organization,
        bio: user.bio,
      },
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error('GetMe error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Forgot password — send reset code via email
// @route   POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  let resetCode;

  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't reveal if email exists
      return res.json({ message: 'If this email is registered, a reset code has been sent.' });
    }

    // Generate 6-digit reset code
    resetCode = crypto.randomInt(100000, 999999).toString();

    // Hash the code before saving
    const hashedCode = crypto.createHash('sha256').update(resetCode).digest('hex');
    user.resetPasswordToken = hashedCode;
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save({ validateBeforeSave: false });

    // Send email
    const emailHtml = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 500px; margin: 0 auto; background: #0a0a0f; border-radius: 16px; overflow: hidden; border: 1px solid #1e1e2e;">
        <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">🔐 Password Reset</h1>
        </div>
        <div style="padding: 30px; color: #f0f0f5;">
          <p style="font-size: 16px; margin-bottom: 20px;">You requested a password reset for your Eventify account.</p>
          <div style="background: #111118; border: 1px solid #1e1e2e; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 20px;">
            <p style="color: #9ca3b0; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 10px 0;">Your Reset Code</p>
            <p style="font-size: 36px; font-weight: 800; color: #818cf8; letter-spacing: 8px; margin: 0;">${resetCode}</p>
          </div>
          <p style="color: #9ca3b0; font-size: 14px;">This code expires in <strong style="color: #f0f0f5;">15 minutes</strong>.</p>
          <p style="color: #6b7280; font-size: 12px; margin-top: 20px;">If you didn't request this, please ignore this email.</p>
        </div>
      </div>
    `;

    await sendEmail({
      to: user.email,
      subject: '🔐 Eventify — Password Reset Code',
      html: emailHtml,
    });

    res.json({ message: 'If this email is registered, a reset code has been sent.' });
  } catch (error) {
    console.error('Forgot password error/bypassed:', error.message);
    
    // DEMO BYPASS: Since Render Free Tier blocks outbound SMTP
    if (resetCode) {
      res.status(200).json({ 
        message: 'If this email is registered, a reset code has been sent.',
        demoOtp: resetCode
      });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// @desc    Reset password using code
// @route   POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, code, and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

    const user = await User.findOne({
      email: email.toLowerCase(),
      resetPasswordToken: hashedCode,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();

    res.json({ message: 'Password reset successful! You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  sendRegisterOtp,
  verifyRegisterOtp,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  sendOtpValidation,
  verifyOtpValidation,
  loginValidation,
};
