/**
 * Seed 20 diverse rental vehicles into MongoDB under an approved fleet dealer
 * so the website fleet gallery and Gemini AI Chatbot have live inventory.
 *
 * Usage:
 *   npm run seed:vehicles
 */
require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const { User, Dealer, Vehicle } = require('../models');

const FLEET_VEHICLES = [
  {
    vehicleName: 'Tesla Model 3 Long Range',
    brand: 'Tesla',
    model: 'Model 3',
    year: 2025,
    registrationNumber: 'CAR-1001',
    category: 'Electric',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 5999,
    location: 'San Francisco',
    pickupLocations: ['San Francisco Airport (SFO)', 'Downtown Union Square'],
    specifications: {
      engine: 'Dual Motor AWD',
      horsepower: '394 hp',
      mileage: '132 MPGe',
      range: '341 miles',
      color: 'Pearl White',
      description: 'All-electric executive sedan with Autopilot, glass roof, and fast supercharging.',
      features: ['Autopilot', 'Glass Roof', 'Heated Seats', 'Wireless Charging'],
    },
    rating: 4.9,
    totalReviews: 24,
  },
  {
    vehicleName: 'Tesla Model Y Performance',
    brand: 'Tesla',
    model: 'Model Y',
    year: 2025,
    registrationNumber: 'CAR-1002',
    category: 'SUV',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 6999,
    location: 'Los Angeles',
    pickupLocations: ['LAX Terminal Hub', 'Beverly Hills Lounge'],
    specifications: {
      engine: 'Dual Motor AWD',
      horsepower: '456 hp',
      mileage: '115 MPGe',
      range: '303 miles',
      color: 'Midnight Silver',
      description: 'Spacious electric SUV with rapid acceleration and panoramic cabin.',
      features: ['Supercharging', 'Panoramic Glass', 'Navigation', 'Keyless Entry'],
    },
    rating: 4.8,
    totalReviews: 19,
  },
  {
    vehicleName: 'BMW 5 Series 530i',
    brand: 'BMW',
    model: '530i',
    year: 2025,
    registrationNumber: 'CAR-1003',
    category: 'Luxury',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 8999,
    location: 'New York',
    pickupLocations: ['JFK Airport Hub', 'Manhattan Midtown'],
    specifications: {
      engine: '2.0L TwinPower Turbo',
      horsepower: '255 hp',
      mileage: '30 mpg',
      range: '480 miles',
      color: 'Sapphire Black',
      description: 'Executive luxury sedan crafted for smooth city and highway cruising.',
      features: ['Leather Interior', 'Apple CarPlay', 'Ambient Lighting', '360 Camera'],
    },
    rating: 4.9,
    totalReviews: 31,
  },
  {
    vehicleName: 'Mercedes-Benz E-Class E350',
    brand: 'Mercedes-Benz',
    model: 'E350',
    year: 2025,
    registrationNumber: 'CAR-1004',
    category: 'Luxury',
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 9999,
    location: 'Miami',
    pickupLocations: ['Miami International Airport', 'Brickell Center'],
    specifications: {
      engine: '2.0L Turbo Mild-Hybrid',
      horsepower: '255 hp',
      mileage: '33 mpg',
      range: '520 miles',
      color: 'Obsidian Black',
      description: 'Refined luxury cabin with Burmester audio and adaptive air comfort.',
      features: ['Burmester Sound', 'Sunroof', 'Adaptive Cruise', 'Heated/Cooled Seats'],
    },
    rating: 4.9,
    totalReviews: 27,
  },
  {
    vehicleName: 'Toyota Camry Hybrid XSE',
    brand: 'Toyota',
    model: 'Camry Hybrid',
    year: 2025,
    registrationNumber: 'CAR-1005',
    category: 'Sedan',
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 3499,
    location: 'Austin',
    pickupLocations: ['Austin-Bergstrom Airport', 'Downtown Congress Ave'],
    specifications: {
      engine: '2.5L Hybrid',
      horsepower: '225 hp',
      mileage: '48 mpg',
      range: '600 miles',
      color: 'Celestial Silver',
      description: 'Ultra-reliable, fuel-efficient sedan ideal for daily commutes and business trips.',
      features: ['Toyota Safety Sense', 'Wireless CarPlay', 'Dual-Zone Climate', 'Lane Assist'],
    },
    rating: 4.7,
    totalReviews: 42,
  },
  {
    vehicleName: 'Honda Accord Touring',
    brand: 'Honda',
    model: 'Accord',
    year: 2024,
    registrationNumber: 'CAR-1006',
    category: 'Sedan',
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 3299,
    location: 'Chicago',
    pickupLocations: ['O Hare Airport Terminal', 'Chicago Loop'],
    specifications: {
      engine: '2.0L Two-Motor Hybrid',
      horsepower: '204 hp',
      mileage: '46 mpg',
      range: '570 miles',
      color: 'Meteorite Gray',
      description: 'Quiet midsize sedan with generous rear legroom and Google built-in.',
      features: ['Google Built-In', 'Bose Audio', 'Moonroof', 'Blind Spot Monitor'],
    },
    rating: 4.7,
    totalReviews: 35,
  },
  {
    vehicleName: 'Toyota RAV4 Prime',
    brand: 'Toyota',
    model: 'RAV4',
    year: 2025,
    registrationNumber: 'CAR-1007',
    category: 'SUV',
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 4799,
    location: 'Seattle',
    pickupLocations: ['SeaTac Airport', 'Downtown Seattle'],
    specifications: {
      engine: '2.5L Plug-in Hybrid AWD',
      horsepower: '302 hp',
      mileage: '40 mpg',
      range: '600 miles',
      color: 'Blueprint Blue',
      description: 'All-wheel-drive crossover SUV ready for scenic Pacific Northwest trips.',
      features: ['AWD', 'Roof Rails', 'Power Liftgate', 'All-Weather Mats'],
    },
    rating: 4.8,
    totalReviews: 29,
  },
  {
    vehicleName: 'Range Rover Velar Dynamic',
    brand: 'Land Rover',
    model: 'Range Rover Velar',
    year: 2025,
    registrationNumber: 'CAR-1008',
    category: 'Luxury',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 11999,
    location: 'Los Angeles',
    pickupLocations: ['Beverly Hills Lounge', 'LAX Terminal Hub'],
    specifications: {
      engine: '3.0L Inline-6 Turbo',
      horsepower: '395 hp',
      mileage: '24 mpg',
      range: '460 miles',
      color: 'Santorini Black',
      description: 'Flagship British luxury SUV combining sleek minimalism with all-terrain poise.',
      features: ['Meridian Audio', 'Air Suspension', 'Panoramic Roof', 'Windsor Leather'],
    },
    rating: 4.9,
    totalReviews: 16,
  },
  {
    vehicleName: 'Porsche Taycan 4S',
    brand: 'Porsche',
    model: 'Taycan 4S',
    year: 2025,
    registrationNumber: 'CAR-1009',
    category: 'Sports',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 4,
    pricePerDay: 14999,
    location: 'Miami',
    pickupLocations: ['Miami International Airport', 'South Beach Concierge'],
    specifications: {
      engine: 'Dual Electric Motor AWD',
      horsepower: '522 hp',
      mileage: '88 MPGe',
      range: '275 miles',
      color: 'Frozen Blue Metallic',
      description: 'High-performance electric grand tourer with blistering 800V fast charging.',
      features: ['Sport Chrono', 'Adaptive Air Suspension', 'Matrix LED', 'BOSE Surround'],
    },
    rating: 5.0,
    totalReviews: 14,
  },
  {
    vehicleName: 'Ford Mustang GT Fastback',
    brand: 'Ford',
    model: 'Mustang GT',
    year: 2025,
    registrationNumber: 'CAR-1010',
    category: 'Sports',
    fuelType: 'Petrol',
    transmission: 'Manual',
    seats: 4,
    pricePerDay: 7499,
    location: 'Austin',
    pickupLocations: ['Austin-Bergstrom Airport', 'South Congress'],
    specifications: {
      engine: '5.0L Ti-VCT V8',
      horsepower: '480 hp',
      mileage: '21 mpg',
      range: '340 miles',
      color: 'Race Red',
      description: 'Iconic V8 muscle coupe with a crisp 6-speed manual gearbox and active exhaust.',
      features: ['6-Speed Manual', 'Active Valve Exhaust', 'Brembo Brakes', 'Digital Cockpit'],
    },
    rating: 4.8,
    totalReviews: 22,
  },
  {
    vehicleName: 'Chevrolet Corvette Stingray',
    brand: 'Chevrolet',
    model: 'Corvette C8',
    year: 2025,
    registrationNumber: 'CAR-1011',
    category: 'Sports',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 2,
    pricePerDay: 15999,
    location: 'Miami',
    pickupLocations: ['South Beach Concierge', 'Miami International Airport'],
    specifications: {
      engine: '6.2L Mid-Engine V8',
      horsepower: '495 hp',
      mileage: '22 mpg',
      range: '380 miles',
      color: 'Torch Red',
      description: 'Exotic mid-engine supercar performance with removable targa roof panel.',
      features: ['Removable Roof', 'Launch Control', 'Performance Exhaust', 'Head-Up Display'],
    },
    rating: 5.0,
    totalReviews: 12,
  },
  {
    vehicleName: 'Honda Civic Sport',
    brand: 'Honda',
    model: 'Civic',
    year: 2025,
    registrationNumber: 'CAR-1012',
    category: 'Compact',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 2499,
    location: 'Boston',
    pickupLocations: ['Logan Airport Hub', 'Back Bay Station'],
    specifications: {
      engine: '2.0L DOHC i-VTEC',
      horsepower: '158 hp',
      mileage: '37 mpg',
      range: '450 miles',
      color: 'Sonic Gray Pearl',
      description: 'Nimble, economical compact car perfect for tight city parking and weekend trips.',
      features: ['Apple CarPlay', 'Adaptive Cruise', 'Backup Camera', 'LED Headlights'],
    },
    rating: 4.6,
    totalReviews: 48,
  },
  {
    vehicleName: 'Volkswagen Golf GTI',
    brand: 'Volkswagen',
    model: 'Golf GTI',
    year: 2024,
    registrationNumber: 'CAR-1013',
    category: 'Compact',
    fuelType: 'Petrol',
    transmission: 'Manual',
    seats: 5,
    pricePerDay: 3199,
    location: 'Seattle',
    pickupLocations: ['Downtown Seattle', 'SeaTac Airport'],
    specifications: {
      engine: '2.0L TSI Turbo',
      horsepower: '241 hp',
      mileage: '32 mpg',
      range: '410 miles',
      color: 'Kings Red Metallic',
      description: 'Fun-to-drive hot hatchback blending compact agility with sporty refinement.',
      features: ['6-Speed Manual', 'Digital Cockpit Pro', 'Harman Kardon', 'Sport Seats'],
    },
    rating: 4.8,
    totalReviews: 21,
  },
  {
    vehicleName: 'Hyundai Ioniq 5 SEL',
    brand: 'Hyundai',
    model: 'Ioniq 5',
    year: 2025,
    registrationNumber: 'CAR-1014',
    category: 'Electric',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 4999,
    location: 'San Francisco',
    pickupLocations: ['San Francisco Airport (SFO)', 'SoMa Tech Hub'],
    specifications: {
      engine: '77.4 kWh Rear/AWD Electric',
      horsepower: '320 hp',
      mileage: '114 MPGe',
      range: '303 miles',
      color: 'Cyber Gray',
      description: 'Futuristic crossover EV featuring ultra-fast 10-80% charging in 18 minutes.',
      features: ['Ultra-Fast 800V Charge', 'Dual 12.3" Screens', 'Vehicle-to-Load', 'Heated Steering'],
    },
    rating: 4.8,
    totalReviews: 25,
  },
  {
    vehicleName: 'Rivian R1S Adventure',
    brand: 'Rivian',
    model: 'R1S',
    year: 2025,
    registrationNumber: 'CAR-1015',
    category: 'SUV',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 7,
    pricePerDay: 10499,
    location: 'Seattle',
    pickupLocations: ['SeaTac Airport', 'Bellevue Plaza'],
    specifications: {
      engine: 'Quad-Motor Electric AWD',
      horsepower: '835 hp',
      mileage: '74 MPGe',
      range: '321 miles',
      color: 'Forest Green',
      description: '7-passenger electric adventure SUV with air suspension and massive cargo space.',
      features: ['7-Seat Cabin', 'Air Suspension', 'All-Terrain Modes', 'Camp Speaker'],
    },
    rating: 4.9,
    totalReviews: 15,
  },
  {
    vehicleName: 'Kia Carnival SX Prestige',
    brand: 'Kia',
    model: 'Carnival',
    year: 2025,
    registrationNumber: 'CAR-1016',
    category: 'Van',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 8,
    pricePerDay: 6199,
    location: 'Chicago',
    pickupLocations: ['O Hare Airport Terminal', 'Navy Pier Hub'],
    specifications: {
      engine: '3.5L V6 GDI',
      horsepower: '287 hp',
      mileage: '26 mpg',
      range: '490 miles',
      color: 'Aurora Black',
      description: 'Spacious 8-seater family & executive van with VIP lounge second-row seating.',
      features: ['8 Seats', 'VIP Lounge Seating', 'Rear Entertainment', 'Power Sliding Doors'],
    },
    rating: 4.7,
    totalReviews: 18,
  },
  {
    vehicleName: 'Mercedes-Benz Sprinter Tourer',
    brand: 'Mercedes-Benz',
    model: 'Sprinter 2500',
    year: 2024,
    registrationNumber: 'CAR-1017',
    category: 'Van',
    fuelType: 'Diesel',
    transmission: 'Automatic',
    seats: 12,
    pricePerDay: 9499,
    location: 'New York',
    pickupLocations: ['JFK Airport Hub', 'Newark Terminal'],
    specifications: {
      engine: '2.0L High-Output Turbo Diesel',
      horsepower: '211 hp',
      mileage: '23 mpg',
      range: '560 miles',
      color: 'Arctic White',
      description: 'Executive 12-passenger tour van ideal for group airport transfers and team travel.',
      features: ['12-Passenger Seating', 'High Roof', 'USB-C Every Row', 'Rear Climate Control'],
    },
    rating: 4.8,
    totalReviews: 14,
  },
  {
    vehicleName: 'BMW X5 xDrive40d',
    brand: 'BMW',
    model: 'X5',
    year: 2025,
    registrationNumber: 'CAR-1018',
    category: 'SUV',
    fuelType: 'Diesel',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 8499,
    location: 'Boston',
    pickupLocations: ['Logan Airport Hub', 'Downtown Boston'],
    specifications: {
      engine: '3.0L Inline-6 TwinPower Diesel',
      horsepower: '340 hp',
      mileage: '34 mpg',
      range: '640 miles',
      color: 'Mineral White',
      description: 'High-torque luxury SUV offering long-distance highway range and refined handling.',
      features: ['xDrive AWD', 'Panoramic Sky Lounge', 'Curved Display', 'Heated Seats'],
    },
    rating: 4.8,
    totalReviews: 20,
  },
  {
    vehicleName: 'Audi A4 S-Line Quattro',
    brand: 'Audi',
    model: 'A4',
    year: 2025,
    registrationNumber: 'CAR-1019',
    category: 'Sedan',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 4899,
    location: 'New York',
    pickupLocations: ['Manhattan Midtown', 'LaGuardia Terminal'],
    specifications: {
      engine: '2.0L TFSI Quattro AWD',
      horsepower: '261 hp',
      mileage: '30 mpg',
      range: '455 miles',
      color: 'Navarra Blue',
      description: 'Sport-tuned German sedan with Virtual Cockpit and all-weather Quattro traction.',
      features: ['Quattro AWD', 'Virtual Cockpit', 'Bang & Olufsen', 'Leather Sport Seats'],
    },
    rating: 4.8,
    totalReviews: 26,
  },
  {
    vehicleName: 'Nissan Leaf SV Plus',
    brand: 'Nissan',
    model: 'Leaf',
    year: 2024,
    registrationNumber: 'CAR-1020',
    category: 'Compact',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 2799,
    location: 'Austin',
    pickupLocations: ['Downtown Congress Ave', 'Austin-Bergstrom Airport'],
    specifications: {
      engine: '60 kWh Electric Motor',
      horsepower: '214 hp',
      mileage: '109 MPGe',
      range: '212 miles',
      color: 'Deep Blue Pearl',
      description: 'Budget-friendly electric hatchback ideal for eco-conscious city driving.',
      features: ['e-Pedal Driving', 'ProPILOT Assist', 'Apple CarPlay', 'Zero Emissions'],
    },
    rating: 4.6,
    totalReviews: 33,
  },
];

