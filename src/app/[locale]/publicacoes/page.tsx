import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicationsDashboard } from '@/components/PublicationsDashboard';
import { getProfileData, getPublications } from '@/lib/data-repository';
import { getDictionary, isValidLocale } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return {
    title: getDictionary(locale).sidebar.publications,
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
  const dict = getDictionary(locale);
  const [publications, profile] = await Promise.all([getPublications(), getProfileData()]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.publications.dashboardEyebrow}</div>
      <h1>
        {dict.publications.dashboardTitleStart} <em>{dict.publications.dashboardTitleEm}</em>
      </h1>

      <PublicationsDashboard
        publications={publications}
        metrics={profile.productivityMetrics}
        locale={locale}
        dict={dict}
      />
    </section>
  );
}
