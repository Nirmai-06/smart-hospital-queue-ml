// src/components/WaitTimeML.jsx
// ============================================================
// Drop-in replacement / companion for WaitTimeDisplay.jsx
// Uses the ML model to predict wait time instead of simple math
// ============================================================
import { useState, useEffect } from "react";
import { predictWaitTime } from "../api/mlpredict";
 
/**
 * Props mirror what HospitalDetails / HospitalDashboard already has:
 *   hospital        — full hospital object from your existing API
 *   selectedDeptName — name of the department the user chose (string)
 *   severityLevel   — 1 | 2 | 3  (pass from token-issue form or default to 1)
 */
export default function WaitTimeML({ hospital, selectedDeptName, severityLevel = 1 }) {
  const [prediction,  setPrediction]  = useState(null);   // { predicted_wait_time, confidence_label }
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState(null);
 
  // Re-predict whenever the relevant inputs change
  useEffect(() => {
    if (!hospital || !selectedDeptName) return;
 
    // Find the selected department object
    const dept = hospital.departments?.find(d => d.name === selectedDeptName);
    if (!dept) return;
 
    const patientsAhead = Math.max(0, hospital.totalTokensIssued - hospital.currentToken);
 
    setLoading(true);
    setError(null);
 
    predictWaitTime({
      patients_ahead:        patientsAhead,
      doctors_available:     dept.doctors || 1,
      avg_consultation_time: hospital.avgConsultationTime,
      severity_level:        severityLevel,
      department:            selectedDeptName,
    })
      .then(data  => setPrediction(data))
      .catch(err  => setError(err.message))
      .finally(() => setLoading(false));
 
  }, [hospital, selectedDeptName, severityLevel]);
 
  // ── Colour coding (same logic as WaitTimeDisplay) ──────────────────────────
  const waitMin  = prediction?.predicted_wait_time ?? 0;
  const pct      = Math.min(100, (waitMin / 90) * 100);
  const color    = waitMin < 20 ? "var(--teal)" : waitMin < 50 ? "var(--amber)" : "var(--red)";
  const label    = prediction?.confidence_label ?? "";
 
  // ── Render ─────────────────────────────────────────────────────────────────
  if (!hospital || !selectedDeptName) return null;
 
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span
          className="text-xs text-muted"
          style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em" }}
        >
          ML Predicted Wait
        </span>
 
        {loading && (
          <span className="text-xs text-muted" style={{ fontStyle: "italic" }}>
            Calculating…
          </span>
        )}
 
        {error && (
          <span className="text-xs" style={{ color: "var(--red)" }}>
            ⚠ {error}
          </span>
        )}
 
        {!loading && !error && prediction && (
          <span style={{ fontFamily: "Space Grotesk", fontWeight: 700, color, fontSize: "1.15rem" }}>
            {waitMin} min
          </span>
        )}
      </div>
 
      {/* Progress bar */}
      {!loading && !error && prediction && (
        <>
          <div className="wait-bar">
            <div className="wait-fill" style={{ width: `${pct}%`, background: color }} />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs text-muted">
              🤖 ML model · {selectedDeptName}
            </span>
            <span className="text-xs" style={{ color, fontWeight: 600 }}>
              {label}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
 
// ── Usage example (paste into HospitalDetails.jsx) ─────────────────────────
/*
import WaitTimeML from "../components/WaitTimeML";
 
// Inside your component JSX, replace or add alongside WaitTimeDisplay:
<WaitTimeML
  hospital={hospital}
  selectedDeptName={selectedDept?.name ?? hospital.departments[0]?.name}
  severityLevel={severity}   // from your token form: 1 | 2 | 3
/>
*/