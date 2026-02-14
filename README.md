# Telegram Shop: WebApp + Admin Bot + Backend + PostgreSQL

Готовый проект под ключ: витрина в Telegram WebApp, админ-бот на Telegraf, backend API на Fastify + Prisma, PostgreSQL и запуск через Docker Compose.

## Выбранный стек
- **Backend**: Node.js + TypeScript + Fastify
- **ORM**: Prisma
- **DB**: PostgreSQL
- **Admin Bot**: Telegraf (TypeScript)
- **WebApp Frontend**: React + Vite + TypeScript + Telegram WebApp initData
- **Оркестрация**: Docker Compose

## Структура
- `frontend/` — React WebApp storefront
- `backend/` — Fastify API, webhook оплаты, initData validation
- `bot/` — Telegraf admin bot (меню, статистика, UTM, базовая рассылка)
- `prisma/` — `schema.prisma`, миграция и seed
- `docker-compose.yml` — локальный запуск всего

## Быстрый старт
1. Скопируйте `.env.example` в `.env` и заполните значения:
   ```bash
   cp .env.example .env
   ```
2. Запуск:
   ```bash
   docker compose up --build
   ```
3. В отдельном терминале выполните seed:
   ```bash
   docker compose exec backend npm run -w backend prisma:seed
   ```
4. Откройте:
   - Frontend: `http://localhost:5173`
   - Backend health: `http://localhost:8080/health`

## initData безопасность
- Frontend отправляет **`Telegram.WebApp.initData`** на backend.
- Backend валидирует:
  1) HMAC подпись по Bot Token
  2) `auth_date` (TTL, по умолчанию 24 часа)
- `initDataUnsafe` не используется как доверенный источник.

## Платежи и доступ
- Checkout создает заказ и invoice payload.
- Webhook `/api/webhooks/telegram/payment` принимает `successful_payment`.
- Идемпотентность: повторная обработка уже оплаченного заказа не дублирует запись.
- После оплаты бот создает **private invite link** в канал(ы) тарифа:
  - `member_limit=1`
  - `expire_date` (по env)
  - `creates_join_request=true`
- Пользователь получает сообщение со ссылкой на доступ.

## Админ-бот
- Доступ ограничен `ADMIN_TELEGRAM_IDS`.
- Меню:
  - Тарифы (wizard + CRUD endpoints)
  - Рассылка (базовая реализация)
  - Статистика проекта
  - UTM-ссылка генератор
  - Промокоды

## Добавление бота в канал
1. Добавьте бота в нужные каналы.
2. Назначьте бота админом канала.
3. Дайте право создавать invite links / approve join requests.
4. Укажите `channel_id` в тарифе (через API или админку).

## Команды разработки (локально без docker)
```bash
npm install
npm run -w backend prisma:generate
npm run -w backend prisma:migrate
npm run -w backend prisma:seed
npm run dev
```

## Тесты
```bash
npm run -w backend test
```
Покрыто:
- unit: валидация Telegram initData
- unit: расчет промокода

## Важно
- Не коммитьте реальные токены в git.
- Для production добавьте TLS, reverse proxy, секрет-хранилище и retries/queue для массовых рассылок.
