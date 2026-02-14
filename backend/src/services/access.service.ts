import type { FastifyInstance } from 'fastify';

export async function grantTariffAccess(
  fastify: FastifyInstance,
  opts: { userTelegramId: bigint; orderId: string; tariffId: string; channelIds: string[]; expiresHours: number }
) {
  const links: Array<{ channelId: string; inviteLink: string }> = [];
  for (const channelId of opts.channelIds) {
    const expireDate = Math.floor(Date.now() / 1000) + opts.expiresHours * 3600;
    const invite = await fastify.telegram.createChatInviteLink(channelId, {
      member_limit: 1,
      expire_date: expireDate,
      creates_join_request: true,
    });
    links.push({ channelId, inviteLink: invite.invite_link });

    await fastify.prisma.accessGrant.create({
      data: {
        userId: (await fastify.prisma.user.findUniqueOrThrow({ where: { telegramId: opts.userTelegramId } })).id,
        orderId: opts.orderId,
        tariffId: opts.tariffId,
        channelId,
        inviteLink: invite.invite_link,
        expiresAt: new Date(expireDate * 1000),
      },
    });
  }

  const text = links.map((l) => `• ${l.channelId}: ${l.inviteLink}`).join('\n');
  await fastify.telegram.sendMessage(Number(opts.userTelegramId), `Оплата получена ✅\nВаши ссылки доступа:\n${text}`);
  return links;
}
