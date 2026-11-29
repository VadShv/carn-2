# ПЛАН: Клон MMORPG Carnage (carnage.com.ru)

Стратегия: **запись → реверс API → сборка клона**. Сначала снимаем реальную игру
(экраны + трафик + WS), потом восстанавливаем API, потом собираем клон по образцу.

---

## 0. Окружение (готово)

| Что | Статус |
|---|---|
| X11 дисплей `:0` | ✅ браузер откроется в GUI |
| `google-chrome` + `chromium` | ✅ |
| Браузеры Playwright (`~/.cache/ms-playwright`) | ✅ |
| Node v24, npm, git, `gh` (VadShv) | ✅ |
| `carn-2` на GitHub | ✅ пустой, склонирован в `~/carn-2` |
| Референс механик `~/carnage-game` (Next.js+Colyseus+Postgres, боевка БК) | ✅ |
| Tooling-форки (playwright, mitmproxy2swagger, wiremock, rea, craft-anything, devtools-frontend, httptoolkit) | ✅ склонированы в `~/*-astra` |
| docker / pnpm | ❌ нет → npm + wiremock standalone JAR |

---

## 1. Tooling — какой репо для чего

| Репо (форк) | Назначение в проекте | Фаза |
|---|---|---|
| `playwright-astra` | Драйв браузера: запись экранов, HAR, WS, codegen | 1 |
| `httptoolkit-astra` | Альтернатива/дополнение mitmproxy — перехват HTTPS | 1–2 |
| `mitmproxy2swagger-astra` | HAR → OpenAPI 3.0 (реверс REST API) | 2 |
| `wiremock-astra` | Стабы API для офлайн-разработки клона | 2–3 |
| `rea-astra` | Reverse Engineer Anything — глубокий RE клиентского JS/бинарников | 3 (опц.) |
| `devtools-frontend-astra` | Инспекция игры в рантайме (frames, WS, storage) | 1–3 (опц.) |
| `craft-anything-astra` | Генерация лора/текстов/контента клона | 3 (опц.) |

---

## 2. Фазы

### Фаза 1 — Запись экранов (рекордер готов, нужен твой логин)

Пакет `packages/recorder` (Playwright). Два шага:

**Шаг A — логин** (`npm run login`)
- Открывает chrome с сохраняемым профилем (`artifacts/profile/`) и записью HAR.
- Ты входишь в аккаунт и доходишь до основного игрового экрана.
- Говоришь мне «готово» → я создаю сигнал `artifacts/.done-login` → скрипт сохраняет
  `storageState.json`, `last-url.txt`, `capture.har` и закрывает браузер.

**Шаг B — съёмка экранов** (`npm run capture` / `npm run discover`)
- Переиспользует профиль + storageState (уже залогинено).
- `discover` — собирает всю навигацию со страницы (все фреймы), обходит до 60 целей,
  каждый экран: full-page + viewport скриншот, DOM каждого фрейма, WS-фреймы.
  пишет черновик каталога `artifacts/screen-catalog.json.draft`.
- `capture` — ходит по кураторскому `artifacts/screen-catalog.json` (если есть).
- Результат: `artifacts/screenshots/`, `artifacts/dom/`, `artifacts/ws/`,
  `artifacts/manifest.json`.

**Каталог экранов Carnage (БК-стиль), которые надо снять:**
1. Логин / регистрация
2. Выбор/создание персонажа
3. Центральная площадь (главный хаб)
4. Персонаж — статы, инвентарь, экипировка
5. Бой — выбор зоны удара/блоков, лог боя, приёмы
6. Локации / карта / переходы
7. Чат (общий, приват, клан)
8. Магазин / рынок / комиссионка
9. Ремесло / крафт / ресурсы
10. Квесты / задания
11. Профиль игрока, достижения
12. Настройки, топ, онлайн
13. (опц.) Клан, переписка, банк, аукцион

> Точный набор URL-ов определится после `discover` — каталог кураторствуется
> в `artifacts/screen-catalog.json`.

### Фаза 2 — Реверс API
- `mitmproxy2swagger` из `artifacts/capture.har` → `artifacts/openapi.yaml`
  (`npm run api:spec`).
- WS-фреймы из `artifacts/ws/` → ручной анализ протокола (чат/бой real-time).
- `wiremock` standalone JAR: маппинги `packages/mock/mappings/` генерируются из
  OpenAPI; `npm run mock:start` поднимает стабы на :8080.

### Фаза 3 — Сборка клона
- `packages/web` — UI (Next.js) по скриншотам/DOM из Фазы 1, против wiremock-стабов.
- `packages/server` — игровая логика. Референс: `~/carnage-game`
  (Colyseus `WorldRoom`/`BattleRoom`, боевка БК: зоны удара/блоки/крит/уворот,
  Postgres-схема). Переносим механики, приводим API к снятому протоколу.
- Постепенно заменяем стабы на реальный сервер.

---

## 3. Что готово прямо сейчас

- Монорепо `~/carn-2` (npm workspaces: recorder / web / server / mock).
- `packages/recorder`: `record-login.ts`, `capture.ts` (discover + catalog),
  `lib.ts` (WS/DOM/screenshot-хелперы), `config.ts`.
- Smoke-тест пройден: chrome через Playwright открывает carnage.com.ru, форма входа найдена.
- `tools/` — инструкции для mitmproxy2swagger и wiremock.

## 4. Следующий шаг (за тобой)

1. Я запускаю `npm run login` (откроется окно браузера).
2. Ты логинишься в аккаунт Carnage и доходишь до игрового экрана.
3. Пишешь мне **«готово»**.
4. Я завершаю шаг A и запускаю съёмку всех экранов (Фаза 1, Шаг B).
