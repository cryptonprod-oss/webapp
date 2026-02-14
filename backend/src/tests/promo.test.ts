import { describe, expect, test } from 'vitest';
import { calculatePromo } from '../utils/promo.js';

const tariff = { id: 't1', categoryId: 'c1' } as any;

describe('calculatePromo', () => {
  test('applies active promo', () => {
    const promo = { isActive: true, discountPercent: 10, tariffIds: [], categoryId: null, startsAt: null, endsAt: null, activationLimit: null, minAmount: null } as any;
    const result = calculatePromo(1000, promo, tariff, 0);
    expect(result.finalAmount).toBe(900);
  });

  test('skips promo if limit reached', () => {
    const promo = { isActive: true, discountPercent: 10, tariffIds: [], categoryId: null, startsAt: null, endsAt: null, activationLimit: 1, minAmount: null } as any;
    const result = calculatePromo(1000, promo, tariff, 1);
    expect(result.applied).toBe(false);
  });
});
