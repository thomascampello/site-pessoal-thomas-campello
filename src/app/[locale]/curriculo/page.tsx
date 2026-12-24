import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCareerData, getCurriculumTimeline, getProfileData, getSiteDictionary } from '@/lib/data-repository';
import { isValidLocale, pickText } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.curriculum };
}

export default async function CurriculoOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, career, timeline, profile] = await Promise.all([
    getSiteDictionary(locale),
    getCareerData(),
    getCurriculumTimeline(),
    getProfileData(),
  ]);
  const lattesUrl =
    profile.academicProfiles.find((p) => p.id === 'lattes')?.url ??
    'https://lattes.cnpq.br/4506049431058805';

  const categoryLabel = {
    education: dict.curriculumOverview.categoryEducation,
    career: dict.curriculumOverview.categoryCareer,
    award: dict.curriculumOverview.categoryAward,
    leadership: dict.curriculumOverview.categoryLeadership,
  };

  return (
    <section className="page">
      <div className="eyebrow">{dict.curriculumOverview.eyebrow}</div>
      <h1>
        {dict.curriculumOverview.titleStart} <em>{dict.curriculumOverview.titleEm}</em>
      </h1>
      <p className="intro">{dict.curriculumOverview.intro}</p>

      <div className="kpi-grid" style={{ marginTop: 28, maxWidth: 900 }}>
        <div className="kpi-card">
          <span className="kpi-label">{dict.curriculumOverview.statDegrees}</span>
          <strong className="kpi-value">{career.education.length}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{dict.curriculumOverview.statRoles}</span>
          <strong className="kpi-value kpi-journal">{career.experience.length}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{dict.curriculumOverview.statAwards}</span>
          <strong className="kpi-value kpi-intl">{career.awards.length}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{dict.curriculumOverview.statLeadership}</span>
          <strong className="kpi-value kpi-nat">{career.leadership.length}</strong>
        </div>
      </div>

      <h2 className="section-heading">{dict.curriculumOverview.subpagesTitle}</h2>
      <div className="cards">
        <Link href={`/${locale}/curriculo/formacao`}>
          {dict.sidebar.education}
          <span>{dict.curriculumOverview.cardEducationDesc} →</span>
        </Link>
        <Link href={`/${locale}/curriculo/experiencia`}>
          {dict.sidebar.experience}
          <span>{dict.curriculumOverview.cardExperienceDesc} →</span>
        </Link>
        <a href={lattesUrl} target="_blank" rel="noreferrer">
          {dict.sidebar.lattes}
          <span>{dict.curriculumOverview.cardLattesDesc} ↗</span>
        </a>
      </div>

      <h2 className="section-heading">{dict.curriculumOverview.timelineTitle}</h2>
      <div className="timeline">
        {timeline.map((item) => (
          <div key={item.id} className="timeline-item">
            <div className="timeline-marker">
              <span className="timeline-year">{item.year}</span>
              <span className="timeline-dot" aria-hidden="true" />
            </div>
            <div className="timeline-content">
              <span className="pub-type-badge">{categoryLabel[item.category]}</span>
              <h3>{pickText(item.title, locale)}</h3>
              <p>{pickText(item.subtitle, locale)}</p>
              {item.href && (
                <Link href={`/${locale}${item.href}`}>{dict.projects.openLink} →</Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
