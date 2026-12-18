const PDFDocument = require('pdfkit');
const mongoose = require('mongoose');
const { Booking, Vehicle, Payment, Dealer, Setting } = require('../models');
const { notifyUser, notifyAdmins } = require('../services/notificationService');
const { logAudit } = require('../utils/auditLogger');

async function createBooking(req, res, next) {
  try {
    const { vehicleId, pickupLocation, dropLocation, pickupDate, returnDate, licenseReference } = req.body;
    if (!vehicleId || !pickupLocation || !dropLocation || !pickupDate || !returnDate) {
      return res.status(400).json({ success: false, message: 'All booking fields are required.' });
    }

    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ success: false, message: 'Return date must be after pickup date.' });
    }

    const vehicle = await Vehicle.findById(vehicleId).populate('dealerId');
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    if (vehicle.availabilityStatus !== 'available') {
      return res.status(400).json({ success: false, message: `Vehicle is currently ${vehicle.availabilityStatus}.` });
    }
    if (vehicle.dealerId?.approvalStatus !== 'approved') {
      return res.status(400).json({ success: false, message: 'Dealer for this vehicle is not currently approved.' });
    }

    const conflict = await Booking.findOne({
      vehicleId: vehicle._id,
      bookingStatus: { $in: ['pending', 'confirmed', 'active'] },
      pickupDate: { $lt: end },
      returnDate: { $gt: start },
    });
    if (conflict) {
      return res.status(409).json({ success: false, message: 'Vehicle is already reserved for those dates.' });
    }

    const days = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
    const totalPrice = days * vehicle.pricePerDay;

    const booking = await Booking.create({
      customerId: req.user._id,
      dealerId: vehicle.dealerId._id,
      vehicleId: vehicle._id,
      pickupLocation: pickupLocation.trim(),
      dropLocation: dropLocation.trim(),
      pickupDate: start,
      returnDate: end,
      days,
      pricePerDay: vehicle.pricePerDay,
      totalPrice,
      driverDetails: {
        verified: req.user.drivingLicense?.verificationStatus === 'verified',
        licenseReference: licenseReference || req.user.drivingLicense?.maskedNumber || '',
      },
    });

    await notifyUser({
      recipientId: req.user._id,
      recipientRole: 'customer',
      title: 'Booking Requested',
      message: `Booking ${booking.bookingId} for ${vehicle.vehicleName} has been submitted (₹${totalPrice}).`,
      type: 'booking',
      relatedEntityType: 'Booking',
      relatedEntityId: booking._id,
    });

    if (vehicle.dealerId?.userId) {
      await notifyUser({
        recipientId: vehicle.dealerId.userId,
        recipientRole: 'dealer',
        title: 'New Booking Request',
        message: `New booking ${booking.bookingId} for ${vehicle.vehicleName} from ${req.user.fullName}.`,
        type: 'booking',
        relatedEntityType: 'Booking',
        relatedEntityId: booking._id,
      });
    }

    await notifyAdmins({
      title: 'New Booking Created',
      message: `Booking ${booking.bookingId} (₹${totalPrice}) created by ${req.user.fullName}.`,
      type: 'booking',
      relatedEntityType: 'Booking',
      relatedEntityId: booking._id,
    });

    const populated = await Booking.findById(booking._id)
      .populate('vehicleId', 'vehicleName brand model images category pricePerDay location')
      .populate('dealerId', 'businessName city phone');

    return res.status(201).json({ success: true, booking: populated });
  } catch (err) {
    return next(err);
  }
}

async function listBookings(req, res, next) {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.bookingStatus = status;

    if (req.user.role === 'customer') {
      filter.customerId = req.user._id;
    } else if (req.user.role === 'dealer') {
      if (!req.dealer) return res.json({ success: true, bookings: [] });
      filter.dealerId = req.dealer._id;
    }

    const bookings = await Booking.find(filter)
      .populate('customerId', 'fullName email phone profileImage')
      .populate('dealerId', 'businessName city phone')
      .populate('vehicleId', 'vehicleName brand model images category pricePerDay location registrationNumber')
      .sort({ createdAt: -1 });

    return res.json({ success: true, bookings });
  } catch (err) {
    return next(err);
  }
}

