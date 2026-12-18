const express = require('express');
const publicController = require('../controllers/publicController');
const notificationController = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/public/stats', publicController.getPublicStats);
router.get('/public/faqs', publicController.getPublicFaqs);
router.get('/public/reviews', publicController.getPublicReviews);
router.get('/public/settings', publicController.getPublicSettings);
router.post('/public/contact', publicController.submitContact);
router.post('/public/newsletter', publicController.subscribeNewsletter);

router.get('/notifications', protect, notificationController.listNotifications);
router.patch('/notifications/read-all', protect, notificationController.markAllRead);
router.patch('/notifications/:id/read', protect, notificationController.markRead);

module.exports = router;
