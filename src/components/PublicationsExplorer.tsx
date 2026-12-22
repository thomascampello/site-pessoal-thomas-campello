'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Lock, Search } from 'lucide-react';
import { formatABNT, formatBibTeX, formatIEEE } from '@/lib/citations';
import { pickText } from '@/lib/i18n';
import type { Dictionary } from '@/lib/i18n';
import type { Locale, Publication, PublicationType, ResearchTag } from '@/lib/types';

type CitationFormat = 'bibtex' | 'ieee' | 'abnt';
type FilterType = 'all' | PublicationType;

interface PublicationsExplorerProps {
  publications: Publication[];
  locale: Locale;
  dict: Dictionary;
  initialType?: FilterType;
}

const ALL_TAGS: ResearchTag[] = ['emt', 'fdne', 'scicomp', 'pq', 'hvdc'];

export function PublicationsExplorer({
  publications,
  locale,
  dict,
  initialType = 'all',
}: PublicationsExplorerProps) {
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<FilterType>(initialType);
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [citeFormat, setCiteFormat] = useState<CitationFormat>('bibtex');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const years = useMemo(() => {
    const unique = new Set(publications.map((p) => p.year));
    return [...unique].sort((a, b) => b - a);
  }, [publications]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publications.filter((pub) => {
      if (selectedType !== 'all' && pub.type !== selectedType) return false;
      if (selectedYear !== 'all' && String(pub.year) !== selectedYear) return false;
      if (selectedTag !== 'all' && !pub.tags.includes(selectedTag as ResearchTag)) return false;
      if (!q) return true;
      const authorText = pub.authors.map((a) => `${a.first} ${a.last}`).join(' ').toLowerCase();
      const summaryText = pickText(pub.summary, locale).toLowerCase();
      return (
        pub.title.toLowerCase().includes(q) ||
        pub.venue.toLowerCase().includes(q) ||
        authorText.includes(q) ||
        summaryText.includes(q) ||
        String(pub.year).includes(q)
      );
    });
  }, [publications, query, selectedType, selectedYear, selectedTag, locale]);

  function getCitation(pub: Publication, format: CitationFormat): string {
    if (format === 'ieee') return formatIEEE(pub);
    if (format === 'abnt') return formatABNT(pub);
    return formatBibTeX(pub);
  }

  async function handleCopy(pub: Publication) {
    const text = getCitation(pub, citeFormat);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(`${pub.id}-${citeFormat}`);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  }

  function clearFilters() {
    setQuery('');
    setSelectedType('all');
    setSelectedYear('all');
    setSelectedTag('all');
  }

  return (
    <div>
      <div className="pub-toolbar">
        <div className="pub-search-wrap">
          <Search className="pub-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="pub-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.publications.searchPlaceholder}
            aria-label={dict.publications.searchPlaceholder}
          />
        </div>

        <div className="pub-filters-row">
          <button
            type="button"
            className={`filter-pill ${selectedType === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedType('all')}
          >
            {dict.publications.allTypes}
          </button>
          <button
            type="button"
            className={`filter-pill ${selectedType === 'journal' ? 'active' : ''}`}
            onClick={() => setSelectedType('journal')}
          >
            {dict.publications.journals}
          </button>
          <button
            type="button"
            className={`filter-pill ${selectedType === 'conference' ? 'active' : ''}`}
            onClick={() => setSelectedType('conference')}
          >
            {dict.publications.conferences}
          </button>

          <select
            className="filter-select"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label={dict.publications.allYears}
          >
            <option value="all">{dict.publications.allYears}</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            aria-label={dict.publications.allTopics}
          >
            <option value="all">{dict.publications.allTopics}</option>
            {ALL_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {dict.tags[tag]}
              </option>
            ))}
          </select>
        </div>

        <p className="pub-count">
          {filtered.length} {dict.publications.countLabel}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="records">
          <article>
            <p>{dict.publications.emptyState}</p>
            <button type="button" className="btn-outline" onClick={clearFilters}>
              {dict.publications.clearFilters}
            </button>
          </article>
        </div>
      ) : (
        <div className="records">
          {filtered.map((pub) => {
            const isOpen = expandedId === pub.id;
            const authorsDisplay = pub.authors.map((a) => `${a.first} ${a.last}`).join(', ');
            const isCopied = copiedId === `${pub.id}-${citeFormat}`;

            return (
              <article key={pub.id}>
                <div className="pub-card-meta">
                  <span className="pub-type-badge">
                    {pub.type === 'journal'
                      ? dict.publications.typeJournal
                      : dict.publications.typeConference}
                  </span>
                  <small>
                    {pub.year} · {pub.venue}
                  </small>
                </div>
                <h2>{pub.title}</h2>
                <p className="pub-authors">{authorsDisplay}</p>

                <div className="pub-tags">
                  {pub.tags.map((tag) => (
                    <span key={tag} className="tag-badge">
                      {dict.tags[tag]}
                    </span>
                  ))}
                </div>

                <div className="pub-actions">
                  <button
                    type="button"
                    className="pub-preview-btn"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : pub.id)}
                  >
                    {isOpen ? dict.publications.previewOpen : dict.publications.previewClosed}
                  </button>

                  {pub.doi ? (
                    <a href={pub.url} target="_blank" rel="noreferrer">
                      {dict.publications.openDoi} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  ) : (
                    <a href={pub.url} target="_blank" rel="noreferrer">
                      {dict.publications.openAccess} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  )}

                  {pub.openAccessUrl && pub.openAccessUrl !== pub.url && (
                    <a href={pub.openAccessUrl} target="_blank" rel="noreferrer">
                      {dict.publications.openAccess} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  )}

                  {pub.codeUrl && (
                    <a href={pub.codeUrl} target="_blank" rel="noreferrer">
                      {dict.publications.openCode} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  )}
                </div>

                {isOpen && (
                  <div className="pub-preview-panel">
                    <div>
                      <strong>{dict.publications.summaryLabel}:</strong>{' '}
                      <span>{pickText(pub.summary, locale)}</span>
                    </div>
                    <div>
                      <strong>{dict.publications.authorsLabel}:</strong>{' '}
                      <span>{authorsDisplay}</span>
                    </div>
                    <div>
                      <strong>{dict.publications.venueLabel}:</strong>{' '}
                      <span>
                        {pub.venue}
                        {pub.volume ? `, vol. ${pub.volume}` : ''}
                        {pub.issue ? `(${pub.issue})` : ''}
                        {pub.pages ? `, pp. ${pub.pages}` : ''} ({pub.year})
                      </span>
                    </div>

                    <div className="pdf-gate-note">
                      <span>
                        <Lock size={12} style={{ verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
                        {dict.publications.pdfNotice}
                      </span>
                      <span className="pub-type-badge">{dict.publications.pdfButton}</span>
                    </div>

                    <div>
                      <div className="cite-tabs">
                        <strong style={{ fontSize: 12, marginRight: 6 }}>
                          {dict.publications.citeLabel}:
                        </strong>
                        {(['bibtex', 'ieee', 'abnt'] as CitationFormat[]).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            className={`filter-pill ${citeFormat === fmt ? 'active' : ''}`}
                            onClick={() => setCiteFormat(fmt)}
                          >
                            {fmt.toUpperCase()}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="pub-preview-btn"
                          onClick={() => handleCopy(pub)}
                        >
                          {isCopied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                          {isCopied ? dict.publications.copiedBtn : dict.publications.copyBtn}
                        </button>
                      </div>
                      <pre className="cite-pre" style={{ marginTop: 8 }}>
                        {getCitation(pub, citeFormat)}
                      </pre>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
