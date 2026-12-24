import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

export async function PUT(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = (await req.json()) as { initiatives?: unknown };
  if (!Array.isArray(body.initiatives)) {
    return NextResponse.json({ error: 'Expected { initiatives: [] }' }, { status: 400 });
  }

  const { error } = await gate.supabase.from('site_settings').upsert({
    key: 'project_initiatives',
    value: body.initiatives,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
