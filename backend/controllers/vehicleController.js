const { Vehicle, Dealer, Booking, Review } = require('../models');
const { logAudit } = require('../utils/auditLogger');

async function listVehicles(req, res, next) {
  try {
    const {
      search,
      category,
      fuelType,
      transmission,
      minSeats,
      minPrice,
      maxPrice,
      location,
      availabilityStatus,
      dealerId,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (fuelType) filter.fuelType = fuelType;
    if (transmission) filter.transmission = transmission;
    if (minSeats) filter.seats = { $gte: Number(minSeats) };
    if (location) filter.location = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (availabilityStatus) filter.availabilityStatus = availabilityStatus;

    if (minPrice || maxPrice) {
      filter.pricePerDay = {};
      if (minPrice) filter.pricePerDay.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerDay.$lte = Number(maxPrice);
    }

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { vehicleName: regex },
        { brand: regex },
        { model: regex },
        { location: regex },
        { category: regex },
      ];
    }

    if (dealerId) {
      filter.dealerId = dealerId;
    } else if (!req.user || req.user.role === 'customer') {
      const approvedDealers = await Dealer.find({ approvalStatus: 'approved' }).select('_id');
      filter.dealerId = { $in: approvedDealers.map((d) => d._id) };
    } else if (req.user.role === 'dealer' && req.dealer) {
      filter.dealerId = req.dealer._id;
    }

    const skip = (Math.max(1, Number(page)) - 1) * Math.min(50, Number(limit));
    const [vehicles, total] = await Promise.all([
      Vehicle.find(filter)
        .populate('dealerId', 'businessName city approvalStatus rating')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Math.min(50, Number(limit))),
      Vehicle.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      vehicles,
      pagination: {
        total,
        page: Number(page),
        limit: Math.min(50, Number(limit)),
        pages: Math.ceil(total / Math.min(50, Number(limit))),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function checkAvailability(req, res, next) {
  try {
    const { pickupDate, returnDate, location, category, vehicleId } = req.query;
    if (!pickupDate || !returnDate) {
      return res.status(400).json({ success: false, message: 'pickupDate and returnDate are required.' });
    }
    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ success: false, message: 'returnDate must be after pickupDate.' });
    }

    const overlappingBookings = await Booking.find({
      bookingStatus: { $in: ['pending', 'confirmed', 'active'] },
      pickupDate: { $lt: end },
      returnDate: { $gt: start },
    }).distinct('vehicleId');

    const approvedDealers = await Dealer.find({ approvalStatus: 'approved' }).select('_id');
    const filter = {
      availabilityStatus: 'available',
      dealerId: { $in: approvedDealers.map((d) => d._id) },
      _id: { $nin: overlappingBookings },
    };

    if (vehicleId) filter._id = vehicleId;
    if (location) filter.location = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (category) filter.category = category;

    let vehicles = await Vehicle.find(filter).populate('dealerId', 'businessName city rating');
    if (vehicleId) {
      const isConflict = overlappingBookings.some((id) => String(id) === String(vehicleId));
      if (isConflict) vehicles = [];
    }

    return res.json({
      success: true,
      available: vehicles.length > 0,
      count: vehicles.length,
      vehicles,
    });
  } catch (err) {
    return next(err);
  }
}

async function getVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate('dealerId', 'businessName city address phone rating approvalStatus');
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    const reviews = await Review.find({ vehicleId: vehicle._id, isApproved: true })
      .populate('customerId', 'fullName profileImage')
      .sort({ createdAt: -1 })
      .limit(20);

    return res.json({ success: true, vehicle, reviews });
  } catch (err) {
    return next(err);
  }
}

