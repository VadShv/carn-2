# carn-2 — клон MMORPG Carnage

Клон [carnage.com.ru](https://www.carnage.com.ru/) по стратегии **«запись → реверс API → сборка»**.

Полный план — в [`PLAN.md`](./PLAN.md). Кратко:

1. **Запись** (`packages/recorder`) — Playwright открывает сайт, ты логинишься, скрипт снимает каждый экран (скриншот + DOM + HAR + WebSocket-фреймы).
2. **Реверс API** — `mitmproxy2swagger` превращает HAR в OpenAPI; `wiremock` генерит стабы.
3. **Сборка клона** — `packages/web` (UI по скриншотам), `packages/server` (игровая логика; референс — `~/carnage-game`), `packages/mock` (wiremock-стабы для офлайн-разработки).

## Быстрый старт (запись экранов)

```bash
cd ~/carn-2
npm install                 # поставит playwright + tsx в packages/recorder

# Шаг A — логин (откроется браузер, ты входишь в аккаунт):
npm run login
# … логинишься в окне браузера, доходишь до игрового экрана …
# … затем говоришь мне «готово» — я завершаю шаг и сохраню сессию …

# Шаг B — съёмка всех экранов (запускаю я):
npm run capture
```

Артефакты записи лежат в `artifacts/` (`screenshots/`, `dom/`, `capture.har`, `ws/`, `storageState.json`).

## Структура

```
packages/
  recorder/   Playwright-рекордер: login, capture, discover, codegen
  web/        Клон UI (Next.js) — собирается по скриншотам
  server/     Игровой сервер (позже; референс ~/carnage-game)
  mock/       Wiremock-стабы API (позже)
artifacts/    Сырые записи (в .gitignore)
tools/        mitmproxy2swagger, wiremock standalone
```
