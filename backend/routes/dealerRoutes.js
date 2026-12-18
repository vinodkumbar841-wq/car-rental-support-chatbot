const express = require('express');
const dealerController = require('../controllers/dealerController');
const bookingController = require('../controllers/bookingController');
const ticketController = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadDealerDoc } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, authorize('dealer'));

router.get('/dashboard', dealerController.getDashboard);
router.get('/profile', dealerController.getProfile);
router.put('/profile', uploadDealerDoc.single('document'), dealerController.updateProfile);

router.get('/vehicles', dealerController.listVehicles);
router.get('/bookings', dealerController.listBookings);
router.put('/bookings/:id', bookingController.updateBooking);

router.get('/customers', dealerController.listCustomers);
router.get('/messages', dealerController.listEscalatedChats);
router.get('/tickets', ticketController.listTickets);

router.get('/earnings', dealerController.getEarnings);
router.get('/earnings/export', dealerController.exportEarnings);
router.get('/reviews', dealerController.listReviews);

module.exports = router;
