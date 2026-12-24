import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AiTranslationBanner } from '@/components/AiTranslationBanner';
import { SiteShell } from '@/components/SiteShell';
import { getCurrentUser } from '@/lib/auth';
import { getSiteDictionary } from '@/lib/data-repository';
import { isValidLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const dict = await getSiteDictionary(locale);
  return {
    title: {
      default: dict.site.title,
      template: `%s · ${dict.site.title}`,
    },
    description: dict.site.description,
    other: {
      citation_author: 'Thomas Moreira Campello',
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }
  const [dict, user] = await Promise.all([getSiteDictionary(locale), getCurrentUser()]);

  return (
    <SiteShell
      locale={locale}
      dict={dict}
      user={user}
      banner={<AiTranslationBanner locale={locale} dict={dict} />}
    >
      {children}
    </SiteShell>
  );
}
