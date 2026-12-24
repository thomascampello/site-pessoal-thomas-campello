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
    title: (await getSiteDictionary(locale)).sidebar.conferences,
    other: {
      citation_author: 'Thomas Moreira Campello',
    },
  };
}

export default async function CongressosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, publications, profile] = await Promise.all([
    getSiteDictionary(locale),
    getPublications('conference'),
    getProfileData(),
  ]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.publications.eyebrowConference}</div>
      <h1>
        {dict.publications.titleConferenceStart} <em>{dict.publications.titleConferenceEm}</em>
      </h1>

      <PublicationsExplorer
        publications={publications}
        locale={locale}
        dict={dict}
        initialType="conference"
        showTypeButtons={false}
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
