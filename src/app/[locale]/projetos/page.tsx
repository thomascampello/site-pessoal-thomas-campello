import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExternalLink, GitFork, Star } from 'lucide-react';
import { getProjectsData, getSiteDictionary } from '@/lib/data-repository';
import { LOCALE_META, isValidLocale, pickText } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.projects };
}

const LANG_COLORS: Record<string, string> = {
  MATLAB: '#e16737',
  Python: '#3572A5',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
};

export default async function ProjetosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, { github, initiatives }] = await Promise.all([
    getSiteDictionary(locale),
    getProjectsData(),
  ]);

  const dateFmt = new Intl.DateTimeFormat(LOCALE_META[locale].htmlLang, {
    year: 'numeric',
    month: 'short',
  });

  return (
    <section className="page">
      <div className="eyebrow">{dict.projects.eyebrow}</div>
      <h1>
        {dict.projects.titleStart} <em>{dict.projects.titleEm}</em>
      </h1>

      <h2 className="section-heading" style={{ marginTop: 12 }}>
        {dict.projects.githubTitle}
      </h2>
      <div className="repo-source-badge">
        {github.source === 'live' ? dict.projects.sourceLive : dict.projects.sourceFallback}
      </div>

      <div className="repo-grid">
        {github.repos.map((repo) => (
          <article key={repo.name} className="repo-card">
            <h3>
              <a href={repo.url} target="_blank" rel="noreferrer">
                {repo.name}
              </a>
            </h3>
            <p>{pickText(repo.localizedDescription, locale)}</p>
            <div className="repo-meta">
              {repo.language && (
                <span>
                  <span
                    className="lang-dot"
                    style={{ background: LANG_COLORS[repo.language] ?? '#6e8618' }}
                  />
                  {repo.language}
                </span>
              )}
              <span>
                <Star size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} aria-hidden="true" />
                {repo.stars} {dict.projects.starsLabel}
              </span>
              <span>
                <GitFork size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} aria-hidden="true" />
                {repo.forks} {dict.projects.forksLabel}
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#7e877b' }}>
              {dict.projects.updatedLabel}: {dateFmt.format(new Date(repo.pushedAt))}
            </div>
            <div className="repo-links">
              <a href={repo.url} target="_blank" rel="noreferrer">
                {dict.projects.viewRepo} <ExternalLink size={11} aria-hidden="true" />
              </a>
              {repo.homepage && (
                <a href={repo.homepage} target="_blank" rel="noreferrer">
                  {dict.projects.viewLive} <ExternalLink size={11} aria-hidden="true" />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>

      <h2 className="section-heading">{dict.projects.initiativesTitle}</h2>
      <div className="records">
        {initiatives.map((item) => (
          <article key={item.id}>
            <small>{item.period}</small>
            <h2>{pickText(item.title, locale)}</h2>
            <p>
              <strong>{pickText(item.organization, locale)}</strong>
            </p>
            <p>{pickText(item.description, locale)}</p>
            {item.url && (
              <a href={item.url} target="_blank" rel="noreferrer">
                {dict.projects.openLink} ↗
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
