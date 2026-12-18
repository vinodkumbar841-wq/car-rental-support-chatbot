const express = require('express');
const ticketController = require('../controllers/ticketController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.post('/', ticketController.createTicket);
router.get('/', ticketController.listTickets);
router.get('/:id', ticketController.getTicket);
router.put('/:id', ticketController.updateTicket);
router.post('/:id/replies', ticketController.addTicketReply);

module.exports = router;
