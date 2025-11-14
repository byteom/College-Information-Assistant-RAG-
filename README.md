# College Information Assistant

A Next.js application that provides an AI-powered Q&A system for college information. Students and visitors can ask questions about admissions, faculty, fees, leaves, and more.

## Features

- **User Q&A Page**: Simple interface for asking questions about college information
- **Admin Dashboard**: Upload documents and manage college information
- **AWS S3 Integration**: Files stored securely in S3
- **MongoDB Integration**: Metadata and file information stored in MongoDB
- **Gemini AI**: Powered by Google's Gemini API for intelligent responses
- **Mobile Responsive**: Optimized for mobile devices

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
# Gemini API Key
GEMINI_API_KEY=your_api_key_here

# MongoDB Connection String
MONGODB_URI=mongodb://localhost:27017/college-info
# Or use MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/college-info

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket-name

# Admin Credentials
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

### 3. Setup MongoDB

- Install MongoDB locally, or
- Use MongoDB Atlas (free tier available)
- Create a database named `college-info`
- Collections will be created automatically: `stores`, `files`

### 4. Setup AWS S3

- Create an S3 bucket
- Create an IAM user with S3 upload permissions
- Add credentials to `.env.local`

### 5. Run the Application

```bash
npm run dev
```

Visit:
- **User Page**: http://localhost:3000
- **Admin Login**: http://localhost:3000/admin/login

## Usage

### Admin

1. Go to `/admin/login`
2. Login with admin credentials
3. Upload documents with categories:
   - General Information
   - Admission
   - Faculty
   - Academics
   - Fees
   - Leaves & Attendance
   - Examinations
   - Events

### Users

1. Visit the homepage
2. Ask questions like:
   - "Which teacher teaches Mathematics?"
   - "What is the admission fee?"
   - "How to apply for duty leave?"
   - "What are the exam dates?"

## Project Structure

```
geminifile/
├── app/
│   ├── admin/
│   │   ├── login/          # Admin login page
│   │   └── dashboard/      # Admin dashboard
│   ├── api/
│   │   ├── admin/         # Admin API routes
│   │   └── search/        # Search API
│   ├── components/        # React components
│   └── page.js            # User-facing homepage
├── lib/
│   ├── mongodb.js         # MongoDB connection
│   ├── s3.js              # AWS S3 utilities
│   └── admin-auth.js      # Admin authentication
└── middleware.js           # Route protection
```

## Technologies

- **Next.js 16**: React framework
- **Tailwind CSS**: Styling
- **MongoDB**: Database
- **AWS S3**: File storage
- **Google Gemini API**: AI responses

## License

MIT
