import { NextRequest, NextResponse } from 'next/server';
import { emptyPermissions, normalizePermissions } from '@/app/lib/adminAccess';
import {
  hashPassword,
  readPermissions,
  readStatus,
  requireUsersManager,
  toAdminUser,
} from '@/app/lib/adminUsersServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RouteContext = { params: { id: string } };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await requireUsersManager(request);
  if (!auth.ok) return auth.response;

  const id = params?.id;
  if (!id) {
    return NextResponse.json({ error: 'User id is required.' }, { status: 400 });
  }

  let body: {
    fullName?: string;
    email?: string;
    password?: string;
    status?: unknown;
    fullAccess?: boolean;
    permissions?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const { data: existing, error: existingError } = await auth.supabase
    .from('users')
    .select('id, full_name, email, created_at, user_type')
    .eq('id', id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: 'Failed to load the user.' }, { status: 500 });
  }
  if (!existing || existing.user_type !== 'Admin') {
    return NextResponse.json({ error: 'Admin user not found.' }, { status: 404 });
  }

  const updates: { full_name?: string; email?: string; password_hash?: string; updated_at: string } = {
    updated_at: new Date().toISOString(),
  };

  if (typeof body.fullName === 'string') {
    const fullName = body.fullName.trim();
    if (!fullName) {
      return NextResponse.json({ error: 'Name is required.' }, { status: 400 });
    }
    updates.full_name = fullName;
  }

  if (typeof body.email === 'string') {
    const email = body.email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }
    if (email !== existing.email) {
      const { data: clash, error: clashError } = await auth.supabase
        .from('users')
        .select('id')
        .ilike('email', email)
        .limit(1);
      if (clashError) {
        return NextResponse.json({ error: 'Failed to check that email.' }, { status: 500 });
      }
      if (clash && clash.length > 0 && clash[0].id !== id) {
        return NextResponse.json({ error: 'Email already registered.' }, { status: 400 });
      }
    }
    updates.email = email;
  }

  if (typeof body.password === 'string' && body.password.length > 0) {
    if (body.password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
    }
    updates.password_hash = await hashPassword(body.password);
  }

  const status = body.status === undefined ? null : readStatus(body.status);
  if (body.status !== undefined && !status) {
    return NextResponse.json({ error: 'Status must be active or suspended.' }, { status: 400 });
  }
  if (status === 'suspended' && id === auth.actorId) {
    return NextResponse.json({ error: 'You cannot suspend your own role.' }, { status: 400 });
  }

  const touchAccess = status !== null || typeof body.fullAccess === 'boolean' || body.permissions !== undefined;
  const permissions = body.permissions === undefined ? null : readPermissions(body.permissions);
  if (body.permissions !== undefined && !permissions) {
    return NextResponse.json({ error: 'Sidebar permissions are invalid.' }, { status: 400 });
  }

  const { data: updated, error: updateError } = await auth.supabase
    .from('users')
    .update(updates)
    .eq('id', id)
    .select('id, full_name, email, created_at')
    .single();

  if (updateError || !updated) {
    console.error('Update admin user:', updateError);
    return NextResponse.json({ error: updateError?.message || 'Failed to update the user.' }, { status: 500 });
  }

  const { data: currentAccess, error: currentAccessError } = await auth.supabase
    .from('admin_sidebar_access')
    .select('user_id, status, full_access, permissions')
    .eq('user_id', id)
    .maybeSingle();

  if (currentAccessError) {
    return NextResponse.json({ error: 'Failed to load sidebar access.' }, { status: 500 });
  }

  let accessRow = currentAccess;

  if (touchAccess) {
    const next = {
      user_id: id,
      status: status || currentAccess?.status || 'active',
      full_access: typeof body.fullAccess === 'boolean'
        ? body.fullAccess
        : (currentAccess ? currentAccess.full_access === true : true),
      permissions: permissions
        || (currentAccess ? normalizePermissions(currentAccess.permissions) : emptyPermissions(true)),
      updated_at: new Date().toISOString(),
    };

    const { data: saved, error: saveError } = await auth.supabase
      .from('admin_sidebar_access')
      .upsert(next, { onConflict: 'user_id' })
      .select('user_id, status, full_access, permissions')
      .single();

    if (saveError || !saved) {
      console.error('Update sidebar access:', saveError);
      return NextResponse.json({ error: 'The profile was saved, but sidebar access could not be updated.' }, { status: 500 });
    }
    accessRow = saved;
  }

  return NextResponse.json({ user: toAdminUser(updated, accessRow) });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await requireUsersManager(request);
  if (!auth.ok) return auth.response;

  const id = params?.id;
  if (!id) {
    return NextResponse.json({ error: 'User id is required.' }, { status: 400 });
  }
  if (id === auth.actorId) {
    return NextResponse.json({ error: 'You cannot delete the account you are signed in with.' }, { status: 400 });
  }

  const { data: existing, error: existingError } = await auth.supabase
    .from('users')
    .select('id, user_type')
    .eq('id', id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: 'Failed to load the user.' }, { status: 500 });
  }
  if (!existing || existing.user_type !== 'Admin') {
    return NextResponse.json({ error: 'Admin user not found.' }, { status: 404 });
  }

  const { error: deleteError } = await auth.supabase.from('users').delete().eq('id', id);
  if (deleteError) {
    console.error('Delete admin user:', deleteError);
    return NextResponse.json({ error: 'This user could not be deleted. They may still be linked to other records.' }, { status: 409 });
  }

  return NextResponse.json({ success: true });
}
