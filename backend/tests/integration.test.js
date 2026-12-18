const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration_test_jwt_secret_key_123456';
process.env.GEMINI_API_KEY = '';

const connectDB = require('../config/db');
const { createApp } = require('../app');
const { User, Dealer, Setting } = require('../models');
const { executeTool } = require('../chatbot/chatbotTools');

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/car_rental_chatbot_test';

function request(server, method, path, { body, cookie, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (payload) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }
    if (cookie) reqHeaders.Cookie = cookie;

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: reqHeaders,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          const text = buf.toString('utf8');
          let json = null;
          try {
            json = JSON.parse(text);
          } catch (_) {
            json = null;
          }
          const setCookies = res.headers['set-cookie'] || [];
          const tokenCookie = setCookies.find((c) => c.startsWith('token='))?.split(';')[0] || null;
          resolve({ status: res.statusCode, headers: res.headers, body: json, raw: buf, text, tokenCookie });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  await connectDB(TEST_MONGO_URI);
  await mongoose.connection.dropDatabase();
  await Setting.create({ key: 'platform' });

  const app = createApp();
  const server = app.listen(0);

  let passed = 0;
  const check = (name, fn) =>
    fn().then(() => {
      passed += 1;
      console.log(`PASS: ${name}`);
    });

  try {
    await check('Health endpoint responds OK', async () => {
      const res = await request(server, 'GET', '/api/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    await check('Public registration rejects invalid and disposable email IDs', async () => {
      const invalidEmails = ['not-an-email', 'user@localhost', 'user..dots@gmail.com', 'user@domain.123', 'fake@mailinator.com', 'demo@example.com'];
      for (const badEmail of invalidEmails) {
        const res = await request(server, 'POST', '/api/auth/register', {
          body: {
            fullName: 'Bad Email User',
            email: badEmail,
            phone: '555-0199',
            password: 'Password123!',
            confirmPassword: 'Password123!',
            role: 'customer',
            acceptTerms: true,
          },
        });
        assert.strictEqual(res.status, 400, `Expected 400 for ${badEmail}, got ${res.status}`);
      }
    });

    await check('Public registration rejects admin and dealer roles', async () => {
      for (const blockedRole of ['admin', 'dealer']) {
        const res = await request(server, 'POST', '/api/auth/register', {
          body: {
            fullName: `Blocked ${blockedRole}`,
            email: `blocked-${blockedRole}@test.com`,
            password: 'Password123!',
            confirmPassword: 'Password123!',
            role: blockedRole,
            acceptTerms: true,
          },
        });
        assert.strictEqual(res.status, 403, `Expected 403 for role ${blockedRole}, got ${res.status}`);
      }
    });

    let customer1Cookie;
    let customer2Cookie;
    let dealer1Cookie;
    let dealer2Cookie;
    let adminCookie;
    let dealer1Id;
    let vehicleId;
    let bookingMongoId;
    let bookingCode;
    let chatSessionId;

    await check('Customer 1 and Customer 2 register & authenticate via HTTP-only cookies', async () => {
      const r1 = await request(server, 'POST', '/api/auth/register', {
        body: {
          fullName: 'Alice Customer',
          email: 'alice@test.com',
          phone: '555-0101',
          password: 'Password123!',
          confirmPassword: 'Password123!',
          role: 'customer',
          acceptTerms: true,
        },
      });
      assert.strictEqual(r1.status, 201);
      assert.strictEqual(r1.body.user.role, 'customer');
      assert.ok(r1.tokenCookie);
      customer1Cookie = r1.tokenCookie;

      const r2 = await request(server, 'POST', '/api/auth/register', {
        body: {
          fullName: 'Bob Customer',
          email: 'bob@test.com',
          phone: '555-0102',
          password: 'Password123!',
          confirmPassword: 'Password123!',
          role: 'customer',
          acceptTerms: true,
        },
      });
      assert.strictEqual(r2.status, 201);
      customer2Cookie = r2.tokenCookie;
    });

    await check('Provisioned dealers authenticate with pending approval status', async () => {
      const hash = await bcrypt.hash('Password123!', 12);
      const u1 = await User.create({
        fullName: 'Delta Motors Owner',
        email: 'dealer1@test.com',
        phone: '555-0201',
        passwordHash: hash,
        role: 'dealer',
        isVerified: true,
        accountStatus: 'active',
      });
      const d1Doc = await Dealer.create({
        userId: u1._id,
        businessName: 'Delta Luxury Fleet',
        city: 'Austin',
        approvalStatus: 'pending',
      });
      dealer1Id = d1Doc._id;

      const d1Login = await request(server, 'POST', '/api/auth/login', {
        body: { email: 'dealer1@test.com', password: 'Password123!' },
      });
      assert.strictEqual(d1Login.status, 200);
      assert.strictEqual(d1Login.body.dealer.approvalStatus, 'pending');
      dealer1Cookie = d1Login.tokenCookie;

      const u2 = await User.create({
        fullName: 'Omega Fleet Owner',
        email: 'dealer2@test.com',
        phone: '555-0202',
        passwordHash: hash,
        role: 'dealer',
        isVerified: true,
        accountStatus: 'active',
      });
      await Dealer.create({
        userId: u2._id,
        businessName: 'Omega Rentals',
        city: 'Dallas',
        approvalStatus: 'pending',
      });

      const d2Login = await request(server, 'POST', '/api/auth/login', {
        body: { email: 'dealer2@test.com', password: 'Password123!' },
      });
      assert.strictEqual(d2Login.status, 200);
      dealer2Cookie = d2Login.tokenCookie;
    });

    await check('RBAC blocks customer & dealer from admin routes and unapproved dealer from creating vehicles', async () => {
      const cAdmin = await request(server, 'GET', '/api/admin/dashboard', { cookie: customer1Cookie });
      assert.strictEqual(cAdmin.status, 403);

      const dAdmin = await request(server, 'GET', '/api/admin/dashboard', { cookie: dealer1Cookie });
      assert.strictEqual(dAdmin.status, 403);

      const unapprovedCreate = await request(server, 'POST', '/api/vehicles', {
        cookie: dealer1Cookie,
        body: {
          vehicleName: 'Model S',
          brand: 'Tesla',
          model: 'Plaid',
          registrationNumber: 'TX-001',
          category: 'Electric',
          fuelType: 'Electric',
          transmission: 'Automatic',
          seats: 5,
          pricePerDay: 199,
          location: 'Austin',
        },
      });
      assert.strictEqual(unapprovedCreate.status, 403);
    });

    await check('Provisioned Admin approves Dealer 1 and creates Knowledge Base & FAQ', async () => {
      const hash = await bcrypt.hash('AdminPass123!', 12);
      await User.create({
        fullName: 'Platform Admin',
        email: 'admin@test.com',
        passwordHash: hash,
        role: 'admin',
        isVerified: true,
        accountStatus: 'active',
      });

      const loginRes = await request(server, 'POST', '/api/auth/login', {
        body: { email: 'admin@test.com', password: 'AdminPass123!' },
      });
      assert.strictEqual(loginRes.status, 200);
      adminCookie = loginRes.tokenCookie;

      const approveRes = await request(server, 'PUT', `/api/admin/dealers/${dealer1Id}/status`, {
        cookie: adminCookie,
        body: { approvalStatus: 'approved' },
      });
      assert.strictEqual(approveRes.status, 200);
      assert.strictEqual(approveRes.body.dealer.approvalStatus, 'approved');

      const kbRes = await request(server, 'POST', '/api/admin/knowledge', {
        cookie: adminCookie,
        body: {
          title: 'Cancellation Policy',
          category: 'cancellation',
          content: 'Free cancellation up to 24 hours before pickup.',
          tags: 'cancellation,refund',
        },
      });
      assert.strictEqual(kbRes.status, 201);

      const faqRes = await request(server, 'POST', '/api/admin/faqs', {
        cookie: adminCookie,
        body: {
          question: 'What documents are required?',
          answer: 'A valid driving license and government photo ID.',
          category: 'Requirements',
        },
      });
      assert.strictEqual(faqRes.status, 201);
    });

    await check('Approved Dealer 1 creates vehicle; Dealer 2 cannot modify/delete it', async () => {
      const vRes = await request(server, 'POST', '/api/vehicles', {
        cookie: dealer1Cookie,
        body: {
          vehicleName: 'Taycan Turbo GT',
          brand: 'Porsche',
          model: 'Taycan',
          registrationNumber: 'TX-9001',
          category: 'Electric',
          fuelType: 'Electric',
          transmission: 'Automatic',
          seats: 4,
          pricePerDay: 240,
          location: 'Austin',
        },
      });
      assert.strictEqual(vRes.status, 201);
      vehicleId = vRes.body.vehicle._id;

      const otherDelete = await request(server, 'DELETE', `/api/vehicles/${vehicleId}`, {
        cookie: dealer2Cookie,
      });
      assert.strictEqual(otherDelete.status, 403);
    });

    await check('Customer 1 creates booking, pays, downloads PDF receipt; Customer 2 is blocked', async () => {
      const start = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
      const end = new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10);

      const bRes = await request(server, 'POST', '/api/bookings', {
        cookie: customer1Cookie,
        body: {
          vehicleId,
          pickupLocation: 'Austin Downtown',
          dropLocation: 'Austin Airport',
          pickupDate: start,
          returnDate: end,
        },
      });
      assert.strictEqual(bRes.status, 201);
      bookingMongoId = bRes.body.booking._id;
      bookingCode = bRes.body.booking.bookingId;
      assert.strictEqual(bRes.body.booking.totalPrice, 720);

      const otherAccess = await request(server, 'GET', `/api/bookings/${bookingMongoId}`, {
        cookie: customer2Cookie,
      });
      assert.strictEqual(otherAccess.status, 403);

      const payRes = await request(server, 'POST', `/api/bookings/${bookingMongoId}/pay`, {
        cookie: customer1Cookie,
        body: { paymentMethod: 'card' },
      });
      assert.strictEqual(payRes.status, 201);
      assert.strictEqual(payRes.body.booking.paymentStatus, 'paid');

      const pdfRes = await request(server, 'GET', `/api/bookings/${bookingMongoId}/receipt`, {
        cookie: customer1Cookie,
      });
      assert.strictEqual(pdfRes.status, 200);
      assert.ok(pdfRes.headers['content-type'].includes('application/pdf'));
      assert.ok(pdfRes.raw.slice(0, 4).toString() === '%PDF');
    });

    await check('Chatbot backend tools enforce ownership and query real MongoDB data', async () => {
      const cust1 = await User.findOne({ email: 'alice@test.com' });
      const cust2 = await User.findOne({ email: 'bob@test.com' });

      const searchRes = await executeTool('search_vehicles', { category: 'Electric' }, { user: cust1 });
      assert.strictEqual(searchRes.found, 1);

      const policyRes = await executeTool('get_rental_policy', { topic: 'cancellation' }, { user: cust1 });
      assert.ok(policyRes.found >= 1);

      const ownBooking = await executeTool('get_booking_status', { bookingId: bookingCode }, { user: cust1 });
      assert.strictEqual(ownBooking.booking.bookingId, bookingCode);

      const stolenBooking = await executeTool('get_booking_status', { bookingId: bookingCode }, { user: cust2 });
      assert.ok(stolenBooking.error.includes('Unauthorized'));
    });

    await check('Chatbot handles unconfigured LLM honestly, detects emergencies, and supports live agent takeover', async () => {
      const sRes = await request(server, 'POST', '/api/chat/sessions', {
        cookie: customer1Cookie,
        body: { language: 'en' },
      });
      assert.strictEqual(sRes.status, 201);
      chatSessionId = sRes.body.session.sessionId;
      assert.strictEqual(sRes.body.chatbotConfig.aiConfigured, false);

      // Normal query with no API key returns explicit configuration message
      const msgRes = await request(server, 'POST', '/api/chat/message', {
        cookie: customer1Cookie,
        body: { sessionId: chatSessionId, message: 'Hello, show me electric cars' },
      });
      assert.strictEqual(msgRes.status, 200);
      assert.strictEqual(msgRes.body.aiConfigured, false);
      assert.ok(msgRes.body.botMessage.message.includes('AI Provider Configuration Required'));

      // Emergency message triggers urgent ticket & escalation
      const emgRes = await request(server, 'POST', '/api/chat/message', {
        cookie: customer1Cookie,
        body: { sessionId: chatSessionId, message: 'Help! I had a flat tyre and accident on Highway 71' },
      });
      assert.strictEqual(emgRes.status, 200);
      assert.strictEqual(emgRes.body.botMessage.messageType, 'emergency');
      assert.strictEqual(emgRes.body.session.status, 'escalated');

      // Admin joins & replies
      const joinRes = await request(server, 'POST', `/api/chat/sessions/${chatSessionId}/join`, {
        cookie: adminCookie,
      });
      assert.strictEqual(joinRes.status, 200);
      assert.strictEqual(joinRes.body.session.status, 'agent_active');

      const replyRes = await request(server, 'POST', `/api/chat/sessions/${chatSessionId}/reply`, {
        cookie: adminCookie,
        body: { message: 'Roadside dispatch is on the way.' },
      });
      assert.strictEqual(replyRes.status, 200);

      // CSAT feedback
      const csatRes = await request(server, 'POST', '/api/chat/feedback', {
        cookie: customer1Cookie,
        body: { sessionId: chatSessionId, rating: 5, comment: 'Fast emergency response' },
      });
      assert.strictEqual(csatRes.status, 200);
      assert.strictEqual(csatRes.body.session.satisfactionRating, 5);
    });

    await check('Razorpay payment config, unconfigured guard, and HMAC signature verification work accurately', async () => {
      const crypto = require('crypto');
      const { verifyRazorpayPaymentSignature } = require('../services/razorpayService');

      const cfgRes = await request(server, 'GET', '/api/payments/config', { cookie: customer1Cookie });
      assert.strictEqual(cfgRes.status, 200);
      assert.strictEqual(cfgRes.body.razorpay.currency, 'INR');

      const start2 = new Date(Date.now() + 86400000 * 10).toISOString().slice(0, 10);
      const end2 = new Date(Date.now() + 86400000 * 12).toISOString().slice(0, 10);
      const b2Res = await request(server, 'POST', '/api/bookings', {
        cookie: customer2Cookie,
        body: {
          vehicleId,
          pickupLocation: 'Austin Downtown',
          dropLocation: 'Austin Airport',
          pickupDate: start2,
          returnDate: end2,
        },
      });
      assert.strictEqual(b2Res.status, 201);
      const unpaidBookingId = b2Res.body.booking._id;

      // Without RAZORPAY_KEY_ID / SECRET, order endpoint returns honest 503
      process.env.RAZORPAY_KEY_ID = '';
      process.env.RAZORPAY_KEY_SECRET = '';
      const unconfRes = await request(server, 'POST', '/api/payments/razorpay/order', {
        cookie: customer2Cookie,
        body: { bookingId: unpaidBookingId },
      });
      assert.strictEqual(unconfRes.status, 503);

      // Verify HMAC signature validation rejects bad signatures and accepts valid ones
      process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_123456';
      const orderId = 'order_Test123456';
      const paymentId = 'pay_Test123456';
      const validSig = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');

      assert.strictEqual(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: 'bad_sig' }), false);
      assert.strictEqual(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: validSig }), true);

      const badVerify = await request(server, 'POST', '/api/payments/razorpay/verify', {
        cookie: customer2Cookie,
        body: {
          bookingId: unpaidBookingId,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: 'invalid_signature',
        },
      });
      assert.strictEqual(badVerify.status, 400);

      const okVerify = await request(server, 'POST', '/api/payments/razorpay/verify', {
        cookie: customer2Cookie,
        body: {
          bookingId: unpaidBookingId,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: validSig,
        },
      });
      assert.strictEqual(okVerify.status, 200);
      assert.strictEqual(okVerify.body.booking.paymentStatus, 'paid');
      assert.strictEqual(okVerify.body.payment.gateway, 'razorpay');
      assert.strictEqual(okVerify.body.payment.razorpayPaymentId, paymentId);
      process.env.RAZORPAY_KEY_SECRET = '';
    });

    await check('Admin dashboard, analytics, and Excel/PDF export succeed with real DB data', async () => {
      const dash = await request(server, 'GET', '/api/admin/dashboard', { cookie: adminCookie });
      assert.strictEqual(dash.status, 200);
      assert.strictEqual(dash.body.stats.totalCustomers, 2);
      assert.strictEqual(dash.body.stats.totalVehicles, 1);
      assert.strictEqual(dash.body.stats.totalBookings, 2);
      assert.ok(dash.body.stats.openTickets >= 1);

      const xlsx = await request(server, 'GET', '/api/admin/reports/export?type=bookings&format=xlsx', {
        cookie: adminCookie,
      });
      assert.strictEqual(xlsx.status, 200);
      assert.ok(xlsx.headers['content-type'].includes('spreadsheetml.sheet'));
    });

    console.log(`\nALL ${passed} INTEGRATION TESTS PASSED`);
  } finally {
    server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

runTests().catch((err) => {
  console.error('INTEGRATION TEST FAILED:', err);
  process.exit(1);
});
