import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getProjectsData,
  getPublications,
  getResearchLines,
  getSiteDictionary,
} from '@/lib/data-repository';
import { isValidLocale, pickText } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.research };
}

export default async function PesquisaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, lines, publications, projects] = await Promise.all([
    getSiteDictionary(locale),
    getResearchLines(),
    getPublications(),
    getProjectsData(),
  ]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.research.eyebrow}</div>
      <h1>
        {dict.research.titleStart} <em>{dict.research.titleEm}</em>
      </h1>

      <div className="research-list">
        {lines.map((line) => {
          const matchedPapers = publications.filter((p) => p.tags.includes(line.tag)).slice(0, 3);
          const matchedRepos = projects.github.repos.filter((r) => r.tags.includes(line.tag));
          const matchedInitiatives = projects.initiatives.filter((p) => p.tags.includes(line.tag));

          return (
            <article key={line.tag} className="research-item">
              <b>{line.number}</b>
              <div>
                <h2>{pickText(line.title, locale)}</h2>
                <p>{pickText(line.description, locale)}</p>

                <div className="research-links-grid">
                  <div>
                    <div className="research-sublabel">{dict.research.relatedPapers}</div>
                    <div className="research-chips" style={{ marginTop: 6 }}>
                      {matchedPapers.map((paper) => (
                        <a
                          key={paper.id}
                          href={paper.url}
                          target="_blank"
                          rel="noreferrer"
                          className="chip-link"
                        >
                          {paper.year} · {paper.title.length > 52 ? paper.title.slice(0, 52) + '…' : paper.title} ↗
                        </a>
                      ))}
                      <Link href={`/${locale}/publicacoes`} className="chip-link">
                        {dict.research.viewAll} →
                      </Link>
                    </div>
                  </div>

                  <div>
                    <div className="research-sublabel">{dict.research.relatedProjects}</div>
                    <div className="research-chips" style={{ marginTop: 6 }}>
                      {matchedRepos.map((repo) => (
                        <a
                          key={repo.name}
                          href={repo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="chip-link"
                        >
                          {repo.name} ({repo.language ?? 'Code'}) ↗
                        </a>
                      ))}
                      {matchedInitiatives.map((init) => (
                        <Link key={init.id} href={`/${locale}/projetos`} className="chip-link">
                          {pickText(init.title, locale)}
                        </Link>
                      ))}
                      {matchedRepos.length === 0 && matchedInitiatives.length === 0 && (
                        <span style={{ fontSize: 12, color: '#7a8376' }}>{dict.research.noProjects}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
