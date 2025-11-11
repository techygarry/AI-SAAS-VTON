import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import connectDB from '../config/database.js';
import User from '../models/User.js';

dotenv.config();

const users = [
  {
    user_id: 'owner-basic-001',
    name: 'Rajesh Kumar',
    business_name: 'Kumar Tailors',
    email: 'rajesh@kumartailors.com',
    password: 'Demo@123456',
    phone: '+91-9876543210',
    role: 'owner',
    plan_type: 'Basic',
    credits_remaining: 300,
    status: 'Active',
    gst_tax_id: '22AAAAA0000A1Z5',
    instagram_link: 'https://instagram.com/kumartailors'
  },
  {
    user_id: 'owner-pro-001',
    name: 'Priya Sharma',
    business_name: 'Elegant Fashion House',
    email: 'priya@elegantfashion.com',
    password: 'Demo@123456',
    phone: '+91-9876543211',
    role: 'owner',
    plan_type: 'Pro',
    credits_remaining: 700,
    status: 'Active',
    gst_tax_id: '27BBBBB1111B2Z6',
    instagram_link: 'https://instagram.com/elegantfashion'
  },
  {
    user_id: 'owner-proplus-001',
    name: 'Arjun Mehta',
    business_name: 'Royal Suits & Co',
    email: 'arjun@royalsuits.com',
    password: 'Demo@123456',
    phone: '+91-9876543212',
    role: 'owner',
    plan_type: 'Pro Plus',
    credits_remaining: 1200,
    status: 'Active',
    gst_tax_id: '29CCCCC2222C3Z7',
    instagram_link: 'https://instagram.com/royalsuits'
  }
];

const upsertUsers = async () => {
  for (const u of users) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(u.password, salt);
    await User.updateOne(
      { email: u.email },
      {
        $set: {
          user_id: u.user_id,
          owner_id: u.user_id, // v1: owner_id == user_id
          name: u.name,
          business_name: u.business_name,
          email: u.email,
          password: hashedPassword,
          phone: u.phone,
          gst_tax_id: u.gst_tax_id,
          instagram_link: u.instagram_link,
          plan_type: u.plan_type,
          credits_remaining: u.credits_remaining,
          status: u.status,
          role: u.role
        }
      },
      { upsert: true }
    );
  }
};

const main = async () => {
  try {
    console.log('🌱 Seeding users (owners + admin)...');
    await connectDB();
    await upsertUsers();
    console.log('✅ Users upserted successfully');
    process.exit(0);
  } catch (err) {
    console.error('❌ User seeding failed:', err);
    process.exit(1);
  }
};

main();


