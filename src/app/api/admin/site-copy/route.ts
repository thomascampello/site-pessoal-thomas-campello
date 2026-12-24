import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeLocaleMap(input: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input || typeof input !== 'object') return out;
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (typeof v !== 'string') continue;
    const parts = k.split('.');
    if (parts.length !== 2 || FORBIDDEN.has(parts[0]) || FORBIDDEN.has(parts[1])) continue;
    if (v.trim().length > 0) {
      out[k] = v;
    }
  }
  return out;
}

export async function PUT(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const body = (await req.json()) as { pt?: unknown; en?: unknown };
  const payload = {
    pt: sanitizeLocaleMap(body.pt),
    en: sanitizeLocaleMap(body.en),
  };

  const { error } = await gate.supabase.from('site_settings').upsert({
    key: 'site_copy',
    value: payload,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
