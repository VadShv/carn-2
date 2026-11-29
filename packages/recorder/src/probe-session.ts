import { chromium } from 'playwright';
import { CHANNEL, PROFILE_DIR, STORAGE_STATE } from './config.js';
import { ensureDirs, log } from './lib.js';

async function main() {
  ensureDirs();
  const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: CHANNEL, headless: true, storageState: STORAGE_STATE,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  for (const url of ['http://lutecia.carnage.com.ru/carnage.pl', 'http://lutecia.carnage.com.ru/main.pl']) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(4000).catch(() => {});
    const frames = page.frames();
    const gameFrames = frames.filter((f) => { try { return /main\.pl|menu\.pl|ch\.pl/.test(f.url()); } catch { return false; } });
    // sniff main content for game markers
    let markers: string[] = [];
    for (const f of frames) {
      try {
        const t = await f.content();
        if (/[Сила|Уровень|Персонаж|инвентар]/.test(t)) {
          markers = ['Сила','Уровень','Персонаж','инвентар'].filter((k) => t.includes(k));
          break;
        }
      } catch { /* */ }
    }
    log(`${url}`);
    log(`  frames=${frames.length} gameFrames=${gameFrames.length} markers=${markers}`);
    log(`  topUrl=${page.url()}`);
  }
  await ctx.close().catch(() => {});
}
main().catch((e) => { console.error(e); process.exit(1); });
