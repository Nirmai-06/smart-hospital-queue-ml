import { useNavigate } from 'react-router-dom';

function WaitBadge({ mins }) {
  if (mins < 20)  return <span className="badge bg-green">{mins} min wait</span>;
  if (mins < 50)  return <span className="badge bg-amber">{mins} min wait</span>;
  return              <span className="badge bg-red">{mins} min wait</span>;
}

export default function HospitalCard({ hospital: h }) {
  const navigate = useNavigate();

  return (
    <div className="card" onClick={() => navigate(`/hospitals/${h.id}`)} style={{ cursor: 'pointer' }}>
      <div className="card-strip" />
      <div className="card-body">

        <div className="flex items-start justify-between gap-1 mb-2">
          <div>
            <h3 style={{ fontSize: '1.05rem', marginBottom: '.2rem' }}>{h.name}</h3>
            <p className="text-xs text-muted">📍 {h.address}</p>
          </div>
          <WaitBadge mins={h.estimatedWaitMinutes} />
        </div>

        {/* 4-col stat grid */}
        <div className="grid-4 mb-2">
          <div className="stat">
            <span className="stat-label">Serving</span>
            <span className="stat-val teal">{h.currentToken}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Issued</span>
            <span className="stat-val">{h.totalTokensIssued}</span>
          </div>
          <div className="stat">
            <span className="stat-label">ICU Beds</span>
            <span className={`stat-val ${h.icuBeds > 0 ? 'green' : 'red'}`}>{h.icuBeds}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Emr Beds</span>
            <span className={`stat-val ${h.emergencyBeds > 3 ? 'green' : h.emergencyBeds > 0 ? 'amber' : 'red'}`}>{h.emergencyBeds}</span>
          </div>
        </div>

        {/* Availability badges */}
        <div className="flex flex-wrap gap-1 mb-2">
          <span className={`badge ${h.availableAmbulances > 0 ? 'bg-teal' : 'bg-red'}`}>
            {h.availableAmbulances} Ambulance{h.availableAmbulances !== 1 ? 's' : ''}
          </span>
          {h.departments.filter(d => d.available).slice(0,3).map(d => (
            <span key={d.name} className="badge bg-green">{d.name}</span>
          ))}
          {h.departments.filter(d => !d.available).slice(0,2).map(d => (
            <span key={d.name} className="badge bg-red">{d.name}</span>
          ))}
        </div>

        <button
          className="btn btn-outline w-full"
          onClick={e => { e.stopPropagation(); navigate(`/hospitals/${h.id}`); }}
        >
          View Details & Book Token →
        </button>
      </div>
    </div>
  );
}
