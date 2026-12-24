import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCareerData, getSiteDictionary } from '@/lib/data-repository';
import { isValidLocale, pickText } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.education };
}

export default async function FormacaoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, { education, awards }] = await Promise.all([
    getSiteDictionary(locale),
    getCareerData(),
  ]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.education.eyebrow}</div>
      <h1>
        {dict.education.titleStart} <em>{dict.education.titleEm}</em>
      </h1>

      <div className="records">
        {education.map((entry) => (
          <article key={entry.id}>
            <small>{pickText(entry.badge, locale)}</small>
            <h2>
              {pickText(entry.title, locale)} — {pickText(entry.institution, locale)}
            </h2>
            <p>{pickText(entry.description, locale)}</p>
            {entry.details?.map((detail, idx) => (
              <p key={idx}>{pickText(detail, locale)}</p>
            ))}
            {entry.url && (
              <a href={entry.url} target="_blank" rel="noreferrer">
                {dict.projects.openLink} ↗
              </a>
            )}
          </article>
        ))}
      </div>

      <div className="eyebrow" style={{ marginTop: 52 }}>
        {dict.education.awardsEyebrow}
      </div>
      <h2 className="section-heading" style={{ marginTop: 0 }}>
        {dict.education.awardsTitle}
      </h2>
      <div className="records">
        {awards.map((award) => (
          <article key={award.id}>
            <small>{award.year}</small>
            <h2>{pickText(award.title, locale)}</h2>
            <p>
              <strong>{pickText(award.organization, locale)}</strong>
            </p>
            <p>{pickText(award.description, locale)}</p>
            {award.url && (
              <a href={award.url} target="_blank" rel="noreferrer">
                {dict.projects.openLink} ↗
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
