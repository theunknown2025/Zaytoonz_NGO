import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { emptyPermissions, normalizePermissions, SidebarPermissions } from './adminAccess';

export type AdminUserStatus = 'active' | 'suspended';

export type AdminUserRecord = {
  id: string;
  fullName: string;
  email: string;
  createdAt: string | null;
  status: AdminUserStatus;
  fullAccess: boolean;
  permissions: SidebarPermissions;
  managed: boolean;
};

type AccessRow = {
  user_id: string;
  status: string;
  full_access: boolean;
  permissions: unknown;
};

export function getAdminSupabase(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    throw new Error('Supabase credentials are not configured');
  }

  return createClient(supabaseUrl, serviceKey || anonKey);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function toAdminUser(
  user: { id: string; full_name: string; email: string; created_at: string | null },
  access: AccessRow | null
): AdminUserRecord {
  const managed = !!access;
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    createdAt: user.created_at,
    status: access?.status === 'suspended' ? 'suspended' : 'active',
    fullAccess: managed ? access.full_access === true : true,
    permissions: managed ? normalizePermissions(access.permissions) : emptyPermissions(true),
    managed,
  };
}

export async function requireUsersManager(request: NextRequest): Promise<
  { ok: true; supabase: SupabaseClient; actorId: string } | { ok: false; response: NextResponse }
> {
  const actorId = request.headers.get('x-user-id')?.trim();
  if (!actorId) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Sign in as an admin to manage users.' }, { status: 401 }),
    };
  }

  const supabase = getAdminSupabase();
  const { data: actor, error } = await supabase
    .from('users')
    .select('id, user_type')
    .eq('id', actorId)
    .maybeSingle();

  if (error) {
    return { ok: false, response: NextResponse.json({ error: 'Failed to verify your account.' }, { status: 500 }) };
  }

  if (!actor || actor.user_type !== 'Admin') {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Only admin accounts can manage users.' }, { status: 403 }),
    };
  }

  const { data: access, error: accessError } = await supabase
    .from('admin_sidebar_access')
    .select('status, full_access, permissions')
    .eq('user_id', actorId)
    .maybeSingle();

  if (accessError) {
    return { ok: false, response: NextResponse.json({ error: 'Failed to check your access.' }, { status: 500 }) };
  }

  if (access?.status === 'suspended') {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Your admin role is suspended.' }, { status: 403 }),
    };
  }

  const fullAccess = !access || access.full_access === true;
  const permissions = access ? normalizePermissions(access.permissions) : emptyPermissions(true);
  if (!fullAccess && !permissions.users) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Your account cannot manage users.' }, { status: 403 }),
    };
  }

  return { ok: true, supabase, actorId };
}

export function readStatus(value: unknown): AdminUserStatus | null {
  if (value === 'active' || value === 'suspended') return value;
  return null;
}

export function readPermissions(value: unknown): SidebarPermissions | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return normalizePermissions(value);
}

export async function loadOwnAccess(userId: string) {
  const supabase = getAdminSupabase();
  const { data: user, error } = await supabase
    .from('users')
    .select('id, user_type')
    .eq('id', userId)
    .maybeSingle();

  if (error || !user || user.user_type !== 'Admin') {
    return null;
  }

  const { data: access, error: accessError } = await supabase
    .from('admin_sidebar_access')
    .select('status, full_access, permissions')
    .eq('user_id', userId)
    .maybeSingle();

  if (accessError) {
    throw new Error(accessError.message);
  }

  if (!access) {
    return {
      status: 'active' as const,
      fullAccess: true,
      permissions: emptyPermissions(true),
      managed: false,
    };
  }

  return {
    status: access.status === 'suspended' ? 'suspended' as const : 'active' as const,
    fullAccess: access.full_access === true,
    permissions: normalizePermissions(access.permissions),
    managed: true,
  };
}
