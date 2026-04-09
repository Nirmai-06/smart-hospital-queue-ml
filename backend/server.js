// ============================================================
// Smart Hospital Queue Assistance System — Express Server
// ============================================================
const express = require('express');
const cors    = require('cors');
const app     = express();
const PORT    = 5000;

app.use(cors());
app.use(express.json());

const hospitalRoutes  = require('./routes/hospitals');
const tokenRoutes     = require('./routes/tokens');
const emergencyRoutes = require('./routes/emergency');

app.use('/hospitals',   hospitalRoutes);
app.use('/token',       tokenRoutes);
app.use('/tokens',      tokenRoutes);
app.use('/emergencies', emergencyRoutes);
app.use('/emergency',   emergencyRoutes);

app.get('/', (_, res) => res.json({ status: 'Hospital Queue API', version: '2.0' }));

app.listen(PORT, () =>
  console.log(`\n🏥  Hospital Queue API  →  http://localhost:${PORT}\n`)
);
