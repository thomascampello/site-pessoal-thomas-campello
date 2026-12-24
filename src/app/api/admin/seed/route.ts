import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { PROFILE } from '@/data/profile';
import { PUBLIC_INITIATIVES } from '@/data/projects';
import { RESEARCH_LINES } from '@/data/research';
import { requireAdminApi } from '@/lib/auth';
import { DEFAULT_SCHOLARLY_IDS, fetchLiveScholarlyMetrics } from '@/lib/scholarly-metrics';
import {
  buildCareerSeedRows,
  upsertPublicationRowsSafely,
} from '@/lib/seed-helpers';

export async function POST() {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { supabase } = gate;
  const now = new Date().toISOString();

  const { data: existingSettings } = await supabase
    .from('site_settings')
    .select('key')
    .in('key', ['profile', 'research_lines', 'project_initiatives']);
  const existingKeys = new Set((existingSettings ?? []).map((r) => String(r.key)));

  if (!existingKeys.has('profile')) {
    const settingsPayload = {
      fullName: PROFILE.fullName,
      shortName: PROFILE.shortName,
      photoUrl: PROFILE.photoUrl,
      email: PROFILE.email,
      currentCourseCode: PROFILE.currentCourseCode,
      researchGateUrl: PROFILE.researchGateUrl,
      githubUsername: 'thomascampello',
      scholarlyIds: DEFAULT_SCHOLARLY_IDS,
      roleLine: PROFILE.roleLine,
      homeBio: PROFILE.homeBio,
      profileIntro: PROFILE.profileIntro,
      profileBody: PROFILE.profileBody,
      institutionalCards: PROFILE.institutionalCards,
      academicProfiles: PROFILE.academicProfiles,
    };
    const { error: settingsErr } = await supabase
      .from('site_settings')
      .upsert({ key: 'profile', value: settingsPayload, updated_at: now });
    if (settingsErr) {
      return NextResponse.json({ error: settingsErr.message }, { status: 500 });
    }
  }

  if (!existingKeys.has('research_lines')) {
    const { error: rlErr } = await supabase
      .from('site_settings')
      .upsert({ key: 'research_lines', value: RESEARCH_LINES, updated_at: now });
    if (rlErr) {
      return NextResponse.json({ error: rlErr.message }, { status: 500 });
    }
  }

  if (!existingKeys.has('project_initiatives')) {
    const { error: piErr } = await supabase
      .from('site_settings')
      .upsert({ key: 'project_initiatives', value: PUBLIC_INITIATIVES, updated_at: now });
    if (piErr) {
      return NextResponse.json({ error: piErr.message }, { status: 500 });
    }
  }

  let pubCount = 0;
  let chapterSeeded = false;
  try {
    const result = await upsertPublicationRowsSafely(supabase);
    pubCount = result.count;
    chapterSeeded = result.chapterSeeded;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to seed publications' },
      { status: 500 }
    );
  }

  const careerRows = buildCareerSeedRows();
  const { error: careerErr } = await supabase
    .from('career_items')
    .upsert(careerRows, { onConflict: 'id', ignoreDuplicates: true });
  if (careerErr) {
    return NextResponse.json({ error: careerErr.message }, { status: 500 });
  }

  const syncedMetrics = await fetchLiveScholarlyMetrics(DEFAULT_SCHOLARLY_IDS, null, true);
  await supabase
    .from('site_settings')
    .upsert({ key: 'synced_metrics', value: syncedMetrics, updated_at: now });

  await supabase.from('site_settings').upsert({
    key: 'seed_state',
    value: { publicationsSeeded: true, careerSeeded: true, chapterSeeded },
    updated_at: now,
  });

  revalidatePath('/', 'layout');
  return NextResponse.json({
    ok: true,
    imported: {
      publications: pubCount,
      careerItems: careerRows.length,
      researchLines: RESEARCH_LINES.length,
      initiatives: PUBLIC_INITIATIVES.length,
    },
  });
}
