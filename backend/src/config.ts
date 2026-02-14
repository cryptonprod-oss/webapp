import 'dotenv/config';

export const config = {
  port: Number(process.env.BACKEND_PORT ?? 8080),
  host: process.env.BACKEND_HOST ?? '0.0.0.0',
  databaseUrl: process.env.DATABASE_URL ?? '',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  botToken: process.env.BOT_TOKEN ?? '',
  telegramBotUsername: process.env.TELEGRAM_BOT_USERNAME ?? 'bot',
  telegramPaymentToken: process.env.TELEGRAM_PAYMENT_PROVIDER_TOKEN ?? '381764678:TEST:MOCK',
  initDataMaxAgeSec: Number(process.env.INIT_DATA_MAX_AGE_SEC ?? 86400),
};
