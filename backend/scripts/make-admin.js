import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Script to make a user an admin
 * Usage: node scripts/make-admin.js <email>
 *
 * Example:
 * node scripts/make-admin.js user@example.com
 */

const makeAdmin = async () => {
  try {
    const email = process.argv[2];

    if (!email) {
      console.log('❌ Error: Email address is required');
      console.log('\nUsage:');
      console.log('  node scripts/make-admin.js <email>');
      console.log('\nExample:');
      console.log('  node scripts/make-admin.js user@example.com');
      process.exit(1);
    }

    await mongoose.connect(MONGODB_URI);
    console.log('✓ Connected to MongoDB');

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      console.log(`\n❌ User not found: ${email}`);
      console.log('\nMake sure the email address is correct.');
      process.exit(1);
    }

    // Check if already admin
    if (user.role === 'admin') {
      console.log(`\n⚠️  User ${email} is already an admin!`);
      console.log('\n📋 User Details:');
      console.log('─────────────────────────────────────');
      console.log(`Name:    ${user.name}`);
      console.log(`Email:   ${user.email}`);
      console.log(`Role:    ${user.role}`);
      console.log(`Status:  ${user.status}`);
      console.log('─────────────────────────────────────');
      process.exit(0);
    }

    // Update user role to admin
    const oldRole = user.role;
    user.role = 'admin';
    await user.save();

    console.log('\n✓ Successfully updated user role!');
    console.log('\n📋 Updated User Details:');
    console.log('─────────────────────────────────────');
    console.log(`Name:        ${user.name}`);
    console.log(`Email:       ${user.email}`);
    console.log(`Old Role:    ${oldRole}`);
    console.log(`New Role:    ${user.role} ⭐`);
    console.log(`Status:      ${user.status}`);
    console.log('─────────────────────────────────────');

    console.log('\n✓ User is now an admin!');
    console.log('\nYou can now login with:');
    console.log(`  Email: ${user.email}`);
    console.log(`  Password: [user's existing password]`);
    console.log('\nAfter login, you will have access to the admin panel at /admin');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

makeAdmin();
