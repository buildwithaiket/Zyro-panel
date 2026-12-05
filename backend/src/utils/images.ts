import { getAppVersion } from './appInfo.js';

const GAMEPANEL_IMAGE_REGISTRY = 'zyro-panel';

export function gamePanelImageTag(): string {
    return getAppVersion().replace(/^v/, '');
}

export function gamePanelImage(name: string): string {
    return `${GAMEPANEL_IMAGE_REGISTRY}/${name}:${gamePanelImageTag()}`;
}
