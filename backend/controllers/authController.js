const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { User, Dealer } = require('../models');
const { signToken } = require('../middleware/authMiddleware');
const { sendEmail, isSmtpConfigured } = require('../services/emailService');
const { notifyAdmins } = require('../services/notificationService');
const { logAudit } = require('../utils/auditLogger');
const { validateRegistrationEmail } = require('../utils/emailValidator');

function setAuthCookie(res, token, rememberMe = false) {
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
  });
}

async function getProviders(_req, res) {
  return res.json({
    success: true,
    providers: {
      google: {
        configured: Boolean(process.env.GOOGLE_CLIENT_ID),
        clientId: process.env.GOOGLE_CLIENT_ID || null,
      },
      smtp: {
        configured: isSmtpConfigured(),
      },
    },
  });
}

async function register(req, res, next) {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      confirmPassword,
      role,
      acceptTerms,
    } = req.body;

    // Strictly allow public customer registration only (forbid dealer & admin public registration)
    if (role && role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'Public registration is available for Customer accounts only.',
      });
    }

    const selectedRole = 'customer';

    if (!acceptTerms || acceptTerms === 'false') {
      return res.status(400).json({
        success: false,
        message: 'You must accept the Terms and Conditions to register.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const emailCheck = await validateRegistrationEmail(email);
    if (!emailCheck.valid) {
      return res.status(400).json({
        success: false,
        message: emailCheck.message,
      });
    }

    const normalizedEmail = emailCheck.normalizedEmail;
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const rawVerifyToken = crypto.randomBytes(32).toString('hex');
    const hashedVerifyToken = crypto.createHash('sha256').update(rawVerifyToken).digest('hex');

    const profileImage = req.file ? `/uploads/profiles/${req.file.filename}` : '';
    const smtpReady = isSmtpConfigured();

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || '',
      passwordHash,
      role: selectedRole,
      profileImage,
      isVerified: !smtpReady, // If SMTP is not configured, mark active or indicate email verification pending via SMTP status
      verificationToken: hashedVerifyToken,
      verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      accountStatus: 'active',
    });

    await notifyAdmins({
      title: 'New Customer Registered',
      message: `${user.fullName} (${user.email}) created a new customer account.`,
      type: 'system',
      relatedEntityType: 'User',
      relatedEntityId: user._id,
    });

    let emailResult = { sent: false, configured: false };
    if (smtpReady) {
      const verifyUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email?token=${rawVerifyToken}`;
      emailResult = await sendEmail({
        to: user.email,
        subject: 'Verify your Car Rental AI Support account',
        text: `Welcome ${user.fullName}! Please verify your email at: ${verifyUrl}`,
        html: `<p>Welcome <strong>${user.fullName}</strong>,</p><p>Please verify your email address by clicking <a href="${verifyUrl}">Verify Account</a>.</p>`,
      });
    }

    await logAudit({
      req,
      actorId: user._id,
      actorRole: user.role,
      action: 'AUTH_REGISTER',
      resourceType: 'User',
      resourceId: user._id,
      details: { role: user.role, smtpSent: emailResult.sent },
    });

    const token = signToken(user);
    setAuthCookie(res, token, false);

    return res.status(201).json({
      success: true,
      message: smtpReady
        ? 'Account registered. Please check your email to verify your account.'
        : 'Account registered successfully. Note: SMTP email verification is not configured on this server.',
      emailVerificationRequired: smtpReady,
      smtpConfigured: smtpReady,
      user: user.toSafeJSON(),
      token,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password, rememberMe } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      await logAudit({
        req,
        action: 'AUTH_LOGIN_FAILED',
        details: { email: normalizedEmail, reason: 'User not found' },
        status: 'failure',
      });
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await logAudit({
        req,
        actorId: user._id,
        actorRole: user.role,
        action: 'AUTH_LOGIN_FAILED',
        details: { reason: 'Wrong password' },
        status: 'failure',
      });
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Your account is currently ${user.accountStatus}. Please contact support.`,
      });
    }

    if (isSmtpConfigured() && !user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email address before logging in.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    let dealer = null;
    if (user.role === 'dealer') {
      dealer = await Dealer.findOne({ userId: user._id });
    }

    const token = signToken(user);
    setAuthCookie(res, token, Boolean(rememberMe));

    await logAudit({
      req,
      actorId: user._id,
      actorRole: user.role,
      action: 'AUTH_LOGIN_SUCCESS',
      resourceType: 'User',
      resourceId: user._id,
    });

    return res.json({
      success: true,
      message: 'Login successful.',
      user: user.toSafeJSON(),
      dealer,
      token,
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res) {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
  return res.json({ success: true, message: 'Logged out successfully.' });
}

async function verifyEmail(req, res, next) {
  try {
    const token = req.body.token || req.query.token;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification token is required.' });
    }
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      verificationToken: hashed,
      verificationExpires: { $gt: new Date() },
    }).select('+verificationToken +verificationExpires');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Verification link is invalid or has expired.' });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationExpires = undefined;
    await user.save();

    return res.json({ success: true, message: 'Email verified successfully. You may now log in.' });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!isSmtpConfigured()) {
      return res.status(503).json({
        success: false,
        configured: false,
        message: 'Email delivery (SMTP) is not configured on this server. Configure SMTP_* environment variables to enable password reset emails, or contact an administrator.',
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account matches that email, a password reset link has been dispatched.',
      });
    }

    const rawReset = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(rawReset).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${rawReset}`;
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      text: `Reset your password using this link (valid for 1 hour): ${resetUrl}`,
      html: `<p>Click <a href="${resetUrl}">here to reset your password</a>. This link expires in 1 hour.</p>`,
    });

    return res.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been dispatched.',
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password, confirmPassword } = req.body;
    if (!token || !password || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Valid token and password (8+ chars) are required.' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Password reset token is invalid or expired.' });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    await logAudit({
      req,
      actorId: user._id,
      actorRole: user.role,
      action: 'AUTH_PASSWORD_RESET',
      resourceType: 'User',
      resourceId: user._id,
    });

    return res.json({ success: true, message: 'Password reset successful. Please sign in.' });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user.toSafeJSON(),
    dealer: req.dealer || null,
  });
}

async function updateProfile(req, res, next) {
  try {
    const { fullName, phone, preferredLanguage, drivingLicenseNumber, drivingLicenseExpiry } = req.body;
    const user = await User.findById(req.user._id);

    if (fullName) user.fullName = fullName.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (preferredLanguage) user.preferredLanguage = preferredLanguage;
    if (req.file) {
      user.profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    if (drivingLicenseNumber) {
      const cleaned = drivingLicenseNumber.trim().toUpperCase();
      const masked = cleaned.length > 4 ? `${'*'.repeat(cleaned.length - 4)}${cleaned.slice(-4)}` : '****';
      user.drivingLicense = {
        maskedNumber: masked,
        licenseHash: crypto.createHash('sha256').update(cleaned).digest('hex'),
        expiryDate: drivingLicenseExpiry ? new Date(drivingLicenseExpiry) : user.drivingLicense?.expiryDate,
        verificationStatus: 'pending',
      };
    }

    await user.save();
    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'Current password and new password (8+ chars) are required.' });
    }
    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function googleAuth(req, res, next) {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        success: false,
        configured: false,
        message: 'Google Sign-In is not configured (GOOGLE_CLIENT_ID missing).',
      });
    }

    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Google ID token is required.' });
    }

    // Verify token via Google tokeninfo endpoint
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!resp.ok) {
      return res.status(401).json({ success: false, message: 'Invalid Google authentication token.' });
    }
    const payload = await resp.json();
    if (payload.aud !== process.env.GOOGLE_CLIENT_ID || payload.email_verified !== 'true') {
      return res.status(401).json({ success: false, message: 'Google token verification failed.' });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      const randomPass = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
      user = await User.create({
        fullName: payload.name || email.split('@')[0],
        email,
        passwordHash: randomPass,
        role: 'customer',
        profileImage: payload.picture || '',
        isVerified: true,
        accountStatus: 'active',
      });
    }

    if (user.accountStatus !== 'active') {
      return res.status(403).json({ success: false, message: `Account is ${user.accountStatus}.` });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    setAuthCookie(res, token, true);
    const dealer = user.role === 'dealer' ? await Dealer.findOne({ userId: user._id }) : null;

    return res.json({
      success: true,
      user: user.toSafeJSON(),
      dealer,
      token,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProviders,
  register,
  login,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  changePassword,
  googleAuth,
};
