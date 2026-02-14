export type UtmPayload = { utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string; utm_term?: string };

export function encodeUtm(payload: UtmPayload) {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

export function decodeUtm(payload?: string): UtmPayload | null {
  if (!payload) return null;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { return null; }
}
