import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { getCurrentUser } from '@/lib/auth';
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
  const [dict, user] = await Promise.all([getDictionary(locale), getCurrentUser()]);

  return (
    <section className="page">
      <div className="eyebrow">{dict.login.eyebrow}</div>
      <h1>
        {dict.login.titleStart} <em>{dict.login.titleEm}</em>
      </h1>

      {user ? (
        <div className="roles-box" style={{ marginTop: 12 }}>
          <h2>
            {dict.sidebar.profileLabel} {user.name} ({user.role})
          </h2>
          <p>{user.email}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {user.role === 'admin' && (
              <Link href={`/${locale}/admin`} className="btn-primary-link">
                {dict.sidebar.adminPanel} →
              </Link>
            )}
            {(user.role === 'student' || user.role === 'admin') && (
              <Link href={`/${locale}/materiais`} className="btn-outline">
                {dict.sidebar.materials} →
              </Link>
            )}
          </div>
        </div>
      ) : (
        <AuthForm locale={locale} dict={dict} />
      )}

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
