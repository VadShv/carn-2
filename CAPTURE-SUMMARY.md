# Сводка записи Carnage (Фаза 1 + начало Фазы 2)

Дата: 2026-11-29. Аккаунт: id=1016161966, город Лютеция (city=1).

## Архитектура (из HAR + DOM)

- **Портал:** `https://www.carnage.com.ru/` (лендинг, логин).
- **Игра:** `http://lutecia.carnage.com.ru/` — Perl-CGI `.pl`, **frameset** (собирается в `/j/carnage.js`-е через `document.write`).
- **Кодировка:** windows-1251 (cp1251). jQuery 1.5.2 + jquery-ui (tabs).
- **Вход:** `enter.pl` открывает игру в **новом окне** (`window.open`) → `carnage.pl` строит frameset.
- **Frameset:** `menu`→`menu.pl`, **`carnage`**→`main.pl` (контент), `chat`→`ch.pl`, `info`→`top.pl`, `online`→`online.html`, `down`→`button.pl`, `panel`→`panel.pl`.
- **Real-time:** long-poll через `tick.pl` (не WebSocket).
- **Изображения:** `img.carnage.com.ru`.

## Записанные артефакты (`artifacts/`)

| Артефакт | Объём | Что |
|---|---|---|
| `screenshots/` | 420 PNG, 119M | full-page + viewport каждого экрана и состояния после действий |
| `dom/` | 1818 HTML, 17M | DOM каждого фрейма каждого состояния |
| `capture.har` | 201M | весь HTTP-трафик сессии (GET + POST) |
| `manifest.json` | 136 состояний | имя→url→скриншот→фреймы |
| `storageState.json` | 39 кук | сессия (id, session, city, …) |
| `openapi-lutecia.yaml` | 8K | OpenAPI 3.0: 23 пути, 26 операций (23 GET + 3 POST) |

## 136 состояний — экраны + упражнённые действия

Базовые экраны (GET) + клики по всем интерактивным элементам (POST/actions):
`main.pl`(16 клик.), `char.pl`(15), `map.pl`(31), `zayavka.pl`(9), `questbook.pl`(10), `bank.pl`(11), `stats.pl`(7), `settings.pl`(12), `npc.pl`(31), `locator.pl`(7) + settings-подстраницы: `anketa`(7), `security`(12), `options`(18), `obraz`(12), `mail`(51), `panel`(12), `pmenu`(41), `user_channels`(12) + `chat`(25) + `reg.pl` (мастер создания) + `tick.pl` (long-poll).

**Write-side (POST) захвачен:** `char.pl`, `chr.pl`, `enter.pl`, `/chb/` (чат, 17 POST). Формы в DOM дают структуру всех mutate-запросов (cmd/nd/kit для char, password/cmd/bank для bank, anketa.* для settings, cmd/nd/r для zayavka).

## OpenAPI (Фаза 2)

`mitmproxy2swagger` из `capture.har` → `openapi-lutecia.yaml`:
- 23 пути, 23 GET + 3 POST (`#char.pl`, `chr.pl`, `panel.pl`).
- Ответы — HTML (не JSON), поэтому спека даёт карту эндпоинтов + POST-параметры; полный контент экранов — в DOM-дампах.

## Что дальше (Фаза 2–3)

1. **Wiremock-стабы:** сгенерировать `packages/mock/mappings/` из `openapi-lutecia.yaml` + зафиксировать HTML-ответы из DOM-дампов как стабы.
2. **Клон UI (`packages/web`):** Next.js, экраны по скриншотам/DOM, против wiremock.
3. **Сервер (`packages/server`):** перенос механик из `~/carnage-game` (боёвка БК, локации, инвентарь), API приведён к снятому протоколу.
