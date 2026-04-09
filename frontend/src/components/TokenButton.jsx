import { useState } from 'react';
import { api } from '../api';
import { useToast } from './Toast';

export default function TokenButton({ hospital, onTokenIssued }) {
  const toast = useToast();
  const [open, setOpen]       = useState(false);
  const [name, setName]       = useState('');
  const [dept, setDept]       = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);

  const availDepts = (hospital?.departments || []).filter(d => d.available).map(d => d.name);

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const data = await api.issueToken({
        hospitalId:  hospital.id,
        patientName: name.trim(),
        department:  dept || availDepts[0] || 'General Medicine'
      });
      setResult(data.token);
      toast(`🎫 Token #${data.token.tokenNumber} issued!`);
      onTokenIssued?.();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  if (result) return (
    <div>
      <div className="token-display">
        <p className="token-sub">Your Token Number</p>
        <p className="token-num">#{result.tokenNumber}</p>
        <p className="token-sub">{result.department} · ~{result.estimatedWaitMinutes} min wait</p>
      </div>
      <div className="alert alert-success mt-2">
        ✅ Issued to <strong>{result.patientName}</strong> at {new Date(result.issuedAt).toLocaleTimeString()}
      </div>
      <button className="btn btn-ghost btn-sm mt-1" onClick={() => { setResult(null); setName(''); setOpen(false); }}>
        ← Get another token
      </button>
    </div>
  );

  return open ? (
    <form onSubmit={submit}>
      <div className="form-group">
        <label className="label">Your Full Name *</label>
        <input className="input" placeholder="e.g. Arjun Sharma" value={name} onChange={e => setName(e.target.value)} required />
      </div>
      <div className="form-group">
        <label className="label">Department</label>
        <select className="select" value={dept} onChange={e => setDept(e.target.value)}>
          {availDepts.map(d => <option key={d} value={d}>{d}</option>)}
          {availDepts.length === 0 && <option>No departments available</option>}
        </select>
      </div>
      <div className="flex gap-1">
        <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading || availDepts.length === 0}>
          {loading ? 'Issuing…' : '🎫 Confirm Token'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  ) : (
    <button className="btn btn-primary btn-xl w-full" onClick={() => setOpen(true)}>
      🎫 Get Queue Token
    </button>
  );
}
