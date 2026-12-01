import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Force runtime execution - don't execute during build
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Lazy initialization of Supabase client to avoid build-time execution
function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase credentials are not configured');
  }
  
  return createClient(supabaseUrl, supabaseKey);
}

// POST - Submit an application
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { opportunityId, seekerUserId, formId, applicationData, selectedCVId, selectedCVName, uploadedCVId, uploadedCVName, notes, status } = body;
    const saveAsDraft = status === 'draft';

    if (!opportunityId || !seekerUserId || !formId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    let hasProcess = false;
    const { data: flowSteps, error: flowError } = await supabase
      .from('opportunity_flow_steps')
      .select('id')
      .eq('opportunity_id', opportunityId);

    if (!flowError) {
      hasProcess = (flowSteps?.length || 0) > 0;
    }

    const now = new Date().toISOString();
    const record = {
      form_id: formId,
      application_data: applicationData || {},
      selected_cv_id: uploadedCVId ? null : selectedCVId || null,
      selected_cv_name: uploadedCVId ? null : selectedCVName || null,
      uploaded_cv_id: uploadedCVId || null,
      uploaded_cv_name: uploadedCVId ? uploadedCVName || null : null,
      notes: notes || null,
      updated_at: now,
      ...(saveAsDraft
        ? { status: 'draft', process_status: 'draft', current_step_index: 0 }
        : {
            status: hasProcess ? 'in_progress' : 'submitted',
            process_status: hasProcess ? 'in_progress' : 'completed',
            current_step_index: 0,
            submitted_at: now,
          }),
    };

    const { data: existingApplication } = await supabase
      .from('opportunity_applications')
      .select('id, status')
      .eq('opportunity_id', opportunityId)
      .eq('seeker_user_id', seekerUserId)
      .maybeSingle();

    if (existingApplication && existingApplication.status !== 'draft') {
      return NextResponse.json(
        { error: 'Application already submitted for this opportunity' },
        { status: 409 }
      );
    }

    const write = existingApplication
      ? supabase
          .from('opportunity_applications')
          .update(record)
          .eq('id', existingApplication.id)
          .select()
          .single()
      : supabase
          .from('opportunity_applications')
          .insert({
            opportunity_id: opportunityId,
            seeker_user_id: seekerUserId,
            ...record,
          })
          .select()
          .single();

    const { data: application, error } = await write;

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to submit application' },
        { status: 500 }
      );
    }

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET - Retrieve applications for a user
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const seekerUserId = searchParams.get('seekerUserId');

    if (!seekerUserId) {
      return NextResponse.json(
        { error: 'Missing seekerUserId parameter' },
        { status: 400 }
      );
    }

    // Fetch applications with related data using a simpler approach
    const { data: applications, error } = await supabase
      .from('opportunity_applications')
      .select(`
        id,
        opportunity_id,
        seeker_user_id,
        form_id,
        application_data,
        status,
        submitted_at,
        updated_at,
        notes,
        selected_cv_id,
        selected_cv_name,
        uploaded_cv_id,
        uploaded_cv_name,
        current_step_index,
        process_status,
        opportunities!inner(
          id,
          title,
          opportunity_type
        ),
        forms_templates!inner(
          title,
          description
        )
      `)
      .eq('seeker_user_id', seekerUserId)
      .neq('status', 'withdrawn')
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch applications' },
        { status: 500 }
      );
    }

    // Now fetch opportunity descriptions separately
    const opportunityIds = applications?.map(app => app.opportunity_id) || [];
    
    if (opportunityIds.length > 0) {
      const { data: descriptions, error: descError } = await supabase
        .from('opportunity_description')
        .select('*')
        .in('opportunity_id', opportunityIds);

      if (!descError && descriptions) {
        // Merge the descriptions into the applications
        const applicationsWithDescriptions = applications?.map(app => {
          const description = descriptions.find(desc => desc.opportunity_id === app.opportunity_id);
          return {
            ...app,
            opportunity_description: description || null
          };
        });

        return NextResponse.json({ applications: applicationsWithDescriptions }, { status: 200 });
      }
    }

    return NextResponse.json({ applications }, { status: 200 });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 