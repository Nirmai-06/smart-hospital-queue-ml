const express = require('express');
const router  = express.Router();
const store   = require('../store');

// POST /token — issue a new queue token
router.post('/', (req, res) => {
  const { hospitalId, patientName, department } = req.body;
  if (!hospitalId) return res.status(400).json({ error: 'hospitalId is required' });

  const hospital = store.getHospitalById(hospitalId);
  if (!hospital) return res.status(404).json({ error: 'Hospital not found' });

  const tokenNumber  = store.issueToken(hospitalId);
  const peopleAhead  = Math.max(0, tokenNumber - hospital.currentToken - 1);
  const waitMinutes  = peopleAhead * hospital.avgConsultationTime;

  const record = {
    id:           `tok-${Date.now()}`,
    hospitalId,
    hospitalName: hospital.name,
    tokenNumber,
    patientName:  patientName  || 'Anonymous',
    department:   department   || 'General Medicine',
    issuedAt:     new Date().toISOString(),
    estimatedWaitMinutes: waitMinutes,
    status: 'waiting'
  };

  store.addTokenRecord(record);
  res.json({ success: true, token: record });
});

// GET /tokens/:hospitalId — list tokens for a hospital
router.get('/:hospitalId', (req, res) => {
  res.json(store.getTokensByHospital(req.params.hospitalId));
});

// POST /tokens/advance/:hospitalId — advance the serving counter
router.post('/advance/:hospitalId', (req, res) => {
  const h = store.advanceToken(req.params.hospitalId);
  if (!h) return res.status(404).json({ error: 'Hospital not found' });
  res.json({ success: true, currentToken: h.currentToken, totalTokensIssued: h.totalTokensIssued });
});

module.exports = router;
