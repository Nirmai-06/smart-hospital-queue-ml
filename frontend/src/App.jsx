import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import HospitalList from './pages/HospitalList';
import HospitalDetails from './pages/HospitalDetails';
import EmergencyReport from './pages/EmergencyReport';
import HospitalDashboard from './pages/HospitalDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Navbar />
        <Routes>
          <Route path="/"              element={<Home />} />
          <Route path="/hospitals"     element={<HospitalList />} />
          <Route path="/hospitals/:id" element={<HospitalDetails />} />
          <Route path="/emergency"     element={<EmergencyReport />} />
          <Route path="/dashboard"     element={<HospitalDashboard />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
