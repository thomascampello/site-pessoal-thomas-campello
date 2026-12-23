import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { AWARDS, EDUCATION, EXPERIENCE, LEADERSHIP } from '@/data/career';
import { PROFILE } from '@/data/profile';
import { PUBLICATIONS } from '@/data/publications';
import { requireAdminApi } from '@/lib/auth';

export async function POST() {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { supabase } = gate;

  const settingsPayload = {
    email: PROFILE.email,
    currentCourseCode: PROFILE.currentCourseCode,
    researchGateUrl: PROFILE.researchGateUrl,
    roleLine: PROFILE.roleLine,
    homeBio: PROFILE.homeBio,
    profileIntro: PROFILE.profileIntro,
    profileBody: PROFILE.profileBody,
    productivityMetrics: PROFILE.productivityMetrics,
  };

  const { error: settingsErr } = await supabase
    .from('site_settings')
    .upsert({ key: 'profile', value: settingsPayload, updated_at: new Date().toISOString() });
  if (settingsErr) {
    return NextResponse.json({ error: settingsErr.message }, { status: 500 });
  }

  const pubRows = PUBLICATIONS.map((p) => ({
    id: p.id,
    cite_key: p.citeKey,
    type: p.type,
    scope: p.scope ?? (p.type === 'journal' ? 'international' : null),
    year: p.year,
    title: p.title,
    authors: p.authors,
    venue: p.venue,
    volume: p.volume ?? null,
    issue: p.issue ?? null,
    pages: p.pages ?? null,
    doi: p.doi ?? null,
    url: p.url,
    open_access_url: p.openAccessUrl ?? null,
    research_gate_url: p.researchGateUrl ?? PROFILE.researchGateUrl,
    code_url: p.codeUrl ?? null,
    preview_image_url: p.previewImageUrl ?? null,
    private_pdf_path: p.privatePdfPath ?? null,
    tags: p.tags,
    summary: p.summary,
  }));

  const { error: pubErr } = await supabase.from('publications').upsert(pubRows);
  if (pubErr) {
    return NextResponse.json({ error: pubErr.message }, { status: 500 });
  }

  const careerRows = [
    ...EDUCATION.map((e, i) => ({
      id: e.id,
      section: 'education',
      period: e.period,
      badge: e.badge,
      title: e.title,
      institution: e.institution,
      description: e.description,
      details: e.details ?? null,
      url: e.url ?? null,
      sort_order: i + 1,
    })),
    ...EXPERIENCE.map((e, i) => ({
      id: e.id,
      section: 'experience',
      period: e.period,
      badge: e.badge,
      title: e.title,
      institution: e.institution,
      description: e.description,
      details: e.details ?? null,
      url: e.url ?? null,
      sort_order: i + 1,
    })),
    ...LEADERSHIP.map((e, i) => ({
      id: e.id,
      section: 'leadership',
      period: e.period,
      badge: e.badge,
      title: e.title,
      institution: e.institution,
      description: e.description,
      details: e.details ?? null,
      url: e.url ?? null,
      sort_order: i + 1,
    })),
    ...AWARDS.map((a, i) => ({
      id: a.id,
      section: 'award',
      period: a.year,
      badge: { pt: a.year, en: a.year, zh: a.year, hi: a.year, es: a.year, ar: a.year, fr: a.year },
      title: a.title,
      institution: a.organization,
      description: a.description,
      details: null,
      url: a.url ?? null,
      sort_order: i + 1,
    })),
  ];

  const { error: careerErr } = await supabase.from('career_items').upsert(careerRows);
  if (careerErr) {
    return NextResponse.json({ error: careerErr.message }, { status: 500 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({
    ok: true,
    imported: {
      publications: pubRows.length,
      careerItems: careerRows.length,
    },
  });
}
