import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  SITE, CHANNEL, HEADLESS, PROFILE_DIR, HAR_FILE, STORAGE_STATE, LAST_URL,
  SCREENSHOT_DIR, DOM_DIR, CATALOG_FILE, MANIFEST_FILE,
} from './config.js';
import {
  ensureDirs, log, slug, screenshot, dumpDom, collectTargets, captureWebSockets,
  saveStorageState, type ScreenRecord, type Target,
} from './lib.js';

const DISCOVER = process.argv.includes('--discover');
const SAME_ORIGIN = (u: string) => {
  try { return new URL(u).origin === new URL(SITE).origin; } catch { return false; }
};
const BAD = /logout|exit|quit|выход|выйти|logoff|signout/i;

async function main() {
  ensureDirs();
  if (!fs.existsSync(STORAGE_STATE)) {
    log('НЕТ storageState — сначала выполни `npm run login`.');
    process.exit(2);
  }

  log('Запуск браузера для съёмки (профиль:', PROFILE_DIR, ')');
  const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: CHANNEL,
    headless: HEADLESS,
    viewport: { width: 1280, height: 900 },
    recordHar: { path: HAR_FILE, mode: DISCOVER ? 'overwrite' : 'append' },
    storageState: STORAGE_STATE,
    args: ['--disable-blink-features=AutomationControlled'],
  });

  const page = ctx.pages()[0] ?? (await ctx.newPage());
  captureWebSockets(page, 'capture');

  const startUrl = fs.existsSync(LAST_URL) ? fs.readFileSync(LAST_URL, 'utf8').trim() : SITE;
  const records: ScreenRecord[] = [];

  const shoot = async (url: string, label: string, text?: string): Promise<void> => {
    const name = slug(label);
    log('→', name, url);
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    } catch (e) { log('  goto fail:', String(e).slice(0, 120)); }
    await page.waitForTimeout(1500).catch(() => {});
    const shot = await screenshot(page, SCREENSHOT_DIR, name);
    const frames = await dumpDom(page, DOM_DIR, name);
    records.push({ name, url: page.url(), screenshot: shot, dom: name, frames, capturedAt: new Date().toISOString() });
    if (text) log('   («', text, '»)');
  };

  // 1) Текущий/стартовый экран.
  await shoot(startUrl, '00_current');

  // 2) Явный каталог (если есть) — приоритет.
  let catalog: { name: string; url: string }[] = [];
  if (fs.existsSync(CATALOG_FILE)) {
    try { catalog = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8')); } catch { /* ignore */ }
  }

  if (!DISCOVER && catalog.length) {
    log('Каталог экранов:', catalog.length);
    for (let i = 0; i < catalog.length; i++) {
      const c = catalog[i];
      await shoot(c.url, `${String(i + 1).padStart(2, '0')}_${c.name}`);
    }
  } else {
    // 3) Discover — собрать ссылки со всех фреймов и обойти.
    log('Discover-режим: сбор навигации со страницы.');
    let targets: Target[] = await collectTargets(page);
    targets = targets.filter((t) => SAME_ORIGIN(t.url) && !BAD.test(t.url) && !BAD.test(t.text));
    log('Найдено целей:', targets.length);

    // Сохрани черновик каталога для кураторства.
    const draft = targets.map((t, i) => ({ name: `screen_${i + 1}`, url: t.url, text: t.text }));
    fs.writeFileSync(CATALOG_FILE + '.draft', JSON.stringify(draft, null, 2));
    log('Черновик каталога ->', CATALOG_FILE + '.draft');

    const seen = new Set<string>([startUrl]);
    let n = 0;
    for (const t of targets.slice(0, 60)) {
      if (seen.has(t.url)) continue;
      seen.add(t.url);
      n++;
      await shoot(t.url, `${String(n).padStart(2, '0')}_${slug(t.url)}`, t.text);
    }
  }

  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(records, null, 2));
  log('Манифест ->', MANIFEST_FILE, `(${records.length} экранов)`);

  await saveStorageState(ctx, STORAGE_STATE);
  await ctx.close().catch(() => {});
  log('Съёмка завершена. Скриншоты:', SCREENSHOT_DIR);
}

main().catch((e) => { console.error(e); process.exit(1); });
