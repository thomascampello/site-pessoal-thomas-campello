import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AiTranslationBanner } from '@/components/AiTranslationBanner';
import { SiteShell } from '@/components/SiteShell';
import { LOCALES, getDictionary, isValidLocale } from '@/lib/i18n';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const dict = getDictionary(locale);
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
  const dict = getDictionary(locale);

  return (
    <SiteShell
      locale={locale}
      dict={dict}
      banner={<AiTranslationBanner locale={locale} dict={dict} />}
    >
      {children}
    </SiteShell>
  );
}
