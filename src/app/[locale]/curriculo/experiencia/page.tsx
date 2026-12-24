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
  return { title: (await getSiteDictionary(locale)).sidebar.experience };
}

export default async function ExperienciaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, { experience, leadership }] = await Promise.all([
    getSiteDictionary(locale),
    getCareerData(),
  ]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.experience.eyebrow}</div>
      <h1>
        {dict.experience.titleStart} <em>{dict.experience.titleEm}</em>
      </h1>

      <div className="records">
        {experience.map((entry) => (
          <article key={entry.id}>
            <small>{pickText(entry.badge, locale)}</small>
            <h2>
              {pickText(entry.title, locale)} · {pickText(entry.institution, locale)}
            </h2>
            <p>{pickText(entry.description, locale)}</p>
            {entry.details?.map((detail, idx) => (
              <p key={idx}>
                <strong>{dict.experience.courseLabel}:</strong> {pickText(detail, locale)}
              </p>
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
        {dict.experience.leadershipEyebrow}
      </div>
      <h2 className="section-heading" style={{ marginTop: 0 }}>
        {dict.experience.leadershipTitle}
      </h2>
      <div className="records">
        {leadership.map((item) => (
          <article key={item.id}>
            <small>{pickText(item.badge, locale)}</small>
            <h2>{pickText(item.title, locale)}</h2>
            <p>
              <strong>{pickText(item.institution, locale)}</strong>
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
