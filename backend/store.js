// store.js - In-memory data store (initialised from JSON seed)
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data/hospitals.json');

// Deep-clone so in-memory mutations don't dirty the seed file
let hospitals    = JSON.parse(JSON.stringify(JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))));
let tokenRecords = [];
let emergencies  = [];

// ── Hospital helpers ─────────────────────────────────────────
function getHospitals()       { return hospitals; }
function getHospitalById(id)  { return hospitals.find(h => h.id === id) || null; }

function issueToken(hospitalId) {
  const h = getHospitalById(hospitalId);
  if (!h) return null;
  h.totalTokensIssued += 1;
  return h.totalTokensIssued;
}

function advanceToken(hospitalId) {
  const h = getHospitalById(hospitalId);
  if (!h) return null;
  if (h.currentToken < h.totalTokensIssued) h.currentToken += 1;
  return h;
}

function updateBeds(hospitalId, { icuBeds, emergencyBeds }) {
  const h = getHospitalById(hospitalId);
  if (!h) return null;
  if (icuBeds      !== undefined) h.icuBeds      = Number(icuBeds);
  if (emergencyBeds !== undefined) h.emergencyBeds = Number(emergencyBeds);
  return h;
}

function updateDepartment(hospitalId, departmentName, available) {
  const h = getHospitalById(hospitalId);
  if (!h) return null;
  const dept = h.departments.find(d => d.name === departmentName);
  if (dept) dept.available = available;
  return h;
}

// ── Ambulance helpers ────────────────────────────────────────
// Returns { hospital, ambulance } or null
function findAvailableAmbulance(preferredHospitalId) {
  const candidates = preferredHospitalId
    ? hospitals.filter(h => h.id === preferredHospitalId)
    : hospitals;
  for (const h of candidates) {
    const amb = h.ambulances.find(a => a.available);
    if (amb) return { hospital: h, ambulance: amb };
  }
  // fallback: search all hospitals
  for (const h of hospitals) {
    const amb = h.ambulances.find(a => a.available);
    if (amb) return { hospital: h, ambulance: amb };
  }
  return null;
}

function dispatchAmbulance(hospitalId, ambulanceId, emergencyId) {
  const h = getHospitalById(hospitalId);
  if (!h) return;
  const amb = h.ambulances.find(a => a.id === ambulanceId);
  if (amb) { amb.available = false; amb.dispatchedTo = emergencyId; }
  const emg = emergencies.find(e => e.id === emergencyId);
  if (emg) emg.assignedAmbulance = ambulanceId;
}

function availableAmbulanceCount(hospitalId) {
  const h = getHospitalById(hospitalId);
  if (!h) return 0;
  return h.ambulances.filter(a => a.available).length;
}

// ── Token helpers ────────────────────────────────────────────
function addTokenRecord(record) { tokenRecords.push(record); }
function getTokensByHospital(hospitalId) {
  return tokenRecords.filter(t => t.hospitalId === hospitalId);
}

// ── Emergency helpers ────────────────────────────────────────
function addEmergency(alert)      { emergencies.push(alert); }
function getEmergencies()         { return emergencies; }
function getEmergencyById(id)     { return emergencies.find(e => e.id === id) || null; }
function updateEmergencyStatus(id, status) {
  const e = getEmergencyById(id);
  if (e) e.status = status;
  return e;
}

module.exports = {
  getHospitals, getHospitalById,
  issueToken, advanceToken,
  updateBeds, updateDepartment,
  findAvailableAmbulance, dispatchAmbulance, availableAmbulanceCount,
  addTokenRecord, getTokensByHospital,
  addEmergency, getEmergencies, getEmergencyById, updateEmergencyStatus
};
