/**
 * Secure Administrator Provisioning Script
 * Usage:
 *   node scripts/createAdmin.js --name="Platform Admin" --email="admin@yourdomain.com" --password="StrongPassword123!"
 *   or via environment variables: ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const readline = require('readline');
const connectDB = require('../config/db');
const { User, Setting } = require('../models');

function parseArgs() {
  const args = {};
  process.argv.slice(2).forEach((arg) => {
    const match = arg.match(/^--([^=]+)=(.*)$/);
    if (match) args[match[1]] = match[2];
  });
  return args;
}

function ask(rl, question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function run() {
  const args = parseArgs();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    const fullName = args.name || process.env.ADMIN_NAME || (await ask(rl, 'Admin Full Name: '));
    const email = (args.email || process.env.ADMIN_EMAIL || (await ask(rl, 'Admin Email: '))).trim().toLowerCase();
    const password = args.password || process.env.ADMIN_PASSWORD || (await ask(rl, 'Admin Password (min 8 chars): '));

    if (!fullName || !email || !password || password.length < 8) {
      throw new Error('Full name, valid email, and password (at least 8 characters) are required.');
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      throw new Error(`A user with email ${email} already exists.`);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await User.create({
      fullName: fullName.trim(),
      email,
      passwordHash,
      role: 'admin',
      isVerified: true,
      accountStatus: 'active',
    });

    await Setting.findOneAndUpdate(
      { key: 'platform' },
      { $setOnInsert: { key: 'platform' } },
      { upsert: true, new: true }
    );

    console.log(`Administrator provisioned successfully: ${admin.email} (id: ${admin._id})`);
    process.exit(0);
  } catch (err) {
    console.error('Admin provisioning failed:', err.message);
    process.exit(1);
  } finally {
    rl.close();
  }
}

run();
