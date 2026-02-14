import crypto from 'node:crypto';

export type TelegramUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
};

export function validateInitData(initData: string, botToken: string, maxAgeSec = 86400): TelegramUser {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  const authDate = params.get('auth_date');
  const userRaw = params.get('user');

  if (!hash || !authDate || !userRaw) throw new Error('Invalid initData payload');

  const now = Math.floor(Date.now() / 1000);
  if (now - Number(authDate) > maxAgeSec) throw new Error('initData expired');

  const pairs: string[] = [];
  for (const [key, value] of params.entries()) {
    if (key !== 'hash') pairs.push(`${key}=${value}`);
  }
  pairs.sort();

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const dataCheck = crypto.createHmac('sha256', secretKey).update(pairs.join('\n')).digest('hex');

  if (dataCheck !== hash) throw new Error('initData hash mismatch');

  return JSON.parse(userRaw) as TelegramUser;
}

export function parseStartPayload(payload?: string) {
  if (!payload) return null;
  try {
    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}
