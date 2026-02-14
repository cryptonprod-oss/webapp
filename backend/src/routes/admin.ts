import { z } from 'zod';
import type { FastifyInstance } from 'fastify';

const mediaSchema = z.object({ url: z.string().url(), sortOrder: z.number().int().default(0) });

export async function adminRoutes(app: FastifyInstance) {
  app.post('/admin/tariffs', async (req) => {
    const body = z.object({
      categoryId: z.string(),
      title: z.string(),
      shortDesc: z.string(),
      longDesc: z.string(),
      priceKopecks: z.number().int().positive(),
      channelIds: z.array(z.string()),
      isActive: z.boolean().default(true),
      media: z.array(mediaSchema).max(10),
      coverIndex: z.number().int().min(0).default(0),
    }).parse(req.body);

    return app.prisma.$transaction(async (tx) => {
      const tariff = await tx.tariff.create({ data: { ...body, media: undefined, coverIndex: undefined, lifetime: true, coverMediaId: null } });
      const media = await Promise.all(body.media.map((item) => tx.media.create({ data: { ...item, tariffId: tariff.id } })));
      const cover = media[body.coverIndex];
      return tx.tariff.update({ where: { id: tariff.id }, data: { coverMediaId: cover?.id }, include: { media: true } });
    });
  });

  app.put('/admin/tariffs/:id', async (req) => {
    const { id } = z.object({ id: z.string() }).parse(req.params);
    const body = z.object({
      categoryId: z.string(), title: z.string(), shortDesc: z.string(), longDesc: z.string(), priceKopecks: z.number().int().positive(), channelIds: z.array(z.string()), isActive: z.boolean(),
    }).parse(req.body);
    return app.prisma.tariff.update({ where: { id }, data: body });
  });

  app.get('/admin/tariffs/:id/stats', async (req) => {
    const { id } = z.object({ id: z.string() }).parse(req.params);
    const [views, sales] = await Promise.all([
      app.prisma.view.count({ where: { tariffId: id } }),
      app.prisma.order.findMany({ where: { tariffId: id, status: 'PAID' } }),
    ]);
    return { views, salesCount: sales.length, revenue: sales.reduce((s, x) => s + x.finalAmount, 0) };
  });

  app.post('/admin/promocodes', async (req) => {
    const body = z.object({ code: z.string(), discountPercent: z.number().min(1).max(90), startsAt: z.string().datetime().optional(), endsAt: z.string().datetime().optional(), activationLimit: z.number().int().optional(), minAmount: z.number().int().optional(), categoryId: z.string().optional(), tariffIds: z.array(z.string()).default([]) }).parse(req.body);
    return app.prisma.promoCode.create({ data: { ...body, code: body.code.toUpperCase(), startsAt: body.startsAt ? new Date(body.startsAt) : null, endsAt: body.endsAt ? new Date(body.endsAt) : null } });
  });

  app.get('/admin/project-stats', async () => {
    const users = await app.prisma.user.count({ where: { isAuthorized: true } });
    const paid = await app.prisma.order.findMany({ where: { status: 'PAID' }, include: { tariff: true } });
    const revenue = paid.reduce((s, o) => s + o.finalAmount, 0);
    return { users, revenue, orders: paid.length };
  });
}
