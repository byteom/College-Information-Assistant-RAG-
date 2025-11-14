import { NextResponse } from 'next/server';

export async function GET(request) {
  const session = request.cookies.get('admin_session');
  const isAdmin = session?.value === 'true';
  
  return NextResponse.json({ isAdmin });
}

