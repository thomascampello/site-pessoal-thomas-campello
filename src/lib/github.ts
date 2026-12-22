import { FEATURED_GITHUB_REPOS } from '@/data/projects';
import type { GitHubRepoItem, GitHubReposResult } from '@/lib/types';

interface RawGitHubRepo {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  html_url: string;
  homepage: string | null;
  pushed_at: string;
  fork: boolean;
  archived: boolean;
}

const FEATURED_BY_NAME = new Map(FEATURED_GITHUB_REPOS.map((repo) => [repo.name, repo]));

export async function getGitHubRepos(): Promise<GitHubReposResult> {
  try {
    const response = await fetch(
      'https://api.github.com/users/thomascampello/repos?sort=updated&per_page=20',
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'site-pessoal-thomas-campello',
        },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) {
      throw new Error(`GitHub API status ${response.status}`);
    }

    const rawRepos = (await response.json()) as RawGitHubRepo[];
    const featuredNames = FEATURED_GITHUB_REPOS.map((r) => r.name);
    const merged: GitHubRepoItem[] = [];

    for (const name of featuredNames) {
      const live = rawRepos.find((r) => r.name === name && !r.fork && !r.archived);
      const fallback = FEATURED_BY_NAME.get(name)!;
      if (live) {
        merged.push({
          name: live.name,
          description: live.description ?? fallback.description,
          localizedDescription: fallback.localizedDescription,
          language: live.language ?? fallback.language,
          stars: live.stargazers_count,
          forks: live.forks_count,
          url: live.html_url,
          homepage: live.homepage || fallback.homepage,
          pushedAt: live.pushed_at,
          tags: fallback.tags,
        });
      } else {
        merged.push(fallback);
      }
    }

    return {
      repos: merged,
      source: 'live',
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return {
      repos: FEATURED_GITHUB_REPOS,
      source: 'fallback',
      fetchedAt: new Date().toISOString(),
    };
  }
}
