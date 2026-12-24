'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database } from 'lucide-react';
import { CareerTab } from '@/components/admin/CareerTab';
import { ProfileTab, type EditableProfilePayload } from '@/components/admin/ProfileTab';
import { ProjectsTab } from '@/components/admin/ProjectsTab';
import { PublicationsTab } from '@/components/admin/PublicationsTab';
import { ResearchTab } from '@/components/admin/ResearchTab';
import { SiteCopyTab } from '@/components/admin/SiteCopyTab';
import { UsersCoursesTab } from '@/components/admin/UsersCoursesTab';
import type { Dictionary } from '@/lib/i18n';
import type {
  CareerAdminItem,
  CourseMaterialRecord,
  CourseRecord,
  GitHubRepoItem,
  InitiativeProject,
  LiveScholarlyMetrics,
  ProfileRecord,
  Publication,
  ResearchLine,
  SiteCopyOverrides,
} from '@/lib/types';

interface AdminConsoleProps {
  initialProfile: EditableProfilePayload;
  initialMetrics: LiveScholarlyMetrics;
  initialPublications: Publication[];
  initialCareerItems: CareerAdminItem[];
  initialResearchLines: ResearchLine[];
  initialInitiatives: InitiativeProject[];
  githubRepos: GitHubRepoItem[];
  initialUsers: ProfileRecord[];
  initialCourses: CourseRecord[];
  initialMaterials: CourseMaterialRecord[];
  materialsTableReady: boolean;
  initialSiteCopy: SiteCopyOverrides;
  basePt: Dictionary;
  baseEn: Dictionary;
}

type TabId =
  | 'profile'
  | 'siteCopy'
  | 'publications'
  | 'career'
  | 'research'
  | 'projects'
  | 'users';

export function AdminConsole({
  initialProfile,
  initialMetrics,
  initialPublications,
  initialCareerItems,
  initialResearchLines,
  initialInitiatives,
  githubRepos,
  initialUsers,
  initialCourses,
  initialMaterials,
  materialsTableReady,
  initialSiteCopy,
  basePt,
  baseEn,
}: AdminConsoleProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>('profile');
  const [status, setStatus] = useState('');
  const [isErr, setIsErr] = useState(false);

  function notify(msg: string, error = false) {
    setIsErr(error);
    setStatus(msg);
  }

  async function handleSeed() {
    notify('Importando dados iniciais verificados e sincronizando índices...');
    const res = await fetch('/api/admin/seed', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Falha ao importar dados. Execute supabase/schema.sql primeiro.', true);
      return;
    }
    notify(
      `Importação concluída: ${data.imported.publications} publicações, ${data.imported.careerItems} itens de currículo, ${data.imported.researchLines} linhas de pesquisa e ${data.imported.initiatives} projetos garantidos no Supabase.`
    );
    router.refresh();
  }

  return (
    <div className="admin-console">
      <div className="admin-top-bar">
        <div className="login-tabs" style={{ marginTop: 0 }}>
          {(
            [
              ['profile', 'Perfil & Bio'],
              ['siteCopy', 'Textos do Site'],
              ['publications', 'Publicações'],
              ['career', 'Currículo'],
              ['research', 'Linhas de Pesquisa'],
              ['projects', 'Projetos & Código'],
              ['users', 'Turmas & Materiais'],
            ] as [TabId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`filter-pill ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <button type="button" className="btn-outline" onClick={handleSeed}>
          <Database size={14} aria-hidden="true" />
          <span>Importar dados iniciais</span>
        </button>
      </div>

      {status && (
        <div className={`admin-status ${isErr ? 'err' : 'ok'}`} role="status">
          {status}
        </div>
      )}

      {tab === 'profile' && (
        <ProfileTab
          initialProfile={initialProfile}
          initialMetrics={initialMetrics}
          notify={notify}
        />
      )}

      {tab === 'siteCopy' && (
        <SiteCopyTab
          initialOverrides={initialSiteCopy}
          basePt={basePt}
          baseEn={baseEn}
          notify={notify}
        />
      )}

      {tab === 'publications' && (
        <PublicationsTab
          initialPublications={initialPublications}
          defaultResearchGateUrl={initialProfile.researchGateUrl}
          notify={notify}
        />
      )}

      {tab === 'career' && <CareerTab initialItems={initialCareerItems} notify={notify} />}

      {tab === 'research' && <ResearchTab initialLines={initialResearchLines} notify={notify} />}

      {tab === 'projects' && (
        <ProjectsTab
          initialInitiatives={initialInitiatives}
          githubRepos={githubRepos}
          githubUsername={initialProfile.githubUsername}
          notify={notify}
        />
      )}

      {tab === 'users' && (
        <UsersCoursesTab
          initialUsers={initialUsers}
          initialCourses={initialCourses}
          initialMaterials={initialMaterials}
          materialsTableReady={materialsTableReady}
          notify={notify}
        />
      )}
    </div>
  );
}
