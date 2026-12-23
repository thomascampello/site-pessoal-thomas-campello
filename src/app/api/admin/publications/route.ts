import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

export async function POST(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = await req.json();
  const { error } = await gate.supabase.from('publications').upsert(body);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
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
  const { error } = await gate.supabase.from('publications').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
