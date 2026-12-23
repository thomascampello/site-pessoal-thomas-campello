import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const formData = await req.formData();
  const file = formData.get('file');
  const pubId = String(formData.get('pubId') ?? 'paper').replace(/[^a-zA-Z0-9_-]/g, '');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file' }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: 'Only PNG, JPG, or WEBP allowed' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File exceeds 5 MB limit' }, { status: 400 });
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `${pubId}-page1-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await gate.supabase.storage
    .from('publication-previews')
    .upload(storagePath, buffer, { contentType: file.type, upsert: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: publicUrlData } = gate.supabase.storage
    .from('publication-previews')
    .getPublicUrl(storagePath);

  return NextResponse.json({ ok: true, url: publicUrlData.publicUrl });
}
