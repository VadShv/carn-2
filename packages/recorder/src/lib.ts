import fs from 'node:fs';
import path from 'node:path';
import type { BrowserContext, Page, Frame, WebSocket } from 'playwright';
import {
  ARTIFACTS, SCREENSHOT_DIR, DOM_DIR, WS_DIR, PROFILE_DIR,
} from './config.js';

export function ensureDirs(): void {
  for (const d of [ARTIFACTS, SCREENSHOT_DIR, DOM_DIR, WS_DIR, PROFILE_DIR]) {
    fs.mkdirSync(d, { recursive: true });
  }
}

export function log(...a: unknown[]): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
}

export function slug(s: string): string {
  return s
    .replace(/^https?:\/\//, '')
    .replace(/[^\w.-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120) || 'root';
}

/** Attach WebSocket listeners to capture frames for later protocol RE. */
export function captureWebSockets(page: Page, wsDir: string, label: string): void {
  let idx = 0;
  page.on('websocket', (ws: WebSocket) => {
    const id = `${label}_${++idx}`;
    const file = path.join(wsDir, `${id}.log`);
    const lines: string[] = [`# ws ${ws.url()} @ ${new Date().toISOString()}`];
    ws.on('framesent', (d) => lines.push(`-> ${typeof d === 'string' ? d : JSON.stringify(d)}`));
    ws.on('framereceived', (d) => lines.push(`<- ${typeof d === 'string' ? d : JSON.stringify(d)}`));
    ws.on('close', () => {
      try { fs.writeFileSync(file, lines.join('\n')); } catch { /* noop */ }
    });
  });
}

/** Dump DOM of page + every frame (urls + outerHTML). */
export async function dumpDom(page: Page, domDir: string, label: string): Promise<FrameInfo[]> {
  const frames: FrameInfo[] = [];
  const all = page.frames();
  for (let i = 0; i < all.length; i++) {
    const f = all[i];
    const name = `${label}__f${i}`;
    try {
      const url = f.url();
      const html = await f.content().catch(() => '');
      fs.writeFileSync(path.join(domDir, `${name}.html`), html);
      frames.push({ index: i, url, name });
    } catch { /* frame detached */ }
  }
  return frames;
}

export interface FrameInfo { index: number; url: string; name: string; }

export interface ScreenRecord {
  name: string;
  url: string;
  screenshot: string;
  dom: string;
  frames: FrameInfo[];
  capturedAt: string;
}

/** Full-page + viewport screenshot. */
export async function screenshot(page: Page, dir: string, label: string): Promise<string> {
  const full = path.join(dir, `${label}.full.png`);
  const vp = path.join(dir, `${label}.vp.png`);
  await page.screenshot({ path: full, fullPage: true }).catch(() => {});
  await page.screenshot({ path: vp, fullPage: false }).catch(() => {});
  return full;
}

/** Collect candidate navigation targets from all frames. */
export async function collectTargets(page: Page): Promise<Target[]> {
  const seen = new Set<string>();
  const out: Target[] = [];
  for (const f of page.frames()) {
    let links: { href: string; text: string }[] = [];
    try {
      links = await f.evaluate(() =>
        Array.from(document.querySelectorAll('a[href]')).map((a) => ({
          href: (a as HTMLAnchorElement).href,
          text: (a.textContent || '').trim().slice(0, 60),
        })),
      );
    } catch { /* detached */ }
    for (const l of links) {
      if (!l.href || l.href.startsWith('javascript:')) continue;
      if (seen.has(l.href)) continue;
      seen.add(l.href);
      out.push({ url: l.href, text: l.text, frame: f.url() });
    }
  }
  return out;
}

export interface Target { url: string; text: string; frame: string; }

export async function saveStorageState(ctx: BrowserContext, file: string): Promise<void> {
  try { await ctx.storageState({ path: file }); log('storageState ->', file); }
  catch (e) { log('storageState save failed:', String(e)); }
}

/** Watch for a sentinel file; resolve when it appears (used by login step). */
export function watchDone(file: string, ms = 250): Promise<void> {
  return new Promise((resolve) => {
    const t = setInterval(() => {
      if (fs.existsSync(file)) { clearInterval(t); resolve(); }
    }, ms);
  });
}