async function getOrCreateApprovedDealer() {
  const existingApproved = await Dealer.findOne({ approvalStatus: 'approved' });
  if (existingApproved) return existingApproved;

  const dealerEmail = 'fleet.partner@aureliadrive.com';
  let user = await User.findOne({ email: dealerEmail });
  if (!user) {
    const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 12);
    user = await User.create({
      fullName: 'Aurelia Premier Fleet',
      email: dealerEmail,
      phone: '+1-800-555-0199',
      passwordHash,
      role: 'dealer',
      isVerified: true,
      accountStatus: 'active',
    });
  }

  let dealer = await Dealer.findOne({ userId: user._id });
  if (!dealer) {
    dealer = await Dealer.create({
      userId: user._id,
      businessName: 'Aurelia Premier Mobility Fleet',
      businessLicenseNumber: 'FL-2025-8841',
      city: 'San Francisco',
      address: '500 Executive Blvd, Suite 200',
      phone: '+1-800-555-0199',
      approvalStatus: 'approved',
      approvedAt: new Date(),
      rating: 4.9,
    });
  } else if (dealer.approvalStatus !== 'approved') {
    dealer.approvalStatus = 'approved';
    dealer.approvedAt = new Date();
    await dealer.save();
  }

  return dealer;
}

const CATEGORY_IMAGES = {
  Electric: ['/uploads/vehicles/electric-sedan.jpg'],
  SUV: ['/uploads/vehicles/luxury-suv.jpg'],
  Luxury: ['/uploads/vehicles/executive-luxury-sedan.jpg'],
  Sedan: ['/uploads/vehicles/midsize-sedan.jpg'],
  Sports: ['/uploads/vehicles/sports-coupe.jpg'],
  Van: ['/uploads/vehicles/luxury-van.jpg'],
  Compact: ['/uploads/vehicles/compact-hatchback.jpg'],
};

