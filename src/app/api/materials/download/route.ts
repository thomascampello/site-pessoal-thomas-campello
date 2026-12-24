import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(req: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  // RLS enforces that only enrolled students or admins can read this row.
  const { data: material, error } = await supabase
    .from('course_materials')
    .select('file_path, file_name')
    .eq('id', id)
    .maybeSingle();

  if (error || !material?.file_path) {
    return NextResponse.json({ error: 'Material not found' }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from('course-materials')
    .createSignedUrl(String(material.file_path), 120, {
      download: material.file_name ? String(material.file_name) : true,
    });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json({ error: signError?.message || 'Could not generate download link' }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl, 302);
}
