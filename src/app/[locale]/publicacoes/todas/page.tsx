import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicationsExplorer } from '@/components/PublicationsExplorer';
import { getProfileData, getPublications, getSiteDictionary } from '@/lib/data-repository';
import { isValidLocale } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return {
    title: (await getSiteDictionary(locale)).sidebar.allPublications,
    other: {
      citation_author: 'Thomas Moreira Campello',
    },
  };
}

export default async function TodasPublicacoesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, publications, profile] = await Promise.all([
    getSiteDictionary(locale),
    getPublications(),
    getProfileData(),
  ]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.publications.eyebrowAll}</div>
      <h1>
        {dict.publications.titleAllStart} <em>{dict.publications.titleAllEm}</em>
      </h1>

      <PublicationsExplorer
        publications={publications}
        locale={locale}
        dict={dict}
        initialType="all"
        showTypeButtons={true}
      />

      <h2 className="section-heading">{dict.publications.profilesTitle}</h2>
      <div className="cards">
        {profile.academicProfiles
          .filter((item) => ['lattes', 'scholar', 'orcid', 'researchgate', 'scopus'].includes(item.id))
          .map((item) => (
            <a key={item.id} href={item.url} target="_blank" rel="noreferrer">
              {item.label} <span>↗</span>
            </a>
          ))}
      </div>
    </section>
  );
}
