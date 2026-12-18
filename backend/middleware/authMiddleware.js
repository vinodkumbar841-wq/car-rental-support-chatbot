const jwt = require('jsonwebtoken');
const { User, Dealer } = require('../models');

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production');
    }
    return 'dev_only_fallback_secret_change_in_env';
  }
  return process.env.JWT_SECRET;
}

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function extractToken(req) {
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

/**
 * Require a valid JWT and active user account.
 */
async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account not found.' });
    }
    if (user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Account is currently ${user.accountStatus}. Contact support for assistance.`,
      });
    }

    req.user = user;
    if (user.role === 'dealer') {
      req.dealer = await Dealer.findOne({ userId: user._id });
    }
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
}

/**
 * Attach req.user if authenticated, otherwise proceed as anonymous/guest.
 */
async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id);
    if (user && user.accountStatus === 'active') {
      req.user = user;
      if (user.role === 'dealer') {
        req.dealer = await Dealer.findOne({ userId: user._id });
      }
    }
  } catch (_) {
    // Guest session continues unauthenticated
  }
  return next();
}

/**
 * Role-based access control guard.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
    }
    return next();
  };
}

/**
 * Ensure dealer profile exists and is approved by an administrator.
 */
function requireApprovedDealer(req, res, next) {
  if (!req.dealer) {
    return res.status(403).json({ success: false, message: 'Dealer profile not found.' });
  }
  if (req.dealer.approvalStatus !== 'approved') {
    return res.status(403).json({
      success: false,
      message: `Dealer account status is '${req.dealer.approvalStatus}'. Admin approval is required before performing this action.`,
    });
  }
  return next();
}

module.exports = {
  getJwtSecret,
  signToken,
  extractToken,
  protect,
  optionalAuth,
  authorize,
  requireApprovedDealer,
};
