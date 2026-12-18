const mongoose = require('mongoose');
const {
  Vehicle,
  Booking,
  Payment,
  KnowledgeBase,
  FAQ,
  SupportTicket,
  ChatSession,
  Setting,
  Dealer,
} = require('../models');
const { notifyUser, notifyAdmins, getSocketIO } = require('../services/notificationService');

const TOOL_DECLARATIONS = [
  {
    name: 'check_vehicle_availability',
    description: 'Check whether a specific vehicle or vehicles at a location are available between pickupDate and returnDate.',
    parameters: {
      type: 'object',
      properties: {
        vehicleId: { type: 'string', description: 'Optional MongoDB Vehicle ID or registration number' },
        pickupLocation: { type: 'string', description: 'Pickup city or location' },
        pickupDate: { type: 'string', description: 'ISO date string YYYY-MM-DD' },
        returnDate: { type: 'string', description: 'ISO date string YYYY-MM-DD' },
        category: { type: 'string', description: 'Optional category: Sedan, SUV, Luxury, Electric, Sports, Van, Compact' },
      },
      required: ['pickupDate', 'returnDate'],
    },
  },
  {
    name: 'search_vehicles',
    description: 'Search real vehicles in MongoDB using optional filters such as category, fuelType, transmission, seats, location, and maxPricePerDay.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search text for brand, model, or vehicle name' },
        category: { type: 'string', description: 'Sedan, SUV, Luxury, Electric, Sports, Van, Compact' },
        fuelType: { type: 'string', description: 'Petrol, Diesel, Electric, Hybrid' },
        transmission: { type: 'string', description: 'Automatic or Manual' },
        minSeats: { type: 'number', description: 'Minimum number of seats' },
        minPrice: { type: 'number', description: 'Minimum price per day' },
        maxPrice: { type: 'number', description: 'Maximum price per day' },
        location: { type: 'string', description: 'Pickup location or city' },
        sortBy: { type: 'string', description: 'Sort order: price_asc, price_desc, rating, newest' },
        limit: { type: 'number', description: 'Max vehicles to return (default 6)' },
      },
    },
  },
  {
    name: 'get_vehicle_details',
    description: 'Get full specifications, pricing, dealer info, and availability for a single vehicle by ID.',
    parameters: {
      type: 'object',
      properties: {
        vehicleId: { type: 'string', description: 'MongoDB Vehicle ObjectId' },
      },
      required: ['vehicleId'],
    },
  },
  {
    name: 'create_booking',
    description: 'Create a real car rental booking for the authenticated customer after verifying dates and availability.',
    parameters: {
      type: 'object',
      properties: {
        vehicleId: { type: 'string', description: 'MongoDB Vehicle ObjectId' },
        pickupLocation: { type: 'string', description: 'Pickup location' },
        dropLocation: { type: 'string', description: 'Drop-off location' },
        pickupDate: { type: 'string', description: 'Pickup date YYYY-MM-DD' },
        returnDate: { type: 'string', description: 'Return date YYYY-MM-DD' },
        driverLicenseRef: { type: 'string', description: 'Optional masked/reference license string' },
      },
      required: ['vehicleId', 'pickupLocation', 'dropLocation', 'pickupDate', 'returnDate'],
    },
  },
  {
    name: 'get_booking_status',
    description: 'Get booking status, dates, pickup/return instructions, and vehicle details for a booking belonging to the authenticated customer.',
    parameters: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', description: 'Human-readable Booking ID (e.g. BK-XXXXXX) or MongoDB ID' },
      },
      required: ['bookingId'],
    },
  },
  {
    name: 'modify_booking',
    description: 'Modify dates or drop-off location of an existing pending/confirmed booking owned by the authenticated customer.',
    parameters: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', description: 'Booking ID (BK-XXXXXX or ObjectId)' },
        pickupDate: { type: 'string', description: 'New pickup date YYYY-MM-DD' },
        returnDate: { type: 'string', description: 'New return date YYYY-MM-DD' },
        dropLocation: { type: 'string', description: 'Updated drop-off location' },
        note: { type: 'string', description: 'Reason for modification' },
      },
      required: ['bookingId'],
    },
  },
  {
    name: 'request_booking_cancellation',
    description: 'Cancel a booking owned by the authenticated customer.',
    parameters: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', description: 'Booking ID (BK-XXXXXX or ObjectId)' },
        reason: { type: 'string', description: 'Reason for cancellation' },
      },
      required: ['bookingId'],
    },
  },
  {
    name: 'get_rental_policy',
    description: 'Retrieve verified company rental policies and FAQs from the MongoDB knowledge base.',
    parameters: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Policy topic such as rental_requirements, licence, age, deposit, fuel, insurance, cancellation, refunds, late_returns, charges, pickup_dropoff, emergency, or keyword query',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'create_support_ticket',
    description: 'Create a real customer support ticket in MongoDB and notify administrators.',
    parameters: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Short summary of the issue' },
        description: { type: 'string', description: 'Detailed description of the issue' },
        category: {
          type: 'string',
          description: 'booking, payment, refund, vehicle, technical, emergency, general, other',
        },
        priority: {
          type: 'string',
          description: 'low, medium, high, urgent',
        },
        bookingId: { type: 'string', description: 'Optional Booking ID (BK-XXXXXX or ObjectId)' },
      },
      required: ['subject', 'description'],
    },
  },
  {
    name: 'escalate_to_human',
    description: 'Escalate the active chat session to a human support agent and transfer conversation context.',
    parameters: {
      type: 'object',
      properties: {
        reason: { type: 'string', description: 'Reason for escalating to human support' },
        issueCategory: { type: 'string', description: 'Category of the issue' },
        priority: { type: 'string', description: 'low, medium, high, urgent' },
        bookingId: { type: 'string', description: 'Optional related Booking ID' },
      },
      required: ['reason'],
    },
  },
  {
    name: 'get_customer_booking_history',
    description: 'List bookings belonging to the currently authenticated customer.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', description: 'Optional status filter: pending, confirmed, active, completed, cancelled' },
      },
    },
  },
  {
    name: 'get_payment_status',
    description: 'Check payment status and transaction info for a booking owned by the authenticated customer.',
    parameters: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', description: 'Booking ID (BK-XXXXXX or ObjectId)' },
      },
      required: ['bookingId'],
    },
  },
  {
    name: 'get_rental_quote',
    description: 'Calculate exact multi-day rental price quotes for available vehicles between pickupDate and returnDate.',
    parameters: {
      type: 'object',
      properties: {
        vehicleId: { type: 'string', description: 'Optional specific Vehicle ID' },
        category: { type: 'string', description: 'Optional category: Sedan, SUV, Luxury, Electric, Sports, Van, Compact' },
        fuelType: { type: 'string', description: 'Optional fuel type: Petrol, Diesel, Electric, Hybrid' },
        location: { type: 'string', description: 'Optional city or pickup location' },
        pickupDate: { type: 'string', description: 'Pickup date YYYY-MM-DD' },
        returnDate: { type: 'string', description: 'Return date YYYY-MM-DD' },
      },
      required: ['pickupDate', 'returnDate'],
    },
  },
  {
    name: 'compare_vehicles',
    description: 'Compare 2 to 3 vehicles side by side using real specifications, pricing, fuel type, seats, and range from MongoDB.',
    parameters: {
      type: 'object',
      properties: {
        queries: {
          type: 'array',
          description: 'Array of 2-3 vehicle names, brands, or categories to compare (e.g. ["Tesla Model 3", "BMW 530i"])',
          items: { type: 'string' },
        },
      },
      required: ['queries'],
    },
  },
];

