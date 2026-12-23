import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

const VALID_ROLES = new Set(['visitor', 'student', 'collaborator', 'admin']);

export async function GET() {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { data, error } = await gate.supabase
    .from('profiles')
    .select('id, email, full_name, role, created_at')
    .order('created_at', { ascending: false });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ users: data ?? [] });
}

export async function PATCH(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = (await req.json()) as { id?: string; role?: string };
  if (!body.id || !body.role || !VALID_ROLES.has(body.role)) {
    return NextResponse.json({ error: 'Invalid user id or role' }, { status: 400 });
  }
  const { error } = await gate.supabase
    .from('profiles')
    .update({ role: body.role })
    .eq('id', body.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
