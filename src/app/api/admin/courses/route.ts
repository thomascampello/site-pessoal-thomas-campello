import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

export async function GET() {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { data, error } = await gate.supabase
    .from('courses')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ courses: data ?? [] });
}

export async function POST(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = (await req.json()) as {
    code?: string;
    term?: string;
    title?: string;
    join_code?: string;
  };
  if (!body.code || !body.term || !body.title || !body.join_code) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }
  const { error } = await gate.supabase.from('courses').insert({
    code: body.code.trim(),
    term: body.term.trim(),
    title: body.title.trim(),
    join_code: body.join_code.trim().toUpperCase(),
    active: true,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = (await req.json()) as { id?: string; active?: boolean };
  if (!body.id || typeof body.active !== 'boolean') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
  const { error } = await gate.supabase
    .from('courses')
    .update({ active: body.active })
    .eq('id', body.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
