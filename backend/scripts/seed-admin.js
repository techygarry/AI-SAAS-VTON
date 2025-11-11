import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import connectDB from '../config/database.js';
import User from '../models/User.js';

dotenv.config();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@aitryon.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123456';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Admin User';
const BUSINESS_NAME = process.env.ADMIN_BUSINESS || 'AI Suit Platform';
const PHONE = process.env.ADMIN_PHONE || '+91-9999999999';

const upsertAdmin = async () => {
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, salt);

  await User.updateOne(
    { email: ADMIN_EMAIL },
    {
      $set: {
        user_id: 'admin-001',
        owner_id: 'admin-001',
        name: ADMIN_NAME,
        business_name: BUSINESS_NAME,
        email: ADMIN_EMAIL,
        password: hashedPassword,
        phone: PHONE,
        role: 'admin',
        plan_type: 'Pro Plus',
        credits_remaining: 10000,
        status: 'Active'
      }
    },
    { upsert: true }
  );
};

const main = async () => {
  try {
    console.log('🌱 Seeding admin user...');
    await connectDB();
    await upsertAdmin();
    console.log(`✅ Admin upserted: ${ADMIN_EMAIL}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Admin seeding failed:', err);
    process.exit(1);
  }
};

main();


