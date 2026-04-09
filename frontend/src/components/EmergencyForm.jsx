import { useState } from 'react';
import { api } from '../api';
import { useToast } from './Toast';

const SEVERITY_INFO = {
  mild:     { label: '🟢 Mild',     desc: 'Minor, no immediate danger',          cls: 'bg-green' },
  moderate: { label: '🟡 Moderate', desc: 'Medical attention needed soon',        cls: 'bg-amber' },
  severe:   { label: '🔴 Severe',   desc: 'Life threatening — ambulance advised', cls: 'bg-red'   },
};

export default function EmergencyForm({ hospitals = [] }) {
  const toast = useToast();
  const [form, setForm] = useState({ reporterName: '', contactNumber: '', location: '', severity: 'moderate', description: '', hospitalId: '' });
  const [loading, setLoading]     = useState(false);
  const [emergency, setEmergency] = useState(null);
  const [ambResult, setAmbResult] = useState(null);
  const [ambLoading, setAmbLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    if (!form.location.trim()) return;
    setLoading(true);
    try {
      const data = await api.reportEmergency(form);
      setEmergency(data.alert);
      toast('🚨 Emergency reported!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function requestAmb() {
    setAmbLoading(true);
    try {
      const data = await api.requestAmbulance({ emergencyId: emergency.id, hospitalId: form.hospitalId || undefined });
      setAmbResult(data);
      toast(`🚑 ${data.message}`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setAmbLoading(false);
    }
  }

  function reset() { setEmergency(null); setAmbResult(null); setForm({ reporterName: '', contactNumber: '', location: '', severity: 'moderate', description: '', hospitalId: '' }); }

  if (emergency) return (
    <div>
      <div className="alert alert-success mb-2">
        ✅ Emergency reported · ID: <strong>{emergency.id}</strong>
      </div>

      {emergency.severity === 'severe' && !ambResult && (
        <div style={{ background: '#450a0a', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem' }}>
          <p style={{ color: '#fca5a5', fontWeight: 700, marginBottom: '.75rem', fontSize: '1rem' }}>
            ⚠️ Severe emergency — Ambulance recommended immediately
          </p>
          <button className="btn btn-red btn-xl w-full" onClick={requestAmb} disabled={ambLoading}>
            {ambLoading ? 'Dispatching…' : '🚑 Request Ambulance Now'}
          </button>
        </div>
      )}

      {ambResult && (
        <div className="amb-dispatch">
          <p style={{ fontSize: '.8rem', opacity: .8, marginBottom: '.25rem' }}>AMBULANCE DISPATCHED</p>
          <div className="flex items-center gap-2 mb-1">
            <span style={{ fontSize: '2.5rem' }}>🚑</span>
            <div>
              <p style={{ fontWeight: 700, fontSize: '1.05rem' }}>{ambResult.ambulanceId}</p>
              <p style={{ fontSize: '.85rem', opacity: .85 }}>from {ambResult.hospitalName}</p>
            </div>
          </div>
          <p style={{ fontSize: '.8rem', opacity: .7, marginBottom: '.5rem' }}>ETA</p>
          <p className="amb-eta">{ambResult.estimatedArrivalMinutes} min</p>
        </div>
      )}

      <div className="divider" />
      <button className="btn btn-ghost btn-sm" onClick={reset}>← Report another emergency</button>
    </div>
  );

  return (
    <form onSubmit={submit}>
      <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
        <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
          <label className="label">Your Name</label>
          <input className="input" placeholder="Anonymous" value={form.reporterName} onChange={e => set('reporterName', e.target.value)} />
        </div>
        <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
          <label className="label">Contact Number</label>
          <input className="input" placeholder="+91 98765 43210" value={form.contactNumber} onChange={e => set('contactNumber', e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label className="label">Location / Address *</label>
        <input className="input" placeholder="e.g. Anna Salai near Bus Stop 12, Chennai" value={form.location} onChange={e => set('location', e.target.value)} required />
      </div>

      <div className="form-group">
        <label className="label">Severity *</label>
        <div className="flex flex-wrap gap-1 mb-1">
          {Object.entries(SEVERITY_INFO).map(([val, info]) => (
            <button
              key={val} type="button"
              className={`btn btn-sm ${form.severity === val ? 'btn-primary' : 'btn-ghost'}`}
              style={form.severity === val && val === 'severe' ? { background: 'var(--red)' } :
                     form.severity === val && val === 'mild'   ? { background: 'var(--teal)' } : {}}
              onClick={() => set('severity', val)}
            >
              {info.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">{SEVERITY_INFO[form.severity].desc}</p>
      </div>

      <div className="form-group">
        <label className="label">Description</label>
        <textarea className="textarea" placeholder="Briefly describe the situation…" value={form.description} onChange={e => set('description', e.target.value)} />
      </div>

      <div className="form-group">
        <label className="label">Nearest Hospital (optional)</label>
        <select className="select" value={form.hospitalId} onChange={e => set('hospitalId', e.target.value)}>
          <option value="">— Select hospital —</option>
          {hospitals.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </div>

      <button type="submit" className={`btn ${form.severity === 'severe' ? 'btn-red' : 'btn-primary'} btn-xl w-full`} disabled={loading}>
        {loading ? 'Reporting…' : '🚨 Report Emergency'}
      </button>
    </form>
  );
}
