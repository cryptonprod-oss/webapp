import { Link } from 'react-router-dom';

export function TariffCard({ tariff }: { tariff: any }) {
  const cover = tariff.media.find((m: any) => m.id === tariff.coverMediaId) ?? tariff.media[0];
  return (
    <Link className="card" to={`/tariff/${tariff.id}`}>
      <img src={cover?.url} alt={tariff.title} className="cover" />
      <div className="card-body">
        <h3>{tariff.title}</h3>
        <p>{tariff.shortDesc}</p>
        <strong>{(tariff.priceKopecks / 100).toFixed(0)} ₽ • lifetime</strong>
      </div>
    </Link>
  );
}
