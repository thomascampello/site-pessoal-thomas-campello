import type { SupabaseClient } from '@supabase/supabase-js';
import { AWARDS, EDUCATION, EXPERIENCE, LEADERSHIP } from '@/data/career';
import { PROFILE } from '@/data/profile';
import { PUBLICATIONS } from '@/data/publications';

export interface SeedState {
  publicationsSeeded: boolean;
  careerSeeded: boolean;
}

export function buildPublicationSeedRows() {
  return PUBLICATIONS.map((p) => ({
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
}

export function buildCareerSeedRows() {
  return [
    ...EDUCATION.map((e, i) => ({
      id: e.id,
      section: 'education' as const,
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
      section: 'experience' as const,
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
      section: 'leadership' as const,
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
      section: 'award' as const,
      period: a.year,
      badge: {
        pt: a.year,
        en: a.year,
        zh: a.year,
        hi: a.year,
        es: a.year,
        ar: a.year,
        fr: a.year,
      },
      title: a.title,
      institution: a.organization,
      description: a.description,
      details: null,
      url: a.url ?? null,
      sort_order: i + 1,
    })),
  ];
}

export async function getSeedState(supabase: SupabaseClient): Promise<SeedState> {
  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'seed_state')
    .maybeSingle();
  const val = (data?.value ?? {}) as Partial<SeedState>;
  return {
    publicationsSeeded: Boolean(val.publicationsSeeded),
    careerSeeded: Boolean(val.careerSeeded),
  };
}

export async function ensurePublicationsSeeded(supabase: SupabaseClient) {
  const state = await getSeedState(supabase);
  if (state.publicationsSeeded) return;

  const { error } = await supabase
    .from('publications')
    .upsert(buildPublicationSeedRows(), { onConflict: 'id', ignoreDuplicates: true });
  if (error) {
    throw new Error(error.message);
  }

  const nextState: SeedState = { ...state, publicationsSeeded: true };
  await supabase.from('site_settings').upsert({
    key: 'seed_state',
    value: nextState,
    updated_at: new Date().toISOString(),
  });
}

export async function ensureCareerSeeded(supabase: SupabaseClient) {
  const state = await getSeedState(supabase);
  if (state.careerSeeded) return;

  const { error } = await supabase
    .from('career_items')
    .upsert(buildCareerSeedRows(), { onConflict: 'id', ignoreDuplicates: true });
  if (error) {
    throw new Error(error.message);
  }

  const nextState: SeedState = { ...state, careerSeeded: true };
  await supabase.from('site_settings').upsert({
    key: 'seed_state',
    value: nextState,
    updated_at: new Date().toISOString(),
  });
}
