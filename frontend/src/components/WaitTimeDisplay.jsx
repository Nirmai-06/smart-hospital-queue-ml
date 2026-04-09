// Shows wait time with colour-coded progress bar
export default function WaitTimeDisplay({ waitMinutes, avgConsultationTime, currentToken, totalTokensIssued }) {
  const ahead  = Math.max(0, totalTokensIssued - currentToken);
  const pct    = Math.min(100, (waitMinutes / 90) * 100);
  const color  = waitMinutes < 20 ? 'var(--teal)' : waitMinutes < 50 ? 'var(--amber)' : 'var(--red)';
  const label  = waitMinutes < 20 ? 'Short wait' : waitMinutes < 50 ? 'Moderate wait' : 'Long wait';

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>
          Estimated Wait
        </span>
        <span style={{ fontFamily: 'Space Grotesk', fontWeight: 700, color, fontSize: '1.15rem' }}>
          {waitMinutes} min
        </span>
      </div>
      <div className="wait-bar">
        <div className="wait-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-muted">{ahead} people ahead · {avgConsultationTime} min/patient</span>
        <span className="text-xs" style={{ color, fontWeight: 600 }}>{label}</span>
      </div>
    </div>
  );
}
