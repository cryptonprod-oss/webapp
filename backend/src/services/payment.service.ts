import type { FastifyInstance } from 'fastify';

export async function createInvoice(fastify: FastifyInstance, orderId: string, title: string, description: string, amount: number) {
  const payload = `order:${orderId}`;
  return {
    provider: 'TELEGRAM',
    payload,
    title,
    description,
    currency: 'RUB',
    prices: [{ label: title, amount }],
    providerToken: fastify.config.telegramPaymentToken,
  };
}
