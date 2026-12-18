const mongoose = require('mongoose');
const { SupportTicket, Booking } = require('../models');
const { notifyUser, notifyAdmins } = require('../services/notificationService');
const { logAudit } = require('../utils/auditLogger');

async function createTicket(req, res, next) {
  try {
    const { subject, description, category, priority, bookingId } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ success: false, message: 'Subject and description are required.' });
    }

    let bookingRef = null;
    let dealerRef = null;
    if (bookingId) {
      const q = mongoose.Types.ObjectId.isValid(bookingId)
        ? { _id: bookingId }
        : { bookingId: String(bookingId).trim().toUpperCase() };
      const booking = await Booking.findOne(q);
      if (booking) {
        if (req.user.role === 'customer' && String(booking.customerId) !== String(req.user._id)) {
          return res.status(403).json({ success: false, message: 'You can only reference your own bookings.' });
        }
        bookingRef = booking._id;
        dealerRef = booking.dealerId;
      }
    }

    const autoPriority = category === 'emergency' ? 'urgent' : priority || 'medium';
    const ticket = await SupportTicket.create({
      customerId: req.user._id,
      dealerId: dealerRef,
      bookingId: bookingRef,
      subject: subject.trim(),
      description: description.trim(),
      category: category || 'general',
      priority: autoPriority,
      status: 'open',
    });

    await notifyAdmins({
      title: `New Support Ticket (${ticket.priority.toUpperCase()})`,
      message: `${ticket.ticketId}: ${ticket.subject}`,
      type: ticket.priority === 'urgent' ? 'emergency' : 'ticket',
      relatedEntityType: 'SupportTicket',
      relatedEntityId: ticket._id,
    });

    return res.status(201).json({ success: true, ticket });
  } catch (err) {
    return next(err);
  }
}

async function listTickets(req, res, next) {
  try {
    const { status, priority, category } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    if (req.user.role === 'customer') {
      filter.customerId = req.user._id;
    } else if (req.user.role === 'dealer') {
      if (!req.dealer) return res.json({ success: true, tickets: [] });
      filter.dealerId = req.dealer._id;
    }

    const tickets = await SupportTicket.find(filter)
      .populate('customerId', 'fullName email phone')
      .populate('bookingId', 'bookingId bookingStatus totalPrice')
      .populate('assignedAgentId', 'fullName email role')
      .sort({ createdAt: -1 });

    return res.json({ success: true, tickets });
  } catch (err) {
    return next(err);
  }
}

async function getTicket(req, res, next) {
  try {
    const q = mongoose.Types.ObjectId.isValid(req.params.id)
      ? { _id: req.params.id }
      : { ticketId: String(req.params.id).trim().toUpperCase() };
    const ticket = await SupportTicket.findOne(q)
      .populate('customerId', 'fullName email phone')
      .populate('bookingId', 'bookingId bookingStatus pickupDate returnDate totalPrice')
      .populate('assignedAgentId', 'fullName email');

    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });

    if (req.user.role === 'customer' && String(ticket.customerId?._id) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    if (req.user.role === 'dealer' && (!req.dealer || String(ticket.dealerId) !== String(req.dealer._id))) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    return res.json({ success: true, ticket });
  } catch (err) {
    return next(err);
  }
}

async function updateTicket(req, res, next) {
  try {
    const q = mongoose.Types.ObjectId.isValid(req.params.id)
      ? { _id: req.params.id }
      : { ticketId: String(req.params.id).trim().toUpperCase() };
    const ticket = await SupportTicket.findOne(q);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });

    if (req.user.role === 'customer') {
      return res.status(403).json({ success: false, message: 'Only support staff can change ticket status or assignment.' });
    }
    if (req.user.role === 'dealer' && (!req.dealer || String(ticket.dealerId) !== String(req.dealer._id))) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { status, priority, assignedAgentId } = req.body;
    if (status) ticket.status = status;
    if (priority) ticket.priority = priority;
    if (assignedAgentId !== undefined && req.user.role === 'admin') {
      ticket.assignedAgentId = assignedAgentId || null;
    }
    await ticket.save();

    if (ticket.customerId) {
      await notifyUser({
        recipientId: ticket.customerId,
        recipientRole: 'customer',
        title: `Ticket ${ticket.ticketId} Updated`,
        message: `Ticket status changed to ${ticket.status}.`,
        type: 'ticket',
        relatedEntityType: 'SupportTicket',
        relatedEntityId: ticket._id,
      });
    }

    await logAudit({
      req,
      action: 'TICKET_UPDATED',
      resourceType: 'SupportTicket',
      resourceId: ticket._id,
      details: { status: ticket.status, priority: ticket.priority },
    });

    return res.json({ success: true, ticket });
  } catch (err) {
    return next(err);
  }
}

async function addTicketReply(req, res, next) {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Reply message is required.' });
    }

    const q = mongoose.Types.ObjectId.isValid(req.params.id)
      ? { _id: req.params.id }
      : { ticketId: String(req.params.id).trim().toUpperCase() };
    const ticket = await SupportTicket.findOne(q);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });

    if (req.user.role === 'customer' && String(ticket.customerId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    if (req.user.role === 'dealer' && (!req.dealer || String(ticket.dealerId) !== String(req.dealer._id))) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    ticket.replies.push({
      senderId: req.user._id,
      senderRole: req.user.role,
      senderName: req.user.fullName,
      message: message.trim(),
    });

    if (req.user.role === 'admin' || req.user.role === 'dealer') {
      if (ticket.status === 'open') ticket.status = 'in_progress';
      if (ticket.customerId) {
        await notifyUser({
          recipientId: ticket.customerId,
          recipientRole: 'customer',
          title: `New Reply on ${ticket.ticketId}`,
          message: `${req.user.fullName}: ${message.trim().slice(0, 100)}`,
          type: 'ticket',
          relatedEntityType: 'SupportTicket',
          relatedEntityId: ticket._id,
        });
      }
    } else {
      await notifyAdmins({
        title: `Customer Replied on ${ticket.ticketId}`,
        message: `${req.user.fullName}: ${message.trim().slice(0, 100)}`,
        type: 'ticket',
        relatedEntityType: 'SupportTicket',
        relatedEntityId: ticket._id,
      });
    }

    await ticket.save();
    return res.json({ success: true, ticket });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createTicket,
  listTickets,
  getTicket,
  updateTicket,
  addTicketReply,
};
