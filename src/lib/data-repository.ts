import { cache } from 'react';
import { AWARDS, CURRICULUM_TIMELINE, EDUCATION, EXPERIENCE, LEADERSHIP } from '@/data/career';
import { PROFILE } from '@/data/profile';
import { PUBLIC_INITIATIVES } from '@/data/projects';
import { PUBLICATIONS } from '@/data/publications';
import { RESEARCH_LINES } from '@/data/research';
import { getGitHubRepos } from '@/lib/github';
import { getDictionary, type Dictionary } from '@/lib/i18n';
import {
  DEFAULT_SCHOLARLY_IDS,
  fetchLiveScholarlyMetrics,
  normalizeScholarlyIds,
} from '@/lib/scholarly-metrics';
import type { SeedState } from '@/lib/seed-helpers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type {
  AwardEntry,
  CareerAdminItem,
  CareerEntry,
  InitiativeProject,
  LiveScholarlyMetrics,
  Locale,
  LocalizedText,
  ProfileLink,
  Publication,
  PublicationType,
  ResearchLine,
  ResearchTag,
  ScholarlySourceIds,
  SiteCopyOverrides,
  TimelineMilestone,
} from '@/lib/types';

const EMPTY_LOCALIZED: LocalizedText = {
  pt: '',
  en: '',
  zh: '',
  hi: '',
  es: '',
  ar: '',
  fr: '',
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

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

const getAllSiteSettings = cache(async (): Promise<Map<string, unknown>> => {
  const map = new Map<string, unknown>();
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return map;
    const { data, error } = await supabase.from('site_settings').select('key, value');
    if (error || !data) return map;
    for (const row of data) {
      map.set(String(row.key), row.value);
    }
  } catch {
    // Graceful fallback to static verified data.
  }
  return map;
});

function readSeedStateFromMap(settings: Map<string, unknown>): SeedState {
  const raw = settings.get('seed_state');
  const val = raw && typeof raw === 'object' ? (raw as Partial<SeedState>) : {};
  return {
    publicationsSeeded: Boolean(val.publicationsSeeded),
    careerSeeded: Boolean(val.careerSeeded),
    chapterSeeded: Boolean(val.chapterSeeded),
  };
}

export async function getSiteCopyOverrides(): Promise<SiteCopyOverrides> {
  const settings = await getAllSiteSettings();
  const raw = settings.get('site_copy');
  if (!raw || typeof raw !== 'object') {
    return { pt: {}, en: {} };
  }
  const obj = raw as Partial<SiteCopyOverrides>;
  const sanitize = (input: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    if (!input || typeof input !== 'object') return out;
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (typeof v === 'string' && k.includes('.')) {
        const parts = k.split('.');
        if (parts.length === 2 && !FORBIDDEN_KEYS.has(parts[0]) && !FORBIDDEN_KEYS.has(parts[1])) {
          out[k] = v;
        }
      }
    }
    return out;
  };
  return { pt: sanitize(obj.pt), en: sanitize(obj.en) };
}

export async function getSiteDictionary(locale: Locale): Promise<Dictionary> {
  const base = getDictionary(locale);
  if (locale !== 'pt' && locale !== 'en') return base;
  const overrides = await getSiteCopyOverrides();
  const map = overrides[locale];
  if (!map || Object.keys(map).length === 0) return base;

  const cloned = structuredClone(base) as Record<string, Record<string, string>>;
  for (const [dotted, value] of Object.entries(map)) {
    const [section, field] = dotted.split('.');
    if (
      section &&
      field &&
      !FORBIDDEN_KEYS.has(section) &&
      !FORBIDDEN_KEYS.has(field) &&
      Object.hasOwn(cloned, section) &&
      cloned[section] &&
      typeof cloned[section] === 'object' &&
      Object.hasOwn(cloned[section], field) &&
      typeof cloned[section][field] === 'string' &&
      value.trim().length > 0
    ) {
      cloned[section][field] = value;
    }
  }
  return cloned as unknown as Dictionary;
}

