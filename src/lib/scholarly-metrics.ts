import type { LiveScholarlyMetrics, ScholarlySourceIds } from '@/lib/types';

export const DEFAULT_SCHOLARLY_IDS: ScholarlySourceIds = {
  openAlexId: 'A5083690816',
  semanticScholarId: '50978297',
  orcidId: '0000-0003-1775-2906',
};

export const BASELINE_SCHOLARLY_METRICS: LiveScholarlyMetrics = {
  syncedAt: '2026-12-24T00:00:00.000Z',
  openAlex: {
    status: 'fallback',
    id: DEFAULT_SCHOLARLY_IDS.openAlexId,
    url: `https://openalex.org/${DEFAULT_SCHOLARLY_IDS.openAlexId}`,
    works: 13,
    citations: 73,
    citationsSince2021: 66,
    hIndex: 5,
    i10Index: 3,
  },
  semanticScholar: {
    status: 'fallback',
    id: DEFAULT_SCHOLARLY_IDS.semanticScholarId,
    url: `https://www.semanticscholar.org/author/${DEFAULT_SCHOLARLY_IDS.semanticScholarId}`,
    works: 14,
    citations: 47,
    hIndex: 4,
  },
  orcid: {
    status: 'fallback',
    id: DEFAULT_SCHOLARLY_IDS.orcidId,
    url: `https://orcid.org/${DEFAULT_SCHOLARLY_IDS.orcidId}`,
    works: 11,
  },
};

function sanitizeOpenAlexId(raw: string | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/^https?:\/\/openalex\.org\//i, '').replace(/[^a-zA-Z0-9]/g, '');
  return /^A\d+$/i.test(cleaned) ? cleaned.toUpperCase() : DEFAULT_SCHOLARLY_IDS.openAlexId;
}

function sanitizeSemanticScholarId(raw: string | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/^.*\//, '').replace(/[^0-9]/g, '');
  return cleaned.length > 0 ? cleaned : DEFAULT_SCHOLARLY_IDS.semanticScholarId;
}

function sanitizeOrcidId(raw: string | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/^https?:\/\/orcid\.org\//i, '');
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/i.test(cleaned)
    ? cleaned.toUpperCase()
    : DEFAULT_SCHOLARLY_IDS.orcidId;
}

export function normalizeScholarlyIds(ids?: Partial<ScholarlySourceIds>): ScholarlySourceIds {
  return {
    openAlexId: sanitizeOpenAlexId(ids?.openAlexId),
    semanticScholarId: sanitizeSemanticScholarId(ids?.semanticScholarId),
    orcidId: sanitizeOrcidId(ids?.orcidId),
  };
}

