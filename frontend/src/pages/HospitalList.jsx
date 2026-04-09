import { useState, useEffect, useCallback } from 'react';
import HospitalCard from '../components/HospitalCard';
import { api } from '../api';

const SORT_OPTIONS = [
  { key: 'wait',   label: '⏱ Wait Time' },
  { key: 'beds',   label: '🛏 Beds' },
  { key: 'queue',  label: '🎫 Queue Size' },
  { key: 'icu',    label: '🏥 ICU Beds' },
];

export default function HospitalList() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [sort, setSort]           = useState('wait');
  const [search, setSearch]       = useState('');

  const load = useCallback(() => {
    api.getHospitals().then(setHospitals).catch(console.error).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const filtered = hospitals
    .filter(h => h.name.toLowerCase().includes(search.toLowerCase()) || h.address.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'wait')  return a.estimatedWaitMinutes - b.estimatedWaitMinutes;
      if (sort === 'beds')  return b.emergencyBeds - a.emergencyBeds;
      if (sort === 'queue') return (a.totalTokensIssued - a.currentToken) - (b.totalTokensIssued - b.currentToken);
      if (sort === 'icu')   return b.icuBeds - a.icuBeds;
      return 0;
    });

  return (
    <div className="container page">
      <div className="sec-head flex items-start justify-between flex-wrap gap-2">
        <div>
          <h2>Available Hospitals</h2>
          <p><span className="live-dot" style={{ marginRight: '.4rem' }} />Live data · auto-refreshes every 15 s</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load}>↻ Refresh</button>
      </div>

      {/* Search + sort controls */}
      <div className="flex flex-wrap gap-2 mb-2" style={{ marginBottom: '1.25rem' }}>
        <input
          className="input" placeholder="🔍 Search by name or address…"
          style={{ maxWidth: '320px' }} value={search} onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-1 flex-wrap">
          {SORT_OPTIONS.map(o => (
            <button key={o.key} className={`btn btn-sm ${sort === o.key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSort(o.key)}>
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="spinner" />}
      {!loading && filtered.length === 0 && (
        <div className="text-center" style={{ padding: '3rem' }}>
          <p style={{ fontSize: '2rem' }}>🔍</p>
          <p className="text-muted mt-1">{search ? `No hospitals match "${search}"` : 'No hospitals found. Make sure the backend is running.'}</p>
        </div>
      )}

      <div className="grid-2">
        {filtered.map(h => <HospitalCard key={h.id} hospital={h} />)}
      </div>
    </div>
  );
}