export async function getProfileData() {
  const settings = await getAllSiteSettings();
  const raw = settings.get('profile');
  if (!raw || typeof raw !== 'object') {
    return {
      ...PROFILE,
      githubUsername: 'thomascampello',
      scholarlyIds: DEFAULT_SCHOLARLY_IDS,
    };
  }
  const saved = raw as Partial<{
    fullName: string;
    shortName: string;
    photoUrl: string;
    email: string;
    currentCourseCode: string;
    researchGateUrl: string;
    githubUsername: string;
    scholarlyIds: Partial<ScholarlySourceIds>;
    roleLine: LocalizedText;
    homeBio: LocalizedText[];
    profileIntro: LocalizedText;
    profileBody: LocalizedText;
    institutionalCards: ProfileLink[];
    academicProfiles: ProfileLink[];
  }>;

  const institutionalCards: ProfileLink[] =
    Array.isArray(saved.institutionalCards) && saved.institutionalCards.length > 0
      ? saved.institutionalCards
          .filter((c) => c && typeof c.label === 'string' && typeof c.url === 'string')
          .map((c, idx) => ({
            id: c.id || `inst-${idx}`,
            label: c.label,
            url: c.url,
            sublabel: c.sublabel ? asLocalized(c.sublabel, EMPTY_LOCALIZED) : undefined,
          }))
      : PROFILE.institutionalCards;

  const academicProfiles: ProfileLink[] =
    Array.isArray(saved.academicProfiles) && saved.academicProfiles.length > 0
      ? saved.academicProfiles
          .filter((p) => p && typeof p.label === 'string' && typeof p.url === 'string')
          .map((p, idx) => ({
            id: p.id || `acad-${idx}`,
            label: p.label,
            url: p.url,
          }))
      : PROFILE.academicProfiles;

  return {
    fullName: saved.fullName || PROFILE.fullName,
    shortName: saved.shortName || PROFILE.shortName,
    photoUrl: saved.photoUrl || PROFILE.photoUrl,
    email: saved.email || PROFILE.email,
    currentCourseCode: saved.currentCourseCode || PROFILE.currentCourseCode,
    researchGateUrl: saved.researchGateUrl || PROFILE.researchGateUrl,
    githubUsername: saved.githubUsername?.trim() || 'thomascampello',
    scholarlyIds: normalizeScholarlyIds(saved.scholarlyIds),
    productivityMetrics: PROFILE.productivityMetrics,
    roleLine: asLocalized(saved.roleLine, PROFILE.roleLine),
    homeBio:
      Array.isArray(saved.homeBio) && saved.homeBio.length > 0
        ? saved.homeBio.map((item, idx) =>
            asLocalized(item, PROFILE.homeBio[idx] ?? EMPTY_LOCALIZED)
          )
        : PROFILE.homeBio,
    profileIntro: asLocalized(saved.profileIntro, PROFILE.profileIntro),
    profileBody: asLocalized(saved.profileBody, PROFILE.profileBody),
    institutionalCards,
    academicProfiles,
  };
}

export async function getLiveScholarlyMetrics(): Promise<LiveScholarlyMetrics> {
  const [profile, settings] = await Promise.all([getProfileData(), getAllSiteSettings()]);
  const saved = settings.get('synced_metrics') as LiveScholarlyMetrics | undefined;
  return fetchLiveScholarlyMetrics(profile.scholarlyIds, saved ?? null, false);
}

function mapCareerRowToEntry(row: Record<string, unknown>): CareerEntry {
  return {
    id: String(row.id),
    period: String(row.period ?? ''),
    badge: asLocalized(row.badge, EMPTY_LOCALIZED),
    title: asLocalized(row.title, EMPTY_LOCALIZED),
    institution: asLocalized(row.institution, EMPTY_LOCALIZED),
    description: asLocalized(row.description, EMPTY_LOCALIZED),
    details: Array.isArray(row.details)
      ? row.details.map((d) => asLocalized(d, EMPTY_LOCALIZED))
      : undefined,
    url: row.url ? String(row.url) : undefined,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
  };
}

function mapCareerRowToAward(row: Record<string, unknown>): AwardEntry {
  return {
    id: String(row.id),
    year: String(row.period ?? ''),
    title: asLocalized(row.title, EMPTY_LOCALIZED),
    organization: asLocalized(row.institution, EMPTY_LOCALIZED),
    description: asLocalized(row.description, EMPTY_LOCALIZED),
    url: row.url ? String(row.url) : undefined,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
  };
}

function mergeById<T extends { id: string }>(defaults: T[], dbItems: T[]): T[] {
  const dbMap = new Map(dbItems.map((item) => [item.id, item]));
  const merged: T[] = defaults.map((d) => dbMap.get(d.id) ?? d);
  for (const item of dbItems) {
    if (!defaults.some((d) => d.id === item.id)) {
      merged.push(item);
    }
  }
  return merged;
}

