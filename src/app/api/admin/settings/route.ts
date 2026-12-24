import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

export async function PUT(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const raw = (await req.json()) as Record<string, unknown>;
  // Productivity indices are synced exclusively from scholarly APIs, never saved manually.
  const { productivityMetrics: _ignored, ...safeValue } = raw;
  void _ignored;

  const { error } = await gate.supabase
    .from('site_settings')
    .upsert({ key: 'profile', value: safeValue, updated_at: new Date().toISOString() });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
