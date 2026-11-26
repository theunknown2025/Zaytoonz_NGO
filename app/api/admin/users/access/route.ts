import { NextRequest, NextResponse } from 'next/server';
import { loadOwnAccess } from '@/app/lib/adminUsersServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const userId = request.headers.get('x-user-id')?.trim();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  try {
    const access = await loadOwnAccess(userId);
    if (!access) {
      return NextResponse.json({ error: 'Admin account not found.' }, { status: 404 });
    }
    return NextResponse.json(access);
  } catch (error) {
    console.error('Load own admin access:', error);
    return NextResponse.json({ error: 'Failed to load sidebar access.' }, { status: 500 });
  }
}
