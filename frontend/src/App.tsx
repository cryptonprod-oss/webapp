import { Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { TariffPage } from './pages/TariffPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/tariff/:id" element={<TariffPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
