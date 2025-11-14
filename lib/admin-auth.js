import clientPromise from './mongodb';
import bcrypt from 'bcryptjs';

// Verify admin credentials from MongoDB
export async function verifyAdmin(username, password) {
  try {
    const db = (await clientPromise).db();
    const admin = await db.collection('admins').findOne({ username });
    
    if (!admin) {
      return false;
    }

    // Compare password hash
    const isValid = await bcrypt.compare(password, admin.password);
    return isValid;
  } catch (error) {
    console.error('Admin verification error:', error);
    return false;
  }
}

// Check if admin exists
export async function adminExists(username) {
  try {
    const db = (await clientPromise).db();
    const admin = await db.collection('admins').findOne({ username });
    return !!admin;
  } catch (error) {
    console.error('Admin check error:', error);
    return false;
  }
}
