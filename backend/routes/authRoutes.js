const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authLimiter, validateRequest } = require('../middleware/securityMiddleware');
const { uploadProfile } = require('../middleware/uploadMiddleware');
const { validateRegistrationEmail } = require('../utils/emailValidator');

const router = express.Router();

router.get('/providers', authController.getProviders);

router.post(
  '/register',
  authLimiter,
  uploadProfile.single('profileImage'),
  [
    body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name must be 2 to 120 characters.'),
    body('email')
      .trim()
      .toLowerCase()
      .custom(async (value) => {
        const result = await validateRegistrationEmail(value);
        if (!result.valid) {
          throw new Error(result.message);
        }
        return true;
      }),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.'),
  ],
  validateRequest,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  authController.login
);

router.post('/logout', authController.logout);
router.post('/verify-email', authController.verifyEmail);
router.get('/verify-email', authController.verifyEmail);

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required.')],
  validateRequest,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  [
    body('token').notEmpty().withMessage('Reset token is required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validateRequest,
  authController.resetPassword
);

router.post('/google', authLimiter, authController.googleAuth);

router.get('/me', protect, authController.getMe);
router.put('/profile', protect, uploadProfile.single('profileImage'), authController.updateProfile);
router.put('/change-password', protect, authController.changePassword);

module.exports = router;
