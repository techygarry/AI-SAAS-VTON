import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Script to verify admin users and their roles
 * Usage: node scripts/verify-admin.js [email]
 *
 * Examples:
 * - node scripts/verify-admin.js                    (lists all admin users)
 * - node scripts/verify-admin.js admin@example.com  (checks specific user)
 */

const verifyAdmin = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✓ Connected to MongoDB');

    const email = process.argv[2];

    if (email) {
      // Check specific user
      const user = await User.findOne({ email });

      if (!user) {
        console.log(`\n❌ User not found: ${email}`);
        process.exit(1);
      }

      console.log('\n📋 User Details:');
      console.log('─────────────────────────────────────');
      console.log(`Name:         ${user.name}`);
      console.log(`Email:        ${user.email}`);
      console.log(`Role:         ${user.role}`);
      console.log(`Status:       ${user.status}`);
      console.log(`Plan:         ${user.plan_type}`);
      console.log(`Credits:      ${user.credits_remaining}`);
      console.log(`Created:      ${user.createdAt}`);
      console.log('─────────────────────────────────────');

      if (user.role === 'admin') {
        console.log('\n✓ This user is an ADMIN');
        console.log('\nTo login as admin:');
        console.log(`  Email: ${user.email}`);
        console.log(`  Role:  admin`);
      } else {
        console.log('\n⚠️  This user is NOT an admin (role: ' + user.role + ')');
        console.log('\nTo make this user an admin, run:');
        console.log(`  node scripts/make-admin.js ${email}`);
      }
    } else {
      // List all admin users
      const admins = await User.find({ role: 'admin' });

      if (admins.length === 0) {
        console.log('\n❌ No admin users found in the database!');
        console.log('\nTo create an admin user, run:');
        console.log('  node scripts/seed-admin.js');
        process.exit(1);
      }

      console.log(`\n✓ Found ${admins.length} admin user(s):\n`);
      console.log('─────────────────────────────────────────────────────────────');

      admins.forEach((admin, index) => {
        console.log(`${index + 1}. ${admin.name}`);
        console.log(`   Email:   ${admin.email}`);
        console.log(`   Status:  ${admin.status}`);
        console.log(`   Created: ${admin.createdAt.toLocaleDateString()}`);
        console.log('─────────────────────────────────────────────────────────────');
      });

      console.log(`\nTo login as admin, use any of the above email addresses.`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

verifyAdmin();
