import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminConsole } from '@/components/AdminConsole';
import { getCurrentUser } from '@/lib/auth';
import { getProfileData, getPublications } from '@/lib/data-repository';
import { getDictionary, isValidLocale } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { CourseRecord, ProfileRecord } from '@/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: getDictionary(locale).sidebar.adminPanel };
}

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, user] = await Promise.all([getDictionary(locale), getCurrentUser()]);

  if (!user || user.role !== 'admin') {
    return (
      <section className="page">
        <div className="eyebrow">PAINEL ADMIN</div>
        <h1>
          Acesso <em>restrito.</em>
        </h1>
        <p className="intro">
          Apenas contas com perfil <strong>Admin</strong> podem acessar o editor do site.
        </p>
        <p>
          Siga o arquivo <code>TUTORIAL_PERFIS_E_ADMIN.md</code> para promover sua conta pessoal
          no Supabase.
        </p>
        <Link href={`/${locale}/login`} className="btn-primary-link">
          {dict.sidebar.signIn} →
        </Link>
      </section>
    );
  }

  const [profile, publications, supabase] = await Promise.all([
    getProfileData(),
    getPublications(),
    createServerSupabaseClient(),
  ]);

  let users: ProfileRecord[] = [];
  let courses: CourseRecord[] = [];
  if (supabase) {
    const [{ data: uData }, { data: cData }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, role, created_at')
        .order('created_at', { ascending: false }),
      supabase.from('courses').select('*').order('created_at', { ascending: false }),
    ]);
    users = (uData ?? []) as ProfileRecord[];
    courses = (cData ?? []) as CourseRecord[];
  }

  return (
    <section className="page">
      <div className="eyebrow">ADMINISTRAÇÃO</div>
      <h1>
        Painel <em>Admin.</em>
      </h1>
      <p className="intro">
        Atualize perfil, métricas, publicações, currículo, usuários e códigos de turma sem editar
        código.
      </p>

      <AdminConsole
        initialProfile={{
          email: profile.email,
          currentCourseCode: profile.currentCourseCode,
          researchGateUrl: profile.researchGateUrl,
          roleLine: profile.roleLine,
          homeBio: profile.homeBio,
          profileIntro: profile.profileIntro,
          profileBody: profile.profileBody,
          productivityMetrics: profile.productivityMetrics,
        }}
        initialPublications={publications}
        initialUsers={users}
        initialCourses={courses}
      />
    </section>
  );
}
