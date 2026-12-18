const fs = require('fs');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const {
  User,
  Dealer,
  Vehicle,
  Booking,
  Payment,
  ChatSession,
  SupportTicket,
  FAQ,
  KnowledgeBase,
  Review,
  ContactMessage,
  AuditLog,
  Setting,
} = require('../models');
const { notifyUser } = require('../services/notificationService');
const { logAudit } = require('../utils/auditLogger');
const { getAIConfig } = require('../chatbot/chatbotEngine');

async function getDashboard(_req, res, next) {
  try {
    const [
      totalCustomers,
      totalDealers,
      totalVehicles,
      totalBookings,
      activeBookings,
      pendingBookings,
      completedBookings,
      cancelledBookings,
      openTickets,
      resolvedTickets,
      totalChatSessions,
      escalatedChats,
      revenueAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Dealer.countDocuments(),
      Vehicle.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ bookingStatus: { $in: ['confirmed', 'active'] } }),
      Booking.countDocuments({ bookingStatus: 'pending' }),
      Booking.countDocuments({ bookingStatus: 'completed' }),
      Booking.countDocuments({ bookingStatus: 'cancelled' }),
      SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress', 'waiting_customer', 'escalated'] } }),
      SupportTicket.countDocuments({ status: { $in: ['resolved', 'closed'] } }),
      ChatSession.countDocuments(),
      ChatSession.countDocuments({ status: 'escalated' }),
      Payment.aggregate([
        { $match: { paymentStatus: 'completed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' }, platformFees: { $sum: '$platformFee' } } },
      ]),
    ]);

    return res.json({
      success: true,
      stats: {
        totalCustomers,
        totalDealers,
        totalVehicles,
        totalBookings,
        activeBookings,
        pendingBookings,
        completedBookings,
        cancelledBookings,
        openTickets,
        resolvedTickets,
        totalChatSessions,
        escalatedChats,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
        platformFees: revenueAgg[0]?.platformFees || 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { search, role, status } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.accountStatus = status;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.json({ success: true, users: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    return next(err);
  }
}

async function getUserDetail(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const [bookings, tickets, chats] = await Promise.all([
      Booking.find({ customerId: user._id }).populate('vehicleId', 'vehicleName brand model').sort({ createdAt: -1 }),
      SupportTicket.find({ customerId: user._id }).sort({ createdAt: -1 }),
      ChatSession.find({ customerId: user._id }).sort({ createdAt: -1 }),
    ]);

    return res.json({ success: true, user: user.toSafeJSON(), bookings, tickets, chats });
  } catch (err) {
    return next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const { accountStatus, isVerified, drivingLicenseVerification } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot modify your own admin status.' });
    }

    if (accountStatus) user.accountStatus = accountStatus;
    if (isVerified !== undefined) user.isVerified = Boolean(isVerified);
    if (drivingLicenseVerification && user.drivingLicense) {
      user.drivingLicense.verificationStatus = drivingLicenseVerification;
    }
    await user.save();

    await logAudit({
      req,
      action: 'ADMIN_USER_STATUS_UPDATED',
      resourceType: 'User',
      resourceId: user._id,
      details: { accountStatus: user.accountStatus, isVerified: user.isVerified },
    });

    return res.json({ success: true, user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin accounts cannot be deleted from this endpoint.' });
    }
    await Dealer.deleteOne({ userId: user._id });
    await user.deleteOne();
    await logAudit({ req, action: 'ADMIN_USER_DELETED', resourceType: 'User', resourceId: req.params.id });
    return res.json({ success: true, message: 'User deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function listDealers(req, res, next) {
  try {
    const { approvalStatus } = req.query;
    const filter = approvalStatus ? { approvalStatus } : {};
    const dealers = await Dealer.find(filter)
      .populate('userId', 'fullName email phone accountStatus profileImage createdAt')
      .sort({ createdAt: -1 });

    const enriched = await Promise.all(
      dealers.map(async (d) => {
        const [vehicleCount, bookingCount] = await Promise.all([
          Vehicle.countDocuments({ dealerId: d._id }),
          Booking.countDocuments({ dealerId: d._id }),
        ]);
        return { ...d.toObject(), vehicleCount, bookingCount };
      })
    );

    return res.json({ success: true, dealers: enriched });
  } catch (err) {
    return next(err);
  }
}

async function updateDealerStatus(req, res, next) {
  try {
    const { approvalStatus, rejectionReason, commissionRate } = req.body;
    const dealer = await Dealer.findById(req.params.id);
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found.' });

    if (approvalStatus) {
      dealer.approvalStatus = approvalStatus;
      if (approvalStatus === 'approved') {
        dealer.approvedBy = req.user._id;
        dealer.approvedAt = new Date();
        dealer.rejectionReason = '';
      } else if (approvalStatus === 'rejected') {
        dealer.rejectionReason = rejectionReason || 'Application did not meet verification requirements.';
      }
    }
    if (commissionRate !== undefined) {
      dealer.commissionRate = Math.min(100, Math.max(0, Number(commissionRate)));
    }
    await dealer.save();

    await notifyUser({
      recipientId: dealer.userId,
      recipientRole: 'dealer',
      title: `Dealer Status: ${dealer.approvalStatus.toUpperCase()}`,
      message:
        dealer.approvalStatus === 'approved'
          ? 'Your dealer account has been approved! You can now add vehicles and receive bookings.'
          : `Your dealer application status was updated to ${dealer.approvalStatus}. ${dealer.rejectionReason || ''}`,
      type: 'dealer',
      relatedEntityType: 'Dealer',
      relatedEntityId: dealer._id,
    });

    await logAudit({
      req,
      action: 'ADMIN_DEALER_UPDATED',
      resourceType: 'Dealer',
      resourceId: dealer._id,
      details: { approvalStatus: dealer.approvalStatus },
    });

    return res.json({ success: true, dealer });
  } catch (err) {
    return next(err);
  }
}

async function verifyDealerDocument(req, res, next) {
  try {
    const { docId, status } = req.body;
    const dealer = await Dealer.findById(req.params.id);
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found.' });
    const doc = dealer.documents.id(docId);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found.' });
    doc.status = status;
    await dealer.save();
    return res.json({ success: true, dealer });
  } catch (err) {
    return next(err);
  }
}

async function getAnalytics(_req, res, next) {
  try {
    const [
      bookingsByStatus,
      bookingsByDay,
      topVehicles,
      dealerPerformance,
      ticketsByCategory,
      chatSentimentStats,
      csatStats,
    ] = await Promise.all([
      Booking.aggregate([{ $group: { _id: '$bookingStatus', count: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } }]),
      Booking.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            bookings: { $sum: 1 },
            revenue: { $sum: '$totalPrice' },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 14 },
      ]),
      Booking.aggregate([
        { $group: { _id: '$vehicleId', bookings: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } },
        { $sort: { bookings: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'vehicles', localField: '_id', foreignField: '_id', as: 'vehicle' } },
        { $unwind: { path: '$vehicle', preserveNullAndEmptyArrays: true } },
      ]),
      Dealer.find({ approvalStatus: 'approved' }).select('businessName totalEarnings pendingSettlement rating').sort({ totalEarnings: -1 }).limit(10),
      SupportTicket.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      ChatSession.aggregate([{ $group: { _id: '$sentiment', count: { $sum: 1 } } }]),
      ChatSession.aggregate([
        { $match: { satisfactionRating: { $gte: 1 } } },
        { $group: { _id: null, avgRating: { $avg: '$satisfactionRating' }, count: { $sum: 1 } } },
      ]),
    ]);

    return res.json({
      success: true,
      analytics: {
        bookingsByStatus,
        bookingsByDay: bookingsByDay.reverse(),
        topVehicles,
        dealerPerformance,
        ticketsByCategory,
        chatSentimentStats,
        customerSatisfaction: {
          average: csatStats[0]?.avgRating ? Number(csatStats[0].avgRating.toFixed(2)) : 0,
          responses: csatStats[0]?.count || 0,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function exportReport(req, res, next) {
  try {
    const { format = 'pdf', type = 'bookings' } = req.query;
    let rows = [];
    let title = 'Platform Report';

    if (type === 'bookings') {
      title = 'Bookings & Revenue Report';
      const data = await Booking.find().populate('customerId', 'fullName email').populate('vehicleId', 'vehicleName').sort({ createdAt: -1 }).limit(200);
      rows = data.map((b) => ({
        ID: b.bookingId,
        Customer: b.customerId?.fullName || 'N/A',
        Vehicle: b.vehicleId?.vehicleName || 'N/A',
        Pickup: new Date(b.pickupDate).toISOString().slice(0, 10),
        Return: new Date(b.returnDate).toISOString().slice(0, 10),
        Total: `INR ${b.totalPrice}`,
        Status: b.bookingStatus,
        Payment: b.paymentStatus,
      }));
    } else if (type === 'tickets') {
      title = 'Support Tickets Report';
      const data = await SupportTicket.find().populate('customerId', 'fullName').sort({ createdAt: -1 }).limit(200);
      rows = data.map((t) => ({
        TicketID: t.ticketId,
        Customer: t.customerId?.fullName || 'Guest',
        Subject: t.subject,
        Category: t.category,
        Priority: t.priority,
        Status: t.status,
        Created: new Date(t.createdAt).toISOString().slice(0, 10),
      }));
    } else if (type === 'dealers') {
      title = 'Dealer Performance Report';
      const data = await Dealer.find().populate('userId', 'fullName email').sort({ totalEarnings: -1 });
      rows = data.map((d) => ({
        Business: d.businessName,
        Owner: d.userId?.fullName || 'N/A',
        City: d.city || 'N/A',
        Status: d.approvalStatus,
        TotalEarnings: `INR ${d.totalEarnings}`,
        PendingSettlement: `INR ${d.pendingSettlement}`,
      }));
    } else {
      title = 'AI Chatbot Conversations Report';
      const data = await ChatSession.find().populate('customerId', 'fullName').sort({ createdAt: -1 }).limit(200);
      rows = data.map((c) => ({
        SessionID: c.sessionId,
        Customer: c.customerId?.fullName || 'Guest',
        Status: c.status,
        Category: c.issueCategory,
        Sentiment: c.sentiment,
        CSAT: c.satisfactionRating || 'N/A',
        Date: new Date(c.createdAt).toISOString().slice(0, 10),
      }));
    }

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(title);
      if (rows.length > 0) {
        sheet.columns = Object.keys(rows[0]).map((key) => ({ header: key, key, width: 22 }));
        rows.forEach((r) => sheet.addRow(r));
      } else {
        sheet.addRow(['No records found in database']);
      }
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${type}-report.xlsx"`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.pdf"`);
    doc.pipe(res);

    doc.fontSize(18).text(title);
    doc.fontSize(10).text(`Generated: ${new Date().toISOString()}`);
    doc.moveDown();

    if (rows.length === 0) {
      doc.text('No records available.');
    } else {
      rows.forEach((r, idx) => {
        doc.fontSize(9).text(`${idx + 1}. ${Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(' | ')}`);
      });
    }
    doc.end();
    return undefined;
  } catch (err) {
    return next(err);
  }
}

async function getChatbotConfig(_req, res, next) {
  try {
    let settings = await Setting.findOne({ key: 'platform' });
    if (!settings) settings = await Setting.create({ key: 'platform' });
    const aiConfig = getAIConfig(settings);
    const sessions = await ChatSession.find({ 'unansweredQuestions.0': { $exists: true } })
      .select('sessionId unansweredQuestions createdAt')
      .sort({ createdAt: -1 })
      .limit(30);

    return res.json({
      success: true,
      settings,
      aiStatus: {
        provider: aiConfig.provider,
        model: aiConfig.model,
        configured: aiConfig.configured,
      },
      unansweredQuestions: sessions,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    let settings = await Setting.findOne({ key: 'platform' });
    if (!settings) settings = new Setting({ key: 'platform' });

    const updatable = [
      'companyName',
      'companyDescription',
      'supportEmail',
      'supportPhone',
      'officeAddress',
      'emergencyPhone',
      'emergencyInstructions',
      'socialLinks',
      'chatbotEnabled',
      'chatbotName',
      'welcomeMessage',
      'personality',
      'customInstructions',
      'quickReplies',
      'suggestedQuestions',
      'escalationRules',
      'aiModel',
    ];
    updatable.forEach((field) => {
      if (req.body[field] !== undefined) settings[field] = req.body[field];
    });
    settings.aiProvider = 'gemini';
    settings.updatedBy = req.user._id;
    await settings.save();

    await logAudit({ req, action: 'ADMIN_SETTINGS_UPDATED', resourceType: 'Setting', resourceId: settings._id });
    return res.json({ success: true, settings });
  } catch (err) {
    return next(err);
  }
}

// FAQ CRUD
async function listFaqs(_req, res, next) {
  try {
    const faqs = await FAQ.find().sort({ order: 1, createdAt: -1 });
    return res.json({ success: true, faqs });
  } catch (err) {
    return next(err);
  }
}

async function createFaq(req, res, next) {
  try {
    const faq = await FAQ.create({ ...req.body, createdBy: req.user._id });
    return res.status(201).json({ success: true, faq });
  } catch (err) {
    return next(err);
  }
}

async function updateFaq(req, res, next) {
  try {
    const faq = await FAQ.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!faq) return res.status(404).json({ success: false, message: 'FAQ not found.' });
    return res.json({ success: true, faq });
  } catch (err) {
    return next(err);
  }
}

async function deleteFaq(req, res, next) {
  try {
    await FAQ.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: 'FAQ deleted.' });
  } catch (err) {
    return next(err);
  }
}

// Knowledge Base CRUD & Document Upload
async function listKnowledge(_req, res, next) {
  try {
    const docs = await KnowledgeBase.find().sort({ updatedAt: -1 });
    return res.json({ success: true, documents: docs });
  } catch (err) {
    return next(err);
  }
}

async function createKnowledge(req, res, next) {
  try {
    let { title, category, content, tags } = req.body;
    let sourceType = 'manual';
    let fileName = '';

    if (req.file) {
      sourceType = 'document';
      fileName = req.file.originalname;
      if (req.file.mimetype.startsWith('text/')) {
        content = fs.readFileSync(req.file.path, 'utf8');
      } else if (!content) {
        content = `Uploaded knowledge document: ${req.file.originalname} (stored at /uploads/knowledge/${req.file.filename})`;
      }
      if (!title) title = req.file.originalname;
    }

    if (typeof tags === 'string') {
      tags = tags.split(',').map((t) => t.trim()).filter(Boolean);
    }

    const doc = await KnowledgeBase.create({
      title,
      category: category || 'general',
      content,
      tags: tags || [],
      sourceType,
      fileName,
      updatedBy: req.user._id,
    });
    return res.status(201).json({ success: true, document: doc });
  } catch (err) {
    return next(err);
  }
}

async function updateKnowledge(req, res, next) {
  try {
    const doc = await KnowledgeBase.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedBy: req.user._id },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: 'Knowledge document not found.' });
    return res.json({ success: true, document: doc });
  } catch (err) {
    return next(err);
  }
}

async function deleteKnowledge(req, res, next) {
  try {
    await KnowledgeBase.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: 'Knowledge document removed.' });
  } catch (err) {
    return next(err);
  }
}

async function listReviews(_req, res, next) {
  try {
    const reviews = await Review.find()
      .populate('customerId', 'fullName email')
      .populate('vehicleId', 'vehicleName brand model')
      .sort({ createdAt: -1 });
    return res.json({ success: true, reviews });
  } catch (err) {
    return next(err);
  }
}

async function updateReviewStatus(req, res, next) {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { isApproved: Boolean(req.body.isApproved) }, { new: true });
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
    return res.json({ success: true, review });
  } catch (err) {
    return next(err);
  }
}

async function listContactMessages(_req, res, next) {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    return res.json({ success: true, messages });
  } catch (err) {
    return next(err);
  }
}

async function updateContactMessage(req, res, next) {
  try {
    const msg = await ContactMessage.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!msg) return res.status(404).json({ success: false, message: 'Contact message not found.' });
    return res.json({ success: true, message: msg });
  } catch (err) {
    return next(err);
  }
}

async function listAuditLogs(_req, res, next) {
  try {
    const logs = await AuditLog.find().populate('actorId', 'fullName email role').sort({ createdAt: -1 }).limit(100);
    return res.json({ success: true, logs });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  listUsers,
  getUserDetail,
  updateUserStatus,
  deleteUser,
  listDealers,
  updateDealerStatus,
  verifyDealerDocument,
  getAnalytics,
  exportReport,
  getChatbotConfig,
  updateSettings,
  listFaqs,
  createFaq,
  updateFaq,
  deleteFaq,
  listKnowledge,
  createKnowledge,
  updateKnowledge,
  deleteKnowledge,
  listReviews,
  updateReviewStatus,
  listContactMessages,
  updateContactMessage,
  listAuditLogs,
};