async function createVehicle(req, res, next) {
  try {
    let targetDealerId = req.body.dealerId;
    if (req.user.role === 'dealer') {
      if (!req.dealer || req.dealer.approvalStatus !== 'approved') {
        return res.status(403).json({
          success: false,
          message: 'Your dealer account must be approved by an administrator before adding vehicles.',
        });
      }
      targetDealerId = req.dealer._id;
    } else if (!targetDealerId) {
      return res.status(400).json({ success: false, message: 'dealerId is required when admin creates a vehicle.' });
    }

    const uploadedImages = (req.files || []).map((f) => `/uploads/vehicles/${f.filename}`);
    let urlImages = [];
    if (req.body.imageUrls) {
      urlImages = Array.isArray(req.body.imageUrls)
        ? req.body.imageUrls
        : String(req.body.imageUrls)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    let specs = req.body.specifications || {};
    if (typeof specs === 'string') {
      try {
        specs = JSON.parse(specs);
      } catch (_) {
        specs = {};
      }
    }

    let pickupLocations = req.body.pickupLocations || [];
    if (typeof pickupLocations === 'string') {
      pickupLocations = pickupLocations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const vehicle = await Vehicle.create({
      dealerId: targetDealerId,
      vehicleName: req.body.vehicleName,
      brand: req.body.brand,
      model: req.body.model,
      year: req.body.year ? Number(req.body.year) : new Date().getFullYear(),
      registrationNumber: req.body.registrationNumber,
      category: req.body.category,
      fuelType: req.body.fuelType,
      transmission: req.body.transmission,
      seats: Number(req.body.seats),
      pricePerDay: Number(req.body.pricePerDay),
      images: [...uploadedImages, ...urlImages],
      location: req.body.location,
      pickupLocations,
      specifications: specs,
      availabilityStatus: req.body.availabilityStatus || 'available',
    });

    await logAudit({
      req,
      action: 'VEHICLE_CREATED',
      resourceType: 'Vehicle',
      resourceId: vehicle._id,
      details: { registrationNumber: vehicle.registrationNumber },
    });

    return res.status(201).json({ success: true, vehicle });
  } catch (err) {
    return next(err);
  }
}

async function updateVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }

    if (req.user.role === 'dealer') {
      if (!req.dealer || String(vehicle.dealerId) !== String(req.dealer._id)) {
        return res.status(403).json({ success: false, message: 'You can only update your own vehicles.' });
      }
    }

    const allowedFields = [
      'vehicleName',
      'brand',
      'model',
      'year',
      'registrationNumber',
      'category',
      'fuelType',
      'transmission',
      'seats',
      'pricePerDay',
      'location',
      'availabilityStatus',
    ];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (['year', 'seats', 'pricePerDay'].includes(field)) {
          vehicle[field] = Number(req.body[field]);
        } else {
          vehicle[field] = req.body[field];
        }
      }
    });

    if (req.user.role === 'admin' && req.body.dealerId) {
      vehicle.dealerId = req.body.dealerId;
    }

    if (req.body.specifications) {
      let specs = req.body.specifications;
      if (typeof specs === 'string') {
        try {
          specs = JSON.parse(specs);
        } catch (_) {
          specs = vehicle.specifications;
        }
      }
      vehicle.specifications = { ...vehicle.specifications?.toObject?.(), ...specs };
    }

    if (req.body.pickupLocations !== undefined) {
      vehicle.pickupLocations = Array.isArray(req.body.pickupLocations)
        ? req.body.pickupLocations
        : String(req.body.pickupLocations)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    const uploadedImages = (req.files || []).map((f) => `/uploads/vehicles/${f.filename}`);
    if (uploadedImages.length > 0 || req.body.imageUrls !== undefined || req.body.existingImages !== undefined) {
      const urlImages = req.body.imageUrls
        ? Array.isArray(req.body.imageUrls)
          ? req.body.imageUrls
          : String(req.body.imageUrls)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
        : [];

      let baseImages = vehicle.images;
      if (req.body.existingImages !== undefined) {
        if (Array.isArray(req.body.existingImages)) {
          baseImages = req.body.existingImages.filter(Boolean);
        } else {
          try {
            const parsed = JSON.parse(req.body.existingImages);
            baseImages = Array.isArray(parsed) ? parsed.filter(Boolean) : [];
          } catch (_) {
            baseImages = String(req.body.existingImages)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
          }
        }
      } else if (req.body.replaceImages === 'true') {
        baseImages = [];
      }

      vehicle.images = [...baseImages, ...uploadedImages, ...urlImages];
    }

    await vehicle.save();
    return res.json({ success: true, vehicle });
  } catch (err) {
    return next(err);
  }
}

async function deleteVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }

    if (req.user.role === 'dealer') {
      if (!req.dealer || String(vehicle.dealerId) !== String(req.dealer._id)) {
        return res.status(403).json({ success: false, message: 'You can only remove your own vehicles.' });
      }
    }

    const activeBooking = await Booking.findOne({
      vehicleId: vehicle._id,
      bookingStatus: { $in: ['pending', 'confirmed', 'active'] },
    });
    if (activeBooking) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete vehicle with pending, confirmed, or active bookings.',
      });
    }

    await vehicle.deleteOne();
    await logAudit({
      req,
      action: 'VEHICLE_DELETED',
      resourceType: 'Vehicle',
      resourceId: req.params.id,
    });

    return res.json({ success: true, message: 'Vehicle deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listVehicles,
  checkAvailability,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};
