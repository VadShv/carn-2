import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Frame, type Page, type BrowserContext } from 'playwright';
import {
  CHANNEL, PROFILE_DIR, HAR_FILE, STORAGE_STATE, LAST_URL,
  SCREENSHOT_DIR, DOM_DIR, MANIFEST_FILE, DONE_LOGIN,
} from './config.js';
import {
  ensureDirs, log, slug, screenshot, dumpDom, captureWebSockets, saveStorageState,
  type ScreenRecord,
} from './lib.js';

const PORTAL = 'https://www.carnage.com.ru/';
const SAME = (u: string) => { try { return new URL(u).hostname.endsWith('carnage.com.ru'); } catch { return false; } };
const BAD = /logout|exit|quit|выход|выйти|logoff|signoff|attack|атак|удар|hit/i;
const KNOWN_PL = ['main.pl', 'char.pl', 'chr.pl', 'map.pl', 'top.pl', 'panel.pl', 'button.pl', 'faq.pl', 'npc.pl'];

function frameName(f: Frame): string { try { return f.name(); } catch { return ''; } }
function findFrame(page: Page, pred: (f: Frame) => boolean): Frame | null {
  for (const f of page.frames()) { try { if (pred(f)) return f; } catch { /* */ } }
  return null;
}
function carnageFrame(page: Page): Frame | null {
  return findFrame(page, (f) => frameName(f) === 'carnage') ??
    findFrame(page, (f) => /main\.pl/.test(f.url()));
}
/** Есть ли на странице игровой frameset. */
function isGamePage(page: Page): boolean {
  try {
    if (frameName(page.mainFrame()) === 'carnage') return true;
  } catch { /* */ }
  return page.frames().some((f) => { try { return /menu\.pl|main\.pl|ch\.pl/.test(f.url()); } catch { return false; } });
}
/** Найти игровую страницу среди всех открытых. */
function findGamePage(ctx: BrowserContext): Page | null {
  for (const p of ctx.pages()) {
    try { if (isGamePage(p)) return p; } catch { /* */ }
  }
  return null;
}

async function linksOf(frame: Frame | null): Promise<{ href: string; text: string }[]> {
  if (!frame) return [];
  try {
    const raw = await frame.evaluate(() =>
      Array.from(document.querySelectorAll('a[href],area[href]')).map((a) => ({
        href: (a as HTMLAnchorElement).href,
        text: (a.textContent || (a as HTMLAreaElement).alt || '').trim().slice(0, 50),
      })),
    );
    return raw.filter((l) => SAME(l.href) && !BAD.test(l.href) && !BAD.test(l.text) && !l.href.startsWith('javascript'));
  } catch { return []; }
}

