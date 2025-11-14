# College Information Assistant - Setup Guide

## Overview

This application provides an AI-powered Q&A system for college information. It has two main parts:

1. **User Page** (`/`) - Where students/visitors ask questions
2. **Admin Dashboard** (`/admin/dashboard`) - Where admins upload documents

## Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- AWS Account with S3 bucket
- Google Gemini API Key

## Step-by-Step Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. MongoDB Setup

**Option A: Local MongoDB**
1. Install MongoDB locally
2. Start MongoDB service
3. Use connection string: `mongodb://localhost:27017/college-info`

**Option B: MongoDB Atlas (Recommended)**
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Create a database user
4. Get connection string: `mongodb+srv://username:password@cluster.mongodb.net/college-info`
5. Add your IP to whitelist

### 3. AWS S3 Setup

1. **Create S3 Bucket**
   - Go to AWS Console → S3
   - Create a new bucket
   - Note the bucket name

2. **Create IAM User**
   - Go to AWS Console → IAM
   - Create a new user
   - Attach policy: `AmazonS3FullAccess` (or create custom policy with PutObject, GetObject permissions)
   - Create access keys
   - Save Access Key ID and Secret Access Key

3. **Bucket Configuration**
   - Set bucket region (e.g., `us-east-1`)
   - Configure CORS if needed:
   ```json
   [
     {
       "AllowedHeaders": ["*"],
       "AllowedMethods": ["GET", "PUT", "POST"],
       "AllowedOrigins": ["*"],
       "ExposeHeaders": []
     }
   ]
   ```

### 4. Google Gemini API Key

1. Go to [Google AI Studio](https://ai.google.dev/)
2. Sign in with Google account
3. Click "Get API key"
4. Create a new API key
5. Copy the API key

### 5. Environment Variables

Create `.env.local` file in the root directory:

```env
# Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# MongoDB Connection String
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/college-info

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your_aws_access_key_id
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket-name

# Admin Credentials (for seeding - will be hashed in database)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password_here
ADMIN_EMAIL=admin@college.edu
ADMIN_FULL_NAME=College Administrator
```

### 6. Seed Admin User

**Important**: Before you can login, you need to seed the admin user to MongoDB.

Run the seed script:

```bash
npm run seed:admin
```

This will:
- Create an admin user in MongoDB
- Hash the password securely
- Use credentials from `.env.local`

**Note**: If admin already exists, the script will skip creation. To create a new admin, either:
- Delete the existing admin from MongoDB, or
- Change `ADMIN_USERNAME` in `.env.local` and run the script again

### 7. Run the Application

```bash
npm run dev
```

Visit:
- **User Page**: http://localhost:3000
- **Admin Login**: http://localhost:3000/admin/login

## Usage

### Admin Workflow

1. **Seed Admin (First Time Only)**
   - Run `npm run seed:admin` to create admin user in MongoDB
   - This only needs to be done once

2. **Login**
   - Go to `/admin/login`
   - Use admin credentials (username and password from `.env.local`)

2. **Upload Documents**
   - Select category (Admission, Faculty, Fees, etc.)
   - Choose file (PDF, Word, Text files supported)
   - Optionally set display name
   - Click "Upload Document"
   - Wait for processing (may take 30-60 seconds)

3. **Document Categories**
   - **General Information**: General college info
   - **Admission**: Admission procedures, requirements
   - **Faculty**: Teacher information, subjects
   - **Academics**: Courses, curriculum
   - **Fees**: Fee structure, payment
   - **Leaves & Attendance**: Leave policies, attendance rules
   - **Examinations**: Exam schedules, rules
   - **Events**: College events, activities

### User Workflow

1. **Ask Questions**
   - Visit homepage
   - Type question in search box
   - Click "Search" or press Enter
   - Get AI-powered answer

2. **Example Questions**
   - "Which teacher teaches Mathematics?"
   - "What is the admission fee?"
   - "How to apply for duty leave?"
   - "What are the exam dates?"
   - "Where is the library located?"

## File Structure

```
geminifile/
├── app/
│   ├── admin/
│   │   ├── login/              # Admin login page
│   │   └── dashboard/          # Admin upload dashboard
│   ├── api/
│   │   ├── admin/
│   │   │   ├── login/          # Admin login API
│   │   │   ├── check/          # Check admin session
│   │   │   └── upload/         # File upload API (S3 + Gemini)
│   │   └── search/             # User search API
│   ├── components/
│   │   └── SearchInterface.js # User Q&A interface
│   └── page.js                 # User homepage
├── lib/
│   ├── mongodb.js              # MongoDB connection
│   ├── s3.js                   # AWS S3 utilities
│   └── admin-auth.js           # Admin authentication
└── middleware.js               # Route protection
```

## Troubleshooting

### MongoDB Connection Issues
- Check connection string format
- Verify IP whitelist (for Atlas)
- Check network connectivity

### AWS S3 Upload Fails
- Verify IAM user has S3 permissions
- Check bucket name and region
- Verify access keys are correct
- Check bucket CORS configuration

### Gemini API Errors
- Verify API key is correct
- Check API quota/limits
- Ensure file size < 100MB

### Admin Login Not Working
- **First, make sure you've seeded the admin**: Run `npm run seed:admin`
- Check `.env.local` has ADMIN_USERNAME and ADMIN_PASSWORD
- Verify admin exists in MongoDB: Check `admins` collection
- Clear browser cookies
- Check server logs for errors
- Make sure MongoDB connection is working

## Security Notes

⚠️ **Important**: This is a simple admin authentication system. For production:

1. Use proper authentication (NextAuth.js, Auth0, etc.)
2. Hash passwords properly
3. Use HTTPS
4. Implement rate limiting
5. Add input validation
6. Use environment variables for all secrets
7. Implement proper session management

## Support

For issues or questions, check:
- MongoDB Atlas documentation
- AWS S3 documentation
- Google Gemini API documentation
- Next.js documentation
