# Telegram Shop: WebApp + Admin Bot + Backend + PostgreSQL

Этот репозиторий — **готовый шаблон магазина в Telegram**:
- WebApp-витрина (React)
- Backend API (Fastify + Prisma)
- Admin bot (Telegraf)
- PostgreSQL
- запуск одной командой через Docker Compose

Ниже инструкция **для новичка (чайника)** — просто делайте шаги по порядку.

---

## 0) Что вы получите после запуска
После всех шагов у вас будет:
1. База данных PostgreSQL
2. Backend на `http://localhost:8080`
3. Frontend на `http://localhost:5173`
4. Telegram-бот, который отвечает на `/start` и `/admin`
5. Демо-данные (категории, тарифы, промокод)

---

## 1) Что установить на компьютер

### Обязательно
1. **Docker Desktop** (Windows/Mac) или Docker Engine + Compose (Linux)
2. **Telegram** на телефоне/ПК
3. Аккаунт Telegram

### Проверка, что Docker установлен
Откройте терминал и выполните:
```bash
docker --version
docker compose version
```
Если видите версии — всё ок.

---

## 2) Подготовка Telegram-бота (через BotFather)

1. Откройте в Telegram: **@BotFather**
2. Введите команду:
   ```
   /newbot
   ```
3. Придумайте имя и username бота (`something_bot`)
4. Сохраните токен вида:
   ```
   123456789:AA....
   ```
   Это и есть `BOT_TOKEN`.
5. (Опционально) для реальных платежей получите payment provider token.

---

## 3) Скачать проект и подготовить `.env`

1. Перейдите в папку проекта
2. Скопируйте шаблон переменных:
```bash
cp .env.example .env
```

3. Откройте `.env` и заполните минимум:
```env
BOT_TOKEN=ВАШ_ТОКЕН_ОТ_BOTFATHER
TELEGRAM_BOT_USERNAME=your_bot_username_без_собачки
ADMIN_TELEGRAM_IDS=123456789
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/telegram_shop
WEBAPP_URL=http://localhost:5173
VITE_API_URL=http://localhost:8080/api
```

### Как узнать `ADMIN_TELEGRAM_IDS`
- Напишите любому боту, который показывает ваш Telegram ID
- Либо добавьте временный `console.log(ctx.from?.id)` в код бота
- Вставьте число в `ADMIN_TELEGRAM_IDS`

> Важно: не пушьте `.env` в git.

---

## 4) Пошаговый запуск (самый простой способ — Docker)

### Шаг 4.1 — Запустите все сервисы
Из корня проекта:
```bash
docker compose up --build
```

Ожидаемый результат:
- контейнер `postgres` запущен
- контейнер `backend` запущен
- контейнер `frontend` запущен
- контейнер `bot` запущен

### Шаг 4.2 — Загрузите демо-данные в БД
В **новом терминале**:
```bash
docker compose exec backend npm run -w backend prisma:seed
```

### Шаг 4.3 — Проверьте backend
```bash
curl http://localhost:8080/health
```
Ожидается:
```json
{"ok":true}
```

### Шаг 4.4 — Откройте frontend
Откройте в браузере:
- `http://localhost:5173`

---

## 5) Проверка Telegram-бота (для новичка)

1. Откройте своего бота в Telegram
2. Нажмите `Start` или отправьте:
   ```
   /start
   ```
3. Должна прийти кнопка **«Открыть витрину»**
4. Нажмите кнопку — откроется WebApp

### Проверка админки
1. Убедитесь, что ваш Telegram ID есть в `ADMIN_TELEGRAM_IDS`
2. Отправьте боту:
   ```
   /admin
   ```
3. Должно открыться меню с кнопками:
   - Добавить тариф
   - Статистика
   - Рассылка
   - UTM ссылки
   - Промокоды

---

## 6) Как подключить выдачу доступа в приватный канал

После оплаты бот выдаёт ссылку в канал. Для этого:

1. Создайте/выберите Telegram-канал
2. Добавьте туда бота
3. Сделайте бота администратором
4. Выдайте права:
   - создание invite links
   - approve join requests (если используете join request)
5. В тарифе укажите `channelIds` (пример: `-1001234567890`)

После успешной оплаты:
- backend фиксирует платеж
- бот создаёт одноразовую invite ссылку
- пользователь получает ссылку в личку

---

## 7) Что делать, если «ничего не работает»

### Проблема: порты заняты
Проверьте, что свободны:
- `5432` (Postgres)
- `8080` (Backend)
- `5173` (Frontend)

### Проблема: изменили `.env`, но не применилось
Перезапустите:
```bash
docker compose down
docker compose up --build
```

### Проблема: нужно «с нуля»
Полная очистка БД и restart:
```bash
docker compose down -v
docker compose up --build
docker compose exec backend npm run -w backend prisma:seed
```

### Проблема: бот не отвечает
Проверьте:
- правильный `BOT_TOKEN`
- контейнер `bot` не падает
- смотрите логи:
```bash
docker compose logs -f bot
```

### Проблема: backend ошибки
```bash
docker compose logs -f backend
```

### Проблема: frontend белый экран
```bash
docker compose logs -f frontend
```

---

## 8) Локальный запуск без Docker (если нужно)

> Этот способ сложнее, Docker — проще.

```bash
npm install
npm run -w backend prisma:generate
npm run -w backend prisma:migrate
npm run -w backend prisma:seed
npm run dev
```

Нужна локальная PostgreSQL и корректный `DATABASE_URL`.

---

## 9) Безопасность (очень важно)

- Доверять только `Telegram.WebApp.initData`
- На backend обязательно проверяется:
  - подпись initData
  - срок жизни (`auth_date`, TTL)
- Не использовать `initDataUnsafe` как источник доверенных данных
- Не хранить токены в репозитории

---

## 10) Тесты

Запуск unit-тестов backend:
```bash
npm run -w backend test
```

Покрыто:
- валидация Telegram initData
- расчет промокода

---

## 11) Быстрый чеклист «я всё сделал правильно»

- [ ] Заполнил `.env`
- [ ] Выполнил `docker compose up --build`
- [ ] Выполнил seed
- [ ] `curl /health` вернул `{"ok":true}`
- [ ] Бот отвечает на `/start`
- [ ] Бот отвечает на `/admin` (для админа)
- [ ] Открывается витрина `http://localhost:5173`
- [ ] Видны демо-тарифы

---

## 12) Полезно знать

Текущая реализация — рабочая база для развития. Для production обычно добавляют:
- очередь рассылок
- централизованную обработку webhook/update
- retry-стратегии
- метрики и алерты
- e2e тесты
