import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicationsDashboard } from '@/components/PublicationsDashboard';
import {
  getLiveScholarlyMetrics,
  getProfileData,
  getPublications,
  getSiteDictionary,
} from '@/lib/data-repository';
import { isValidLocale } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return {
    title: (await getSiteDictionary(locale)).sidebar.publications,
    other: {
      citation_author: 'Thomas Moreira Campello',
    },
  };
}

export default async function PublicacoesDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, publications, profile, metrics] = await Promise.all([
    getSiteDictionary(locale),
    getPublications(),
    getProfileData(),
    getLiveScholarlyMetrics(),
  ]);

  const scholarUrl = profile.academicProfiles.find((p) => p.id === 'scholar')?.url;
  const scopusUrl = profile.academicProfiles.find((p) => p.id === 'scopus')?.url;

  return (
    <section className="page">
      <div className="eyebrow">{dict.publications.dashboardEyebrow}</div>
      <h1>
        {dict.publications.dashboardTitleStart} <em>{dict.publications.dashboardTitleEm}</em>
      </h1>

      <PublicationsDashboard
        publications={publications}
        metrics={metrics}
        scholarUrl={scholarUrl}
        scopusUrl={scopusUrl}
        locale={locale}
        dict={dict}
      />
    </section>
  );
}
