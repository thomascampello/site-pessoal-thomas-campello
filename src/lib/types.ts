export type Locale = 'pt' | 'en' | 'zh' | 'hi' | 'es' | 'ar' | 'fr';

export type LocalizedText = Record<Locale, string>;

export type UserRole = 'visitor' | 'student' | 'collaborator' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  courses?: string[];
}

export type ResearchTag = string;

export type PublicationType = 'journal' | 'conference' | 'chapter';

export type PublicationScope = 'national' | 'international';

export interface AuthorName {
  first: string;
  last: string;
}

export interface Publication {
  id: string;
  citeKey: string;
  type: PublicationType;
  scope?: PublicationScope;
  year: number;
  title: string;
  authors: AuthorName[];
  authorsNote?: LocalizedText;
  venue: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  url: string;
  openAccessUrl?: string;
  researchGateUrl?: string;
  codeUrl?: string;
  previewImageUrl?: string;
  previewPdfUrl?: string;
  privatePdfPath?: string;
  hasPrivatePdf?: boolean;
  tags: ResearchTag[];
  summary: LocalizedText;
}

export interface ProductivityMetrics {
  scholarCitations: number;
  scholarSince2021: number;
  hIndex: number;
  i10Index: number;
  openAlexWorks: number;
  openAlexCitations: number;
  updatedLabel: string;
}

export interface SiteSettingsPayload {
  email: string;
  currentCourseCode: string;
  roleLine: LocalizedText;
  homeBio: LocalizedText[];
  profileIntro: LocalizedText;
  profileBody: LocalizedText;
  productivityMetrics: ProductivityMetrics;
}

export interface GitHubRepoItem {
  name: string;
  description: string | null;
  localizedDescription: LocalizedText;
  language: string | null;
  stars: number;
  forks: number;
  url: string;
  homepage: string | null;
  pushedAt: string;
  tags: ResearchTag[];
}

export interface GitHubReposResult {
  repos: GitHubRepoItem[];
  source: 'live' | 'fallback';
  fetchedAt: string;
}

export interface InitiativeProject {
  id: string;
  period: string;
  title: LocalizedText;
  organization: LocalizedText;
  description: LocalizedText;
  tags: ResearchTag[];
  url?: string;
}

export type CareerSection = 'education' | 'experience' | 'leadership' | 'award';

export interface CareerEntry {
  id: string;
  period: string;
  badge: LocalizedText;
  title: LocalizedText;
  institution: LocalizedText;
  description: LocalizedText;
  details?: LocalizedText[];
  url?: string;
  sortOrder?: number;
}

export interface AwardEntry {
  id: string;
  year: string;
  title: LocalizedText;
  organization: LocalizedText;
  description: LocalizedText;
  url?: string;
  sortOrder?: number;
}

export interface TimelineMilestone {
  id: string;
  year: string;
  category: 'education' | 'career' | 'award' | 'leadership';
  title: LocalizedText;
  subtitle: LocalizedText;
  href?: string;
}

export interface ResearchLine {
  tag: ResearchTag;
  number: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface ProfileLink {
  id: string;
  label: string;
  sublabel?: LocalizedText;
  url: string;
}

export interface ScholarlySourceIds {
  openAlexId: string;
  semanticScholarId: string;
  orcidId: string;
}

export interface LiveScholarlyMetrics {
  syncedAt: string;
  openAlex: {
    status: 'live' | 'fallback';
    id: string;
    url: string;
    works: number;
    citations: number;
    citationsSince2021: number;
    hIndex: number;
    i10Index: number;
  };
  semanticScholar: {
    status: 'live' | 'fallback';
    id: string;
    url: string;
    works: number;
    citations: number;
    hIndex: number;
  };
  orcid: {
    status: 'live' | 'fallback';
    id: string;
    url: string;
    works: number;
  };
}

export interface SiteCopyOverrides {
  pt: Record<string, string>;
  en: Record<string, string>;
}

export interface CareerAdminItem {
  id: string;
  section: CareerSection;
  period: string;
  badge: LocalizedText;
  title: LocalizedText;
  institution: LocalizedText;
  description: LocalizedText;
  details?: LocalizedText[];
  url?: string;
  sortOrder: number;
}

export interface CourseRecord {
  id: string;
  code: string;
  term: string;
  title: string;
  join_code: string;
  description?: string | null;
  announcements?: string | null;
  active: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface CourseMaterialRecord {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  kind: 'file' | 'link' | 'note';
  external_url: string | null;
  file_path: string | null;
  file_name: string | null;
  sort_order: number;
  created_at: string;
}

export interface ProfileRecord {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}
