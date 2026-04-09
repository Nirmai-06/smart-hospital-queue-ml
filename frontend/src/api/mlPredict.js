// src/api/mlPredict.js
// ============================================================
// ML Wait Time Prediction — API helper
// Calls the Flask ML backend running on port 5001
// ============================================================
 
// Department name → integer (must match your Python training data)
export const DEPARTMENT_ENCODING = {
  "General Medicine": 0,
  "Orthopedic":       1,
  "Cardiology":       2,
  "Emergency":        3,
  "Pediatrics":       4,
};
 
const ML_BASE = "http://localhost:5001";
 
/**
 * Predict patient wait time using the ML model.
 *
 * @param {object} params
 * @param {number} params.patients_ahead         - How many patients are ahead in queue
 * @param {number} params.doctors_available      - Number of active doctors in department
 * @param {number} params.avg_consultation_time  - Average minutes per consultation
 * @param {number} params.severity_level         - 1 (normal), 2 (moderate), 3 (emergency)
 * @param {string} params.department             - Department name (string, e.g. "Cardiology")
 *
 * @returns {Promise<{ predicted_wait_time: number, unit: string, confidence_label: string }>}
 */
export async function predictWaitTime({
  patients_ahead,
  doctors_available,
  avg_consultation_time,
  severity_level,
  department,
}) {
  const response = await fetch(`${ML_BASE}/predict`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      patients_ahead,
      doctors_available,
      avg_consultation_time,
      severity_level,
      department,   // Flask accepts the string name directly
    }),
  });
 
  const data = await response.json();
 
  if (!response.ok) {
    throw new Error(data.error || `ML API error: ${response.status}`);
  }
 
  return data;
  // Returns: { predicted_wait_time: 45.4, unit: "minutes", confidence_label: "Moderate wait" }
}