async function findAuthorizedBooking(idOrCode, req) {
  const query = mongoose.Types.ObjectId.isValid(idOrCode)
    ? { _id: idOrCode }
    : { bookingId: String(idOrCode).trim().toUpperCase() };

  const booking = await Booking.findOne(query)
    .populate('customerId', 'fullName email phone profileImage')
    .populate('dealerId', 'businessName city phone userId')
    .populate('vehicleId', 'vehicleName brand model images category pricePerDay location registrationNumber');

  if (!booking) return { status: 404, error: 'Booking not found.' };

  if (req.user.role === 'customer' && String(booking.customerId._id) !== String(req.user._id)) {
    return { status: 403, error: 'Access denied to this booking.' };
  }
  if (req.user.role === 'dealer' && (!req.dealer || String(booking.dealerId._id) !== String(req.dealer._id))) {
    return { status: 403, error: 'Access denied to this dealer booking.' };
  }

  return { booking };
}

async function getBooking(req, res, next) {
  try {
    const result = await findAuthorizedBooking(req.params.id, req);
    if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    const payments = await Payment.find({ bookingId: result.booking._id }).sort({ createdAt: -1 });
    return res.json({ success: true, booking: result.booking, payments });
  } catch (err) {
    return next(err);
  }
}

async function updateBooking(req, res, next) {
  try {
    const result = await findAuthorizedBooking(req.params.id, req);
    if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    const booking = result.booking;

    const { pickupDate, returnDate, dropLocation, bookingStatus, pickupInstructions, returnInstructions, note } = req.body;

    if (req.user.role === 'customer') {
      if (!['pending', 'confirmed'].includes(booking.bookingStatus)) {
        return res.status(400).json({ success: false, message: 'Cannot modify booking in its current status.' });
      }
      const newStart = pickupDate ? new Date(pickupDate) : booking.pickupDate;
      const newEnd = returnDate ? new Date(returnDate) : booking.returnDate;
      if (Number.isNaN(newStart.getTime()) || Number.isNaN(newEnd.getTime()) || newEnd <= newStart) {
        return res.status(400).json({ success: false, message: 'Return date must be after pickup date.' });
      }
      const conflict = await Booking.findOne({
        _id: { $ne: booking._id },
        vehicleId: booking.vehicleId._id,
        bookingStatus: { $in: ['pending', 'confirmed', 'active'] },
        pickupDate: { $lt: newEnd },
        returnDate: { $gt: newStart },
      });
      if (conflict) {
        return res.status(409).json({ success: false, message: 'Vehicle is unavailable for the selected dates.' });
      }

      const days = Math.max(1, Math.ceil((newEnd - newStart) / (1000 * 60 * 60 * 24)));
      booking.modificationHistory.push({
        modifiedBy: req.user._id,
        previousPickupDate: booking.pickupDate,
        previousReturnDate: booking.returnDate,
        previousTotalPrice: booking.totalPrice,
        note: note || 'Customer modified booking',
      });
      booking.pickupDate = newStart;
      booking.returnDate = newEnd;
      booking.days = days;
      booking.totalPrice = days * booking.pricePerDay;
      if (dropLocation) booking.dropLocation = dropLocation.trim();
      await booking.save();

      await notifyUser({
        recipientId: booking.customerId._id,
        recipientRole: 'customer',
        title: 'Booking Modified',
        message: `Booking ${booking.bookingId} dates/details updated.`,
        type: 'booking',
        relatedEntityType: 'Booking',
        relatedEntityId: booking._id,
      });

      return res.json({ success: true, booking });
    }

    // Dealer or Admin status update
    if (bookingStatus) {
      booking.bookingStatus = bookingStatus;
      if (bookingStatus === 'active') {
        await Vehicle.findByIdAndUpdate(booking.vehicleId._id, { availabilityStatus: 'booked' });
      } else if (['completed', 'cancelled', 'rejected'].includes(bookingStatus)) {
        await Vehicle.findByIdAndUpdate(booking.vehicleId._id, { availabilityStatus: 'available' });
      }
    }
    if (pickupInstructions) booking.pickupInstructions = pickupInstructions;
    if (returnInstructions) booking.returnInstructions = returnInstructions;
    await booking.save();

    await notifyUser({
      recipientId: booking.customerId._id,
      recipientRole: 'customer',
      title: `Booking ${booking.bookingStatus.toUpperCase()}`,
      message: `Your booking ${booking.bookingId} status is now ${booking.bookingStatus}.`,
      type: 'booking',
      relatedEntityType: 'Booking',
      relatedEntityId: booking._id,
    });

    await logAudit({
      req,
      action: 'BOOKING_UPDATED',
      resourceType: 'Booking',
      resourceId: booking._id,
      details: { bookingStatus: booking.bookingStatus },
    });

    return res.json({ success: true, booking });
  } catch (err) {
    return next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const result = await findAuthorizedBooking(req.params.id, req);
    if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    const booking = result.booking;

    if (['completed', 'cancelled'].includes(booking.bookingStatus)) {
      return res.status(400).json({ success: false, message: `Booking is already ${booking.bookingStatus}.` });
    }

    booking.bookingStatus = 'cancelled';
    booking.cancellationReason = req.body.reason || `Cancelled by ${req.user.role}`;
    booking.cancelledBy = req.user.role;
    await booking.save();

    await Vehicle.findByIdAndUpdate(booking.vehicleId._id, { availabilityStatus: 'available' });

    await notifyUser({
      recipientId: booking.customerId._id,
      recipientRole: 'customer',
      title: 'Booking Cancelled',
      message: `Booking ${booking.bookingId} has been cancelled.`,
      type: 'booking',
      relatedEntityType: 'Booking',
      relatedEntityId: booking._id,
    });

    if (booking.dealerId?.userId) {
      await notifyUser({
        recipientId: booking.dealerId.userId,
        recipientRole: 'dealer',
        title: 'Booking Cancelled',
        message: `Booking ${booking.bookingId} was cancelled.`,
        type: 'booking',
        relatedEntityType: 'Booking',
        relatedEntityId: booking._id,
      });
    }

    return res.json({ success: true, booking });
  } catch (err) {
    return next(err);
  }
}

