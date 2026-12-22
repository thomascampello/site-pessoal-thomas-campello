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

export type ResearchTag = 'emt' | 'fdne' | 'scicomp' | 'pq' | 'hvdc';

export type PublicationType = 'journal' | 'conference';

export interface AuthorName {
  first: string;
  last: string;
}

export interface Publication {
  id: string;
  citeKey: string;
  type: PublicationType;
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
  codeUrl?: string;
  hasPrivatePdf?: boolean;
  tags: ResearchTag[];
  summary: LocalizedText;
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

export interface CareerEntry {
  id: string;
  period: string;
  badge: LocalizedText;
  title: LocalizedText;
  institution: LocalizedText;
  description: LocalizedText;
  details?: LocalizedText[];
  url?: string;
}

export interface AwardEntry {
  id: string;
  year: string;
  title: LocalizedText;
  organization: LocalizedText;
  description: LocalizedText;
  url?: string;
}

export interface ResearchLine {
  tag: ResearchTag;
  number: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface MenuItemConfig {
  id: string;
  labelKey: string;
  href: string;
  allowedRoles?: UserRole[];
  children?: {
    id: string;
    labelKey: string;
    href: string;
    external?: boolean;
  }[];
}
