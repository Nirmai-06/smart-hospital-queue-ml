// HospitalDashboard — Staff panel: manage beds, departments, tokens, view emergencies
import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { useToast } from '../components/Toast';

// ── Bed stepper control ──────────────────────────────────────
function BedControl({ label, value, onChange }) {
  return (
    <div>
      <p className="text-xs text-muted mb-1" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</p>
      <div className="stepper">
        <button type="button" onClick={() => onChange(Math.max(0, value - 1))}>−</button>
        <span>{value}</span>
        <button type="button" onClick={() => onChange(value + 1)}>+</button>
      </div>
    </div>
  );
}

// ── Per-hospital management card ─────────────────────────────
function HospitalManageCard({ hospital: h, onRefresh }) {
  const toast = useToast();
  const [icu,  setIcu]  = useState(h.icuBeds);
  const [emr,  setEmr]  = useState(h.emergencyBeds);
  const [saving, setSaving]   = useState(false);
  const [advancing, setAdv]   = useState(false);
  const [toggling, setToggle] = useState(null); // dept name being toggled

  async function saveBeds() {
    setSaving(true);
    try {
      await api.updateBeds(h.id, { icuBeds: icu, emergencyBeds: emr });
      toast(`✅ Beds updated for ${h.name}`);
      onRefresh();
    } catch (e) { toast(e.message, 'error'); }
    finally { setSaving(false); }
  }

  async function advance() {
    if (h.currentToken >= h.totalTokensIssued) return;
    setAdv(true);
    try {
      const res = await api.advanceToken(h.id);
      toast(`➡️ Now serving token #${res.currentToken}`);
      onRefresh();
    } catch (e) { toast(e.message, 'error'); }
    finally { setAdv(false); }
  }

  async function toggleDept(deptName, current) {
    setToggle(deptName);
    try {
      await api.updateDepartment(h.id, { departmentName: deptName, available: !current });
      toast(`${!current ? '✅ Opened' : '🔒 Closed'}: ${deptName}`);
      onRefresh();
    } catch (e) { toast(e.message, 'error'); }
    finally { setToggle(null); }
  }

  const ahead = Math.max(0, h.totalTokensIssued - h.currentToken);

  return (
    <div className="card">
      <div className="card-head">
        <h3>{h.name}</h3>
        <span className="badge bg-slate">{h.address}</span>
      </div>
      <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>

        {/* Queue control */}
        <div>
          <p className="text-xs text-muted mb-2" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>Queue</p>
          <div style={{ display: 'flex', gap: '.75rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <div className="stat" style={{ flex: 1 }}><span className="stat-label">Serving</span><span className="stat-val teal">{h.currentToken}</span></div>
            <div className="stat" style={{ flex: 1 }}><span className="stat-label">Ahead</span><span className="stat-val">{ahead}</span></div>
            <div className="stat" style={{ flex: 1 }}><span className="stat-label">Wait</span><span className="stat-val amber">{h.estimatedWaitMinutes}m</span></div>
          </div>
          <button className="btn btn-primary w-full" onClick={advance} disabled={advancing || ahead === 0}>
            {advancing ? 'Advancing…' : ahead === 0 ? 'Queue Empty' : '➡️ Call Next Patient'}
          </button>
        </div>

        {/* Bed management */}
        <div>
          <p className="text-xs text-muted mb-2" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>Bed Availability</p>
          <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <BedControl label="ICU Beds"       value={icu}  onChange={setIcu} />
            <BedControl label="Emergency Beds" value={emr}  onChange={setEmr} />
          </div>
          <button className="btn btn-outline w-full" onClick={saveBeds} disabled={saving}>
            {saving ? 'Saving…' : '💾 Save Bed Counts'}
          </button>
        </div>

        {/* Department toggles */}
        <div>
          <p className="text-xs text-muted mb-2" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>Departments</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
            {h.departments.map(d => (
              <div key={d.name} className="flex items-center justify-between" style={{ padding: '.4rem .75rem', background: 'var(--bg)', borderRadius: '8px' }}>
                <span style={{ fontSize: '.875rem', fontWeight: 500 }}>{d.name}</span>
                <button
                  className={`btn btn-sm ${d.available ? 'btn-ghost' : 'btn-primary'}`}
                  onClick={() => toggleDept(d.name, d.available)}
                  disabled={toggling === d.name}
                  style={{ minWidth: '80px' }}
                >
                  {toggling === d.name ? '…' : d.available ? '🔒 Close' : '✅ Open'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────
export default function HospitalDashboard() {
  const toast = useToast();
  const [hospitals,   setHospitals]   = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [activeTab,   setActiveTab]   = useState('hospitals');

  const load = useCallback(async () => {
    try {
      const [h, e] = await Promise.all([api.getHospitals(), api.getEmergencies()]);
      setHospitals(h); setEmergencies(e);
    } catch (err) { toast(err.message, 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  async function updateStatus(id, status) {
    try {
      await api.updateEmergencyStatus(id, status);
      toast(`✅ Emergency marked as ${status}`);
      load();
    } catch (e) { toast(e.message, 'error'); }
  }

  const openEmergencies = emergencies.filter(e => e.status !== 'resolved').length;

  if (loading) return <div className="spinner" />;

  return (
    <div className="container page">
      <div className="sec-head flex items-start justify-between flex-wrap gap-2">
        <div>
          <h2>🏥 Hospital Staff Dashboard</h2>
          <p><span className="live-dot" style={{ marginRight: '.4rem' }} />Live · auto-refreshes every 20 s</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load}>↻ Refresh</button>
      </div>

      {/* System summary */}
      <div className="grid-4 mb-3">
        <div className="stat">
          <span className="stat-label">Hospitals</span>
          <span className="stat-val teal">{hospitals.length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Total ICU Beds</span>
          <span className={`stat-val ${hospitals.reduce((a,h)=>a+h.icuBeds,0)===0?'red':'green'}`}>
            {hospitals.reduce((a,h)=>a+h.icuBeds,0)}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Total Emr Beds</span>
          <span className={`stat-val ${hospitals.reduce((a,h)=>a+h.emergencyBeds,0)===0?'red':'green'}`}>
            {hospitals.reduce((a,h)=>a+h.emergencyBeds,0)}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Open Emergencies</span>
          <span className={`stat-val ${openEmergencies>0?'red':'teal'}`}>{openEmergencies}</span>
        </div>
      </div>

      {openEmergencies > 0 && (
        <div className="alert alert-error mb-2">
          🚨 {openEmergencies} active emergency report{openEmergencies !== 1 ? 's' : ''} require attention
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab==='hospitals'?'active':''}`}  onClick={()=>setActiveTab('hospitals')}>
          Hospital Controls
        </button>
        <button className={`tab ${activeTab==='emergencies'?'active':''}`} onClick={()=>setActiveTab('emergencies')}>
          Emergencies {openEmergencies > 0 && <span className="badge bg-red" style={{ marginLeft: '.4rem' }}>{openEmergencies}</span>}
        </button>
      </div>

      {activeTab === 'hospitals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {hospitals.map(h => <HospitalManageCard key={h.id} hospital={h} onRefresh={load} />)}
        </div>
      )}

      {activeTab === 'emergencies' && (
        <div>
          {emergencies.length === 0 && (
            <div className="text-center" style={{ padding: '3rem' }}>
              <p style={{ fontSize: '2rem' }}>✅</p>
              <p className="text-muted mt-1">No emergencies reported yet</p>
            </div>
          )}
          {/* Active first, then resolved */}
          {[...emergencies].sort((a,b) => a.status === 'resolved' ? 1 : -1).map(em => (
            <div key={em.id} className={`emg-row ${em.severity}`}>
              <div style={{ flex: 1 }}>
                <div className="flex items-center gap-1 mb-1 flex-wrap">
                  <span className={`badge ${em.severity==='severe'?'bg-red':em.severity==='moderate'?'bg-amber':'bg-green'}`}>
                    {em.severity.toUpperCase()}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '.9rem' }}>📍 {em.location}</span>
                  {em.assignedAmbulance && <span className="badge bg-teal">🚑 {em.assignedAmbulance}</span>}
                </div>
                {em.description && <p className="text-sm text-muted mb-1">{em.description}</p>}
                <p className="text-xs text-muted">
                  Reporter: {em.reporterName}
                  {em.contactNumber && ` · 📞 ${em.contactNumber}`}
                  {' · '}{new Date(em.reportedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-col gap-1 items-start" style={{ minWidth: '120px' }}>
                <span className={`badge ${em.status==='resolved'?'bg-green':em.status==='acknowledged'?'bg-amber':'bg-red'}`}>
                  {em.status}
                </span>
                {em.status === 'active' && (
                  <button className="btn btn-sm btn-outline" onClick={() => updateStatus(em.id, 'acknowledged')}>
                    Acknowledge
                  </button>
                )}
                {em.status === 'acknowledged' && (
                  <button className="btn btn-sm btn-primary" onClick={() => updateStatus(em.id, 'resolved')}>
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
