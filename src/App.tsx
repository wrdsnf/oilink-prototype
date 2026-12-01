import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SimulatorRunner } from './components/SimulatorRunner';
import { useApp } from './store/useApp';
import Landing from './pages/Landing';
import AggregatorHome from './pages/AggregatorHome';
import CollectorHome from './pages/CollectorHome';
import WorkshopHome from './pages/WorkshopHome';
import SponsorHome from './pages/SponsorHome';
import MapPage from './pages/MapPage';
import Detail from './pages/Detail';
import RoutePage from './pages/RoutePage';
import Ledger, { LedgerDetail } from './pages/Ledger';
import Handover from './pages/Handover';
import Deposit from './pages/Deposit';
import Receipt, { DepositReceipt } from './pages/Receipt';
import History from './pages/History';
import B3Report from './pages/B3Report';
import WorkshopQr from './pages/WorkshopQr';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import Pricing from './pages/Pricing';
import About from './pages/About';
import AddWorkshop from './pages/AddWorkshop';

function RoleHome() {
  const role = useApp((s) => s.role);
  if (role === 'collector') return <CollectorHome />;
  if (role === 'workshop-qr' || role === 'workshop-iot') return <WorkshopHome />;
  if (role === 'sponsor') return <SponsorHome />;
  return <AggregatorHome />;
}

export default function App() {
  return (
    <BrowserRouter>
      <SimulatorRunner />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<Layout />}>
          <Route index element={<RoleHome />} />
          <Route path="peta" element={<MapPage />} />
          <Route path="bengkel/:id" element={<Detail />} />
          <Route path="rute" element={<RoutePage />} />
          <Route path="neraca" element={<Ledger />} />
          <Route path="neraca/:id" element={<LedgerDetail />} />
          <Route path="serah-terima" element={<Handover />} />
          <Route path="setor" element={<Deposit />} />
          <Route path="bukti/:id" element={<Receipt />} />
          <Route path="setoran/:id" element={<DepositReceipt />} />
          <Route path="riwayat" element={<History />} />
          <Route path="laporan" element={<B3Report />} />
          <Route path="qr" element={<WorkshopQr />} />
          <Route path="notifikasi" element={<Notifications />} />
          <Route path="pengaturan" element={<Settings />} />
          <Route path="tagihan" element={<Pricing />} />
          <Route path="harga" element={<Navigate to="/app/tagihan" replace />} />
          <Route path="bengkel-baru" element={<AddWorkshop />} />
          <Route path="tentang" element={<About />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