const fetchCareerSnapshot = cache(async () => {
  const settings = await getAllSiteSettings();
  const seedState = readSeedStateFromMap(settings);
  let dbRows: Record<string, unknown>[] = [];
  let dbOk = false;

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('career_items')
        .select('*')
        .order('sort_order', { ascending: true });
      if (!error && data) {
        dbRows = data as Record<string, unknown>[];
        dbOk = true;
      }
    }
  } catch {
    // Fallback to static career data.
  }

  if (!dbOk) {
    return {
      education: EDUCATION,
      experience: EXPERIENCE,
      leadership: LEADERSHIP,
      awards: AWARDS,
      useDynamicTimeline: false,
    };
  }

  const dbEdu = dbRows.filter((r) => r.section === 'education').map(mapCareerRowToEntry);
  const dbExp = dbRows.filter((r) => r.section === 'experience').map(mapCareerRowToEntry);
  const dbLead = dbRows.filter((r) => r.section === 'leadership').map(mapCareerRowToEntry);
  const dbAwards = dbRows.filter((r) => r.section === 'award').map(mapCareerRowToAward);

  if (seedState.careerSeeded) {
    return {
      education: dbEdu,
      experience: dbExp,
      leadership: dbLead,
      awards: dbAwards,
      useDynamicTimeline: true,
    };
  }

  return {
    education: mergeById(EDUCATION, dbEdu),
    experience: mergeById(EXPERIENCE, dbExp),
    leadership: mergeById(LEADERSHIP, dbLead),
    awards: mergeById(AWARDS, dbAwards),
    useDynamicTimeline: dbRows.length > 0,
  };
});

export async function getCareerData() {
  const { education, experience, leadership, awards } = await fetchCareerSnapshot();
  return { education, experience, leadership, awards };
}

export async function getCareerAdminItems(): Promise<CareerAdminItem[]> {
  const { education, experience, leadership, awards } = await getCareerData();
  const out: CareerAdminItem[] = [
    ...education.map((e, i) => ({
      id: e.id,
      section: 'education' as const,
      period: e.period,
      badge: e.badge,
      title: e.title,
      institution: e.institution,
      description: e.description,
      details: e.details,
      url: e.url,
      sortOrder: e.sortOrder ?? i + 1,
    })),
    ...experience.map((e, i) => ({
      id: e.id,
      section: 'experience' as const,
      period: e.period,
      badge: e.badge,
      title: e.title,
      institution: e.institution,
      description: e.description,
      details: e.details,
      url: e.url,
      sortOrder: e.sortOrder ?? i + 1,
    })),
    ...leadership.map((e, i) => ({
      id: e.id,
      section: 'leadership' as const,
      period: e.period,
      badge: e.badge,
      title: e.title,
      institution: e.institution,
      description: e.description,
      details: e.details,
      url: e.url,
      sortOrder: e.sortOrder ?? i + 1,
    })),
    ...awards.map((a, i) => ({
      id: a.id,
      section: 'award' as const,
      period: a.year,
      badge: { pt: a.year, en: a.year, zh: a.year, hi: a.year, es: a.year, ar: a.year, fr: a.year },
      title: a.title,
      institution: a.organization,
      description: a.description,
      details: undefined,
      url: a.url,
      sortOrder: a.sortOrder ?? i + 1,
    })),
  ];
  return out;
}

function extractYearNumber(period: string): number {
  const matches = period.match(/\d{4}/g);
  if (!matches || matches.length === 0) return 0;
  return Number(matches[matches.length - 1]);
}

export async function getCurriculumTimeline(): Promise<TimelineMilestone[]> {
  const snapshot = await fetchCareerSnapshot();
  if (!snapshot.useDynamicTimeline) {
    return CURRICULUM_TIMELINE;
  }

  const milestones: (TimelineMilestone & { _sortYear: number })[] = [
    ...snapshot.education.map((e) => ({
      id: `tl-${e.id}`,
      year: e.period,
      category: 'education' as const,
      title: e.title,
      subtitle: e.institution,
      href: '/curriculo/formacao',
      _sortYear: extractYearNumber(e.period),
    })),
    ...snapshot.experience.map((e) => ({
      id: `tl-${e.id}`,
      year: e.period,
      category: 'career' as const,
      title: e.title,
      subtitle: e.institution,
      href: '/curriculo/experiencia',
      _sortYear: extractYearNumber(e.period),
    })),
    ...snapshot.leadership.map((e) => ({
      id: `tl-${e.id}`,
      year: e.period,
      category: 'leadership' as const,
      title: e.title,
      subtitle: e.institution,
      href: '/curriculo/experiencia',
      _sortYear: extractYearNumber(e.period),
    })),
    ...snapshot.awards.map((a) => ({
      id: `tl-${a.id}`,
      year: a.year,
      category: 'award' as const,
      title: a.title,
      subtitle: a.organization,
      href: '/curriculo/formacao',
      _sortYear: extractYearNumber(a.year),
    })),
  ];

  milestones.sort((a, b) => b._sortYear - a._sortYear);
  return milestones.map(({ _sortYear, ...rest }) => {
    void _sortYear;
    return rest;
  });
}

const STATIC_PUBS_BY_ID = new Map(PUBLICATIONS.map((p) => [p.id, p]));

