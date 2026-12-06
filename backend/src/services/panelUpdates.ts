import { getAppVersion } from '../utils/appInfo.js';

export type PanelReleaseNotes = {
  version: string;
  name: string | null;
  body: string | null;
  htmlUrl: string | null;
  publishedAt: string | null;
  prerelease: boolean;
};

export type PanelUpdateCheck = {
  currentVersion: string;
  latestVersion: string | null;
  updateAvailable: boolean;
  currentRelease: PanelReleaseNotes | null;
  newerReleases: PanelReleaseNotes[];
};

export type PanelUpdateStartResult = {
  started: true;
  jobId: number;
  targetVersion: string;
};

/**
 * Zyro Panel is deployed from its private source checkout.
 * It deliberately does not contact a release or distribution service.
 */
export async function checkPanelUpdate(): Promise<PanelUpdateCheck> {
  return {
    currentVersion: getAppVersion(),
    latestVersion: null,
    updateAvailable: false,
    currentRelease: null,
    newerReleases: [],
  };
}

export async function getPanelUpdateStatus() {
  return {
    running: false,
    job: null,
  };
}

export async function startPanelUpdate(_input: {
  version: unknown;
  startedBy: string | null;
}): Promise<PanelUpdateStartResult> {
  throw Object.assign(
    new Error('Panel updates are managed by the host operator. Run: sudo bash deploy/update.sh from the Zyro Panel source checkout.'),
    { statusCode: 409 }
  );
}
