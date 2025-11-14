/**
 * Admin Seeding Script
 * Run this script to create admin users in MongoDB
 * 
 * Usage: node scripts/seed-admin.js
 * Or: npm run seed:admin
 */

import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env.local') });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI is not set in .env.local');
  process.exit(1);
}

async function seedAdmin() {
  let client;

  try {
    console.log('🔌 Connecting to MongoDB...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const db = client.db();
    const adminsCollection = db.collection('admins');

    // Default admin credentials (change these!)
    const defaultAdmin = {
      username: process.env.ADMIN_USERNAME || 'admin',
      password: process.env.ADMIN_PASSWORD || 'admin123',
      email: process.env.ADMIN_EMAIL || 'admin@college.edu',
      fullName: process.env.ADMIN_FULL_NAME || 'College Administrator',
    };

    // Check if admin already exists
    const existingAdmin = await adminsCollection.findOne({ 
      username: defaultAdmin.username 
    });

    if (existingAdmin) {
      console.log(`⚠️  Admin "${defaultAdmin.username}" already exists.`);
      console.log('   To create a new admin, use different credentials.');
      return;
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(defaultAdmin.password, saltRounds);

    // Create admin document
    const adminDoc = {
      username: defaultAdmin.username,
      password: hashedPassword,
      email: defaultAdmin.email,
      fullName: defaultAdmin.fullName,
      role: 'admin',
      createdAt: new Date(),
      isActive: true,
    };

    // Insert admin
    console.log('📝 Creating admin user...');
    await adminsCollection.insertOne(adminDoc);

    console.log('✅ Admin user created successfully!');
    console.log('\n📋 Admin Details:');
    console.log(`   Username: ${defaultAdmin.username}`);
    console.log(`   Email: ${defaultAdmin.email}`);
    console.log(`   Full Name: ${defaultAdmin.fullName}`);
    console.log('\n⚠️  Please change the default password after first login!');

  } catch (error) {
    console.error('❌ Error seeding admin:', error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('\n🔌 MongoDB connection closed');
    }
  }
}

// Run seed function
seedAdmin();

