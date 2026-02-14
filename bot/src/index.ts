import 'dotenv/config';
import { Telegraf, Scenes, session, Markup } from 'telegraf';
import { PrismaClient } from '@prisma/client';
import { isAdmin } from './utils/admin.js';
import { decodeUtm, encodeUtm } from './services/utm.js';
import { tariffWizard } from './scenes/tariffWizard.js';

const prisma = new PrismaClient();
const bot = new Telegraf(process.env.BOT_TOKEN!);
const stage = new Scenes.Stage([tariffWizard]);

bot.use(session());
bot.use(stage.middleware());

function guardAdmin(ctx: any, next: () => Promise<void>) {
  if (!isAdmin(ctx.from?.id, process.env.ADMIN_TELEGRAM_IDS ?? '')) return ctx.reply('⛔ Недостаточно прав');
  return next();
}

bot.start(async (ctx) => {
  const payload = ctx.payload;
  const utm = decodeUtm(payload);
  await prisma.utmEvent.create({ data: { type: 'start_click', source: utm?.utm_source, medium: utm?.utm_medium, campaign: utm?.utm_campaign, content: utm?.utm_content, term: utm?.utm_term, payload } });
  await ctx.reply('Добро пожаловать! Откройте витрину через кнопку.', Markup.inlineKeyboard([
    Markup.button.webApp('Открыть витрину', process.env.WEBAPP_URL ?? 'http://localhost:5173')
  ]));
});

bot.command('admin', guardAdmin, async (ctx) => {
  await ctx.reply('Админ-панель', Markup.keyboard([
    ['➕ Добавить тариф', '📊 Статистика проекта'],
    ['📣 Рассылка', '🎯 UTM ссылки'],
    ['🏷 Промокоды']
  ]).resize());
});

bot.hears('➕ Добавить тариф', guardAdmin, (ctx) => ctx.scene.enter('tariff-wizard'));

bot.hears('📊 Статистика проекта', guardAdmin, async (ctx) => {
  const users = await prisma.user.count({ where: { isAuthorized: true } });
  const paidOrders = await prisma.order.findMany({ where: { status: 'PAID' }, include: { tariff: true } });
  const revenue = paidOrders.reduce((s, o) => s + o.finalAmount, 0);
  await ctx.reply(`Пользователи: ${users}\nОплаты: ${paidOrders.length}\nВыручка: ${revenue / 100} ₽`);
});

bot.hears('🎯 UTM ссылки', guardAdmin, async (ctx) => {
  const payload = encodeUtm({ utm_source: 'telegram', utm_medium: 'organic', utm_campaign: 'default' });
  await ctx.reply(`Ссылка:\nhttps://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${payload}`);
});

bot.hears('🏷 Промокоды', guardAdmin, async (ctx) => {
  const promos = await prisma.promoCode.findMany({ take: 10, orderBy: { createdAt: 'desc' } });
  await ctx.reply(`Последние промокоды:\n${promos.map((p) => `${p.code} (${p.discountPercent}%)`).join('\n') || 'нет'}`);
});

bot.hears('📣 Рассылка', guardAdmin, async (ctx) => {
  const users = await prisma.user.findMany({ where: { isAuthorized: true }, take: 200 });
  let sent = 0;
  for (const u of users) {
    try {
      await ctx.telegram.sendMessage(Number(u.telegramId), 'Тестовая рассылка: новые тарифы уже в витрине ✨', { parse_mode: 'HTML' });
      sent += 1;
    } catch (error: any) {
      await prisma.broadcastLog.create({ data: { broadcastId: 'manual', userId: u.id, status: 'error', error: String(error?.message ?? error) } }).catch(() => null);
    }
  }
  await ctx.reply(`Рассылка завершена. Успешно: ${sent}/${users.length}`);
});

bot.on('successful_payment', async (ctx) => {
  await ctx.reply('Платеж подтвержден, доступ скоро придет отдельным сообщением.');
});

bot.launch();
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