async function recordBookingPayment(req, res, next) {
  try {
    const result = await findAuthorizedBooking(req.params.id, req);
    if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    const booking = result.booking;

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Booking is already paid.' });
    }

    const dealer = await Dealer.findById(booking.dealerId._id);
    const commissionRate = dealer?.commissionRate ?? 10;
    const platformFee = Number(((booking.totalPrice * commissionRate) / 100).toFixed(2));
    const dealerEarnings = Number((booking.totalPrice - platformFee).toFixed(2));

    const payment = await Payment.create({
      bookingId: booking._id,
      customerId: booking.customerId._id,
      dealerId: booking.dealerId._id,
      amount: booking.totalPrice,
      paymentMethod: req.body.paymentMethod || 'card',
      paymentStatus: 'completed',
      platformFee,
      dealerEarnings,
      settlementStatus: 'pending',
      paidAt: new Date(),
      notes: req.body.notes || 'Payment confirmed',
    });

    booking.paymentStatus = 'paid';
    if (booking.bookingStatus === 'pending') {
      booking.bookingStatus = 'confirmed';
    }
    await booking.save();

    if (dealer) {
      dealer.totalEarnings = Number((dealer.totalEarnings + dealerEarnings).toFixed(2));
      dealer.pendingSettlement = Number((dealer.pendingSettlement + dealerEarnings).toFixed(2));
      await dealer.save();
    }

    await notifyUser({
      recipientId: booking.customerId._id,
      recipientRole: 'customer',
      title: 'Payment Confirmed',
      message: `Payment of ₹${payment.amount} (${payment.transactionId}) confirmed for booking ${booking.bookingId}.`,
      type: 'payment',
      relatedEntityType: 'Payment',
      relatedEntityId: payment._id,
    });

    if (booking.dealerId?.userId) {
      await notifyUser({
        recipientId: booking.dealerId.userId,
        recipientRole: 'dealer',
        title: 'Payment Received',
        message: `Payment received for booking ${booking.bookingId}. Your earnings: ₹${dealerEarnings}.`,
        type: 'payment',
        relatedEntityType: 'Payment',
        relatedEntityId: payment._id,
      });
    }

    return res.status(201).json({ success: true, payment, booking });
  } catch (err) {
    return next(err);
  }
}

