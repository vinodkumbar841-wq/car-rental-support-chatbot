const { Booking, Payment, SupportTicket, Review, Vehicle, User, ChatSession } = require('../models');

async function getDashboard(req, res, next) {
  try {
    const customerId = req.user._id;
    const now = new Date();

    const [
      totalBookings,
      activeBookings,
      upcomingRentals,
      completedRentals,
      openTickets,
      recentBookings,
      recentChats,
    ] = await Promise.all([
      Booking.countDocuments({ customerId }),
      Booking.countDocuments({ customerId, bookingStatus: { $in: ['confirmed', 'active'] } }),
      Booking.countDocuments({ customerId, bookingStatus: { $in: ['pending', 'confirmed'] }, pickupDate: { $gte: now } }),
      Booking.countDocuments({ customerId, bookingStatus: 'completed' }),
      SupportTicket.countDocuments({ customerId, status: { $in: ['open', 'in_progress', 'waiting_customer', 'escalated'] } }),
      Booking.find({ customerId })
        .populate('vehicleId', 'vehicleName brand model images location pricePerDay')
        .sort({ createdAt: -1 })
        .limit(5),
      ChatSession.find({ customerId }).sort({ lastMessageAt: -1 }).limit(5),
    ]);

    return res.json({
      success: true,
      stats: {
        totalBookings,
        activeBookings,
        upcomingRentals,
        completedRentals,
        openTickets,
      },
      recentBookings,
      recentChats,
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleFavorite(req, res, next) {
  try {
    const { vehicleId } = req.params;
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found.' });

    const user = await User.findById(req.user._id);
    const exists = user.favorites.some((id) => String(id) === String(vehicleId));
    if (exists) {
      user.favorites = user.favorites.filter((id) => String(id) !== String(vehicleId));
    } else {
      user.favorites.push(vehicleId);
    }
    await user.save();

    return res.json({ success: true, isFavorite: !exists, favorites: user.favorites });
  } catch (err) {
    return next(err);
  }
}

async function getFavorites(req, res, next) {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'favorites',
      populate: { path: 'dealerId', select: 'businessName city' },
    });
    return res.json({ success: true, favorites: user.favorites || [] });
  } catch (err) {
    return next(err);
  }
}

async function getPayments(req, res, next) {
  try {
    const payments = await Payment.find({ customerId: req.user._id })
      .populate('bookingId', 'bookingId pickupDate returnDate bookingStatus')
      .sort({ createdAt: -1 });
    return res.json({ success: true, payments });
  } catch (err) {
    return next(err);
  }
}

async function createReview(req, res, next) {
  try {
    const { bookingId, rating, title, comment } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    if (String(booking.customerId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You can only review your own bookings.' });
    }
    if (!['confirmed', 'active', 'completed'].includes(booking.bookingStatus)) {
      return res.status(400).json({ success: false, message: 'Reviews are allowed only for confirmed or completed bookings.' });
    }

    const existing = await Review.findOne({ bookingId: booking._id });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this booking.' });
    }

    const review = await Review.create({
      customerId: req.user._id,
      vehicleId: booking.vehicleId,
      dealerId: booking.dealerId,
      bookingId: booking._id,
      rating: Math.min(5, Math.max(1, Number(rating))),
      title: title?.trim() || '',
      comment: comment.trim(),
      isVerifiedBooking: true,
      isApproved: true,
    });

    // Recalculate vehicle rating
    const stats = await Review.aggregate([
      { $match: { vehicleId: booking.vehicleId, isApproved: true } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats[0]) {
      await Vehicle.findByIdAndUpdate(booking.vehicleId, {
        rating: Number(stats[0].avg.toFixed(1)),
        totalReviews: stats[0].count,
      });
    }

    return res.status(201).json({ success: true, review });
  } catch (err) {
    return next(err);
  }
}

async function listMyReviews(req, res, next) {
  try {
    const reviews = await Review.find({ customerId: req.user._id })
      .populate('vehicleId', 'vehicleName brand model')
      .populate('bookingId', 'bookingId')
      .sort({ createdAt: -1 });
    return res.json({ success: true, reviews });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  toggleFavorite,
  getFavorites,
  getPayments,
  createReview,
  listMyReviews,
};