function mapPublicationRow(row: Record<string, unknown>): Publication {
  const id = String(row.id);
  const staticPub = STATIC_PUBS_BY_ID.get(id);
  const rawType = String(row.type);
  const type: PublicationType =
    rawType === 'chapter'
      ? 'chapter'
      : rawType === 'conference'
        ? 'conference'
        : 'journal';

  const dbRg = row.research_gate_url ? String(row.research_gate_url) : '';
  const researchGateUrl =
    dbRg && dbRg !== PROFILE.researchGateUrl
      ? dbRg
      : staticPub?.researchGateUrl ?? (dbRg || PROFILE.researchGateUrl);

  const previewImageUrl = row.preview_image_url
    ? String(row.preview_image_url)
    : staticPub?.previewImageUrl;

  return {
    id,
    citeKey: String(row.cite_key),
    type,
    scope:
      row.scope === 'national' || row.scope === 'international'
        ? row.scope
        : type === 'journal' || type === 'chapter'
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
    researchGateUrl,
    codeUrl: row.code_url ? String(row.code_url) : undefined,
    previewImageUrl,
    previewPdfUrl: staticPub?.previewPdfUrl,
    privatePdfPath: row.private_pdf_path ? String(row.private_pdf_path) : undefined,
    hasPrivatePdf: Boolean(row.private_pdf_path),
    tags: Array.isArray(row.tags) ? (row.tags as ResearchTag[]) : [],
    summary: asLocalized(row.summary, EMPTY_LOCALIZED),
  };
}

export async function getPublications(filterType?: PublicationType): Promise<Publication[]> {
  try {
    const [settings, supabase] = await Promise.all([
      getAllSiteSettings(),
      createServerSupabaseClient(),
    ]);
    if (!supabase) {
      return filterType ? PUBLICATIONS.filter((p) => p.type === filterType) : PUBLICATIONS;
    }

    const seedState = readSeedStateFromMap(settings);
    const { data, error } = await supabase
      .from('publications')
      .select('*')
      .order('year', { ascending: false });

    if (error || !data) {
      return filterType ? PUBLICATIONS.filter((p) => p.type === filterType) : PUBLICATIONS;
    }

    const dbPubs = (data as Record<string, unknown>[]).map(mapPublicationRow);
    let combined = seedState.publicationsSeeded
      ? dbPubs
      : mergeById(PUBLICATIONS, dbPubs);

    // Ensure book chapters remain visible even before section 11 SQL relaxes the DB check constraint.
    if (!seedState.chapterSeeded) {
      const existingIds = new Set(combined.map((p) => p.id));
      for (const p of PUBLICATIONS) {
        if (p.type === 'chapter' && !existingIds.has(p.id)) {
          combined = [...combined, p];
        }
      }
    }

    combined.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
    return filterType ? combined.filter((p) => p.type === filterType) : combined;
  } catch {
    return filterType ? PUBLICATIONS.filter((p) => p.type === filterType) : PUBLICATIONS;
  }
}

export async function getResearchLines(): Promise<ResearchLine[]> {
  const settings = await getAllSiteSettings();
  const raw = settings.get('research_lines');
  if (Array.isArray(raw)) {
    return raw
      .filter((r) => r && typeof r === 'object' && typeof (r as ResearchLine).tag === 'string')
      .map((r, idx) => {
        const line = r as Partial<ResearchLine>;
        return {
          tag: String(line.tag),
          number: line.number || String(idx + 1).padStart(2, '0'),
          title: asLocalized(line.title, EMPTY_LOCALIZED),
          description: asLocalized(line.description, EMPTY_LOCALIZED),
        };
      });
  }
  return RESEARCH_LINES;
}

export async function getProjectInitiatives(): Promise<InitiativeProject[]> {
  const settings = await getAllSiteSettings();
  const raw = settings.get('project_initiatives');
  if (Array.isArray(raw)) {
    return raw
      .filter((p) => p && typeof p === 'object')
      .map((p, idx) => {
        const item = p as Partial<InitiativeProject>;
        return {
          id: item.id || `proj-${idx}`,
          period: item.period || '',
          title: asLocalized(item.title, EMPTY_LOCALIZED),
          organization: asLocalized(item.organization, EMPTY_LOCALIZED),
          description: asLocalized(item.description, EMPTY_LOCALIZED),
          tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
          url: item.url ? String(item.url) : undefined,
        };
      });
  }
  return PUBLIC_INITIATIVES;
}

export async function getProjectsData() {
  const [profile, initiatives] = await Promise.all([getProfileData(), getProjectInitiatives()]);
  const github = await getGitHubRepos(profile.githubUsername);
  return { github, initiatives };
}

export async function getHomeHighlights() {
  const [publications, profile] = await Promise.all([getPublications('journal'), getProfileData()]);
  const latestJournal = publications[0] ?? PUBLICATIONS[0];
  return {
    latestJournal,
    currentCourseCode: profile.currentCourseCode,
  };
}
