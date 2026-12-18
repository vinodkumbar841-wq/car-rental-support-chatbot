const PDFDocument = require('pdfkit');
const { Vehicle, Booking, Payment, Review, SupportTicket, ChatSession, Dealer } = require('../models');

async function getDashboard(req, res, next) {
  try {
    if (!req.dealer) return res.status(404).json({ success: false, message: 'Dealer profile not found.' });
    const dealerId = req.dealer._id;

    const [
      totalVehicles,
      availableVehicles,
      bookedVehicles,
      pendingBookings,
      confirmedBookings,
      completedBookings,
      openTickets,
    ] = await Promise.all([
      Vehicle.countDocuments({ dealerId }),
      Vehicle.countDocuments({ dealerId, availabilityStatus: 'available' }),
      Vehicle.countDocuments({ dealerId, availabilityStatus: 'booked' }),
      Booking.countDocuments({ dealerId, bookingStatus: 'pending' }),
      Booking.countDocuments({ dealerId, bookingStatus: { $in: ['confirmed', 'active'] } }),
      Booking.countDocuments({ dealerId, bookingStatus: 'completed' }),
      SupportTicket.countDocuments({ dealerId, status: { $in: ['open', 'in_progress', 'escalated'] } }),
    ]);

    return res.json({
      success: true,
      dealer: req.dealer,
      stats: {
        totalVehicles,
        availableVehicles,
        bookedVehicles,
        pendingBookings,
        confirmedBookings,
        completedBookings,
        totalEarnings: req.dealer.totalEarnings || 0,
        pendingSettlement: req.dealer.pendingSettlement || 0,
        openTickets,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getProfile(req, res) {
  return res.json({ success: true, dealer: req.dealer, user: req.user.toSafeJSON() });
}

async function updateProfile(req, res, next) {
  try {
    const dealer = await Dealer.findById(req.dealer._id);
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer profile not found.' });

    const { businessName, businessLicenseNumber, taxId, address, city, phone } = req.body;
    if (businessName) dealer.businessName = businessName.trim();
    if (businessLicenseNumber !== undefined) dealer.businessLicenseNumber = businessLicenseNumber.trim();
    if (taxId !== undefined) dealer.taxId = taxId.trim();
    if (address !== undefined) dealer.address = address.trim();
    if (city !== undefined) dealer.city = city.trim();
    if (phone !== undefined) dealer.phone = phone.trim();

    if (req.file) {
      dealer.documents.push({
        name: req.body.documentName || req.file.originalname,
        url: `/uploads/documents/${req.file.filename}`,
        status: 'pending',
      });
    }

    await dealer.save();
    return res.json({ success: true, dealer });
  } catch (err) {
    return next(err);
  }
}

async function listVehicles(req, res, next) {
  try {
    if (!req.dealer) return res.json({ success: true, vehicles: [] });
    const vehicles = await Vehicle.find({ dealerId: req.dealer._id }).sort({ createdAt: -1 });
    return res.json({ success: true, vehicles });
  } catch (err) {
    return next(err);
  }
}

async function listBookings(req, res, next) {
  try {
    if (!req.dealer) return res.json({ success: true, bookings: [] });
    const bookings = await Booking.find({ dealerId: req.dealer._id })
      .populate('customerId', 'fullName email phone profileImage')
      .populate('vehicleId', 'vehicleName brand model registrationNumber images pricePerDay')
      .sort({ createdAt: -1 });
    return res.json({ success: true, bookings });
  } catch (err) {
    return next(err);
  }
}

async function listCustomers(req, res, next) {
  try {
    if (!req.dealer) return res.json({ success: true, customers: [] });
    const bookings = await Booking.find({ dealerId: req.dealer._id })
      .populate('customerId', 'fullName email phone profileImage')
      .sort({ createdAt: -1 });

    const customerMap = new Map();
    bookings.forEach((b) => {
      if (!b.customerId) return;
      const key = String(b.customerId._id);
      if (!customerMap.has(key)) {
        customerMap.set(key, {
          ...b.customerId.toObject(),
          bookingsCount: 0,
          totalSpent: 0,
          lastBookingDate: b.createdAt,
        });
      }
      const entry = customerMap.get(key);
      entry.bookingsCount += 1;
      entry.totalSpent += b.totalPrice || 0;
    });

    return res.json({ success: true, customers: Array.from(customerMap.values()) });
  } catch (err) {
    return next(err);
  }
}

async function getEarnings(req, res, next) {
  try {
    if (!req.dealer) return res.json({ success: true, payments: [], summary: {} });
    const payments = await Payment.find({ dealerId: req.dealer._id })
      .populate('bookingId', 'bookingId pickupDate returnDate')
      .populate('customerId', 'fullName email')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      summary: {
        totalEarnings: req.dealer.totalEarnings || 0,
        pendingSettlement: req.dealer.pendingSettlement || 0,
        commissionRate: req.dealer.commissionRate || 10,
      },
      payments,
    });
  } catch (err) {
    return next(err);
  }
}

async function exportEarnings(req, res, next) {
  try {
    const payments = await Payment.find({ dealerId: req.dealer._id })
      .populate('bookingId', 'bookingId')
      .sort({ createdAt: -1 });

    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="dealer-earnings-report.pdf"');
    doc.pipe(res);
    doc.fontSize(18).text(`Earnings Report — ${req.dealer.businessName}`);
    doc.fontSize(11).text(`Total Earnings: Rs. ${req.dealer.totalEarnings || 0} | Pending Settlement: Rs. ${req.dealer.pendingSettlement || 0}`);
    doc.moveDown();

    if (payments.length === 0) {
      doc.text('No payment records found yet.');
    } else {
      payments.forEach((p, i) => {
        doc.fontSize(9).text(
          `${i + 1}. ${p.transactionId} | Booking: ${p.bookingId?.bookingId || 'N/A'} | Gross: Rs. ${p.amount} | Dealer Net: Rs. ${p.dealerEarnings} | Status: ${p.paymentStatus}`
        );
      });
    }
    doc.end();
  } catch (err) {
    return next(err);
  }
}

async function listReviews(req, res, next) {
  try {
    if (!req.dealer) return res.json({ success: true, reviews: [] });
    const reviews = await Review.find({ dealerId: req.dealer._id })
      .populate('customerId', 'fullName profileImage')
      .populate('vehicleId', 'vehicleName brand model')
      .sort({ createdAt: -1 });
    return res.json({ success: true, reviews });
  } catch (err) {
    return next(err);
  }
}

async function listEscalatedChats(req, res, next) {
  try {
    if (!req.dealer) return res.json({ success: true, sessions: [] });
    const sessions = await ChatSession.find({ dealerId: req.dealer._id })
      .populate('customerId', 'fullName email')
      .sort({ lastMessageAt: -1 });
    return res.json({ success: true, sessions });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getProfile,
  updateProfile,
  listVehicles,
  listBookings,
  listCustomers,
  getEarnings,
  exportEarnings,
  listReviews,
  listEscalatedChats,
};
