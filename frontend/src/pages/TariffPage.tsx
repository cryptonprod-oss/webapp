import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useTelegramAuth } from '../hooks/useTelegramAuth';

export function TariffPage() {
  const { id } = useParams();
  const userId = useTelegramAuth();
  const [tariff, setTariff] = useState<any>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [promoCode, setPromoCode] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    api<any>(`/tariffs/${id}`).then((t) => {
      setTariff(t);
      setActiveImage(t.media[0]?.url ?? '');
    });
  }, [id]);

  useEffect(() => {
    if (id) api('/tariffs/' + id + '/view', { method: 'POST', body: JSON.stringify({ userId: userId ?? undefined, fingerprint: navigator.userAgent }) });
  }, [id, userId]);

  const sortedMedia = useMemo(() => (tariff?.media ?? []).slice(0, 10).sort((a: any, b: any) => a.sortOrder - b.sortOrder), [tariff]);

  async function buy() {
    if (!userId) return setStatus('Авторизуйтесь через Telegram');
    const checkout = await api<any>('/checkout', { method: 'POST', body: JSON.stringify({ userId, tariffId: id, promoCode: promoCode || undefined }) });
    setStatus(`Счет создан: ${checkout.invoice.payload}. Отправьте invoice через бота.`);
  }

  if (!tariff) return <div className="skeleton large" />;

  return (
    <div className="container">
      <h1>{tariff.title}</h1>
      <img className="hero" src={activeImage} alt={tariff.title} />
      <div className="gallery">{sortedMedia.map((m: any) => <img key={m.id} onClick={() => setActiveImage(m.url)} src={m.url} className="thumb" />)}</div>
      <p dangerouslySetInnerHTML={{ __html: tariff.longDesc }} />
      <h3>{(tariff.priceKopecks / 100).toFixed(0)} ₽ lifetime</h3>
      <input value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="Промокод" />
      <button onClick={buy}>Купить</button>
      {status && <p className="muted">{status}</p>}
    </div>
  );
}