async function findCustomerBooking(bookingIdentifier, user) {
  if (!user) return { error: 'Authentication required to access personal booking details. Please log in first.' };

  const query = mongoose.Types.ObjectId.isValid(bookingIdentifier)
    ? { _id: bookingIdentifier }
    : { bookingId: String(bookingIdentifier).trim().toUpperCase() };

  const booking = await Booking.findOne(query)
    .populate('vehicleId', 'vehicleName brand model category pricePerDay location images transmission fuelType seats')
    .populate('dealerId', 'businessName phone city');

  if (!booking) {
    return { error: `No booking found with reference "${bookingIdentifier}".` };
  }

  if (user.role === 'customer' && String(booking.customerId) !== String(user._id)) {
    return { error: 'Unauthorized: you can only access your own bookings.' };
  }

  return { booking };
}

async function hasDateOverlap(vehicleId, pickupDate, returnDate, excludeBookingId = null) {
  const filter = {
    vehicleId,
    bookingStatus: { $in: ['pending', 'confirmed', 'active'] },
    pickupDate: { $lt: returnDate },
    returnDate: { $gt: pickupDate },
  };
  if (excludeBookingId) {
    filter._id = { $ne: excludeBookingId };
  }
  const conflict = await Booking.findOne(filter).select('_id bookingId');
  return Boolean(conflict);
}

