import { AWARDS, CURRICULUM_TIMELINE, EDUCATION, EXPERIENCE, LEADERSHIP } from '@/data/career';
import { PROFILE } from '@/data/profile';
import { PUBLIC_INITIATIVES } from '@/data/projects';
import { PUBLICATIONS } from '@/data/publications';
import { RESEARCH_LINES } from '@/data/research';
import { getGitHubRepos } from '@/lib/github';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type {
  AwardEntry,
  CareerEntry,
  LocalizedText,
  ProductivityMetrics,
  Publication,
  PublicationType,
  ResearchTag,
} from '@/lib/types';

function asLocalized(value: unknown, fallback: LocalizedText): LocalizedText {
  if (value && typeof value === 'object') {
    const obj = value as Partial<LocalizedText>;
    return {
      pt: obj.pt || fallback.pt,
      en: obj.en || fallback.en,
      zh: obj.zh || obj.en || obj.pt || fallback.zh,
      hi: obj.hi || obj.en || obj.pt || fallback.hi,
      es: obj.es || obj.pt || fallback.es,
      ar: obj.ar || obj.en || obj.pt || fallback.ar,
      fr: obj.fr || obj.en || obj.pt || fallback.fr,
    };
  }
  return fallback;
}

export async function getProfileData() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return PROFILE;
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'profile')
      .maybeSingle();
    if (error || !data?.value || typeof data.value !== 'object') return PROFILE;
    const saved = data.value as Partial<{
      email: string;
      currentCourseCode: string;
      researchGateUrl: string;
      roleLine: LocalizedText;
      homeBio: LocalizedText[];
      profileIntro: LocalizedText;
      profileBody: LocalizedText;
      productivityMetrics: ProductivityMetrics;
    }>;
    return {
      ...PROFILE,
      email: saved.email || PROFILE.email,
      currentCourseCode: saved.currentCourseCode || PROFILE.currentCourseCode,
      researchGateUrl: saved.researchGateUrl || PROFILE.researchGateUrl,
      roleLine: asLocalized(saved.roleLine, PROFILE.roleLine),
      homeBio:
        Array.isArray(saved.homeBio) && saved.homeBio.length > 0
          ? saved.homeBio.map((item, idx) => asLocalized(item, PROFILE.homeBio[idx] ?? PROFILE.homeBio[0]))
          : PROFILE.homeBio,
      profileIntro: asLocalized(saved.profileIntro, PROFILE.profileIntro),
      profileBody: asLocalized(saved.profileBody, PROFILE.profileBody),
      productivityMetrics: saved.productivityMetrics
        ? { ...PROFILE.productivityMetrics, ...saved.productivityMetrics }
        : PROFILE.productivityMetrics,
    };
  } catch {
    return PROFILE;
  }
}

export async function getCareerData() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return { education: EDUCATION, awards: AWARDS, experience: EXPERIENCE, leadership: LEADERSHIP };
    }
    const { data, error } = await supabase
      .from('career_items')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data || data.length === 0) {
      return { education: EDUCATION, awards: AWARDS, experience: EXPERIENCE, leadership: LEADERSHIP };
    }

    const toCareer = (row: Record<string, unknown>): CareerEntry => {
      const empty: LocalizedText = { pt: '', en: '', zh: '', hi: '', es: '', ar: '', fr: '' };
      return {
        id: String(row.id),
        period: String(row.period ?? ''),
        badge: asLocalized(row.badge, empty),
        title: asLocalized(row.title, empty),
        institution: asLocalized(row.institution, empty),
        description: asLocalized(row.description, empty),
        details: Array.isArray(row.details)
          ? row.details.map((d) => asLocalized(d, empty))
          : undefined,
        url: row.url ? String(row.url) : undefined,
        sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
      };
    };

    const education = data.filter((r) => r.section === 'education').map(toCareer);
    const experience = data.filter((r) => r.section === 'experience').map(toCareer);
    const leadership = data.filter((r) => r.section === 'leadership').map(toCareer);
    const awards: AwardEntry[] = data
      .filter((r) => r.section === 'award')
      .map((row) => {
        const empty: LocalizedText = { pt: '', en: '', zh: '', hi: '', es: '', ar: '', fr: '' };
        return {
          id: String(row.id),
          year: String(row.period ?? ''),
          title: asLocalized(row.title, empty),
          organization: asLocalized(row.institution, empty),
          description: asLocalized(row.description, empty),
          url: row.url ? String(row.url) : undefined,
          sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
        };
      });

    return {
      education: education.length ? education : EDUCATION,
      experience: experience.length ? experience : EXPERIENCE,
      leadership: leadership.length ? leadership : LEADERSHIP,
      awards: awards.length ? awards : AWARDS,
    };
  } catch {
    return { education: EDUCATION, awards: AWARDS, experience: EXPERIENCE, leadership: LEADERSHIP };
  }
}

export async function getCurriculumTimeline() {
  return CURRICULUM_TIMELINE;
}

export async function getPublications(filterType?: PublicationType): Promise<Publication[]> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return filterType ? PUBLICATIONS.filter((p) => p.type === filterType) : PUBLICATIONS;
    }
    const { data, error } = await supabase
      .from('publications')
      .select('*')
      .order('year', { ascending: false });
    if (error || !data || data.length === 0) {
      return filterType ? PUBLICATIONS.filter((p) => p.type === filterType) : PUBLICATIONS;
    }
    const empty: LocalizedText = { pt: '', en: '', zh: '', hi: '', es: '', ar: '', fr: '' };
    const mapped: Publication[] = data.map((row) => ({
      id: String(row.id),
      citeKey: String(row.cite_key),
      type: row.type === 'conference' ? 'conference' : 'journal',
      scope:
        row.scope === 'national' || row.scope === 'international'
          ? row.scope
          : row.type === 'journal'
            ? 'international'
            : undefined,
      year: Number(row.year),
      title: String(row.title),
      authors: Array.isArray(row.authors) ? row.authors : [],
      venue: String(row.venue),
      volume: row.volume ? String(row.volume) : undefined,
      issue: row.issue ? String(row.issue) : undefined,
      pages: row.pages ? String(row.pages) : undefined,
      doi: row.doi ? String(row.doi) : undefined,
      url: String(row.url),
      openAccessUrl: row.open_access_url ? String(row.open_access_url) : undefined,
      researchGateUrl: row.research_gate_url
        ? String(row.research_gate_url)
        : PROFILE.researchGateUrl,
      codeUrl: row.code_url ? String(row.code_url) : undefined,
      previewImageUrl: row.preview_image_url ? String(row.preview_image_url) : undefined,
      privatePdfPath: row.private_pdf_path ? String(row.private_pdf_path) : undefined,
      hasPrivatePdf: Boolean(row.private_pdf_path),
      tags: Array.isArray(row.tags) ? (row.tags as ResearchTag[]) : [],
      summary: asLocalized(row.summary, empty),
    }));
    return filterType ? mapped.filter((p) => p.type === filterType) : mapped;
  } catch {
    return filterType ? PUBLICATIONS.filter((p) => p.type === filterType) : PUBLICATIONS;
  }
}

export async function getResearchLines() {
  return RESEARCH_LINES;
}

export async function getProjectsData() {
  const github = await getGitHubRepos();
  return { github, initiatives: PUBLIC_INITIATIVES };
}

export async function getHomeHighlights() {
  const [publications, profile] = await Promise.all([getPublications('journal'), getProfileData()]);
  const latestJournal = publications[0] ?? PUBLICATIONS[0];
  return {
    latestJournal,
    currentCourseCode: profile.currentCourseCode,
  };
}
