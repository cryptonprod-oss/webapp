import { useEffect, useState } from 'react';
import { TariffCard } from '../components/TariffCard';
import { api } from '../api/client';

const CATEGORIES = ['SILVER', 'GOLD', 'PLATINUM', 'ALL_IN', 'PRIVATE'];

export function HomePage() {
  const [tariffs, setTariffs] = useState<any[]>([]);
  const [showcase, setShowcase] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api<any[]>('/tariffs'), api<any>('/showcase')]).then(([t, s]) => {
      setTariffs(t);
      setShowcase(s);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="skeleton-grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" />)}</div>;
  if (!tariffs.length) return <div className="empty">Пока нет тарифов</div>;

  return (
    <div className="container">
      <h1>Storefront</h1>
      <p className="muted">Минималистичная витрина Telegram WebApp</p>

      <section><h2>Популярное</h2><div className="grid">{showcase?.popular?.map((t: any) => <TariffCard key={t.id} tariff={t} />)}</div></section>
      <section><h2>Лучшие продажи</h2><div className="grid">{showcase?.bestSales?.map((t: any) => <TariffCard key={t.id} tariff={t} />)}</div></section>

      {CATEGORIES.map((cat) => (
        <section key={cat}>
          <h2>{cat}</h2>
          <div className="grid">{tariffs.filter((t) => t.category.key === cat).map((t) => <TariffCard key={t.id} tariff={t} />)}</div>
        </section>
      ))}
    </div>
  );
}
