import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

export async function PUT(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const value = await req.json();
  const { error } = await gate.supabase
    .from('site_settings')
    .upsert({ key: 'profile', value, updated_at: new Date().toISOString() });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