async function main() {
  ensureDirs();
  if (fs.existsSync(DONE_LOGIN)) fs.rmSync(DONE_LOGIN);

  log('Запуск живой сессии (headed + HAR). Профиль:', PROFILE_DIR);
  const ctx: BrowserContext = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: CHANNEL, headless: false,
    viewport: { width: 1280, height: 900 },
    recordHar: { path: HAR_FILE, mode: 'full' },
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  });

  // Следим за всеми окнами/попапами.
  ctx.on('page', (p) => { log(' новое окно/попап:', p.url()); captureWebSockets(p, 'live'); });
  const page0 = ctx.pages()[0] ?? (await ctx.newPage());
  captureWebSockets(page0, 'live');
  await page0.goto(PORTAL, { waitUntil: 'domcontentloaded' }).catch(() => {});

  log('>>> Войди в аккаунт. Игра откроется в новом окне — съёмка стартует АВТОМАТИЧЕСКИ.');
  log('>>> (или создай artifacts/.done-login для ручного старта)');

  // Ждём игровое окно (frameset в любом page) — до 15 минут.
  const deadline = Date.now() + 15 * 60 * 1000;
  let game: Page | null = null;
  while (Date.now() < deadline) {
    await page0.waitForTimeout(2000).catch(() => {});
    game = findGamePage(ctx);
    if (game) break;
    if (fs.existsSync(DONE_LOGIN)) { game = findGamePage(ctx) ?? page0; fs.rmSync(DONE_LOGIN); break; }
  }
  if (!game) { log('Не дождались игрового окна. Закрываю.'); await ctx.close().catch(() => {}); process.exit(3); }
  log('>>> ИГРОВОЕ ОКНО НАЙДЕНО:', game.url(), '— начинаю съёмку…');
  await game.waitForTimeout(4000).catch(() => {}); // frameset достраивается

  const records: ScreenRecord[] = [];
  let n = 0;
  const shoot = async (label: string, url?: string): Promise<void> => {
    const name = `${String(++n).padStart(2, '0')}_${slug(label)}`;
    log('→', name, url ?? '');
    await game!.waitForTimeout(1500).catch(() => {});
    const shot = await screenshot(game!, SCREENSHOT_DIR, name);
    const fr = await dumpDom(game!, DOM_DIR, name);
    records.push({ name, url: url ?? game!.url(), screenshot: shot, dom: name, frames: fr, capturedAt: new Date().toISOString() });
  };

  await shoot('00_game_main', game.url());

  const menu = findFrame(game, (f) => frameName(f) === 'menu') ?? findFrame(game, (f) => /menu\.pl/.test(f.url()));
  log('carnage frame:', carnageFrame(game)?.url() ?? 'нет');
  log('menu frame:', menu?.url() ?? 'нет');

  const visited = new Set<string>();
  const gotoCarnage = async (url: string): Promise<boolean> => {
    const f = carnageFrame(game!); if (!f) return false;
    try { await f.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 }); return true; }
    catch (e) { log('  goto fail:', String(e).slice(0, 90)); return false; }
  };
  async function clickTabs(base: string): Promise<void> {
    const f = carnageFrame(game!); if (!f) return;
    let txts: string[] = [];
    try { txts = await f.evaluate(() => Array.from(document.querySelectorAll('.ui-tabs-nav a, [role=tab]')).map((a) => (a.textContent || '').trim()).filter(Boolean)); } catch { /* */ }
    for (const t of txts.slice(0, 10)) {
      try { await f.locator(`.ui-tabs-nav a:has-text("${t}"), [role=tab]:has-text("${t}")`).first().click({ timeout: 4000 }); await shoot(`${base}_tab_${slug(t)}`); }
      catch { /* */ }
    }
  }
  const visit = async (url: string, label: string): Promise<void> => {
    if (visited.has(url)) return; visited.add(url);
    if (await gotoCarnage(url)) { await shoot(label, url); await clickTabs(label); }
  };

  const menuLinks = await linksOf(menu);
  log('menu links:', menuLinks.length);
  fs.writeFileSync(path.join(DOM_DIR, '_menu_links.json'), JSON.stringify(menuLinks, null, 2));
  for (const l of menuLinks) await visit(l.href, `menu_${slug(l.text || l.href)}`);

  const inner = await linksOf(carnageFrame(game));
  log('carnage inner links:', inner.length);
  for (const l of inner.slice(0, 40)) await visit(l.href, `inner_${slug(l.text || l.href)}`);

  for (const pl of KNOWN_PL) {
    const url = new URL(pl, 'http://lutecia.carnage.com.ru/').toString();
    if (!visited.has(url)) await visit(url, `pl_${pl}`);
  }

  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(records, null, 2));
  log(`Съёмка завершена: ${records.length} экранов -> ${MANIFEST_FILE}`);
  try { fs.writeFileSync(LAST_URL, game.url()); } catch { /* */ }
  await saveStorageState(ctx, STORAGE_STATE);
  await ctx.close().catch(() => {});
  log('Готово. Скриншоты:', SCREENSHOT_DIR, '| HAR:', HAR_FILE);
}

main().catch((e) => { console.error(e); process.exit(1); });
