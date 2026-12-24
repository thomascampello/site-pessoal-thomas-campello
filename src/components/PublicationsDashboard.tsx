'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Eye, Quote } from 'lucide-react';
import {
  PublicationCitationModal,
  PublicationPreviewModal,
} from '@/components/PublicationModals';
import type { Dictionary } from '@/lib/i18n';
import type { LiveScholarlyMetrics, Locale, Publication } from '@/lib/types';

type PeriodPreset = 'all' | '3y' | '5y' | 'custom';

interface PublicationsDashboardProps {
  publications: Publication[];
  metrics: LiveScholarlyMetrics;
  scholarUrl?: string;
  scopusUrl?: string;
  locale: Locale;
  dict: Dictionary;
}

export function PublicationsDashboard({
  publications,
  metrics,
  scholarUrl,
  scopusUrl,
  locale,
  dict,
}: PublicationsDashboardProps) {
  const allYears = useMemo(() => {
    const ys = [...new Set(publications.map((p) => p.year))].sort((a, b) => a - b);
    return ys.length ? ys : [new Date().getFullYear()];
  }, [publications]);

  const minYear = allYears[0];
  const maxYear = allYears[allYears.length - 1];

  const [preset, setPreset] = useState<PeriodPreset>('all');
  const [fromYear, setFromYear] = useState<number>(minYear);
  const [toYear, setToYear] = useState<number>(maxYear);
  const [previewPub, setPreviewPub] = useState<Publication | null>(null);
  const [citePub, setCitePub] = useState<Publication | null>(null);

  const range = useMemo(() => {
    if (preset === '3y') return { start: maxYear - 2, end: maxYear };
    if (preset === '5y') return { start: maxYear - 4, end: maxYear };
    if (preset === 'custom') {
      return { start: Math.min(fromYear, toYear), end: Math.max(fromYear, toYear) };
    }
    return { start: minYear, end: maxYear };
  }, [preset, fromYear, toYear, minYear, maxYear]);

  const filtered = useMemo(() => {
    return publications
      .filter((p) => p.year >= range.start && p.year <= range.end)
      .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  }, [publications, range]);

  const stats = useMemo(() => {
    const journals = filtered.filter((p) => p.type === 'journal').length;
    const natConf = filtered.filter((p) => p.type === 'conference' && p.scope === 'national').length;
    const intlConf = filtered.filter(
      (p) => p.type === 'conference' && p.scope === 'international'
    ).length;
    const chapters = filtered.filter((p) => p.type === 'chapter').length;
    return { total: filtered.length, journals, natConf, intlConf, chapters };
  }, [filtered]);

  const chartYears = useMemo(() => {
    const rows: {
      year: number;
      journal: number;
      national: number;
      international: number;
      chapter: number;
      total: number;
    }[] = [];
    for (let y = range.start; y <= range.end; y++) {
      const slice = filtered.filter((p) => p.year === y);
      const journal = slice.filter((p) => p.type === 'journal').length;
      const national = slice.filter((p) => p.type === 'conference' && p.scope === 'national').length;
      const international = slice.filter(
        (p) => p.type === 'conference' && p.scope === 'international'
      ).length;
      const chapter = slice.filter((p) => p.type === 'chapter').length;
      rows.push({
        year: y,
        journal,
        national,
        international,
        chapter,
        total: journal + national + international + chapter,
      });
    }
    return rows;
  }, [filtered, range]);

  const maxBar = Math.max(1, ...chartYears.map((r) => r.total));

  return (
    <div className="pub-dashboard">
      {/* Period filter toolbar */}
      <div className="dash-filter-bar">
        <button
          type="button"
          className={`filter-pill ${preset === 'all' ? 'active' : ''}`}
          onClick={() => setPreset('all')}
        >
          {dict.publications.filterAll}
        </button>
        <button
          type="button"
          className={`filter-pill ${preset === '3y' ? 'active' : ''}`}
          onClick={() => setPreset('3y')}
        >
          {dict.publications.filter3y}
        </button>
        <button
          type="button"
          className={`filter-pill ${preset === '5y' ? 'active' : ''}`}
          onClick={() => setPreset('5y')}
        >
          {dict.publications.filter5y}
        </button>
        <button
          type="button"
          className={`filter-pill ${preset === 'custom' ? 'active' : ''}`}
          onClick={() => setPreset('custom')}
        >
          {dict.publications.filterCustom}
        </button>

        {preset === 'custom' && (
          <div className="dash-custom-range">
            <label>
              <span>{dict.publications.fromYear}</span>
              <input
                type="number"
                className="filter-select"
                min={minYear}
                max={maxYear}
                value={fromYear}
                onChange={(e) => setFromYear(Number(e.target.value) || minYear)}
              />
            </label>
            <label>
              <span>{dict.publications.toYear}</span>
              <input
                type="number"
                className="filter-select"
                min={minYear}
                max={maxYear}
                value={toYear}
                onChange={(e) => setToYear(Number(e.target.value) || maxYear)}
              />
            </label>
          </div>
        )}
      </div>

      {/* KPI cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">{dict.publications.kpiTotal}</span>
          <strong className="kpi-value">{stats.total}</strong>
          <small className="kpi-sub">
            {range.start}–{range.end}
          </small>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{dict.publications.kpiJournals}</span>
          <strong className="kpi-value kpi-journal">{stats.journals}</strong>
          <small className="kpi-sub">{dict.publications.typeJournal}</small>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{dict.publications.kpiNationalConf}</span>
          <strong className="kpi-value kpi-nat">{stats.natConf}</strong>
          <small className="kpi-sub">{dict.publications.scopeNational}</small>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{dict.publications.kpiIntlConf}</span>
          <strong className="kpi-value kpi-intl">{stats.intlConf}</strong>
          <small className="kpi-sub">{dict.publications.scopeInternational}</small>
        </div>
        {stats.chapters > 0 && (
          <div className="kpi-card">
            <span className="kpi-label">{dict.publications.chapters}</span>
            <strong className="kpi-value kpi-chapter">{stats.chapters}</strong>
            <small className="kpi-sub">{dict.publications.typeChapter}</small>
          </div>
        )}
      </div>

      {/* Productivity indices cross-checked from multiple scholarly APIs */}
      <div className="indices-strip">
        <div className="indices-title">
          <strong>{dict.publications.metricsTitle}</strong>
          <span>
            {dict.publications.metricsUpdated}:{' '}
            {new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : 'en-US', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }).format(new Date(metrics.syncedAt))}
          </span>
        </div>

        <div className="indices-sources-grid">
          <div className="source-metric-card">
            <div className="source-card-head">
              <a href={metrics.openAlex.url} target="_blank" rel="noreferrer">
                OpenAlex <ExternalLink size={11} aria-hidden="true" />
              </a>
              <span className={`source-badge ${metrics.openAlex.status}`}>
                {metrics.openAlex.status === 'live' ? 'API' : 'Cache'}
              </span>
            </div>
            <div className="source-metric-values">
              <div>
                <strong>{metrics.openAlex.works}</strong>
                <span>Works</span>
              </div>
              <div>
                <strong>{metrics.openAlex.citations}</strong>
                <span>Citations</span>
              </div>
              <div>
                <strong>{metrics.openAlex.citationsSince2021}</strong>
                <span>{dict.publications.metricsSince2021}</span>
              </div>
              <div>
                <strong>{metrics.openAlex.hIndex}</strong>
                <span>{dict.publications.metricsHIndex}</span>
              </div>
              <div>
                <strong>{metrics.openAlex.i10Index}</strong>
                <span>{dict.publications.metricsI10}</span>
              </div>
            </div>
          </div>

          <div className="source-metric-card">
            <div className="source-card-head">
              <a href={metrics.semanticScholar.url} target="_blank" rel="noreferrer">
                Semantic Scholar <ExternalLink size={11} aria-hidden="true" />
              </a>
              <span className={`source-badge ${metrics.semanticScholar.status}`}>
                {metrics.semanticScholar.status === 'live' ? 'API' : 'Cache'}
              </span>
            </div>
            <div className="source-metric-values">
              <div>
                <strong>{metrics.semanticScholar.works}</strong>
                <span>Works</span>
              </div>
              <div>
                <strong>{metrics.semanticScholar.citations}</strong>
                <span>Citations</span>
              </div>
              <div>
                <strong>{metrics.semanticScholar.hIndex}</strong>
                <span>{dict.publications.metricsHIndex}</span>
              </div>
            </div>
          </div>

          <div className="source-metric-card">
            <div className="source-card-head">
              <a href={metrics.orcid.url} target="_blank" rel="noreferrer">
                ORCID <ExternalLink size={11} aria-hidden="true" />
              </a>
              <span className={`source-badge ${metrics.orcid.status}`}>
                {metrics.orcid.status === 'live' ? 'API' : 'Cache'}
              </span>
            </div>
            <div className="source-metric-values">
              <div>
                <strong>{metrics.orcid.works}</strong>
                <span>Works</span>
              </div>
            </div>
          </div>
        </div>

        {(scholarUrl || scopusUrl) && (
          <div className="indices-external-links">
            {scholarUrl && (
              <a href={scholarUrl} target="_blank" rel="noreferrer">
                Google Scholar <ExternalLink size={11} aria-hidden="true" />
              </a>
            )}
            {scopusUrl && (
              <a href={scopusUrl} target="_blank" rel="noreferrer">
                Scopus <ExternalLink size={11} aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Yearly stacked bar chart */}
      <div className="chart-panel">
        <div className="chart-header">
          <h2 className="section-heading" style={{ margin: 0 }}>
            {dict.publications.chartTitle}
          </h2>
          <div className="chart-legend">
            <span>
              <i className="legend-dot dot-journal" /> {dict.publications.journals}
            </span>
            <span>
              <i className="legend-dot dot-intl" /> {dict.publications.kpiIntlConf}
            </span>
            <span>
              <i className="legend-dot dot-nat" /> {dict.publications.kpiNationalConf}
            </span>
            {stats.chapters > 0 && (
              <span>
                <i className="legend-dot dot-chapter" /> {dict.publications.chapters}
              </span>
            )}
          </div>
        </div>

        <div className="bar-chart" role="img" aria-label={dict.publications.chartTitle}>
          {chartYears.map((row) => (
            <div key={row.year} className="bar-col">
              <span className="bar-total">{row.total > 0 ? row.total : ''}</span>
              <div className="bar-track">
                <div
                  className="bar-stack"
                  style={{ height: `${(row.total / maxBar) * 100}%` }}
                >
                  {row.chapter > 0 && (
                    <div
                      className="bar-seg seg-chapter"
                      style={{ flexGrow: row.chapter }}
                      title={`${row.year} · ${dict.publications.chapters}: ${row.chapter}`}
                    />
                  )}
                  {row.national > 0 && (
                    <div
                      className="bar-seg seg-nat"
                      style={{ flexGrow: row.national }}
                      title={`${row.year} · ${dict.publications.kpiNationalConf}: ${row.national}`}
                    />
                  )}
                  {row.international > 0 && (
                    <div
                      className="bar-seg seg-intl"
                      style={{ flexGrow: row.international }}
                      title={`${row.year} · ${dict.publications.kpiIntlConf}: ${row.international}`}
                    />
                  )}
                  {row.journal > 0 && (
                    <div
                      className="bar-seg seg-journal"
                      style={{ flexGrow: row.journal }}
                      title={`${row.year} · ${dict.publications.journals}: ${row.journal}`}
                    />
                  )}
                </div>
              </div>
              <span className="bar-year">{row.year}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Subpage links */}
      <h2 className="section-heading">{dict.publications.browseListsTitle}</h2>
      <div className="cards">
        <Link href={`/${locale}/publicacoes/todas`}>
          {dict.sidebar.allPublications}
          <span>{dict.publications.browseAllDesc} →</span>
        </Link>
        <Link href={`/${locale}/publicacoes/periodicos`}>
          {dict.sidebar.journals}
          <span>{dict.publications.browseJournalsDesc} →</span>
        </Link>
        <Link href={`/${locale}/publicacoes/congressos`}>
          {dict.sidebar.conferences}
          <span>{dict.publications.browseConferencesDesc} →</span>
        </Link>
      </div>

      {/* Timeline */}
      <h2 className="section-heading">{dict.publications.timelineTitle}</h2>
      {filtered.length === 0 ? (
        <p>{dict.publications.noPeriodResults}</p>
      ) : (
        <div className="timeline">
          {filtered.map((pub) => (
            <div key={pub.id} className="timeline-item">
              <div className="timeline-marker">
                <span className="timeline-year">{pub.year}</span>
                <span className="timeline-dot" aria-hidden="true" />
              </div>
              <div className="timeline-content">
                <div className="pub-card-meta">
                  <span className="pub-type-badge">
                    {pub.type === 'journal'
                      ? dict.publications.typeJournal
                      : pub.type === 'chapter'
                        ? dict.publications.typeChapter
                        : dict.publications.typeConference}
                  </span>
                  {pub.type === 'conference' && pub.scope && (
                    <span className={`pub-scope-badge scope-${pub.scope}`}>
                      {pub.scope === 'national'
                        ? dict.publications.scopeNational
                        : dict.publications.scopeInternational}
                    </span>
                  )}
                  <small>{pub.venue}</small>
                </div>
                <h3>{pub.title}</h3>
                <div className="pub-actions" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="pub-action-btn"
                    onClick={() => setPreviewPub(pub)}
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>{dict.publications.previewBtn}</span>
                  </button>
                  <button
                    type="button"
                    className="pub-action-btn"
                    onClick={() => setCitePub(pub)}
                  >
                    <Quote size={13} aria-hidden="true" />
                    <span>{dict.publications.citeBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewPub && (
        <PublicationPreviewModal
          pub={previewPub}
          locale={locale}
          dict={dict}
          onClose={() => setPreviewPub(null)}
        />
      )}

      {citePub && (
        <PublicationCitationModal
          pub={citePub}
          dict={dict}
          onClose={() => setCitePub(null)}
        />
      )}
    </div>
  );
}