export async function fetchLiveScholarlyMetrics(
  ids?: Partial<ScholarlySourceIds>,
  savedFallback?: LiveScholarlyMetrics | null,
  forceRefresh = false
): Promise<LiveScholarlyMetrics> {
  const resolved = normalizeScholarlyIds(ids);
  const base = savedFallback ?? BASELINE_SCHOLARLY_METRICS;
  const ua = 'site-pessoal-thomas-campello/1.0 (mailto:thomas.campello@coppe.ufrj.br)';

  const fetchOpts = (extraHeaders?: Record<string, string>): RequestInit => ({
    headers: { 'User-Agent': ua, ...extraHeaders },
    signal: AbortSignal.timeout(6000),
    ...(forceRefresh ? { cache: 'no-store' as const } : { next: { revalidate: 86400 } }),
  });

  const [oaRes, s2Res, orcidRes] = await Promise.allSettled([
    fetch(
      `https://api.openalex.org/authors/${resolved.openAlexId}?select=id,display_name,works_count,cited_by_count,summary_stats,counts_by_year`,
      fetchOpts()
    ).then(async (r) => {
      if (!r.ok) throw new Error(`OpenAlex ${r.status}`);
      return r.json() as Promise<{
        works_count?: number;
        cited_by_count?: number;
        summary_stats?: { h_index?: number; i10_index?: number };
        counts_by_year?: { year?: number; cited_by_count?: number }[];
      }>;
    }),
    fetch(
      `https://api.semanticscholar.org/graph/v1/author/${resolved.semanticScholarId}?fields=name,paperCount,citationCount,hIndex`,
      fetchOpts()
    ).then(async (r) => {
      if (!r.ok) throw new Error(`SemanticScholar ${r.status}`);
      return r.json() as Promise<{
        paperCount?: number;
        citationCount?: number;
        hIndex?: number;
      }>;
    }),
    fetch(
      `https://pub.orcid.org/v3.0/${resolved.orcidId}/works`,
      fetchOpts({ Accept: 'application/json' })
    ).then(async (r) => {
      if (!r.ok) throw new Error(`ORCID ${r.status}`);
      return r.json() as Promise<{ group?: unknown[] }>;
    }),
  ]);

  const oaFallback = base.openAlex ?? BASELINE_SCHOLARLY_METRICS.openAlex;
  const openAlex: LiveScholarlyMetrics['openAlex'] =
    oaRes.status === 'fulfilled'
      ? {
          status: 'live',
          id: resolved.openAlexId,
          url: `https://openalex.org/${resolved.openAlexId}`,
          works: Number(oaRes.value.works_count ?? oaFallback.works),
          citations: Number(oaRes.value.cited_by_count ?? oaFallback.citations),
          citationsSince2021: Array.isArray(oaRes.value.counts_by_year)
            ? oaRes.value.counts_by_year
                .filter((y) => Number(y.year) >= 2021)
                .reduce((acc, y) => acc + Number(y.cited_by_count ?? 0), 0)
            : oaFallback.citationsSince2021,
          hIndex: Number(oaRes.value.summary_stats?.h_index ?? oaFallback.hIndex),
          i10Index: Number(oaRes.value.summary_stats?.i10_index ?? oaFallback.i10Index),
        }
      : {
          ...oaFallback,
          status: 'fallback',
          id: resolved.openAlexId,
          url: `https://openalex.org/${resolved.openAlexId}`,
        };

  const s2Fallback = base.semanticScholar ?? BASELINE_SCHOLARLY_METRICS.semanticScholar;
  const semanticScholar: LiveScholarlyMetrics['semanticScholar'] =
    s2Res.status === 'fulfilled'
      ? {
          status: 'live',
          id: resolved.semanticScholarId,
          url: `https://www.semanticscholar.org/author/${resolved.semanticScholarId}`,
          works: Number(s2Res.value.paperCount ?? s2Fallback.works),
          citations: Number(s2Res.value.citationCount ?? s2Fallback.citations),
          hIndex: Number(s2Res.value.hIndex ?? s2Fallback.hIndex),
        }
      : {
          ...s2Fallback,
          status: 'fallback',
          id: resolved.semanticScholarId,
          url: `https://www.semanticscholar.org/author/${resolved.semanticScholarId}`,
        };

  const orcidFallback = base.orcid ?? BASELINE_SCHOLARLY_METRICS.orcid;
  const orcid: LiveScholarlyMetrics['orcid'] =
    orcidRes.status === 'fulfilled'
      ? {
          status: 'live',
          id: resolved.orcidId,
          url: `https://orcid.org/${resolved.orcidId}`,
          works: Array.isArray(orcidRes.value.group)
            ? orcidRes.value.group.length
            : orcidFallback.works,
        }
      : {
          ...orcidFallback,
          status: 'fallback',
          id: resolved.orcidId,
          url: `https://orcid.org/${resolved.orcidId}`,
        };

  const anyLive =
    openAlex.status === 'live' ||
    semanticScholar.status === 'live' ||
    orcid.status === 'live';

  return {
    syncedAt: anyLive ? new Date().toISOString() : base.syncedAt,
    openAlex,
    semanticScholar,
    orcid,
  };
}
