# Легаси-платформа онлайн-курсов

Full-stack приложение (Express + React + Postgres): студенты покупают курсы,
проходят уроки, получают сертификаты; компании покупают групповые заказы;
отдельно обрабатываются запросы на возврат денег. Проекту три года, тестов
почти нет.

## Быстрый старт

```bash
npm install                # Node.js >= 18
docker compose up -d       # dev-Postgres (порт 5442)
npm run db:migrate
npm run seed
npm run dev                # сервер :4000 + клиент :5173
```

`npm test` — юнит- и интеграционные тесты (свежий Postgres через
testcontainers, Docker обязателен). Аварийный режим без Docker:
`DB_MODE=sqlite npm test` / `DB_MODE=sqlite npm run dev`.

## Полезные команды

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-режим: сервер + клиент, поднимет БД и сид при необходимости |
| `npm test` | юнит- и интеграционные тесты |
| `npm run test:coverage` | тесты с покрытием |
| `npm run test:mutation` | mutation testing (Stryker, пакет server) |
| `npm run test:e2e` | Playwright E2E (`npx playwright install chromium` перед первым запуском) |
| `npm run ci:gate` | CI-гейт: coverage-тренд, mutation score, карантин тестов |
| `npm run seed` | пересидировать демо-данные (даты вычисляются от «сейчас») |

## Демо-пользователи (пароль у всех: `password`)

| Логин | Роль |
|---|---|
| `admin@school.test` | админ: очередь возвратов, аналитика |
| `author@school.test` | автор курсов |
| `classic@school.test` | давний студент |
| `near-complete@school.test` | студент, 9/10 уроков |
| `refund-window@school.test` | студент внутри окна возврата |
| `refund-grace@school.test` | студент с истёкшим окном возврата |
| `cert-loophole@school.test` | студент с выданным сертификатом |
| `acme-01…20@school.test` | участники группового заказа `group-acme-corp` |

## Документация

- `docs/incidents.md` — журнал инцидентов команды
- `docs/change-frequency.md` — частота изменений модулей за последний год
