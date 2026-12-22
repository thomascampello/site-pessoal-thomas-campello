import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoginPreviewForm } from '@/components/LoginPreviewForm';
import { getDictionary, isValidLocale } from '@/lib/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: getDictionary(locale).sidebar.login };
}

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <section className="page">
      <div className="eyebrow">{dict.login.eyebrow}</div>
      <h1>
        {dict.login.titleStart} <em>{dict.login.titleEm}</em>
      </h1>
      <p className="intro">{dict.login.intro}</p>

      <LoginPreviewForm dict={dict} />

      <div className="roles-box">
        <h2>{dict.login.rolesTitle}</h2>
        <ul>
          <li>{dict.login.roleVisitor}</li>
          <li>{dict.login.roleStudent}</li>
          <li>{dict.login.roleCollaborator}</li>
          <li>{dict.login.roleAdmin}</li>
        </ul>
      </div>
    </section>
  );
}
