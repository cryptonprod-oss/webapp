import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { grantTariffAccess } from '../services/access.service.js';

export async function webhookRoutes(app: FastifyInstance) {
  app.post('/webhooks/telegram/payment', async (req) => {
    const body = z.any().parse(req.body);
    const payment = body.message?.successful_payment;
    if (!payment) return { ok: true };

    const payload = String(payment.invoice_payload ?? '');
    const orderId = payload.replace('order:', '');
    const order = await app.prisma.order.findUnique({ where: { id: orderId }, include: { user: true, tariff: true } });
    if (!order || order.status === 'PAID') return { ok: true, idempotent: true };

    await app.prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: 'PAID', paidAt: new Date() } });
      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: 'TELEGRAM',
          telegramChargeId: payment.telegram_payment_charge_id,
          providerChargeId: payment.provider_payment_charge_id,
          amount: payment.total_amount,
          currency: payment.currency,
          rawUpdate: body,
        },
      });

      if (order.promoCodeId) {
        await tx.promoRedemption.create({
          data: {
            promoCodeId: order.promoCodeId,
            userId: order.userId,
            orderId: order.id,
            discountValue: order.discountAmount,
          },
        });
      }
    });

    await grantTariffAccess(app, {
      userTelegramId: order.user.telegramId,
      orderId: order.id,
      tariffId: order.tariffId,
      channelIds: order.tariff.channelIds,
      expiresHours: Number(process.env.ACCESS_INVITE_EXPIRE_HOURS ?? 24),
    });

    return { ok: true };
  });
}
