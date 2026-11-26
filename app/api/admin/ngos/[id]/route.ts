import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DELETABLE_USER_TYPES = new Set(['NGO', 'admin_ngo', 'assistant_ngo']);

function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    throw new Error('Supabase credentials are not configured');
  }

  return createClient(supabaseUrl, serviceKey || anonKey);
}

/**
 * Permanently remove an NGO organization: deletes the underlying `users` row.
 * `ngo_profile` and related rows cascade per database FKs.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json({ error: 'NGO ID is required' }, { status: 400 });
    }

    const supabase = getAdminSupabase();

    const { data: profile, error: profileError } = await supabase
      .from('ngo_profile')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();

    if (profileError) {
      console.error('Delete NGO — profile lookup:', profileError);
      return NextResponse.json({ error: 'Failed to look up NGO' }, { status: 500 });
    }

    if (!profile?.user_id) {
      return NextResponse.json({ error: 'NGO not found' }, { status: 404 });
    }

    const { data: userRow, error: userFetchError } = await supabase
      .from('users')
      .select('id, user_type')
      .eq('id', profile.user_id)
      .maybeSingle();

    if (userFetchError) {
      console.error('Delete NGO — user lookup:', userFetchError);
      return NextResponse.json({ error: 'Failed to verify account' }, { status: 500 });
    }

    if (!userRow) {
      return NextResponse.json(
        { error: 'Linked user account not found; profile may be orphaned. Remove the profile manually in the database if needed.' },
        { status: 409 }
      );
    }

    if (!DELETABLE_USER_TYPES.has(userRow.user_type)) {
      return NextResponse.json(
        { error: 'Only NGO-type accounts (NGO, admin_ngo, assistant_ngo) can be deleted from this screen.' },
        { status: 403 }
      );
    }

    const { error: deleteError } = await supabase.from('users').delete().eq('id', profile.user_id);

    if (deleteError) {
      console.error('Delete NGO — user delete:', deleteError);
      return NextResponse.json(
        {
          error:
            deleteError.message ||
            'Could not delete account. Another table may still reference this user (check Supabase logs / FKs).',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, message: 'NGO account deleted' });
  } catch (e) {
    console.error('DELETE /api/admin/ngos/[id]:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanOptional(value: unknown): string | null {
  const text = cleanText(value);
  return text || null;
}

/**
 * Update the organization profile an admin sees in NGO Management.
 * Login account fields (user id, password) are left unchanged.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json({ error: 'NGO ID is required' }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const name = cleanText(body.name);
    const email = cleanText(body.email);
    const yearCreated = cleanText(body.year_created);
    const legalRepName = cleanText(body.legal_rep_name);
    const legalRepEmail = cleanText(body.legal_rep_email);
    const legalRepPhone = cleanText(body.legal_rep_phone);
    const legalRepFunction = cleanText(body.legal_rep_function);

    if (!name) {
      return NextResponse.json({ error: 'Organization name is required' }, { status: 400 });
    }
    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: 'Enter a valid organization email' }, { status: 400 });
    }
    if (legalRepEmail && !EMAIL_PATTERN.test(legalRepEmail)) {
      return NextResponse.json({ error: 'Enter a valid legal representative email' }, { status: 400 });
    }
    if (yearCreated.length > 20) {
      return NextResponse.json({ error: 'Year created is too long' }, { status: 400 });
    }

    const supabase = getAdminSupabase();

    const { data: existing, error: existingError } = await supabase
      .from('ngo_profile')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (existingError) {
      console.error('Update NGO — lookup:', existingError);
      return NextResponse.json({ error: 'Failed to look up NGO' }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: 'NGO not found' }, { status: 404 });
    }

    const updateData = {
      name,
      email,
      year_created: yearCreated,
      legal_rep_name: legalRepName,
      legal_rep_email: legalRepEmail,
      legal_rep_phone: legalRepPhone,
      legal_rep_function: legalRepFunction,
      mission_statement: cleanOptional(body.mission_statement),
      profile_image_url: cleanOptional(body.profile_image_url),
      logo_url: cleanOptional(body.logo_url),
      banner_url: cleanOptional(body.banner_url),
      admin_notes: cleanOptional(body.admin_notes),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('ngo_profile')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update NGO — save:', error);
      return NextResponse.json(
        { error: error.message || 'Could not save NGO information' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ngo: data });
  } catch (e) {
    console.error('PATCH /api/admin/ngos/[id]:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
