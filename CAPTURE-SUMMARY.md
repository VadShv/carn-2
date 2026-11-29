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
| `screenshots/` | 86 PNG, 25M | full-page + viewport каждого экрана |
| `dom/` | 381 HTML, 3.5M | DOM каждого фрейма каждого экрана |
| `capture.har` | 38M | весь HTTP-трафик сессии |
| `manifest.json` | 42 экрана | имя→url→скриншот→фреймы |
| `storageState.json` | 39 кук | сессия (id, session, city, …) |
| `openapi-lutecia.yaml` | 8K | OpenAPI 3.0: 23 пути, 26 операций |

## 42 экрана (по `.pl`-эндпоинтам)

`main.pl` (центр. площадь), `char.pl` (перс+экипировка), `chr.pl`, `map.pl` (карта/локации), `top.pl`, `panel.pl`, `button.pl`, `npc.pl`, `faq.pl` (exp/exppets), `locator.pl`, `zayavka.pl` (заявки на бой), `questbook.pl` (квесты), `bank.pl`, `stats.pl`, `settings.pl` + 9 подстраниц (anketa/security/options/obraz/mail/attaches/panel/pmenu/user_channels), `tick.pl`, `common_ajax.pl`, `enter.pl`, `carnage.pl`, `ch.pl`, `location.pl`, `online_list`.

## OpenAPI (Фаза 2)

`mitmproxy2swagger` из `capture.har` → `openapi-lutecia.yaml`:
- 23 пути, 23 GET + 3 POST (`#char.pl`, `chr.pl`, `panel.pl`).
- Ответы — HTML (не JSON), поэтому спека даёт карту эндпоинтов + POST-параметры; полный контент экранов — в DOM-дампах.

## Что дальше (Фаза 2–3)

1. **Wiremock-стабы:** сгенерировать `packages/mock/mappings/` из `openapi-lutecia.yaml` + зафиксировать HTML-ответы из DOM-дампов как стабы.
2. **Клон UI (`packages/web`):** Next.js, экраны по скриншотам/DOM, против wiremock.
3. **Сервер (`packages/server`):** перенос механик из `~/carnage-game` (боёвка БК, локации, инвентарь), API приведён к снятому протоколу.
