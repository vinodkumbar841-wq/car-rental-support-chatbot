const express = require('express');
const customerController = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('customer'));

router.get('/dashboard', customerController.getDashboard);
router.get('/favorites', customerController.getFavorites);
router.post('/favorites/:vehicleId', customerController.toggleFavorite);
router.get('/payments', customerController.getPayments);
router.get('/reviews', customerController.listMyReviews);
router.post('/reviews', customerController.createReview);

module.exports = router;
