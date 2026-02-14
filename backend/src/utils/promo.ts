import type { PromoCode, Tariff } from '@prisma/client';

export function calculatePromo(baseAmount: number, promo: PromoCode | null, tariff: Tariff, usedCount: number) {
  if (!promo || !promo.isActive) return { discount: 0, finalAmount: baseAmount, applied: false };
  const now = new Date();
  if (promo.startsAt && now < promo.startsAt) return { discount: 0, finalAmount: baseAmount, applied: false };
  if (promo.endsAt && now > promo.endsAt) return { discount: 0, finalAmount: baseAmount, applied: false };
  if (promo.activationLimit && usedCount >= promo.activationLimit) return { discount: 0, finalAmount: baseAmount, applied: false };
  if (promo.minAmount && baseAmount < promo.minAmount) return { discount: 0, finalAmount: baseAmount, applied: false };
  if (promo.categoryId && promo.categoryId !== tariff.categoryId) return { discount: 0, finalAmount: baseAmount, applied: false };
  if (promo.tariffIds.length > 0 && !promo.tariffIds.includes(tariff.id)) return { discount: 0, finalAmount: baseAmount, applied: false };

  const discount = Math.floor((baseAmount * promo.discountPercent) / 100);
  return { discount, finalAmount: Math.max(0, baseAmount - discount), applied: true };
}
