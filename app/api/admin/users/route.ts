import { NextRequest, NextResponse } from 'next/server';
import { emptyPermissions, normalizePermissions } from '@/app/lib/adminAccess';
import {
  hashPassword,
  readPermissions,
  requireUsersManager,
  toAdminUser,
} from '@/app/lib/adminUsersServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(request: NextRequest) {
  const auth = await requireUsersManager(request);
  if (!auth.ok) return auth.response;

  const { data: users, error } = await auth.supabase
    .from('users')
    .select('id, full_name, email, created_at')
    .eq('user_type', 'Admin')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('List admin users:', error);
    return NextResponse.json({ error: 'Failed to load users.' }, { status: 500 });
  }

  const ids = (users || []).map((user) => user.id);
  let accessByUser = new Map<string, { user_id: string; status: string; full_access: boolean; permissions: unknown }>();

  if (ids.length > 0) {
    const { data: accessRows, error: accessError } = await auth.supabase
      .from('admin_sidebar_access')
      .select('user_id, status, full_access, permissions')
      .in('user_id', ids);

    if (accessError) {
      console.error('List admin access:', accessError);
      return NextResponse.json({ error: 'Failed to load sidebar access.' }, { status: 500 });
    }

    accessByUser = new Map((accessRows || []).map((row) => [row.user_id, row]));
  }

  return NextResponse.json({
    users: (users || []).map((user) => toAdminUser(user, accessByUser.get(user.id) || null)),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireUsersManager(request);
  if (!auth.ok) return auth.response;

  let body: {
    fullName?: string;
    email?: string;
    password?: string;
    fullAccess?: boolean;
    permissions?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const fullName = body.fullName?.trim() || '';
  const email = body.email?.trim().toLowerCase() || '';
  const password = body.password || '';
  const fullAccess = body.fullAccess === true;
  const permissions = readPermissions(body.permissions) || emptyPermissions(false);

  if (!fullName || !email || !password) {
    return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
  }

  const { data: existingUsers, error: existingError } = await auth.supabase
    .from('users')
    .select('email, auth_provider')
    .ilike('email', email)
    .limit(1);

  if (existingError) {
    return NextResponse.json({ error: 'Failed to check that email.' }, { status: 500 });
  }

  const existing = existingUsers?.[0];
  if (existing) {
    const message = existing.auth_provider === 'google'
      ? 'This email is already registered with Google. Use a different email.'
      : 'Email already registered.';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  const { data: created, error: createError } = await auth.supabase
    .from('users')
    .insert({
      full_name: fullName,
      email,
      password_hash: passwordHash,
      user_type: 'Admin',
      auth_provider: 'email',
    })
    .select('id, full_name, email, created_at')
    .single();

  if (createError || !created) {
    console.error('Create admin user:', createError);
    return NextResponse.json({ error: createError?.message || 'Failed to create the user.' }, { status: 500 });
  }

  const now = new Date().toISOString();
  const accessRow = {
    user_id: created.id,
    status: 'active',
    full_access: fullAccess,
    permissions: normalizePermissions(permissions),
    updated_at: now,
  };

  const { error: accessError } = await auth.supabase.from('admin_sidebar_access').insert(accessRow);
  if (accessError) {
    console.error('Save sidebar access:', accessError);
    await auth.supabase.from('users').delete().eq('id', created.id);
    return NextResponse.json({ error: 'The user was created but sidebar access could not be saved, so the account was removed.' }, { status: 500 });
  }

  return NextResponse.json({
    user: toAdminUser(created, { ...accessRow, permissions: accessRow.permissions }),
  });
}
