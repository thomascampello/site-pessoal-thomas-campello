import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminConsole } from '@/components/AdminConsole';
import { getCurrentUser } from '@/lib/auth';
import {
  getCareerAdminItems,
  getLiveScholarlyMetrics,
  getProfileData,
  getProjectsData,
  getPublications,
  getResearchLines,
  getSiteCopyOverrides,
  getSiteDictionary,
} from '@/lib/data-repository';
import { getDictionary, isValidLocale } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { CourseMaterialRecord, CourseRecord, ProfileRecord } from '@/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.adminPanel };
}

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, user] = await Promise.all([getSiteDictionary(locale), getCurrentUser()]);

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

  const [
    profile,
    liveMetrics,
    publications,
    careerItems,
    researchLines,
    projectsData,
    siteCopy,
    supabase,
  ] = await Promise.all([
    getProfileData(),
    getLiveScholarlyMetrics(),
    getPublications(),
    getCareerAdminItems(),
    getResearchLines(),
    getProjectsData(),
    getSiteCopyOverrides(),
    createServerSupabaseClient(),
  ]);

  let users: ProfileRecord[] = [];
  let courses: CourseRecord[] = [];
  let materials: CourseMaterialRecord[] = [];
  let materialsTableReady = false;

  if (supabase) {
    const [{ data: uData }, { data: cData }, { data: mData, error: mErr }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, role, created_at')
        .order('created_at', { ascending: false }),
      supabase.from('courses').select('*').order('created_at', { ascending: false }),
      supabase
        .from('course_materials')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
    ]);
    users = (uData ?? []) as ProfileRecord[];
    courses = (cData ?? []) as CourseRecord[];
    if (!mErr && mData) {
      materials = mData as CourseMaterialRecord[];
      materialsTableReady = true;
    }
  }

  return (
    <section className="page">
      <div className="eyebrow">ADMINISTRAÇÃO</div>
      <h1>
        Painel <em>Admin.</em>
      </h1>
      <p className="intro">
        Atualize todos os textos do site, perfil, publicações, currículo, linhas de pesquisa,
        projetos, turmas e materiais de aula sem editar código.
      </p>

      <AdminConsole
        initialProfile={{
          fullName: profile.fullName,
          shortName: profile.shortName,
          photoUrl: profile.photoUrl,
          email: profile.email,
          currentCourseCode: profile.currentCourseCode,
          researchGateUrl: profile.researchGateUrl,
          githubUsername: profile.githubUsername,
          scholarlyIds: profile.scholarlyIds,
          roleLine: profile.roleLine,
          homeBio: profile.homeBio,
          profileIntro: profile.profileIntro,
          profileBody: profile.profileBody,
          institutionalCards: profile.institutionalCards,
          academicProfiles: profile.academicProfiles,
        }}
        initialMetrics={liveMetrics}
        initialPublications={publications}
        initialCareerItems={careerItems}
        initialResearchLines={researchLines}
        initialInitiatives={projectsData.initiatives}
        githubRepos={projectsData.github.repos}
        initialUsers={users}
        initialCourses={courses}
        initialMaterials={materials}
        materialsTableReady={materialsTableReady}
        initialSiteCopy={siteCopy}
        basePt={getDictionary('pt')}
        baseEn={getDictionary('en')}
      />
    </section>
  );
}
