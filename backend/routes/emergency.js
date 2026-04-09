const express = require('express');
const router  = express.Router();
const store   = require('../store');

// POST /emergency — report a new emergency
router.post('/', (req, res) => {
  const { location, severity, description, reporterName, contactNumber, hospitalId } = req.body;
  if (!location || !severity)
    return res.status(400).json({ error: 'location and severity are required' });

  const alert = {
    id:             `emg-${Date.now()}`,
    location,
    severity,            // mild | moderate | severe
    description:    description    || '',
    reporterName:   reporterName   || 'Anonymous',
    contactNumber:  contactNumber  || '',
    hospitalId:     hospitalId     || null,
    reportedAt:     new Date().toISOString(),
    status:         'active',       // active | acknowledged | resolved
    assignedAmbulance: null
  };

  store.addEmergency(alert);
  res.json({ success: true, alert });
});

// GET /emergencies
router.get('/', (_, res) => res.json(store.getEmergencies()));

// PATCH /emergency/:id/status — update status
router.patch('/:id/status', (req, res) => {
  const e = store.updateEmergencyStatus(req.params.id, req.body.status);
  if (!e) return res.status(404).json({ error: 'Emergency not found' });
  res.json({ success: true, emergency: e });
});

// POST /emergency/ambulance/request — dispatch nearest ambulance
router.post('/ambulance/request', (req, res) => {
  const { emergencyId, hospitalId } = req.body;
  if (!emergencyId) return res.status(400).json({ error: 'emergencyId is required' });

  const emergency = store.getEmergencyById(emergencyId);
  if (!emergency) return res.status(404).json({ error: 'Emergency not found' });

  const found = store.findAvailableAmbulance(hospitalId || null);
  if (!found) return res.status(503).json({ error: 'No ambulances available right now' });

  const { hospital, ambulance } = found;
  store.dispatchAmbulance(hospital.id, ambulance.id, emergencyId);

  const eta = Math.floor(Math.random() * 12) + 6;   // 6–18 min ETA

  res.json({
    success: true,
    ambulanceId:              ambulance.id,
    hospitalName:             hospital.name,
    estimatedArrivalMinutes:  eta,
    message: `🚑 Ambulance ${ambulance.id} dispatched from ${hospital.name}. ETA: ${eta} min`
  });
});

module.exports = router;
