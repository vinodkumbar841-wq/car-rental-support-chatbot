const { User, Dealer, Vehicle, Booking, ChatSession, FAQ, Review, ContactMessage, Setting } = require('../models');
const { notifyAdmins } = require('../services/notificationService');

async function getPublicStats(_req, res, next) {
  try {
    const [vehicles, customers, approvedDealers, bookings, chatSessions] = await Promise.all([
      Vehicle.countDocuments({ availabilityStatus: 'available' }),
      User.countDocuments({ role: 'customer', accountStatus: 'active' }),
      Dealer.countDocuments({ approvalStatus: 'approved' }),
      Booking.countDocuments(),
      ChatSession.countDocuments(),
    ]);
    return res.json({
      success: true,
      stats: { vehicles, customers, approvedDealers, bookings, chatSessions },
    });
  } catch (err) {
    return next(err);
  }
}

async function getPublicFaqs(_req, res, next) {
  try {
    const faqs = await FAQ.find({ isActive: true }).sort({ order: 1, createdAt: -1 });
    return res.json({ success: true, faqs });
  } catch (err) {
    return next(err);
  }
}

async function getPublicReviews(_req, res, next) {
  try {
    const reviews = await Review.find({ isVerifiedBooking: true, isApproved: true })
      .populate('customerId', 'fullName profileImage')
      .populate('vehicleId', 'vehicleName brand model')
      .sort({ createdAt: -1 })
      .limit(12);
    return res.json({ success: true, reviews });
  } catch (err) {
    return next(err);
  }
}

async function getPublicSettings(_req, res, next) {
  try {
    let settings = await Setting.findOne({ key: 'platform' });
    if (!settings) settings = await Setting.create({ key: 'platform' });
    return res.json({
      success: true,
      settings: {
        companyName: settings.companyName,
        companyDescription: settings.companyDescription,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        officeAddress: settings.officeAddress,
        socialLinks: settings.socialLinks,
        chatbotEnabled: settings.chatbotEnabled,
        chatbotName: settings.chatbotName,
        welcomeMessage: settings.welcomeMessage,
        quickReplies: settings.quickReplies,
        suggestedQuestions: settings.suggestedQuestions,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function submitContact(req, res, next) {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'Name, email, subject, and message are required.' });
    }
    const contact = await ContactMessage.create({ name, email, phone, subject, message });
    await notifyAdmins({
      title: 'New Contact Inquiry',
      message: `${name} (${email}): ${subject}`,
      type: 'system',
      relatedEntityType: 'ContactMessage',
      relatedEntityId: contact._id,
    });
    return res.status(201).json({ success: true, message: 'Your message has been submitted to our team.', contact });
  } catch (err) {
    return next(err);
  }
}

async function subscribeNewsletter(req, res, next) {
  try {
    const { email } = req.body;
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Valid email address is required.' });
    }
    const normalized = email.trim().toLowerCase();
    let settings = await Setting.findOne({ key: 'platform' });
    if (!settings) settings = await Setting.create({ key: 'platform' });

    const exists = settings.newsletterSubscribers.some((s) => s.email === normalized);
    if (!exists) {
      settings.newsletterSubscribers.push({ email: normalized });
      await settings.save();
    }
    return res.json({ success: true, message: 'Subscribed to newsletter updates.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPublicStats,
  getPublicFaqs,
  getPublicReviews,
  getPublicSettings,
  submitContact,
  subscribeNewsletter,
};
