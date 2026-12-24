import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXTS = new Set([
  'pdf',
  'ppt',
  'pptx',
  'doc',
  'docx',
  'zip',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'txt',
  'csv',
  'py',
  'm',
  'ipynb',
]);

export async function POST(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const formData = await req.formData();
  const file = formData.get('file');
  const courseId = String(formData.get('courseId') ?? '').replace(/[^a-zA-Z0-9-]/g, '');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file' }, { status: 400 });
  }
  if (!courseId) {
    return NextResponse.json({ error: 'Missing courseId' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Arquivo excede o limite de 20 MB.' }, { status: 400 });
  }

  const originalName = file.name || 'material';
  const ext = originalName.includes('.')
    ? originalName.split('.').pop()!.toLowerCase().replace(/[^a-z0-9]/g, '')
    : '';
  if (!ALLOWED_EXTS.has(ext)) {
    return NextResponse.json(
      { error: 'Formato não permitido. Envie PDF, PPT/PPTX, DOC/DOCX, ZIP, imagem, TXT, CSV, PY, M ou IPYNB.' },
      { status: 400 }
    );
  }

  const safeName = originalName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);

  const storagePath = `${courseId}/${Date.now()}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await gate.supabase.storage
    .from('course-materials')
    .upload(storagePath, buffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    file_path: storagePath,
    file_name: originalName,
  });
}
