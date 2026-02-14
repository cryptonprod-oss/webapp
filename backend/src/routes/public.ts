import crypto from 'node:crypto';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { validateInitData } from '../utils/telegram.js';
import { calculatePromo } from '../utils/promo.js';
import { createInvoice } from '../services/payment.service.js';

export async function publicRoutes(app: FastifyInstance) {
  app.post('/auth/telegram', async (req) => {
    const body = z.object({ initData: z.string() }).parse(req.body);
    const user = validateInitData(body.initData, process.env.BOT_TOKEN!, Number(process.env.INIT_DATA_MAX_AGE_SEC ?? 86400));

    const dbUser = await app.prisma.user.upsert({
      where: { telegramId: BigInt(user.id) },
      update: {
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        languageCode: user.language_code,
        isAuthorized: true,
      },
      create: {
        telegramId: BigInt(user.id),
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        languageCode: user.language_code,
        isAuthorized: true,
      },
    });

    return { token: dbUser.id, user: dbUser };
  });

  app.get('/categories', async () => app.prisma.category.findMany({ orderBy: { key: 'asc' } }));

  app.get('/tariffs', async () => app.prisma.tariff.findMany({
    where: { isActive: true },
    include: { media: true, category: true },
    orderBy: { createdAt: 'desc' },
  }));

  app.get('/tariffs/:id', async (req) => {
    const { id } = z.object({ id: z.string() }).parse(req.params);
    return app.prisma.tariff.findUnique({ where: { id }, include: { media: true, category: true } });
  });

  app.post('/tariffs/:id/view', async (req) => {
    const { id } = z.object({ id: z.string() }).parse(req.params);
    const body = z.object({ userId: z.string().optional(), fingerprint: z.string().optional() }).parse(req.body);
    if (!body.userId) {
      await app.prisma.view.create({ data: { tariffId: id, fingerprint: body.fingerprint } });
      return { ok: true };
    }

    try {
      await app.prisma.view.create({ data: { tariffId: id, userId: body.userId, fingerprint: body.fingerprint } });
    } catch {
      await app.prisma.view.create({ data: { tariffId: id, fingerprint: body.fingerprint } });
    }
    return { ok: true };
  });

  app.get('/showcase', async () => {
    const popular = await app.prisma.tariff.findMany({
      where: { isActive: true },
      include: { media: true, _count: { select: { views: true } } },
      orderBy: { views: { _count: 'desc' } },
      take: 4,
    });

    const bestSales = await app.prisma.tariff.findMany({
      where: { isActive: true },
      include: { media: true, orders: { where: { status: 'PAID' } } },
      take: 4,
    });

    const byRevenue = bestSales.sort((a, b) => b.orders.reduce((s, o) => s + o.finalAmount, 0) - a.orders.reduce((s, o) => s + o.finalAmount, 0));
    return { popular, bestSales: byRevenue };
  });

  app.post('/checkout', async (req) => {
    const body = z.object({ userId: z.string(), tariffId: z.string(), promoCode: z.string().optional() }).parse(req.body);
    const [user, tariff] = await Promise.all([
      app.prisma.user.findUniqueOrThrow({ where: { id: body.userId } }),
      app.prisma.tariff.findUniqueOrThrow({ where: { id: body.tariffId } }),
    ]);

    const promo = body.promoCode ? await app.prisma.promoCode.findUnique({ where: { code: body.promoCode.toUpperCase() } }) : null;
    const usedCount = promo ? await app.prisma.promoRedemption.count({ where: { promoCodeId: promo.id } }) : 0;
    const pricing = calculatePromo(tariff.priceKopecks, promo, tariff, usedCount);

    const order = await app.prisma.order.create({
      data: {
        userId: user.id,
        tariffId: tariff.id,
        baseAmount: tariff.priceKopecks,
        discountAmount: pricing.discount,
        finalAmount: pricing.finalAmount,
        promoCodeId: promo && pricing.applied ? promo.id : null,
        providerPayload: `order-${crypto.randomUUID()}`,
      },
    });

    const invoice = await createInvoice(app, order.id, tariff.title, tariff.shortDesc, pricing.finalAmount);
    return { orderId: order.id, invoice, pricing };
  });
}
