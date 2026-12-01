export interface GitHubUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
  releaseName: string;
}

const RAW_ENV_VERSION = String(import.meta.env?.VITE_APP_VERSION || '').trim();
export const APP_VERSION = RAW_ENV_VERSION.replace(/^v/i, '') || '2.2.1';
export const DEFAULT_GITHUB_REPO = String(import.meta.env?.VITE_GITHUB_REPO || '').trim();

const GITHUB_REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export function normalizeVersion(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0]
    .split('+')[0]
    .trim();
}

export function compareSemver(latestRaw: string, currentRaw: string): number {
  const latestParts = normalizeVersion(latestRaw)
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);
  const currentParts = normalizeVersion(currentRaw)
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);
  const maxLen = Math.max(latestParts.length, currentParts.length, 3);
  for (let i = 0; i < maxLen; i += 1) {
    const a = latestParts[i] ?? 0;
    const b = currentParts[i] ?? 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }
  return 0;
}

export function isValidGithubRepo(repo: string): boolean {
  return GITHUB_REPO_PATTERN.test(repo.trim());
}

export async function checkGitHubReleaseUpdate(
  repoOverride?: string
): Promise<GitHubUpdateInfo | null> {
  const bridge = typeof window !== 'undefined' ? window.rafiqDesktop : undefined;

  if (bridge?.isElectron && bridge.checkForUpdates) {
    try {
      const res = await bridge.checkForUpdates(repoOverride || DEFAULT_GITHUB_REPO || undefined);
      if (res && res.ok && res.latestVersion && res.releaseUrl) {
        const currentVersion = normalizeVersion(res.currentVersion || APP_VERSION);
        const latestVersion = normalizeVersion(res.latestVersion);
        const hasUpdate =
          typeof res.hasUpdate === 'boolean'
            ? res.hasUpdate
            : compareSemver(latestVersion, currentVersion) > 0;
        return {
          hasUpdate,
          currentVersion,
          latestVersion,
          releaseUrl: res.releaseUrl,
          releaseName: res.releaseName || `v${latestVersion}`,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  const repo = (repoOverride || DEFAULT_GITHUB_REPO).trim();
  if (!isValidGithubRepo(repo)) {
    return null;
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      tag_name?: string;
      name?: string;
      html_url?: string;
      draft?: boolean;
      prerelease?: boolean;
    };
    if (!data || data.draft || data.prerelease || !data.tag_name) {
      return null;
    }
    const latestVersion = normalizeVersion(data.tag_name);
    const currentVersion = normalizeVersion(APP_VERSION);
    const releaseUrl =
      typeof data.html_url === 'string' && data.html_url.startsWith('https://github.com/')
        ? data.html_url
        : `https://github.com/${repo}/releases/tag/${encodeURIComponent(data.tag_name)}`;
    return {
      hasUpdate: compareSemver(latestVersion, currentVersion) > 0,
      currentVersion,
      latestVersion,
      releaseUrl,
      releaseName: data.name || data.tag_name,
    };
  } catch {
    return null;
  }
}
