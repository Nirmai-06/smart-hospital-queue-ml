import { useState, useEffect } from 'react';
import EmergencyForm from '../components/EmergencyForm';
import { api } from '../api';

export default function EmergencyReport() {
  const [hospitals, setHospitals] = useState([]);
  useEffect(() => { api.getHospitals().then(setHospitals).catch(() => {}); }, []);

  return (
    <div className="container page">
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
        <div className="sec-head">
          <h2>🚨 Report an Emergency</h2>
          <p>Report accidents or medical emergencies. For severe cases, an ambulance can be requested instantly.</p>
        </div>
        <div className="alert alert-warning mb-2">
          📞 For life-threatening emergencies, also call <strong>108</strong> (Ambulance) or <strong>112</strong> (Emergency) directly.
        </div>
        <div className="card">
          <div className="card-body">
            <EmergencyForm hospitals={hospitals} />
          </div>
        </div>
      </div>
    </div>
  );
}
