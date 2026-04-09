import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import HospitalMap from '../components/HospitalMap';

const FEATURES = [
  { icon: '🎫', title: 'Queue Tokens',        desc: 'Book your position remotely. Live token numbers and wait times.' },
  { icon: '🏥', title: 'Bed Availability',    desc: 'Real-time ICU & emergency bed counts across all hospitals.' },
  { icon: '👨‍⚕️', title: 'Doctor Availability', desc: 'Check which departments and doctors are currently available.' },
  { icon: '🚨', title: 'Emergency Reporting', desc: 'Report accidents with location and severity — instant hospital alerts.' },
  { icon: '🚑', title: 'Ambulance Dispatch',  desc: 'Request nearest ambulance for severe emergencies with live ETA.' },
  { icon: '⏱️', title: 'Wait Prediction',     desc: 'Smart estimates based on queue length & consultation time.' },
];

export default function Home() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [summary,   setSummary]   = useState(null);

  useEffect(() => {
    api.getHospitals().then(data => {
      setHospitals(data);
      const totalBeds = data.reduce((a, h) => a + h.emergencyBeds + h.icuBeds, 0);
      const totalAmb  = data.reduce((a, h) => a + h.availableAmbulances, 0);
      const avgWait   = Math.round(data.reduce((a, h) => a + h.estimatedWaitMinutes, 0) / data.length);
      setSummary({ count: data.length, totalBeds, totalAmb, avgWait });
    }).catch(() => {});
  }, []);

  return (
    <div>
      {/* ── Hero ────────────────────────────────────────────── */}
      <div className="hero">
        <h1>Smart Hospital Queue System</h1>
        <p>Find hospitals with the shortest wait times, book tokens, report emergencies, and request ambulances — all in real time.</p>
        <div className="hero-btns">
          <button className="btn btn-primary btn-xl" onClick={() => navigate('/hospitals')}>🏥 All Hospitals</button>
          <button className="btn btn-red btn-xl"     onClick={() => navigate('/emergency')}>🚨 Report Emergency</button>
        </div>
      </div>

      {/* ── Live summary bar ────────────────────────────────── */}
      {summary && (
        <div style={{ background: 'var(--navy-mid)', color: '#fff', padding: '.7rem 1.25rem' }}>
          <div className="container">
            <div className="flex flex-wrap gap-2 justify-center items-center" style={{ fontSize: '.875rem' }}>
              <span><span className="live-dot" style={{ marginRight: '.4rem' }} />Live</span>
              <span>🏥 {summary.count} hospitals</span>
              <span style={{ color: 'var(--slate-light)' }}>·</span>
              <span>🛏 {summary.totalBeds} beds available</span>
              <span style={{ color: 'var(--slate-light)' }}>·</span>
              <span>🚑 {summary.totalAmb} ambulances ready</span>
              <span style={{ color: 'var(--slate-light)' }}>·</span>
              <span>⏱ ~{summary.avgWait} min avg wait</span>
            </div>
          </div>
        </div>
      )}

      {/* ── MAP SECTION ─────────────────────────────────────── */}
      <div className="container" style={{ padding: '2rem 1.25rem 0' }}>
        <div className="card" style={{ overflow: 'visible' }}>
          <div className="card-body">
            <HospitalMap hospitals={hospitals} />
          </div>
        </div>
      </div>

      {/* ── Features grid ───────────────────────────────────── */}
      <div className="container page" style={{ paddingTop: '2rem' }}>
        <div className="sec-head text-center">
          <h2>Everything you need during a medical situation</h2>
          <p>Designed for patients, families, and hospital staff</p>
        </div>
        <div className="grid-3">
          {FEATURES.map(f => (
            <div className="card" key={f.title}>
              <div className="card-body">
                <div style={{ fontSize: '2rem', marginBottom: '.6rem' }}>{f.icon}</div>
                <h3 style={{ fontSize: '.975rem', marginBottom: '.35rem' }}>{f.title}</h3>
                <p className="text-sm text-muted">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Emergency numbers */}
        <div style={{ background: 'var(--navy)', color: '#fff', borderRadius: '16px', padding: '2rem', marginTop: '2rem', textAlign: 'center' }}>
          <h2 style={{ marginBottom: '.5rem' }}>🚨 In case of a life-threatening emergency</h2>
          <p style={{ color: 'var(--teal-pale)', marginBottom: '1.25rem' }}>Always call the national ambulance service first</p>
          <div className="flex gap-2 justify-center flex-wrap">
            {[['108','National Ambulance'],['112','Emergency Services']].map(([num, label]) => (
              <div key={num} style={{ background: 'rgba(255,255,255,.1)', borderRadius: '10px', padding: '.75rem 1.5rem' }}>
                <p style={{ fontSize: '2rem', fontFamily: 'Space Grotesk', fontWeight: 700 }}>{num}</p>
                <p style={{ fontSize: '.8rem', opacity: .75 }}>{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
