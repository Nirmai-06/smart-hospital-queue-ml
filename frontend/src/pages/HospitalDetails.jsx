import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import TokenButton from '../components/TokenButton';
import WaitTimeML from "../components/WaitTimeMl";
import WaitTimeDisplay from '../components/WaitTimeDisplay';
import { api } from '../api';
import { useToast } from '../components/Toast';

export default function HospitalDetails() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const toast      = useToast();
  const [h, setH]  = useState(null);
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const load = useCallback(async () => {
    try {
      const [hosp, toks] = await Promise.all([api.getHospital(id), api.getTokens(id)]);
      setH(hosp); setTokens(toks);
    } catch (e) { toast(e.message, 'error'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="spinner" />;
  if (!h) return <div className="container page"><p className="text-muted">Hospital not found.</p></div>;

  const ahead = Math.max(0, h.totalTokensIssued - h.currentToken);

  return (
    <div className="container page">
      <button className="btn btn-ghost btn-sm mb-2" onClick={() => navigate(-1)}>← Back to list</button>

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2 mb-3">
        <div>
          <h2 style={{ fontSize: '1.7rem' }}>{h.name}</h2>
          <p className="text-muted text-sm">📍 {h.address} &nbsp;·&nbsp; 📞 {h.phone}</p>
        </div>
        <div className="flex gap-1 flex-wrap">
          <span className={`badge ${h.emergencyBeds > 0 ? 'bg-green' : 'bg-red'}`}>{h.emergencyBeds} Emergency beds</span>
          <span className={`badge ${h.icuBeds > 0 ? 'bg-teal' : 'bg-red'}`}>{h.icuBeds} ICU beds</span>
          <span className={`badge ${h.availableAmbulances > 0 ? 'bg-teal' : 'bg-red'}`}>{h.availableAmbulances} Ambulances</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {[['overview','Overview'],['departments','Departments'],['queue','Queue List']].map(([k,l]) => (
          <button key={k} className={`tab ${activeTab === k ? 'active' : ''}`} onClick={() => setActiveTab(k)}>{l}</button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.25rem' }}>
          {/* Left */}
          <div className="flex flex-col gap-2">
            <div className="card">
              <div className="card-head"><h3>Queue Status</h3>
                <span className="text-xs text-muted flex items-center gap-1"><span className="live-dot"/>Live</span>
              </div>
              <div className="card-body">
                <div className="grid-4 mb-2" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
                  <div className="stat"><span className="stat-label">Now Serving</span><span className="stat-val teal">{h.currentToken}</span></div>
                  <div className="stat"><span className="stat-label">People Ahead</span><span className="stat-val">{ahead}</span></div>
                  <div className="stat"><span className="stat-label">Issued Today</span><span className="stat-val">{h.totalTokensIssued}</span></div>
                  <div className="stat"><span className="stat-label">Avg Time</span><span className="stat-val">{h.avgConsultationTime}<span style={{ fontSize: '1rem', fontWeight: 400 }}> min</span></span></div>
                </div>
                <WaitTimeDisplay
                  waitMinutes={h.estimatedWaitMinutes}
                  avgConsultationTime={h.avgConsultationTime}
                  currentToken={h.currentToken}
                  totalTokensIssued={h.totalTokensIssued}
                />
                <WaitTimeML
                  hospital={h}
                  selectedDeptName={h.departments[0]?.name}
                  severityLevel={1}
                  />
              </div>
            </div>

            <div className="card">
              <div className="card-head"><h3>Book Your Token</h3></div>
              <div className="card-body"><TokenButton hospital={h} onTokenIssued={load} /></div>
            </div>
          </div>

          {/* Right */}
          <div className="flex flex-col gap-2">
            <div className="card">
              <div className="card-head"><h3>Resource Availability</h3></div>
              <div className="card-body">
                <div className="grid-4 mb-1" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
                  <div className="stat"><span className="stat-label">ICU Beds</span><span className={`stat-val ${h.icuBeds > 0 ? 'green' : 'red'}`}>{h.icuBeds}</span></div>
                  <div className="stat"><span className="stat-label">Emr Beds</span><span className={`stat-val ${h.emergencyBeds > 3 ? 'green' : h.emergencyBeds > 0 ? 'amber' : 'red'}`}>{h.emergencyBeds}</span></div>
                  <div className="stat"><span className="stat-label">Ambulances</span><span className={`stat-val ${h.availableAmbulances > 0 ? 'teal' : 'red'}`}>{h.availableAmbulances}</span></div>
                </div>
                {h.icuBeds === 0 && <div className="alert alert-error mt-1">⚠️ ICU beds currently full</div>}
                {h.emergencyBeds === 0 && <div className="alert alert-error mt-1">⚠️ Emergency beds currently full</div>}
                {h.availableAmbulances === 0 && <div className="alert alert-warning mt-1">🚑 All ambulances currently deployed</div>}
              </div>
            </div>

            <div className="card">
              <div className="card-head"><h3>Department Overview</h3></div>
              <div className="card-body" style={{ padding: '0 1.4rem' }}>
                {h.departments.map(d => (
                  <div className="dept-row" key={d.name}>
                    <span style={{ fontWeight: 500, fontSize: '.9rem' }}>{d.name}</span>
                    <div className="flex items-center gap-1">
                      {d.available && <span className="text-xs text-muted">{d.doctors} Dr{d.doctors !== 1 ? 's' : ''}</span>}
                      <span className={`badge ${d.available ? 'bg-green' : 'bg-red'}`}>{d.available ? 'Open' : 'Closed'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'departments' && (
        <div className="grid-2">
          {h.departments.map(d => (
            <div className="card" key={d.name}>
              <div className={d.available ? 'card-strip' : 'card-strip-red'} />
              <div className="card-body">
                <div className="flex items-center justify-between mb-1">
                  <h3 style={{ fontSize: '1.05rem' }}>{d.name}</h3>
                  <span className={`badge ${d.available ? 'bg-green' : 'bg-red'}`}>{d.available ? 'Available' : 'Unavailable'}</span>
                </div>
                {d.available
                  ? <p className="text-sm text-muted">👨‍⚕️ {d.doctors} doctor{d.doctors !== 1 ? 's' : ''} on duty</p>
                  : <p className="text-sm text-muted">Department currently closed</p>
                }
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'queue' && (
        <div>
          <p className="text-sm text-muted mb-2">{tokens.length} tokens issued today</p>
          {tokens.length === 0 && <p className="text-muted text-center" style={{ padding: '2rem' }}>No tokens issued yet today.</p>}
          {tokens.slice().reverse().map(t => (
            <div key={t.id} style={{ padding: '.65rem 1rem', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '.5rem', background: 'var(--card)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '1.2rem', color: 'var(--teal)', minWidth: '3rem' }}>#{t.tokenNumber}</span>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600, fontSize: '.875rem' }}>{t.patientName}</p>
                <p className="text-xs text-muted">{t.department} · {new Date(t.issuedAt).toLocaleTimeString()}</p>
              </div>
              <span className={`badge ${t.tokenNumber <= h.currentToken ? 'bg-green' : 'bg-slate'}`}>
                {t.tokenNumber <= h.currentToken ? 'Served' : `~${Math.max(0, (t.tokenNumber - h.currentToken)) * h.avgConsultationTime} min`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
