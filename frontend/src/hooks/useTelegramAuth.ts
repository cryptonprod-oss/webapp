import { useEffect, useState } from 'react';
import { api } from '../api/client';

export function useTelegramAuth() {
  const [userId, setUserId] = useState<string | null>(localStorage.getItem('userId'));

  useEffect(() => {
    const tg = (window as any).Telegram?.WebApp;
    if (!tg?.initData) return;
    api<{ token: string }>('/auth/telegram', { method: 'POST', body: JSON.stringify({ initData: tg.initData }) })
      .then((data) => {
        localStorage.setItem('userId', data.token);
        setUserId(data.token);
      })
      .catch(() => null);
  }, []);

  return userId;
}
