# Telegram Shop: WebApp + Admin Bot + Backend + PostgreSQL

Готовый проект под ключ: витрина в Telegram WebApp, админ-бот на Telegraf, backend API на Fastify + Prisma, PostgreSQL и запуск через Docker Compose.

## Выбранный стек
- **Backend**: Node.js + TypeScript + Fastify
- **ORM**: Prisma
- **DB**: PostgreSQL
- **Admin Bot**: Telegraf (TypeScript)
- **WebApp Frontend**: React + Vite + TypeScript + Telegram WebApp
- **Оркестрация**: Docker Compose

## Структура
- `frontend/` — React WebApp storefront
- `backend/` — Fastify API, webhook оплаты, initData validation
- `bot/` — Telegraf admin bot (меню, статистика, UTM, базовая рассылка)
- `prisma/` — `schema.prisma`, миграция и seed
- `docker-compose.yml` — локальный запуск всего

---

## 1) Что нужно перед стартом
1. Установить:
   - Docker + Docker Compose
   - Telegram аккаунт
2. Создать бота через **@BotFather**:
   - `/newbot` → получить `BOT_TOKEN`
   - включить WebApp кнопку (в коде уже есть `web_app` кнопка)
3. (Опционально для реальных платежей) подключить Telegram Payment Provider токен.

---

## 2) Настройка окружения
Скопируйте пример переменных:

```bash
cp .env.example .env
```

Минимально заполните в `.env`:
- `BOT_TOKEN=...`
- `TELEGRAM_BOT_USERNAME=...` (без `@`)
- `ADMIN_TELEGRAM_IDS=123456789` (через запятую, если несколько)
- `DATABASE_URL=postgresql://postgres:postgres@postgres:5432/telegram_shop` (для docker)
- `WEBAPP_URL=http://localhost:5173`
- `VITE_API_URL=http://localhost:8080/api`

> Важно: не храните реальные секреты в git.

---

## 3) Запуск через Docker (рекомендуется)
### Шаг 1. Поднять контейнеры
```bash
docker compose up --build
```

### Шаг 2. Прогнать seed
Во втором терминале:
```bash
docker compose exec backend npm run -w backend prisma:seed
```

### Шаг 3. Проверить, что все поднялось
- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:8080/health`

Проверка health:
```bash
curl http://localhost:8080/health
```
Ожидается:
```json
{"ok":true}
```

---

## 4) Запуск локально без Docker
```bash
npm install
npm run -w backend prisma:generate
npm run -w backend prisma:migrate
npm run -w backend prisma:seed
npm run dev
```

Сервисы:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8080`
- Bot: long polling из `bot/src/index.ts`

---

## 5) Как проверить проект вручную (чеклист)
### A. Авторизация WebApp
1. Запустите бота.
2. Нажмите `/start`.
3. Нажмите кнопку **«Открыть витрину»**.
4. Backend получает `initData` и валидирует подпись + TTL.

### B. Каталог и карточки
1. На главной есть категории:
   - SILVER
   - GOLD
   - PLATINUM
   - ALL_IN
   - PRIVATE
2. Откройте тариф:
   - галерея
   - описание
   - цена
   - кнопка купить

### C. Checkout / оплата
1. Нажмите «Купить».
2. Backend создаёт `Order` и invoice payload.
3. При `successful_payment` webhook `/api/webhooks/telegram/payment`:
   - помечает заказ `PAID`
   - пишет `Payment`
   - создаёт `PromoRedemption` (если есть промокод)
   - выдаёт `AccessGrant` через invite link

---

## 6) Как подключить каналы для выдачи доступа
1. Добавьте бота в нужный канал.
2. Сделайте бота **админом канала**.
3. Обязательно дайте права:
   - создавать invite links
   - approve join requests (если используете join-request режим)
4. В тарифе укажите `channelIds` (массив id каналов, например `-100...`).

После оплаты бот создаст одноразовую invite link (лимит 1, expiry по env) и отправит пользователю.

---

## 7) Настройка webhook для Telegram платежей
Сейчас бот работает в polling-режиме, а backend имеет endpoint webhook:
- `POST /api/webhooks/telegram/payment`

Для production рекомендуется:
1. Поднять backend на публичном HTTPS домене.
2. Прокинуть Telegram update webhook на этот endpoint (через gateway/dispatcher).
3. Убедиться, что повторные апдейты не ломают логику (идемпотентность реализована).

---

## 8) initData безопасность
- Frontend отправляет только **`Telegram.WebApp.initData`**.
- Backend делает:
  1) HMAC валидацию подписи (через Bot Token)
  2) проверку срока `auth_date` (TTL, по умолчанию 24 часа)
- `initDataUnsafe` не используется как доверенный источник.

---

## 9) Админ-бот (что уже есть)
Доступ только для `ADMIN_TELEGRAM_IDS`.

Команда:
```text
/admin
```

Пункты:
- ➕ Добавить тариф (wizard-заготовка)
- 📊 Статистика проекта
- 📣 Рассылка (базовая)
- 🎯 UTM ссылки
- 🏷 Промокоды

---

## 10) Тесты
```bash
npm run -w backend test
```
Покрыто:
- unit: валидация Telegram initData
- unit: расчет промокода

---

## 11) Полезные команды
Пересоздать БД (docker):
```bash
docker compose down -v
docker compose up --build
```

Заново seed:
```bash
docker compose exec backend npm run -w backend prisma:seed
```

Остановить сервисы:
```bash
docker compose down
```

---

## 12) Ограничения текущей реализации
- Реализована рабочая базовая архитектура и скелет бизнес-процессов.
- Для production стоит добавить:
  - очередь на рассылки
  - более полные wizard-сцены в боте
  - централизованный dispatcher Telegram updates
  - observability (метрики/трейсы)
  - e2e тесты
