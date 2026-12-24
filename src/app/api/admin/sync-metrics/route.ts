import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import {
  DEFAULT_SCHOLARLY_IDS,
  fetchLiveScholarlyMetrics,
  normalizeScholarlyIds,
} from '@/lib/scholarly-metrics';
import type { ScholarlySourceIds } from '@/lib/types';

export async function POST() {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const { data } = await gate.supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'profile')
    .maybeSingle();

  const savedProfile = (data?.value ?? {}) as { scholarlyIds?: Partial<ScholarlySourceIds> };
  const ids = normalizeScholarlyIds(savedProfile.scholarlyIds ?? DEFAULT_SCHOLARLY_IDS);
  const metrics = await fetchLiveScholarlyMetrics(ids, null, true);

  const { error } = await gate.supabase.from('site_settings').upsert({
    key: 'synced_metrics',
    value: metrics,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, metrics });
}
