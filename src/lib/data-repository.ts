import { AWARDS, EDUCATION, EXPERIENCE, LEADERSHIP } from '@/data/career';
import { PROFILE } from '@/data/profile';
import { PUBLIC_INITIATIVES } from '@/data/projects';
import { PUBLICATIONS } from '@/data/publications';
import { RESEARCH_LINES } from '@/data/research';
import { getGitHubRepos } from '@/lib/github';
import type { PublicationType } from '@/lib/types';

// Data facade: Etapa 2 replaces local modules with Supabase queries without changing page components.
export async function getProfileData() {
  return PROFILE;
}

export async function getCareerData() {
  return { education: EDUCATION, awards: AWARDS, experience: EXPERIENCE, leadership: LEADERSHIP };
}

export async function getPublications(filterType?: PublicationType) {
  if (!filterType) return PUBLICATIONS;
  return PUBLICATIONS.filter((p) => p.type === filterType);
}

export async function getResearchLines() {
  return RESEARCH_LINES;
}

export async function getProjectsData() {
  const github = await getGitHubRepos();
  return { github, initiatives: PUBLIC_INITIATIVES };
}

export async function getHomeHighlights() {
  const latestJournal = PUBLICATIONS.find((p) => p.type === 'journal') ?? PUBLICATIONS[0];
  return {
    latestJournal,
    currentCourseCode: PROFILE.currentCourseCode,
  };
}