function getVehicleImages(item) {
  if (item.images && item.images.length > 0) return item.images;
  if (item.model === 'Range Rover Velar') return ['/uploads/vehicles/luxury-suv.jpg'];
  if (item.brand === 'Audi') return ['/uploads/vehicles/executive-luxury-sedan.jpg'];
  return CATEGORY_IMAGES[item.category] || ['/uploads/vehicles/midsize-sedan.jpg'];
}

async function run() {
  try {
    await connectDB();
    const dealer = await getOrCreateApprovedDealer();

    let inserted = 0;
    let updated = 0;

    for (const item of FLEET_VEHICLES) {
      const images = getVehicleImages(item);
      const existing = await Vehicle.findOne({ registrationNumber: item.registrationNumber });
      if (existing) {
        await Vehicle.updateOne(
          { _id: existing._id },
          {
            $set: {
              ...item,
              images: existing.images?.length ? existing.images : images,
              dealerId: existing.dealerId || dealer._id,
              availabilityStatus: 'available',
            },
          }
        );
        updated += 1;
      } else {
        await Vehicle.create({
          ...item,
          images,
          dealerId: dealer._id,
          availabilityStatus: 'available',
        });
        inserted += 1;
      }
    }

    const total = await Vehicle.countDocuments();
    console.log(
      `Seeded fleet successfully under "${dealer.businessName}" (inserted: ${inserted}, updated: ${updated}, total vehicles in DB: ${total}).`
    );
    process.exit(0);
  } catch (err) {
    console.error('Failed to seed vehicles:', err.message);
    process.exit(1);
  }
}

run();
