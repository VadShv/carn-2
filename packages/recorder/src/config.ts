import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// src/ -> recorder/ -> packages/ -> carn-2 root
export const ROOT = path.resolve(here, '..', '..', '..');

export const ARTIFACTS = path.join(ROOT, 'artifacts');
export const PROFILE_DIR = path.join(ARTIFACTS, 'profile');
export const STORAGE_STATE = path.join(ARTIFACTS, 'storageState.json');
export const LAST_URL = path.join(ARTIFACTS, 'last-url.txt');
export const HAR_FILE = path.join(ARTIFACTS, 'capture.har');
export const SCREENSHOT_DIR = path.join(ARTIFACTS, 'screenshots');
export const DOM_DIR = path.join(ARTIFACTS, 'dom');
export const WS_DIR = path.join(ARTIFACTS, 'ws');
export const CATALOG_FILE = path.join(ARTIFACTS, 'screen-catalog.json');
export const MANIFEST_FILE = path.join(ARTIFACTS, 'manifest.json');
export const DONE_LOGIN = path.join(ARTIFACTS, '.done-login');

export const SITE = process.env.CARN_SITE ?? 'https://www.carnage.com.ru/';

// Channel: use installed google-chrome if present, else bundled chromium.
export const CHANNEL = process.env.CARN_CHANNEL ?? 'chrome';
export const HEADLESS = process.env.CARN_HEADLESS === '1';