async function downloadReceipt(req, res, next) {
  try {
    const result = await findAuthorizedBooking(req.params.id, req);
    if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    const booking = result.booking;
    const settings = await Setting.findOne({ key: 'platform' });
    const companyName = settings?.companyName || 'AureliaDrive AI Mobility';

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${booking.bookingId}.pdf"`);
    doc.pipe(res);

    doc.fontSize(20).fillColor('#0F172A').text(companyName, { align: 'left' });
    doc.fontSize(12).fillColor('#2563EB').text('Official Booking Confirmation & Receipt');
    doc.moveDown();

    doc.fontSize(10).fillColor('#334155');
    doc.text(`Booking Reference: ${booking.bookingId}`);
    doc.text(`Booking Status: ${booking.bookingStatus.toUpperCase()}`);
    doc.text(`Payment Status: ${booking.paymentStatus.toUpperCase()}`);
    doc.text(`Issued Date: ${new Date().toISOString().slice(0, 10)}`);
    doc.moveDown();

    doc.fontSize(12).fillColor('#0F172A').text('Customer & Dealer Details');
    doc.fontSize(10).fillColor('#334155');
    doc.text(`Customer: ${booking.customerId?.fullName || 'N/A'} (${booking.customerId?.email || ''})`);
    doc.text(`Dealer: ${booking.dealerId?.businessName || 'N/A'} (${booking.dealerId?.city || ''})`);
    doc.moveDown();

    doc.fontSize(12).fillColor('#0F172A').text('Rental Summary');
    doc.fontSize(10).fillColor('#334155');
    doc.text(`Vehicle: ${booking.vehicleId?.vehicleName || ''} (${booking.vehicleId?.brand || ''} ${booking.vehicleId?.model || ''})`);
    doc.text(`Pickup Location: ${booking.pickupLocation}`);
    doc.text(`Drop-off Location: ${booking.dropLocation}`);
    doc.text(`Pickup Date: ${new Date(booking.pickupDate).toISOString().slice(0, 10)}`);
    doc.text(`Return Date: ${new Date(booking.returnDate).toISOString().slice(0, 10)}`);
    doc.text(`Duration: ${booking.days} day(s) @ Rs. ${booking.pricePerDay}/day`);
    doc.moveDown();

    doc.fontSize(14).fillColor('#2563EB').text(`Total Amount: Rs. ${booking.totalPrice.toFixed(2)}`);
    doc.moveDown();
    doc.fontSize(9).fillColor('#64748B').text(`Pickup Instructions: ${booking.pickupInstructions}`);
    doc.text(`Return Instructions: ${booking.returnInstructions}`);

    doc.end();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createBooking,
  listBookings,
  getBooking,
  updateBooking,
  cancelBooking,
  recordBookingPayment,
  downloadReceipt,
};
