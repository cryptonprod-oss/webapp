import fp from 'fastify-plugin';

type InviteResp = { invite_link: string };

export default fp(async (fastify) => {
  const token = process.env.BOT_TOKEN!;
  const base = `https://api.telegram.org/bot${token}`;

  async function api<T>(method: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${base}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json() as { ok: boolean; result: T };
    if (!json.ok) throw new Error(`Telegram API error in ${method}`);
    return json.result;
  }

  fastify.decorate('telegram', {
    createChatInviteLink: (chatId: string, params: Record<string, unknown>) => api<InviteResp>('createChatInviteLink', { chat_id: chatId, ...params }),
    sendMessage: (chatId: number, text: string) => api('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML' }),
  });
});

declare module 'fastify' {
  interface FastifyInstance {
    telegram: {
      createChatInviteLink: (chatId: string, params: Record<string, unknown>) => Promise<{ invite_link: string }>;
      sendMessage: (chatId: number, text: string) => Promise<unknown>;
    }
    config: { telegramPaymentToken: string }
  }
}
