const express = require('express');
const adminController = require('../controllers/adminController');
const bookingController = require('../controllers/bookingController');
const ticketController = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadKnowledgeDoc } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetail);
router.put('/users/:id/status', adminController.updateUserStatus);
router.delete('/users/:id', adminController.deleteUser);

router.get('/dealers', adminController.listDealers);
router.put('/dealers/:id/status', adminController.updateDealerStatus);
router.put('/dealers/:id/documents', adminController.verifyDealerDocument);

router.get('/bookings', bookingController.listBookings);
router.put('/bookings/:id', bookingController.updateBooking);

router.get('/tickets', ticketController.listTickets);
router.put('/tickets/:id', ticketController.updateTicket);

router.get('/analytics', adminController.getAnalytics);
router.get('/reports/export', adminController.exportReport);

router.get('/chatbot', adminController.getChatbotConfig);
router.put('/settings', adminController.updateSettings);

router.get('/faqs', adminController.listFaqs);
router.post('/faqs', adminController.createFaq);
router.put('/faqs/:id', adminController.updateFaq);
router.delete('/faqs/:id', adminController.deleteFaq);

router.get('/knowledge', adminController.listKnowledge);
router.post('/knowledge', uploadKnowledgeDoc.single('document'), adminController.createKnowledge);
router.put('/knowledge/:id', adminController.updateKnowledge);
router.delete('/knowledge/:id', adminController.deleteKnowledge);

router.get('/reviews', adminController.listReviews);
router.put('/reviews/:id', adminController.updateReviewStatus);

router.get('/contacts', adminController.listContactMessages);
router.put('/contacts/:id', adminController.updateContactMessage);

router.get('/audit-logs', adminController.listAuditLogs);

module.exports = router;
