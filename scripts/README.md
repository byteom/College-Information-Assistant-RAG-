# Admin Seeding Scripts

## Overview

These scripts are used to seed (create) admin users in MongoDB. Admin users are created through seeding, not direct signup.

## Usage

### Seed Admin User

```bash
npm run seed:admin
```

This will:
1. Connect to MongoDB using `MONGODB_URI` from `.env.local`
2. Check if admin already exists
3. Create a new admin user with hashed password
4. Use credentials from `.env.local`:
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
   - `ADMIN_EMAIL` (optional)
   - `ADMIN_FULL_NAME` (optional)

## Environment Variables Required

Make sure your `.env.local` has:

```env
MONGODB_URI=mongodb+srv://...
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_password
ADMIN_EMAIL=admin@college.edu
ADMIN_FULL_NAME=College Administrator
```

## Creating Multiple Admins

To create multiple admin users:

1. Set different `ADMIN_USERNAME` in `.env.local`
2. Run `npm run seed:admin`
3. Repeat for each admin

Or manually insert into MongoDB:

```javascript
// In MongoDB shell or Compass
use college-info
db.admins.insertOne({
  username: "newadmin",
  password: "$2a$10$hashed_password_here", // Use bcrypt to hash
  email: "newadmin@college.edu",
  fullName: "New Administrator",
  role: "admin",
  createdAt: new Date(),
  isActive: true
})
```

## Security Notes

- Passwords are hashed using bcrypt (10 salt rounds)
- Never commit `.env.local` to version control
- Change default passwords after first login
- Use strong passwords in production

