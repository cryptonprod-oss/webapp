import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import prismaPlugin from './plugins/prisma.js';
import telegramPlugin from './plugins/telegram.js';
import { publicRoutes } from './routes/public.js';
import { adminRoutes } from './routes/admin.js';
import { webhookRoutes } from './routes/webhook.js';
import { config } from './config.js';

const app = Fastify({ logger: { transport: { target: 'pino-pretty' } } });

app.decorate('config', { telegramPaymentToken: config.telegramPaymentToken });
await app.register(cors, { origin: config.corsOrigin, credentials: true });
await app.register(rateLimit, { max: 100, timeWindow: '1 minute', hook: 'onRequest' });
await app.register(prismaPlugin);
await app.register(telegramPlugin);

await app.register(publicRoutes, { prefix: '/api' });
await app.register(adminRoutes, { prefix: '/api' });
await app.register(webhookRoutes, { prefix: '/api' });

app.get('/health', async () => ({ ok: true }));

app.listen({ port: config.port, host: config.host });