function summarizeVehicle(v) {
  return {
    id: v._id.toString(),
    vehicleName: v.vehicleName,
    brand: v.brand,
    model: v.model,
    year: v.year,
    category: v.category,
    fuelType: v.fuelType,
    transmission: v.transmission,
    seats: v.seats,
    pricePerDay: v.pricePerDay,
    location: v.location,
    availabilityStatus: v.availabilityStatus,
    image: v.images?.[0] || '',
    rating: v.rating,
    dealerName: v.dealerId?.businessName || '',
  };
}

async function executeTool(name, args = {}, context = {}) {
  const { user, session, collectArtifacts } = context;

  switch (name) {
    case 'search_vehicles': {
      const filter = { availabilityStatus: 'available' };
      if (args.category) filter.category = new RegExp(`^${args.category}$`, 'i');
      if (args.fuelType) filter.fuelType = new RegExp(`^${args.fuelType}$`, 'i');
      if (args.transmission) filter.transmission = new RegExp(`^${args.transmission}$`, 'i');
      if (args.minSeats) filter.seats = { $gte: Number(args.minSeats) };
      if (args.location) filter.location = new RegExp(args.location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      if (args.minPrice || args.maxPrice) {
        filter.pricePerDay = {};
        if (args.minPrice) filter.pricePerDay.$gte = Number(args.minPrice);
        if (args.maxPrice) filter.pricePerDay.$lte = Number(args.maxPrice);
      }
      if (args.query) {
        const regex = new RegExp(args.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ vehicleName: regex }, { brand: regex }, { model: regex }, { category: regex }];
      }

      const approvedDealers = await Dealer.find({ approvalStatus: 'approved' }).select('_id');
      if (approvedDealers.length > 0) {
        filter.dealerId = { $in: approvedDealers.map((d) => d._id) };
      }

      const sortMap = {
        price_asc: { pricePerDay: 1 },
        price_desc: { pricePerDay: -1 },
        rating: { rating: -1, pricePerDay: 1 },
        newest: { createdAt: -1 },
      };
      const sortSpec = sortMap[args.sortBy] || { createdAt: -1 };

      const limit = Math.min(Number(args.limit) || 6, 12);
      const vehicles = await Vehicle.find(filter)
        .populate('dealerId', 'businessName city approvalStatus')
        .sort(sortSpec)
        .limit(limit);

      const summaries = vehicles.map(summarizeVehicle);
      if (collectArtifacts && summaries.length > 0) {
        collectArtifacts.vehicles = summaries;
      }
      return {
        found: summaries.length,
        vehicles: summaries,
        message: summaries.length
          ? `Found ${summaries.length} matching vehicle(s).`
          : 'No available vehicles matched your criteria in our database.',
      };
    }

    case 'check_vehicle_availability': {
      const start = new Date(args.pickupDate);
      const end = new Date(args.returnDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        return { available: false, error: 'Please provide valid pickupDate and returnDate (returnDate must be after pickupDate).' };
      }

      if (args.vehicleId) {
        const query = mongoose.Types.ObjectId.isValid(args.vehicleId)
          ? { _id: args.vehicleId }
          : { registrationNumber: String(args.vehicleId).toUpperCase() };
        const vehicle = await Vehicle.findOne(query).populate('dealerId', 'businessName approvalStatus');
        if (!vehicle) return { available: false, error: 'Vehicle not found.' };
        if (vehicle.availabilityStatus !== 'available') {
          return { available: false, vehicle: summarizeVehicle(vehicle), reason: `Vehicle status is currently ${vehicle.availabilityStatus}.` };
        }
        const overlap = await hasDateOverlap(vehicle._id, start, end);
        return {
          available: !overlap,
          vehicle: summarizeVehicle(vehicle),
          reason: overlap ? 'Vehicle already has an overlapping booking for those dates.' : 'Vehicle is available for your selected dates.',
        };
      }

      const filter = { availabilityStatus: 'available' };
      if (args.pickupLocation) {
        filter.location = new RegExp(args.pickupLocation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      }
      if (args.category) filter.category = new RegExp(`^${args.category}$`, 'i');

      const candidates = await Vehicle.find(filter).populate('dealerId', 'businessName').limit(15);
      const availableVehicles = [];
      for (const v of candidates) {
        // eslint-disable-next-line no-await-in-loop
        const overlap = await hasDateOverlap(v._id, start, end);
        if (!overlap) availableVehicles.push(summarizeVehicle(v));
      }

      if (collectArtifacts && availableVehicles.length > 0) {
        collectArtifacts.vehicles = availableVehicles.slice(0, 6);
      }

      return {
        availableCount: availableVehicles.length,
        vehicles: availableVehicles.slice(0, 6),
      };
    }

    case 'get_vehicle_details': {
      if (!mongoose.Types.ObjectId.isValid(args.vehicleId)) {
        return { error: 'Invalid vehicle ID format.' };
      }
      const vehicle = await Vehicle.findById(args.vehicleId).populate('dealerId', 'businessName city rating approvalStatus');
      if (!vehicle) return { error: 'Vehicle not found.' };
      const detail = {
        ...summarizeVehicle(vehicle),
        specifications: vehicle.specifications,
        pickupLocations: vehicle.pickupLocations,
        images: vehicle.images,
      };
      if (collectArtifacts) {
        collectArtifacts.vehicles = [summarizeVehicle(vehicle)];
      }
      return { vehicle: detail };
    }

    case 'create_booking': {
      if (!user) {
        return { error: 'Please sign in to your customer account before creating a booking.' };
      }
      if (user.role !== 'customer') {
        return { error: 'Only customer accounts can create rental bookings.' };
      }
      if (!mongoose.Types.ObjectId.isValid(args.vehicleId)) {
        return { error: 'Invalid vehicleId.' };
      }

      const start = new Date(args.pickupDate);
      const end = new Date(args.returnDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        return { error: 'Return date must be after pickup date.' };
      }

      const vehicle = await Vehicle.findById(args.vehicleId).populate('dealerId');
      if (!vehicle) return { error: 'Vehicle not found.' };
      if (vehicle.availabilityStatus !== 'available') {
        return { error: `Vehicle is currently ${vehicle.availabilityStatus}.` };
      }
      if (vehicle.dealerId?.approvalStatus !== 'approved') {
        return { error: 'Vehicle dealer is not currently approved.' };
      }

      const overlap = await hasDateOverlap(vehicle._id, start, end);
      if (overlap) {
        return { error: 'Selected vehicle is already booked during those dates.' };
      }

      const days = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      const totalPrice = days * vehicle.pricePerDay;

      const booking = await Booking.create({
        customerId: user._id,
        dealerId: vehicle.dealerId._id,
        vehicleId: vehicle._id,
        pickupLocation: args.pickupLocation.trim(),
        dropLocation: args.dropLocation.trim(),
        pickupDate: start,
        returnDate: end,
        days,
        pricePerDay: vehicle.pricePerDay,
        totalPrice,
        bookingStatus: 'pending',
        paymentStatus: 'pending',
        driverDetails: {
          verified: user.drivingLicense?.verificationStatus === 'verified',
          licenseReference: args.driverLicenseRef ? 'PROVIDED' : user.drivingLicense?.maskedNumber || '',
        },
      });

      if (session) {
        session.bookingId = booking._id;
        await session.save();
      }

      await notifyUser({
        recipientId: user._id,
        recipientRole: 'customer',
        title: 'Booking Created',
        message: `Booking ${booking.bookingId} for ${vehicle.vehicleName} has been submitted (Total: ₹${totalPrice}).`,
        type: 'booking',
        relatedEntityType: 'Booking',
        relatedEntityId: booking._id,
      });

      if (vehicle.dealerId?.userId) {
        await notifyUser({
          recipientId: vehicle.dealerId.userId,
          recipientRole: 'dealer',
          title: 'New Booking Request',
          message: `New booking ${booking.bookingId} for ${vehicle.vehicleName} (₹${totalPrice}).`,
          type: 'booking',
          relatedEntityType: 'Booking',
          relatedEntityId: booking._id,
        });
      }

      await notifyAdmins({
        title: 'New Booking Submitted',
        message: `Booking ${booking.bookingId} created via AI Support Chatbot.`,
        type: 'booking',
        relatedEntityType: 'Booking',
        relatedEntityId: booking._id,
      });

      const bookingInfo = {
        bookingId: booking.bookingId,
        vehicleName: vehicle.vehicleName,
        pickupLocation: booking.pickupLocation,
        dropLocation: booking.dropLocation,
        pickupDate: booking.pickupDate,
        returnDate: booking.returnDate,
        days: booking.days,
        totalPrice: booking.totalPrice,
        bookingStatus: booking.bookingStatus,
        paymentStatus: booking.paymentStatus,
      };
      if (collectArtifacts) {
        collectArtifacts.booking = bookingInfo;
      }

      return { success: true, booking: bookingInfo };
    }

    case 'get_booking_status': {
      const res = await findCustomerBooking(args.bookingId, user);
      if (res.error) return res;
      const b = res.booking;
      const bookingInfo = {
        bookingId: b.bookingId,
        vehicleName: b.vehicleId?.vehicleName || 'Vehicle',
        pickupLocation: b.pickupLocation,
        dropLocation: b.dropLocation,
        pickupDate: b.pickupDate,
        returnDate: b.returnDate,
        days: b.days,
        totalPrice: b.totalPrice,
        bookingStatus: b.bookingStatus,
        paymentStatus: b.paymentStatus,
        pickupInstructions: b.pickupInstructions,
        returnInstructions: b.returnInstructions,
      };
      if (collectArtifacts) {
        collectArtifacts.booking = bookingInfo;
      }
      return { booking: bookingInfo };
    }

    case 'modify_booking': {
      const res = await findCustomerBooking(args.bookingId, user);
      if (res.error) return res;
      const b = res.booking;

      if (!['pending', 'confirmed'].includes(b.bookingStatus)) {
        return { error: `Booking ${b.bookingId} cannot be modified in status '${b.bookingStatus}'.` };
      }

      const newStart = args.pickupDate ? new Date(args.pickupDate) : b.pickupDate;
      const newEnd = args.returnDate ? new Date(args.returnDate) : b.returnDate;
      if (Number.isNaN(newStart.getTime()) || Number.isNaN(newEnd.getTime()) || newEnd <= newStart) {
        return { error: 'Invalid modified dates: returnDate must be after pickupDate.' };
      }

      const overlap = await hasDateOverlap(b.vehicleId._id || b.vehicleId, newStart, newEnd, b._id);
      if (overlap) {
        return { error: 'Vehicle is unavailable for the requested modified dates.' };
      }

      const newDays = Math.max(1, Math.ceil((newEnd - newStart) / (1000 * 60 * 60 * 24)));
      const newTotal = newDays * b.pricePerDay;

      b.modificationHistory.push({
        modifiedBy: user._id,
        previousPickupDate: b.pickupDate,
        previousReturnDate: b.returnDate,
        previousTotalPrice: b.totalPrice,
        note: args.note || 'Modified via AI Support Chatbot',
      });

      b.pickupDate = newStart;
      b.returnDate = newEnd;
      b.days = newDays;
      b.totalPrice = newTotal;
      if (args.dropLocation) b.dropLocation = args.dropLocation.trim();
      await b.save();

      await notifyUser({
        recipientId: user._id,
        recipientRole: 'customer',
        title: 'Booking Modified',
        message: `Booking ${b.bookingId} has been updated. New total: ₹${b.totalPrice}.`,
        type: 'booking',
        relatedEntityType: 'Booking',
        relatedEntityId: b._id,
      });

      return {
        success: true,
        booking: {
          bookingId: b.bookingId,
          pickupDate: b.pickupDate,
          returnDate: b.returnDate,
          dropLocation: b.dropLocation,
          days: b.days,
          totalPrice: b.totalPrice,
          bookingStatus: b.bookingStatus,
        },
      };
    }

    case 'request_booking_cancellation': {
      const res = await findCustomerBooking(args.bookingId, user);
      if (res.error) return res;
      const b = res.booking;

      if (['completed', 'cancelled', 'rejected'].includes(b.bookingStatus)) {
        return { error: `Booking ${b.bookingId} is already '${b.bookingStatus}'.` };
      }

      b.bookingStatus = 'cancelled';
      b.cancellationReason = args.reason || 'Cancelled by customer via AI Support';
      b.cancelledBy = 'customer';
      await b.save();

      await notifyUser({
        recipientId: user._id,
        recipientRole: 'customer',
        title: 'Booking Cancelled',
        message: `Booking ${b.bookingId} has been cancelled.`,
        type: 'booking',
        relatedEntityType: 'Booking',
        relatedEntityId: b._id,
      });

      return {
        success: true,
        bookingId: b.bookingId,
        bookingStatus: b.bookingStatus,
        message: `Booking ${b.bookingId} has been cancelled.`,
      };
    }

    case 'get_rental_policy': {
      const topic = String(args.topic || '').trim();
      const regex = new RegExp(topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const [kbDocs, faqs] = await Promise.all([
        KnowledgeBase.find({
          isActive: true,
          $or: [{ category: regex }, { title: regex }, { content: regex }, { tags: regex }],
        }).limit(5),
        FAQ.find({
          isActive: true,
          $or: [{ category: regex }, { question: regex }, { answer: regex }, { keywords: regex }],
        }).limit(4),
      ]);

      const policies = [
        ...kbDocs.map((d) => ({ title: d.title, category: d.category, content: d.content })),
        ...faqs.map((f) => ({ title: f.question, category: f.category, content: f.answer })),
      ];

      if (policies.length === 0) {
        if (session && topic) {
          session.unansweredQuestions = Array.from(new Set([...(session.unansweredQuestions || []), topic])).slice(-20);
          await session.save();
        }
        return {
          found: 0,
          policies: [],
          message: 'No verified policy document matched that topic in the company knowledge base. Offer to escalate to a human support agent.',
        };
      }

      if (collectArtifacts) {
        collectArtifacts.policies = policies;
      }
      return { found: policies.length, policies };
    }

    case 'create_support_ticket': {
      if (!user) {
        return { error: 'Please sign in to create a tracked support ticket, or request human chat escalation.' };
      }

      let bookingRef = null;
      let dealerRef = null;
      if (args.bookingId) {
        const found = await findCustomerBooking(args.bookingId, user);
        if (!found.error && found.booking) {
          bookingRef = found.booking._id;
          dealerRef = found.booking.dealerId?._id || found.booking.dealerId || null;
        }
      }

      const ticket = await SupportTicket.create({
        customerId: user._id,
        dealerId: dealerRef,
        bookingId: bookingRef,
        chatSessionId: session?.sessionId || '',
        subject: args.subject,
        description: args.description,
        category: args.category || 'general',
        priority: args.priority || 'medium',
        status: 'open',
      });

      await notifyAdmins({
        title: `New Support Ticket (${ticket.priority.toUpperCase()})`,
        message: `${ticket.ticketId}: ${ticket.subject}`,
        type: ticket.priority === 'urgent' ? 'emergency' : 'ticket',
        relatedEntityType: 'SupportTicket',
        relatedEntityId: ticket._id,
      });

      return {
        success: true,
        ticketId: ticket.ticketId,
        status: ticket.status,
        priority: ticket.priority,
      };
    }

    case 'escalate_to_human': {
      if (!session) {
        return { error: 'No active chat session available to escalate.' };
      }

      let bookingRef = session.bookingId || null;
      if (args.bookingId && user) {
        const found = await findCustomerBooking(args.bookingId, user);
        if (!found.error && found.booking) {
          bookingRef = found.booking._id;
        }
      }

      session.status = 'escalated';
      session.priority = args.priority || (session.sentiment === 'urgent' ? 'urgent' : 'high');
      session.issueCategory = args.issueCategory || session.issueCategory || 'general';
      session.escalationReason = args.reason || 'Customer requested human agent';
      session.bookingId = bookingRef;
      await session.save();

      const ticket = await SupportTicket.create({
        customerId: user?._id || null,
        bookingId: bookingRef,
        chatSessionId: session.sessionId,
        subject: `Escalated Chat: ${session.issueCategory}`,
        description: `Escalation reason: ${session.escalationReason}. Summary: ${session.conversationSummary || 'See chat transcript.'}`,
        category: ['booking', 'payment', 'refund', 'vehicle', 'technical', 'emergency', 'general', 'other'].includes(
          session.issueCategory
        )
          ? session.issueCategory
          : 'general',
        priority: session.priority,
        status: 'escalated',
      });

      await notifyAdmins({
        title: session.priority === 'urgent' ? 'URGENT Escalation Alert' : 'Chat Escalated to Human Agent',
        message: `Session ${session.sessionId} escalated (${session.escalationReason}). Ticket ${ticket.ticketId} created.`,
        type: session.priority === 'urgent' ? 'emergency' : 'chat',
        relatedEntityType: 'ChatSession',
        relatedEntityId: session.sessionId,
      });

      const io = getSocketIO();
      if (io) {
        io.to('role:admin').emit('session_escalated', {
          sessionId: session.sessionId,
          ticketId: ticket.ticketId,
          priority: session.priority,
          reason: session.escalationReason,
        });
      }

      return {
        success: true,
        escalated: true,
        ticketId: ticket.ticketId,
        message: 'Your request has been forwarded to our customer support team. An agent will assist you shortly.',
      };
    }

    case 'get_customer_booking_history': {
      if (!user) {
        return { error: 'Please sign in to view your booking history.' };
      }
      const filter = { customerId: user._id };
      if (args.status) filter.bookingStatus = args.status;
      const bookings = await Booking.find(filter)
        .populate('vehicleId', 'vehicleName brand model category')
        .sort({ createdAt: -1 })
        .limit(10);

      return {
        count: bookings.length,
        bookings: bookings.map((b) => ({
          bookingId: b.bookingId,
          vehicleName: b.vehicleId?.vehicleName || 'Vehicle',
          pickupDate: b.pickupDate,
          returnDate: b.returnDate,
          totalPrice: b.totalPrice,
          bookingStatus: b.bookingStatus,
          paymentStatus: b.paymentStatus,
        })),
      };
    }

    case 'get_payment_status': {
      const res = await findCustomerBooking(args.bookingId, user);
      if (res.error) return res;
      const b = res.booking;
      const payments = await Payment.find({ bookingId: b._id }).sort({ createdAt: -1 });
      return {
        bookingId: b.bookingId,
        totalPrice: b.totalPrice,
        bookingPaymentStatus: b.paymentStatus,
        transactions: payments.map((p) => ({
          transactionId: p.transactionId,
          amount: p.amount,
          currency: p.currency,
          paymentMethod: p.paymentMethod,
          paymentStatus: p.paymentStatus,
          paidAt: p.paidAt,
        })),
      };
    }

    case 'get_rental_quote': {
      const start = new Date(args.pickupDate);
      const end = new Date(args.returnDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        return { error: 'Please provide valid pickupDate and returnDate (returnDate must be after pickupDate).' };
      }
      const days = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      const filter = { availabilityStatus: 'available' };
      if (args.vehicleId && mongoose.Types.ObjectId.isValid(args.vehicleId)) {
        filter._id = args.vehicleId;
      } else {
        if (args.category) filter.category = new RegExp(`^${args.category}$`, 'i');
        if (args.fuelType) filter.fuelType = new RegExp(`^${args.fuelType}$`, 'i');
        if (args.location) filter.location = new RegExp(args.location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      }
      const vehicles = await Vehicle.find(filter).populate('dealerId', 'businessName').limit(5);
      const quotes = [];
      for (const v of vehicles) {
        // eslint-disable-next-line no-await-in-loop
        const overlap = await hasDateOverlap(v._id, start, end);
        if (!overlap) {
          quotes.push({
            ...summarizeVehicle(v),
            days,
            estimatedTotal: days * v.pricePerDay,
          });
        }
      }
      if (collectArtifacts && quotes.length > 0) {
        collectArtifacts.vehicles = quotes;
      }
      return {
        days,
        availableQuotesCount: quotes.length,
        quotes,
      };
    }

    case 'compare_vehicles': {
      const queries = Array.isArray(args.queries) ? args.queries.slice(0, 3) : [];
      const approvedDealers = await Dealer.find({ approvalStatus: 'approved' }).select('_id');
      const dealerFilter = approvedDealers.length > 0 ? { dealerId: { $in: approvedDealers.map((d) => d._id) } } : {};

      const matched = [];
      const seenIds = new Set();
      for (const q of queries) {
        const tokens = String(q || '')
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
        if (tokens.length === 0) continue;
        const tokenClauses = tokens.map((rx) => ({
          $or: [{ vehicleName: rx }, { brand: rx }, { model: rx }, { category: rx }],
        }));
        // eslint-disable-next-line no-await-in-loop
        const found = await Vehicle.findOne({
          ...dealerFilter,
          availabilityStatus: 'available',
          $and: tokenClauses,
        }).populate('dealerId', 'businessName');
        if (found && !seenIds.has(String(found._id))) {
          seenIds.add(String(found._id));
          matched.push(found);
        }
      }

      const comparison = matched.map((v) => ({
        ...summarizeVehicle(v),
        horsepower: v.specifications?.horsepower || 'N/A',
        range: v.specifications?.range || 'N/A',
        mileage: v.specifications?.mileage || 'N/A',
      }));

      if (collectArtifacts && matched.length > 0) {
        collectArtifacts.vehicles = matched.map(summarizeVehicle);
      }

      return {
        comparedCount: comparison.length,
        vehicles: comparison,
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

async function getVerifiedEmergencyInfo() {
  const settings = await Setting.findOne({ key: 'platform' });
  return {
    emergencyPhone: settings?.emergencyPhone || null,
    supportEmail: settings?.supportEmail || null,
    instructions:
      settings?.emergencyInstructions ||
      'Move to a safe location, activate hazard lights, and share your exact current location so our team can coordinate roadside assistance.',
  };
}

module.exports = {
  TOOL_DECLARATIONS,
  executeTool,
  getVerifiedEmergencyInfo,
};
