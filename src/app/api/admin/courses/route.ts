import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

function isMissingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    /does not exist|schema cache/i.test(error.message ?? '')
  );
}

function isMissingColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42703' || error.code === 'PGRST204';
}

export async function GET() {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { data: courses, error } = await gate.supabase
    .from('courses')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: materials, error: matErr } = await gate.supabase
    .from('course_materials')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (isMissingTable(matErr)) {
    return NextResponse.json({ courses: courses ?? [], materials: [], materialsTableReady: false });
  }

  return NextResponse.json({
    courses: courses ?? [],
    materials: materials ?? [],
    materialsTableReady: !matErr,
  });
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
    description?: string;
    announcements?: string;
  };
  if (!body.code || !body.term || !body.title || !body.join_code) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const insertPayload: Record<string, unknown> = {
    code: body.code.trim(),
    term: body.term.trim(),
    title: body.title.trim(),
    join_code: body.join_code.trim().toUpperCase(),
    active: true,
  };
  if (typeof body.description === 'string') {
    insertPayload.description = body.description.trim() || null;
  }
  if (typeof body.announcements === 'string') {
    insertPayload.announcements = body.announcements.trim() || null;
  }

  const { error } = await gate.supabase.from('courses').insert(insertPayload);
  if (error) {
    if (isMissingColumn(error)) {
      return NextResponse.json(
        {
          error:
            'As colunas de descrição e avisos ainda não existem. Execute a seção 10 de supabase/schema.sql no SQL Editor.',
        },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = (await req.json()) as {
    id?: string;
    code?: string;
    term?: string;
    title?: string;
    join_code?: string;
    active?: boolean;
    description?: string | null;
    announcements?: string | null;
  };
  if (!body.id) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.code === 'string') updates.code = body.code.trim();
  if (typeof body.term === 'string') updates.term = body.term.trim();
  if (typeof body.title === 'string') updates.title = body.title.trim();
  if (typeof body.join_code === 'string') updates.join_code = body.join_code.trim().toUpperCase();
  if (typeof body.active === 'boolean') updates.active = body.active;
  if (body.description !== undefined) {
    updates.description =
      typeof body.description === 'string' ? body.description.trim() || null : null;
  }
  if (body.announcements !== undefined) {
    updates.announcements =
      typeof body.announcements === 'string' ? body.announcements.trim() || null : null;
  }

  const { error } = await gate.supabase.from('courses').update(updates).eq('id', body.id);
  if (error) {
    if (isMissingColumn(error)) {
      return NextResponse.json(
        {
          error:
            'As colunas de descrição e avisos ainda não existem. Execute a seção 10 de supabase/schema.sql no SQL Editor.',
        },
        { status: 400 }
      );
    }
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
  const { error } = await gate.supabase.from('courses').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
