/**
 * Admin Seeding Script (ESM version)
 * Run this script to create admin users in MongoDB
 * 
 * Usage: node scripts/seed-admin.mjs
 */

import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables manually (for ESM)
try {
  const envPath = join(__dirname, '..', '.env.local');
  const envFile = readFileSync(envPath, 'utf-8');
  envFile.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      const value = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
      if (!process.env[key.trim()]) {
        process.env[key.trim()] = value;
      }
    }
  });
} catch (error) {
  console.warn('⚠️  Could not load .env.local, using process.env');
}

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI is not set in .env.local');
  console.error('   Please add MONGODB_URI to your .env.local file');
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

    // Get admin credentials from environment or use defaults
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
      console.log('   Or delete the existing admin from MongoDB and run this script again.');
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

    console.log('\n✅ Admin user created successfully!');
    console.log('\n📋 Admin Details:');
    console.log(`   Username: ${defaultAdmin.username}`);
    console.log(`   Email: ${defaultAdmin.email}`);
    console.log(`   Full Name: ${defaultAdmin.fullName}`);
    console.log('\n⚠️  Please change the default password after first login!');
    console.log('\n💡 You can now login at: http://localhost:3000/admin/login');

  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    if (error.message.includes('ENOENT')) {
      console.error('   Make sure .env.local file exists in the root directory');
    }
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

