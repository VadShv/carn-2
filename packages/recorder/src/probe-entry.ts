import fs from 'node:fs';
import { chromium } from 'playwright';
import { SITE, CHANNEL, PROFILE_DIR, STORAGE_STATE } from './config.js';
import { ensureDirs, log } from './lib.js';

const CANDIDATES = [
  'http://lutecia.carnage.com.ru/enter.pl',
  'http://lutecia.carnage.com.ru/carnage.pl',
  'http://lutecia.carnage.com.ru/main.pl',
  'http://lutecia.carnage.com.ru/main.pl?fromenter=1',
  'http://lutecia.carnage.com.ru/menu.pl',
  'http://lutecia.carnage.com.ru/',
  'https://www.carnage.com.ru/enter.pl',
];

async function main() {
  ensureDirs();
  const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: CHANNEL, headless: true,
    storageState: STORAGE_STATE,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  for (const url of CANDIDATES) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    } catch (e) { log(url, '-> goto err', String(e).slice(0, 80)); continue; }
    await page.waitForTimeout(4000).catch(() => {});
    const title = await page.title().catch(() => '?');
    const frames = page.frames();
    const names = frames.map((f) => { try { return f.name(); } catch { return ''; } });
    const urls = frames.map((f) => { try { return f.url(); } catch { return ''; } });
    const hasCarnage = names.includes('carnage') || urls.some((u) => /main\.pl/.test(u));
    const hasMenu = names.includes('menu') || urls.some((u) => /menu\.pl/.test(u));
    log(`\n${url}`);
    log(`  title: ${title}`);
    log(`  frames: ${frames.length}  names=[${names.join(',')}]`);
    log(`  hasCarnage=${hasCarnage} hasMenu=${hasMenu}`);
    for (const u of urls) if (u && !u.startsWith('data:')) log(`    f: ${u.slice(0, 110)}`);
  }
  await ctx.close().catch(() => {});
}
main().catch((e) => { console.error(e); process.exit(1); });
