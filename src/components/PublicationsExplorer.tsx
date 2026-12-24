'use client';

import { useMemo, useState } from 'react';
import { ExternalLink, Eye, Quote, Search } from 'lucide-react';
import {
  PublicationCitationModal,
  PublicationPreviewModal,
} from '@/components/PublicationModals';
import { pickText } from '@/lib/i18n';
import type { Dictionary } from '@/lib/i18n';
import type { Locale, Publication, PublicationType, ResearchTag } from '@/lib/types';

type FilterType = 'all' | PublicationType;

interface PublicationsExplorerProps {
  publications: Publication[];
  locale: Locale;
  dict: Dictionary;
  initialType?: FilterType;
  showTypeButtons?: boolean;
}

const DEFAULT_TAGS = ['emt', 'fdne', 'scicomp', 'pq', 'hvdc'];

export function PublicationsExplorer({
  publications,
  locale,
  dict,
  initialType = 'all',
  showTypeButtons = true,
}: PublicationsExplorerProps) {
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<FilterType>(initialType);
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [previewPub, setPreviewPub] = useState<Publication | null>(null);
  const [citePub, setCitePub] = useState<Publication | null>(null);

  const hasChapters = useMemo(
    () => publications.some((p) => p.type === 'chapter'),
    [publications]
  );

  const tagLabels = dict.tags as Record<string, string>;
  const availableTags = useMemo(() => {
    const set = new Set<string>(DEFAULT_TAGS);
    for (const p of publications) {
      for (const t of p.tags) set.add(t);
    }
    return [...set];
  }, [publications]);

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

  function clearFilters() {
    setQuery('');
    setSelectedType(initialType);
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
          {showTypeButtons && (
            <>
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
              {hasChapters && (
                <button
                  type="button"
                  className={`filter-pill ${selectedType === 'chapter' ? 'active' : ''}`}
                  onClick={() => setSelectedType('chapter')}
                >
                  {dict.publications.chapters}
                </button>
              )}
            </>
          )}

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
            {availableTags.map((tag) => (
              <option key={tag} value={tag}>
                {tagLabels[tag] ?? tag}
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
            const authorsDisplay = pub.authors.map((a) => `${a.first} ${a.last}`).join(', ');
            return (
              <article key={pub.id}>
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
                  <small>
                    {pub.year} · {pub.venue}
                  </small>
                </div>

                <h2>{pub.title}</h2>
                <p className="pub-authors">{authorsDisplay}</p>

                <div className="pub-tags">
                  {pub.tags.map((tag) => (
                    <span key={tag} className="tag-badge">
                      {tagLabels[tag] ?? tag}
                    </span>
                  ))}
                </div>

                <div className="pub-actions">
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

                  <a href={pub.url} target="_blank" rel="noreferrer">
                    {pub.doi ? dict.publications.openDoi : dict.publications.openAccess}{' '}
                    <ExternalLink size={11} aria-hidden="true" />
                  </a>

                  {pub.codeUrl && (
                    <a href={pub.codeUrl} target="_blank" rel="noreferrer">
                      {dict.publications.openCode} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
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
