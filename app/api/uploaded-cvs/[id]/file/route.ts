import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UPLOADED_CV_BUCKET = 'seeker-uploaded-cvs';

function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase credentials are not configured');
  }

  return createClient(supabaseUrl, supabaseKey);
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const uploadedCvId = params.id;
    if (!uploadedCvId) {
      return NextResponse.json({ error: 'Missing CV id' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { data: uploaded, error } = await supabase
      .from('uploaded_cvs')
      .select('id, name, file_name, storage_path, mime_type')
      .eq('id', uploadedCvId)
      .maybeSingle();

    if (error || !uploaded?.storage_path) {
      return NextResponse.json({ error: 'CV not found' }, { status: 404 });
    }

    const { data: file, error: downloadError } = await supabase.storage
      .from(UPLOADED_CV_BUCKET)
      .download(uploaded.storage_path);

    if (downloadError || !file) {
      console.error('Error downloading uploaded CV:', downloadError);
      return NextResponse.json({ error: 'Failed to load CV file' }, { status: 500 });
    }

    const fileName = (uploaded.file_name || `${uploaded.name || 'CV'}.pdf`).replace(/["\r\n]/g, '');
    const bytes = new Uint8Array(await file.arrayBuffer());

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Uploaded CV file error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
