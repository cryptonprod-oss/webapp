import { PrismaClient, CategoryKey } from '@prisma/client';

const prisma = new PrismaClient();

const placeholders = [
  'https://picsum.photos/seed/1/800/600',
  'https://picsum.photos/seed/2/800/600',
  'https://picsum.photos/seed/3/800/600',
];

async function main() {
  for (const key of Object.values(CategoryKey)) {
    await prisma.category.upsert({ where: { key }, update: {}, create: { key, title: key } });
  }
  const categories = await prisma.category.findMany();

  for (let i = 0; i < 5; i++) {
    const c = categories[i % categories.length];
    const tariff = await prisma.tariff.create({
      data: {
        categoryId: c.id,
        title: `${c.key} Plan ${i + 1}`,
        shortDesc: 'Короткое демо описание',
        longDesc: '<b>Длинное описание</b><br/>Lifetime-доступ к материалам.',
        priceKopecks: 9900 + i * 1000,
        channelIds: ['-1001234567890'],
      },
    });
    const media = await Promise.all(placeholders.map((url, idx) => prisma.media.create({ data: { tariffId: tariff.id, url, sortOrder: idx } })));
    await prisma.tariff.update({ where: { id: tariff.id }, data: { coverMediaId: media[0].id } });
  }

  await prisma.promoCode.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: { code: 'WELCOME10', discountPercent: 10, minAmount: 5000, tariffIds: [] },
  });
}

main().finally(() => prisma.$disconnect());
