import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

export async function POST(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = (await req.json()) as {
    id?: string;
    course_id?: string;
    title?: string;
    description?: string;
    kind?: 'file' | 'link' | 'note';
    external_url?: string | null;
    file_path?: string | null;
    file_name?: string | null;
    sort_order?: number;
  };
  if (!body.course_id || !body.title?.trim()) {
    return NextResponse.json({ error: 'course_id and title are required' }, { status: 400 });
  }

  const kind = body.kind === 'link' || body.kind === 'note' ? body.kind : 'file';
  const row: Record<string, unknown> = {
    course_id: body.course_id,
    title: body.title.trim(),
    description: body.description?.trim() || null,
    kind,
    external_url: body.external_url?.trim() || null,
    file_path: body.file_path?.trim() || null,
    file_name: body.file_name?.trim() || null,
    sort_order: Number(body.sort_order) || 0,
  };
  if (body.id) {
    row.id = body.id;
  }

  const { data, error } = await gate.supabase
    .from('course_materials')
    .upsert(row)
    .select('*')
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, material: data });
}

export async function DELETE(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  const { data: existing } = await gate.supabase
    .from('course_materials')
    .select('file_path')
    .eq('id', id)
    .maybeSingle();

  const { error } = await gate.supabase.from('course_materials').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (existing?.file_path) {
    await gate.supabase.storage.from('course-materials').remove([String(existing.file_path)]);
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
