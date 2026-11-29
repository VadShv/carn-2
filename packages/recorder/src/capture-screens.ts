import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Frame, type Page } from 'playwright';
import {
  SITE, CHANNEL, HEADLESS, PROFILE_DIR, HAR_FILE, STORAGE_STATE, LAST_URL,
  SCREENSHOT_DIR, DOM_DIR, MANIFEST_FILE,
} from './config.js';
import {
  ensureDirs, log, slug, screenshot, dumpDom, captureWebSockets, saveStorageState,
  type ScreenRecord,
} from './lib.js';

const GAME = 'http://lutecia.carnage.com.ru/';
const SAME = (u: string) => { try { return new URL(u).hostname.endsWith('carnage.com.ru'); } catch { return false; } };
const BAD = /logout|exit|quit|выход|выйти|logoff|signoff/i;

// Known .pl screens to visit directly in the carnage frame.
const KNOWN_PL = [
  'main.pl', 'char.pl', 'chr.pl', 'ch.pl', 'map.pl', 'top.pl',
  'panel.pl', 'button.pl', 'faq.pl', 'npc.pl', 'battle.pl', 'settings.pl',
];

interface Ctx { page: Page; carnage: Frame | null; records: ScreenRecord[]; n: number; }

async function shoot(ctx: Ctx, label: string, url?: string): Promise<void> {
  const name = `${String(++ctx.n).padStart(2, '0')}_${slug(label)}`;
  log('→', name, url ?? '');
  await ctx.page.waitForTimeout(1200).catch(() => {});
  const shot = await screenshot(ctx.page, SCREENSHOT_DIR, name);
  const frames = await dumpDom(ctx.page, DOM_DIR, name);
  ctx.records.push({ name, url: url ?? ctx.page.url(), screenshot: shot, dom: name, frames, capturedAt: new Date().toISOString() });
}

/** Navigate the carnage frame to a URL (keeps surrounding frames). */
async function gotoCarnage(ctx: Ctx, url: string): Promise<boolean> {
  if (!ctx.carnage) return false;
  try {
    await ctx.carnage.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    return true;
  } catch (e) { log('  goto fail:', String(e).slice(0, 100)); return false; }
}

/** Collect links from a frame (href + text), same-origin, non-logout. */
async function linksOf(frame: Frame | null): Promise<{ href: string; text: string }[]> {
  if (!frame) return [];
  try {
    const raw = await frame.evaluate(() =>
      Array.from(document.querySelectorAll('a[href],area[href]')).map((a) => ({
        href: (a as HTMLAnchorElement).href,
        text: (a.textContent || (a as HTMLAreaElement).alt || '').trim().slice(0, 50),
      })),
    );
    return raw.filter((l) => SAME(l.href) && !BAD.test(l.href) && !BAD.test(l.text) && l.href !== 'javascript:void(0)');
  } catch { return []; }
}

/** Click jQuery UI tabs + buttons inside the carnage frame, screenshot each state. */
async function clickInteractives(ctx: Ctx, base: string): Promise<void> {
  if (!ctx.carnage) return;
  // jQuery UI tabs
  let tabs: { sel: string; txt: string }[] = [];
  try {
    tabs = await ctx.carnage.evaluate(() =>
      Array.from(document.querySelectorAll('.ui-tabs-nav a, ul.ui-tabs-nav li a, [role=tab] a, [role=tab]')).map((a, i) => ({
        sel: `[role=tab]:nth-of-type(${i + 1}), .ui-tabs-nav li:nth-child(${i + 1}) a`,
        txt: (a.textContent || '').trim().slice(0, 30),
      })),
    ).catch(() => [] as { sel: string; txt: string }[]);
  } catch { tabs = []; }
  for (const t of tabs.slice(0, 12)) {
    try {
      await ctx.carnage.locator(`.ui-tabs-nav a:has-text("${t.txt}"), [role=tab]:has-text("${t.txt}")`).first().click({ timeout: 4000 });
      await shoot(ctx, `${base}_tab_${slug(t.txt)}`);
    } catch { /* tab not clickable */ }
  }
}

async function main() {
  ensureDirs();
  if (!fs.existsSync(STORAGE_STATE)) { log('НЕТ storageState — сначала npm run login'); process.exit(2); }

  log('Запуск frameset-aware съёмки');
  const ctx0 = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: CHANNEL, headless: HEADLESS,
    viewport: { width: 1280, height: 900 },
    recordHar: { path: HAR_FILE, mode: 'full' },
    storageState: STORAGE_STATE,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  });
  const page = ctx0.pages()[0] ?? (await ctx0.newPage());
  captureWebSockets(page, 'capture');
  const ctx: Ctx = { page, carnage: null, records: [], n: 0 };

  log('Загрузка frameset:', GAME);
  await page.goto(GAME, { waitUntil: 'domcontentloaded', timeout: 40000 }).catch((e) => log('top goto:', String(e).slice(0, 120)));
  await page.waitForTimeout(3000).catch(() => {});

  // Найти фрейм carnage (по name или id).
  const findCarnage = (): Frame | null => {
    for (const f of page.frames()) {
      const nm = (f as Frame & { _name?: string }).name?.() ?? '';
      if (nm === 'carnage') return f;
    }
    // fallback: фрейм с url main.pl
    for (const f of page.frames()) if (/main\.pl/.test(f.url())) return f;
    return null;
  };
  ctx.carnage = findCarnage();
  log('carnage frame:', ctx.carnage ? ctx.carnage.url() : 'НЕ НАЙДЕН — сниму top как есть');

  // 1) Стартовый экран (весь frameset).
  await shoot(ctx, '00_main_frameset', page.url());

  // 2) Ссылки из menu-фрейма (они таргетят carnage).
  const menuFrame = page.frames().find((f) => (f as Frame & { _name?: string }).name?.() === 'menu') ?? null;
  const menuLinks = await linksOf(menuFrame);
  log('menu links:', menuLinks.length);
  fs.writeFileSync(path.join(DOM_DIR, '_menu_links.json'), JSON.stringify(menuLinks, null, 2));

  const visited = new Set<string>();
  const visit = async (url: string, label: string): Promise<void> => {
    if (visited.has(url)) return;
    visited.add(url);
    if (await gotoCarnage(ctx, url)) await shoot(ctx, label, url);
    await clickInteractives(ctx, label);
  };

  for (const l of menuLinks) await visit(l.href, `menu_${slug(l.text || l.href)}`);

  // 3) Ссылки внутри самого carnage-фрейма (подэкраны).
  const innerLinks = await linksOf(ctx.carnage);
  log('carnage inner links:', innerLinks.length);
  for (const l of innerLinks.slice(0, 40)) await visit(l.href, `inner_${slug(l.text || l.href)}`);

  // 4) Известные .pl-эндпоинты напрямую (если ещё не посещены).
  for (const pl of KNOWN_PL) {
    const url = new URL(pl, GAME).toString();
    if (!visited.has(url)) await visit(url, `pl_${pl}`);
  }

  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(ctx.records, null, 2));
  log('Манифест:', MANIFEST_FILE, `(${ctx.records.length} экранов)`);
  await saveStorageState(ctx0, STORAGE_STATE);
  await ctx0.close().catch(() => {});
  log('Готово. Скриншоты:', SCREENSHOT_DIR);
}

main().catch((e) => { console.error(e); process.exit(1); });
