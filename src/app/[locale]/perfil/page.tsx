import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLiveScholarlyMetrics, getProfileData, getSiteDictionary } from '@/lib/data-repository';
import { isValidLocale, pickText } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.profile };
}

export default async function PerfilPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, profile, metrics] = await Promise.all([
    getSiteDictionary(locale),
    getProfileData(),
    getLiveScholarlyMetrics(),
  ]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.profile.eyebrow}</div>
      <h1>
        {dict.profile.titleStart}
        <br />
        <em>{dict.profile.titleEm}</em>
      </h1>
      <p className="intro">{pickText(profile.profileIntro, locale)}</p>
      <p>{pickText(profile.profileBody, locale)}</p>

      <div className="cards">
        {profile.institutionalCards.map((card) => (
          <a key={card.id} href={card.url} target="_blank" rel="noreferrer">
            {card.label}
            <span>{card.sublabel ? pickText(card.sublabel, locale) : ''} ↗</span>
          </a>
        ))}
      </div>

      <h2 className="section-heading">{dict.profile.linksTitle}</h2>
      <div className="cards">
        {profile.academicProfiles.map((item) => (
          <a key={item.id} href={item.url} target="_blank" rel="noreferrer">
            {item.label} <span>↗</span>
          </a>
        ))}
      </div>
      <p className="metrics-note">
        OpenAlex: {metrics.openAlex.works} obras · {metrics.openAlex.citations} citações · h ={' '}
        {metrics.openAlex.hIndex} | Semantic Scholar: {metrics.semanticScholar.works} obras ·{' '}
        {metrics.semanticScholar.citations} citações · h = {metrics.semanticScholar.hIndex} | ORCID:{' '}
        {metrics.orcid.works} obras
      </p>
    </section>
  );
}
