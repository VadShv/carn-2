import fs from 'node:fs';
import { chromium } from 'playwright';
import {
  SITE, CHANNEL, PROFILE_DIR, HAR_FILE, STORAGE_STATE, LAST_URL, DONE_LOGIN,
} from './config.js';
import { ensureDirs, log, saveStorageState, watchDone, captureWebSockets } from './lib.js';

/**
 * Шаг A — интерактивный логин.
 * Открывает браузер с сохраняемым профилем и записью HAR.
 * Ты логинишься и доходишь до игрового экрана.
 * Завершение: появление файла artifacts/.done-login (трогаю я по твоей команде)
 *           ИЛИ закрытие окна браузера.
 */
async function main() {
  ensureDirs();
  if (fs.existsSync(DONE_LOGIN)) fs.rmSync(DONE_LOGIN);

  log('Запуск браузера (persistent profile):', PROFILE_DIR);
  const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: CHANNEL,
    headless: false,
    viewport: { width: 1280, height: 900 },
    recordHar: { path: HAR_FILE, mode: 'overwrite' },
    args: ['--disable-blink-features=AutomationControlled'],
  });

  const page = ctx.pages()[0] ?? (await ctx.newPage());
  captureWebSockets(page, 'login');
  await page.goto(SITE, { waitUntil: 'domcontentloaded' }).catch(() => {});

  log('Сайт открыт:', SITE);
  log('>>> Войди в аккаунт и дойди до основного игрового экрана.');
  log('>>> Затем скажи «готово» — я создам файл-сигнал и скрипт сохранит сессию.');
  log('>>> (Либо просто закрой окно браузера.)');

  // Периодически страхуем storageState, пока контекст жив.
  const saver = setInterval(() => { void saveStorageState(ctx, STORAGE_STATE); }, 15000);

  // Завершение по сигналу ИЛИ по закрытию браузера.
  let finished = false;
  const finish = async (reason: string) => {
    if (finished) return;
    finished = true;
    clearInterval(saver);
    log('Завершение логина:', reason);
    try {
      const url = page.url();
      fs.writeFileSync(LAST_URL, url);
      log('last url ->', url);
    } catch { /* noop */ }
    await saveStorageState(ctx, STORAGE_STATE);
    await ctx.close().catch(() => {}); // флашит HAR
    log('Готово. Сессия и HAR сохранены в artifacts/.');
  };

  ctx.on('close', () => { void finish('browser closed'); });
  void watchDone(DONE_LOGIN).then(() => finish('sentinel .done-login'));

  await new Promise(() => {}); // живём до finish
}

main().catch((e) => { console.error(e); process.exit(1); });
