const mongoose = require('mongoose');
const { Booking, Dealer, Payment } = require('../models');
const { notifyUser } = require('../services/notificationService');
const { logAudit } = require('../utils/auditLogger');
const {
  isRazorpayConfigured,
  getRazorpayPublicConfig,
  createRazorpayOrder,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  fetchRazorpayPayment,
} = require('../services/razorpayService');

async function findAuthorizedBooking(identifier, user) {
  const query = mongoose.Types.ObjectId.isValid(identifier)
    ? { _id: identifier }
    : { bookingId: String(identifier || '').trim().toUpperCase() };

  const booking = await Booking.findOne(query)
    .populate('customerId', 'fullName email phone')
    .populate('dealerId', 'businessName userId commissionRate')
    .populate('vehicleId', 'vehicleName brand model');

  if (!booking) return { error: 'Booking not found.', status: 404 };
  if (user.role === 'customer' && String(booking.customerId._id) !== String(user._id)) {
    return { error: 'Access denied to this booking.', status: 403 };
  }
  if (user.role === 'dealer') {
    return { error: 'Dealers cannot initiate customer payments.', status: 403 };
  }
  return { booking };
}

function mapRazorpayMethod(method) {
  if (['card', 'upi', 'wallet', 'netbanking'].includes(method)) return method;
  if (method === 'emandate' || method === 'bank_transfer') return 'bank_transfer';
  return 'card';
}

async function finalizePaidBooking({ booking, payment, paymentMethod, razorpayOrderId, razorpayPaymentId, razorpaySignature, gatewayResponse, req }) {
  const dealer = await Dealer.findById(booking.dealerId._id || booking.dealerId);
  const commissionRate = dealer?.commissionRate ?? 10;
  const platformFee = Number(((booking.totalPrice * commissionRate) / 100).toFixed(2));
  const dealerEarnings = Number((booking.totalPrice - platformFee).toFixed(2));

  let savedPayment = payment;
  if (savedPayment) {
    savedPayment.paymentStatus = 'completed';
    savedPayment.paymentMethod = paymentMethod || savedPayment.paymentMethod || 'card';
    savedPayment.gateway = 'razorpay';
    savedPayment.razorpayOrderId = razorpayOrderId || savedPayment.razorpayOrderId;
    savedPayment.razorpayPaymentId = razorpayPaymentId || savedPayment.razorpayPaymentId;
    if (razorpaySignature) savedPayment.razorpaySignature = razorpaySignature;
    if (gatewayResponse) savedPayment.gatewayResponse = gatewayResponse;
    savedPayment.platformFee = platformFee;
    savedPayment.dealerEarnings = dealerEarnings;
    savedPayment.paidAt = new Date();
    savedPayment.notes = `Razorpay verified (${razorpayPaymentId})`;
    await savedPayment.save();
  } else {
    savedPayment = await Payment.create({
      bookingId: booking._id,
      customerId: booking.customerId._id || booking.customerId,
      dealerId: booking.dealerId._id || booking.dealerId,
      amount: booking.totalPrice,
      currency: 'INR',
      paymentMethod: paymentMethod || 'card',
      gateway: 'razorpay',
      razorpayOrderId: razorpayOrderId || '',
      razorpayPaymentId: razorpayPaymentId || '',
      razorpaySignature: razorpaySignature || '',
      gatewayResponse: gatewayResponse || null,
      paymentStatus: 'completed',
      platformFee,
      dealerEarnings,
      settlementStatus: 'pending',
      paidAt: new Date(),
      notes: `Razorpay verified (${razorpayPaymentId})`,
    });
  }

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
    recipientId: booking.customerId._id || booking.customerId,
    recipientRole: 'customer',
    title: 'Razorpay Payment Confirmed',
    message: `Payment of ₹${savedPayment.amount} (${savedPayment.transactionId}) confirmed via Razorpay for booking ${booking.bookingId}.`,
    type: 'payment',
    relatedEntityType: 'Payment',
    relatedEntityId: savedPayment._id,
  });

  if (booking.dealerId?.userId) {
    await notifyUser({
      recipientId: booking.dealerId.userId,
      recipientRole: 'dealer',
      title: 'Payment Received',
      message: `Razorpay payment received for booking ${booking.bookingId}. Your earnings: ₹${dealerEarnings}.`,
      type: 'payment',
      relatedEntityType: 'Payment',
      relatedEntityId: savedPayment._id,
    });
  }

  if (req) {
    await logAudit({
      req,
      action: 'RAZORPAY_PAYMENT_VERIFIED',
      resourceType: 'Payment',
      resourceId: savedPayment._id,
      details: { bookingId: booking.bookingId, razorpayOrderId, razorpayPaymentId, amount: savedPayment.amount },
    });
  }

  return savedPayment;
}

async function getPaymentConfig(_req, res) {
  return res.json({
    success: true,
    razorpay: getRazorpayPublicConfig(),
  });
}

