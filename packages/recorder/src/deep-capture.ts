import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Frame, type Page, type BrowserContext } from 'playwright';
import { CHANNEL, PROFILE_DIR, HAR_FILE, STORAGE_STATE, LAST_URL, SCREENSHOT_DIR, DOM_DIR, MANIFEST_FILE, DONE_LOGIN } from './config.js';
import { ensureDirs, log, slug, screenshot, dumpDom, captureWebSockets, saveStorageState, type ScreenRecord } from './lib.js';

const PORTAL = 'https://www.carnage.com.ru/';
const GAME = 'http://lutecia.carnage.com.ru/';
const EXIT = /logout|logoff|signoff|выход|выйти|вылогин/i;
const DESTROY = /удалить\s*персонаж|delete\s*char|расстаться\s*с\s*жизн/i;

function fname(f: Frame): string { try { return f.name(); } catch { return ''; } }
function findFrame(p: Page, pred: (f: Frame) => boolean): Frame | null { for (const f of p.frames()) { try { if (pred(f)) return f; } catch { /* */ } } return null; }
function carnageF(p: Page): Frame | null { return findFrame(p, (f) => fname(f) === 'carnage') ?? findFrame(p, (f) => /main\.pl|battle\.pl|char\.pl|zayavka/.test(f.url())); }
function isGame(p: Page): boolean { return p.frames().some((f) => { try { return /menu\.pl|main\.pl|ch\.pl/.test(f.url()); } catch { return false; } }); }
function findGame(ctx: BrowserContext): Page | null { for (const p of ctx.pages()) { try { if (isGame(p)) return p; } catch { /* */ } } return null; }

