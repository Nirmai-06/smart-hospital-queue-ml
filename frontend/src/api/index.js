// api/index.js — centralised HTTP client for all backend calls
const BASE = 'http://localhost:5000';

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data;
}

export const api = {
  // Hospitals
  getHospitals:        ()          => req('GET',  '/hospitals'),
  getHospital:         (id)        => req('GET',  `/hospitals/${id}`),
  updateBeds:          (id, body)  => req('POST', `/hospitals/${id}/beds`, body),
  updateDepartment:    (id, body)  => req('POST', `/hospitals/${id}/department`, body),

  // Tokens
  issueToken:          (body)      => req('POST', '/token', body),
  getTokens:           (hId)       => req('GET',  `/tokens/${hId}`),
  advanceToken:        (hId)       => req('POST', `/tokens/advance/${hId}`),

  // Emergencies
  reportEmergency:     (body)      => req('POST', '/emergency', body),
  getEmergencies:      ()          => req('GET',  '/emergencies'),
  updateEmergencyStatus:(id, stat) => req('PATCH', `/emergency/${id}/status`, { status: stat }),

  // Ambulance
  requestAmbulance:    (body)      => req('POST', '/emergency/ambulance/request', body),
};
