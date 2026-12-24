import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProfileData, getSiteDictionary } from '@/lib/data-repository';
import { isValidLocale } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.contact };
}

export default async function ContatoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, profile] = await Promise.all([getSiteDictionary(locale), getProfileData()]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.contact.eyebrow}</div>
      <h1>
        {dict.contact.titleStart} <em>{dict.contact.titleEm}</em>
      </h1>
      <p className="intro">{dict.contact.intro}</p>
      <a className="email-link" href={`mailto:${profile.email}`}>
        {profile.email} ↗
      </a>

      <h2 className="section-heading">{dict.contact.linksTitle}</h2>
      <div className="cards">
        {profile.academicProfiles.map((item) => (
          <a key={item.id} href={item.url} target="_blank" rel="noreferrer">
            {item.label} <span>↗</span>
          </a>
        ))}
      </div>
    </section>
  );
}
