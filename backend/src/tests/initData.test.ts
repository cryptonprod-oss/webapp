import { describe, expect, test } from 'vitest';
import crypto from 'node:crypto';
import { validateInitData } from '../utils/telegram.js';

function signInitData(payload: Record<string, string>, botToken: string) {
  const params = new URLSearchParams(payload);
  const pairs: string[] = [];
  for (const [k, v] of params.entries()) pairs.push(`${k}=${v}`);
  pairs.sort();
  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secret).update(pairs.join('\n')).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

describe('validateInitData', () => {
  test('validates signed payload', () => {
    const botToken = '123:ABC';
    const initData = signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: 1, first_name: 'A' }) }, botToken);
    const user = validateInitData(initData, botToken, 3600);
    expect(user.id).toBe(1);
  });

  test('rejects invalid hash', () => {
    expect(() => validateInitData('auth_date=1&user={"id":1}&hash=bad', '123:ABC')).toThrow();
  });
});