async function createOrder(req, res, next) {
  try {
    const { bookingId } = req.body;
    if (!bookingId) {
      return res.status(400).json({ success: false, message: 'bookingId is required.' });
    }

    const found = await findAuthorizedBooking(bookingId, req.user);
    if (found.error) return res.status(found.status).json({ success: false, message: found.error });
    const booking = found.booking;

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'This booking is already paid.' });
    }
    if (['cancelled', 'rejected'].includes(booking.bookingStatus)) {
      return res.status(400).json({ success: false, message: `Cannot pay for a ${booking.bookingStatus} booking.` });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        configured: false,
        message: 'Razorpay is not configured on this server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.',
      });
    }

    const order = await createRazorpayOrder({
      amountInInr: booking.totalPrice,
      receipt: booking.bookingId,
      notes: {
        bookingCode: booking.bookingId,
        bookingMongoId: booking._id.toString(),
        customerId: booking.customerId._id.toString(),
      },
    });

    await Payment.findOneAndUpdate(
      { bookingId: booking._id, paymentStatus: 'pending', gateway: 'razorpay' },
      {
        $set: {
          customerId: booking.customerId._id,
          dealerId: booking.dealerId._id,
          amount: booking.totalPrice,
          currency: 'INR',
          gateway: 'razorpay',
          razorpayOrderId: order.id,
          paymentStatus: 'pending',
          notes: `Razorpay order ${order.id} created`,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(201).json({
      success: true,
      configured: true,
      keyId: process.env.RAZORPAY_KEY_ID,
      order,
      booking: {
        _id: booking._id,
        bookingId: booking.bookingId,
        totalPrice: booking.totalPrice,
        vehicleName: booking.vehicleId?.vehicleName || 'Car Rental',
      },
      prefill: {
        name: booking.customerId?.fullName || '',
        email: booking.customerId?.email || '',
        contact: booking.customerId?.phone || '',
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!bookingId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'bookingId, razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
      });
    }

    const found = await findAuthorizedBooking(bookingId, req.user);
    if (found.error) return res.status(found.status).json({ success: false, message: found.error });
    const booking = found.booking;

    if (booking.paymentStatus === 'paid') {
      const existing = await Payment.findOne({ bookingId: booking._id, paymentStatus: 'completed' });
      return res.json({ success: true, message: 'Booking already paid.', payment: existing, booking });
    }

    const isValid = verifyRazorpayPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Razorpay payment signature verification failed. Payment could not be verified.',
      });
    }

    const gatewayInfo = await fetchRazorpayPayment(razorpay_payment_id);
    const paymentMethod = mapRazorpayMethod(gatewayInfo?.method);
    const pendingPayment = await Payment.findOne({
      bookingId: booking._id,
      razorpayOrderId: razorpay_order_id,
    });

    const payment = await finalizePaidBooking({
      booking,
      payment: pendingPayment,
      paymentMethod,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      gatewayResponse: gatewayInfo,
      req,
    });

    return res.json({
      success: true,
      message: `Payment verified successfully for booking ${booking.bookingId}.`,
      payment,
      booking,
    });
  } catch (err) {
    return next(err);
  }
}

async function handleWebhook(req, res, next) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);

    if (process.env.RAZORPAY_WEBHOOK_SECRET) {
      const valid = verifyRazorpayWebhookSignature({ rawBody, signature });
      if (!valid) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
      }
    } else if (!signature) {
      return res.status(400).json({ success: false, message: 'Missing Razorpay webhook signature.' });
    }

    const event = req.body?.event;
    const entity = req.body?.payload?.payment?.entity;
    if (!entity) return res.json({ success: true, received: true });

    if (event === 'payment.captured') {
      const pending = await Payment.findOne({ razorpayOrderId: entity.order_id });
      if (pending && pending.paymentStatus !== 'completed') {
        const booking = await Booking.findById(pending.bookingId)
          .populate('customerId', 'fullName email phone')
          .populate('dealerId', 'businessName userId commissionRate');
        if (booking && booking.paymentStatus !== 'paid') {
          await finalizePaidBooking({
            booking,
            payment: pending,
            paymentMethod: mapRazorpayMethod(entity.method),
            razorpayOrderId: entity.order_id,
            razorpayPaymentId: entity.id,
            gatewayResponse: entity,
          });
        }
      }
    } else if (event === 'payment.failed') {
      await Payment.findOneAndUpdate(
        { razorpayOrderId: entity.order_id, paymentStatus: 'pending' },
        { $set: { paymentStatus: 'failed', notes: entity.error_description || 'Razorpay payment failed' } }
      );
    }

    return res.json({ success: true, received: true });
  } catch (err) {
    return next(err);
  }
}

async function getMyPayments(req, res, next) {
  try {
    const payments = await Payment.find({ customerId: req.user._id })
      .populate('bookingId', 'bookingId vehicleId pickupDate returnDate bookingStatus')
      .sort({ createdAt: -1 });
    return res.json({ success: true, payments });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPaymentConfig,
  createOrder,
  verifyPayment,
  handleWebhook,
  getMyPayments,
};
