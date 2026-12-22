import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getHomeHighlights, getProfileData } from '@/lib/data-repository';
import { getDictionary, isValidLocale, pickText } from '@/lib/i18n';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const [profile, highlights] = await Promise.all([getProfileData(), getHomeHighlights()]);

  return (
    <section className="page page-home">
      <div className="home-card">
        <div className="portrait">
          <img src={profile.photoUrl} alt={profile.fullName} />
        </div>
        <h1>{profile.fullName}</h1>
        <p className="home-role">{pickText(profile.roleLine, locale)}</p>

        <div className="home-bio">
          {profile.homeBio.map((paragraph, idx) => (
            <p key={idx}>{pickText(paragraph, locale)}</p>
          ))}
        </div>

        <div className="home-links">
          <Link href={`/${locale}/perfil`}>
            {dict.home.ctaProfile} <span>↗</span>
          </Link>
          <a
            href="https://scholar.google.com/citations?user=KZRdAxwAAAAJ&hl=pt-BR"
            target="_blank"
            rel="noreferrer"
          >
            {dict.home.ctaScholar} <span>↗</span>
          </a>
        </div>

        <div className="home-highlights">
          <span>
            <strong>{dict.home.latestPaperLabel}:</strong>{' '}
            <Link href={`/${locale}/publicacoes/periodicos`}>
              {highlights.latestJournal.venue} ({highlights.latestJournal.year})
            </Link>
          </span>
          <span>
            <strong>{dict.home.currentCourseLabel}:</strong>{' '}
            <Link href={`/${locale}/curriculo/experiencia`}>{dict.home.currentCourseText}</Link>
          </span>
        </div>

        <p className="photo-credit">{dict.site.photoCredit}</p>
      </div>
    </section>
  );
}
