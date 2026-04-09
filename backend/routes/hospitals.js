const express = require('express');
const router  = express.Router();
const store   = require('../store');

function withMeta(h) {
  return {
    ...h,
    estimatedWaitMinutes: Math.max(0, h.totalTokensIssued - h.currentToken) * h.avgConsultationTime,
    availableAmbulances:  h.ambulances.filter(a => a.available).length
  };
}

// GET /hospitals
router.get('/', (_, res) => res.json(store.getHospitals().map(withMeta)));

// GET /hospitals/:id
router.get('/:id', (req, res) => {
  const h = store.getHospitalById(req.params.id);
  if (!h) return res.status(404).json({ error: 'Hospital not found' });
  res.json(withMeta(h));
});

// POST /hospitals/:id/beds  — update bed counts
router.post('/:id/beds', (req, res) => {
  const h = store.updateBeds(req.params.id, req.body);
  if (!h) return res.status(404).json({ error: 'Hospital not found' });
  res.json({ success: true, icuBeds: h.icuBeds, emergencyBeds: h.emergencyBeds });
});

// POST /hospitals/:id/department  — toggle department
router.post('/:id/department', (req, res) => {
  const { departmentName, available } = req.body;
  const h = store.updateDepartment(req.params.id, departmentName, available);
  if (!h) return res.status(404).json({ error: 'Hospital not found' });
  res.json({ success: true, department: h.departments.find(d => d.name === departmentName) });
});

module.exports = router;
