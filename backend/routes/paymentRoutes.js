const express = require('express');
const paymentController = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Razorpay webhook (verified via X-Razorpay-Signature)
router.post('/razorpay/webhook', paymentController.handleWebhook);

router.use(protect);
router.get('/config', paymentController.getPaymentConfig);
router.get('/my', authorize('customer'), paymentController.getMyPayments);
router.post('/razorpay/order', authorize('customer', 'admin'), paymentController.createOrder);
router.post('/razorpay/verify', authorize('customer', 'admin'), paymentController.verifyPayment);

module.exports = router;