async function main() {
  ensureDirs();
  if (fs.existsSync(DONE_LOGIN)) fs.rmSync(DONE_LOGIN);
  log('DEEP capture v2 — живая сессия. Профиль:', PROFILE_DIR);
  const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: CHANNEL, headless: false, viewport: { width: 1280, height: 900 },
    recordHar: { path: HAR_FILE, mode: 'full' },
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  });
  ctx.on('page', (p) => { log(' новое окно:', p.url()); captureWebSockets(p, 'deep'); });
  const page0 = ctx.pages()[0] ?? (await ctx.newPage());
  captureWebSockets(page0, 'deep');
  await page0.goto(PORTAL, { waitUntil: 'domcontentloaded' }).catch(() => {});
  log('>>> Войди в аккаунт. Игра откроется в новом окне — глубокая съёмка стартует АВТОМАТИЧЕСКИ.');

  const deadline = Date.now() + 15 * 60 * 1000;
  let game: Page | null = null;
  while (Date.now() < deadline) {
    await page0.waitForTimeout(2000).catch(() => {});
    game = findGame(ctx); if (game) break;
    if (fs.existsSync(DONE_LOGIN)) { game = findGame(ctx) ?? page0; fs.rmSync(DONE_LOGIN); break; }
  }
  if (!game) { log('Не дождались игрового окна.'); await ctx.close().catch(() => {}); process.exit(3); }
  log('>>> В ИГРЕ:', game.url());
  await game.waitForTimeout(4000).catch(() => {});

  const records: ScreenRecord[] = [];
  let n = 0;
  const shoot = async (label: string, url?: string): Promise<void> => {
    const name = `${String(++n).padStart(2, '0')}_${slug(label)}`.slice(0, 140);
    log('→', name);
    await game!.waitForTimeout(1000).catch(() => {});
    const shot = await screenshot(game!, SCREENSHOT_DIR, name);
    const fr = await dumpDom(game!, DOM_DIR, name);
    records.push({ name, url: url ?? game!.url(), screenshot: shot, dom: name, frames: fr, capturedAt: new Date().toISOString() });
  };
  // Свежий goto в carnage-фрейм с ожиданием стабили. Если frameset сломан — перезагрузить carnage.pl.
  const ensureFrameset = async (): Promise<boolean> => {
    if (carnageF(game!)) return true;
    log('  frameset сломан — перезагрузка carnage.pl');
    try { await game!.goto(GAME + 'carnage.pl', { waitUntil: 'domcontentloaded', timeout: 25000 }); await game!.waitForTimeout(4000).catch(() => {}); } catch { /* */ }
    return !!carnageF(game!);
  };
  const gotoC = async (url: string): Promise<Frame | null> => {
    for (let attempt = 0; attempt < 4; attempt++) {
      if (!(await ensureFrameset())) { await game!.waitForTimeout(1000).catch(() => {}); continue; }
      const f = carnageF(game!); if (!f) { await game!.waitForTimeout(800).catch(() => {}); continue; }
      try {
        await f.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await game!.waitForTimeout(1200).catch(() => {});
        return f;
      } catch (e) { log('  goto retry:', String(e).slice(0, 60)); await game!.waitForTimeout(1000).catch(() => {}); }
    }
    return null;
  };
  const visit = async (url: string, label: string): Promise<Frame | null> => {
    const f = await gotoC(url); if (f) await shoot(label, url); return f;
  };

  // Locator-based exercise (устойчив к рефрешу фрейма). После каждого клика — возврат на базу.
  const SEL = 'a[href],button,input[type=submit],input[type=button],input[type=image],[onclick],[onmousedown],img[onclick],img[oncontextmenu],.button,a.button,.ui-tabs-nav a,[role=tab],area[href]';
  const exercise = async (base: string, baseUrl: string, max = 16): Promise<void> => {
    const f = carnageF(game!); if (!f) return;
    let count = 0; try { count = await f.locator(SEL).count(); } catch { count = 0; }
    log(`  exercise [${base}]: ${count} кликабельных`);
    for (let i = 0; i < Math.min(count, max); i++) {
      const cf = carnageF(game!); if (!cf) break;
      let txt = '';
      try { txt = ((await cf.locator(SEL).nth(i).textContent().catch(() => '')) || '').trim().slice(0, 36); } catch { /* */ }
      if (!txt || EXIT.test(txt) || DESTROY.test(txt)) continue;
      try {
        await cf.locator(SEL).nth(i).click({ timeout: 3000 });
        await shoot(`${base}_act_${slug(txt)}`);
      } catch { /* */ }
      // вернуться на базу для следующего клика
      await gotoC(baseUrl).catch(() => {});
    }
  };

  // === 0) БОЙ: если carnage-фрейм в battle.pl — добить до конца ===
  log('=== МИССИЯ 0: БОЙ (добить) ===');
  for (let turn = 0; turn < 35; turn++) {
    const f = carnageF(game!);
    if (!f || !/battle\.pl/.test(f.url())) { log('  бой завершён (нет battle.pl).'); break; }
    await shoot(`BATTLE_turn_${turn}`);
    // выбрать зоны (best-effort): кликнуть по title/тексту зон
    for (const z of ['корпус', 'голова', 'пояс', 'ноги', 'Корпус', 'Голова']) {
      try { await f.locator(`[title*="${z}"], img[alt*="${z}"], :has-text("${z}")`).first().click({ timeout: 1500 }); } catch { /* */ }
    }
    // кнопка «Вперед!» / submit bform
    try { await f.locator('#fight').click({ timeout: 3000 }); }
    catch { try { await f.evaluate(() => { (document as any).forms['bform']?.submit(); }); } catch { /* */ } }
    await game!.waitForTimeout(2500).catch(() => {});
  }
  await shoot('BATTLE_after');

  // === 1) Базовые экраны + действия ===
  const SCREENS: [string, string][] = [
    ['main', 'main.pl'], ['char', 'char.pl'], ['chr', 'chr.pl'], ['map', 'map.pl?action=map'],
    ['top', 'top.pl'], ['zayavka', 'zayavka.pl'], ['questbook', 'questbook.pl'],
    ['bank', 'bank.pl'], ['stats', 'stats.pl'], ['settings', 'settings.pl'],
    ['npc', 'npc.pl'], ['faq_exp', 'faq.pl?cmd=exp.show'], ['locator', 'locator.pl'],
  ];
  for (const [label, pl] of SCREENS) {
    const url = new URL(pl, GAME).toString();
    const f = await visit(url, `s_${label}`);
    await exercise(`s_${label}`, url);
  }

  // === 2) Settings подстраницы + сохранение (POST) ===
  for (const cmd of ['anketa.show','security.show','options.show','obraz.show','mail.show','panel.show','pmenu.show','user_channels.show']) {
    const setUrl = new URL(`settings.pl?cmd=${cmd}`, GAME).toString();
    const f = await visit(`settings.pl?cmd=${cmd}`, `set_${cmd}`);
    await exercise(`set_${cmd}`, setUrl, 12);
  }

  // === 3) Чат: отправить ===
  log('=== МИССИЯ: ЧАТ ===');
  const chatF = findFrame(game!, (fr) => /ch\.pl/.test(fr.url()));
  if (chatF) {
    await shoot('chat_frame');
    try {
      const inp = chatF.locator('input[type=text],textarea').first();
      if (await inp.count()) { await inp.fill('test from clone recorder'); await inp.press('Enter'); await shoot('chat_sent'); }
    } catch { /* */ }
    let cCount = 0; try { cCount = await chatF.locator(SEL).count(); } catch { /* */ }
    log(`  exercise [chat]: ${cCount} кликабельных`);
    for (let i = 0; i < Math.min(cCount, 12); i++) {
      try { const t = ((await chatF.locator(SEL).nth(i).textContent().catch(() => '')) || '').trim().slice(0, 30); if (!t || EXIT.test(t)) continue; await chatF.locator(SEL).nth(i).click({ timeout: 3000 }); await shoot(`chat_act_${slug(t)}`); } catch { /* */ }
    }
  }

  // === 4) Локации: переходы ===
  log('=== МИССИЯ: ЛОКАЦИИ ===');
  const f = await visit('map.pl?action=map', 'loc_map');
  if (f) {
    const locs = await clickables(f);
    for (const l of locs.slice(0, 15)) {
      if (EXIT.test(l.txt)) continue;
      try { await f.locator(l.sel).first().click({ timeout: 3000 }); await shoot(`loc_${slug(l.txt)}`); } catch { /* */ }
    }
  }

  // === 5) reg.pl — создание перса (новая вкладка) ===
  log('=== МИССИЯ: REG ===');
  try {
    const regPage = await ctx.newPage();
    await regPage.goto('http://lutecia.carnage.com.ru/reg.pl', { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
    await regPage.waitForTimeout(2000).catch(() => {});
    const rname = `${String(++n).padStart(2, '0')}_reg_wizard`;
    await screenshot(regPage, SCREENSHOT_DIR, rname);
    fs.writeFileSync(path.join(DOM_DIR, `${rname}__f0.html`), await regPage.content().catch(() => ''));
    records.push({ name: rname, url: regPage.url(), screenshot: rname, dom: rname, frames: [{ index: 0, url: regPage.url(), name: rname }], capturedAt: new Date().toISOString() });
    for (const step of ['Я Мужчина','далее','Далее','next','продолжить','Продолжить','создать','Создать']) {
      try { await regPage.locator(`:has-text("${step}")`).first().click({ timeout: 3000 }); await regPage.waitForTimeout(1500); const sn = `${String(++n).padStart(2, '0')}_reg_step_${slug(step)}`; await screenshot(regPage, SCREENSHOT_DIR, sn); fs.writeFileSync(path.join(DOM_DIR, `${sn}__f0.html`), await regPage.content().catch(() => '')); } catch { /* */ }
    }
    await regPage.close().catch(() => {});
  } catch (e) { log('reg fail:', String(e).slice(0, 80)); }

  // === 6) tick.pl idle ===
  log('=== МИССИЯ: tick.pl ===');
  await shoot('tick_before');
  await game.waitForTimeout(15000).catch(() => {});
  await shoot('tick_after');

  // === 7) Контекстные меню инвентаря ===
  log('=== МИССИЯ: ctx меню ===');
  const cf = await visit('char.pl', 'ctx_char');
  if (cf) {
    for (let i = 0; i < 8; i++) {
      try { await cf.locator('img[oncontextmenu],img[onclick],.item img,td img').nth(i).click({ button: 'right', timeout: 2500 }); await shoot(`ctx_menu_${i}`); } catch { /* */ }
    }
  }

  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(records, null, 2));
  log(`DEEP v2 завершён: ${records.length} состояний -> ${MANIFEST_FILE}`);
  try { fs.writeFileSync(LAST_URL, game.url()); } catch { /* */ }
  await saveStorageState(ctx, STORAGE_STATE);
  await ctx.close().catch(() => {});
  log('Готово. HAR:', HAR_FILE);
}
main().catch((e) => { console.error(e); process.exit(1); });
