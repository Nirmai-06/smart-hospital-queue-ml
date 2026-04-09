# 🏥 Smart Hospital Queue Assistance System

A full-stack web app to find hospitals with the shortest wait times, book queue tokens,
report emergencies, request ambulances, and manage hospital resources.

---

## Tech Stack
| Layer    | Technology              |
|----------|-------------------------|
| Frontend | React 18 + Vite         |
| Backend  | Node.js + Express       |
| Data     | In-memory + JSON seed   |
| Routing  | React Router v6         |

---

## Project Structure

```
hospital-queue/
├── backend/
│   ├── data/
│   │   └── hospitals.json        ← seed data (4 hospitals)
│   ├── routes/
│   │   ├── hospitals.js          ← GET /hospitals, PATCH /beds, /department
│   │   ├── tokens.js             ← POST /token, GET /tokens/:id, advance
│   │   └── emergency.js          ← POST /emergency, ambulance dispatch
│   ├── store.js                  ← in-memory data store
│   ├── server.js                 ← Express entry point (port 5000)
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── api/index.js           ← all fetch() calls to backend
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── Toast.jsx          ← toast notification system
    │   │   ├── HospitalCard.jsx
    │   │   ├── TokenButton.jsx
    │   │   ├── WaitTimeDisplay.jsx
    │   │   └── EmergencyForm.jsx
    │   ├── pages/
    │   │   ├── Home.jsx           ← landing + live summary bar
    │   │   ├── HospitalList.jsx   ← search, sort, auto-refresh
    │   │   ├── HospitalDetails.jsx← tabs: overview / departments / queue list
    │   │   ├── EmergencyReport.jsx
    │   │   └── HospitalDashboard.jsx ← staff panel: beds, depts, tokens, emergencies
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css              ← full design system
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Quick Start

### 1. Start the backend

```bash
cd backend
npm install
node server.js
# → http://localhost:5000
```

### 2. Start the frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## API Endpoints

| Method | Endpoint                         | Description                        |
|--------|----------------------------------|------------------------------------|
| GET    | /hospitals                       | List all hospitals + wait times    |
| GET    | /hospitals/:id                   | Single hospital detail             |
| POST   | /hospitals/:id/beds              | Update ICU/Emergency bed counts    |
| POST   | /hospitals/:id/department        | Toggle department availability     |
| POST   | /token                           | Issue a queue token                |
| GET    | /tokens/:hospitalId              | Get all tokens for a hospital      |
| POST   | /tokens/advance/:hospitalId      | Advance serving counter by 1       |
| POST   | /emergency                       | Report a new emergency             |
| GET    | /emergencies                     | List all emergencies               |
| PATCH  | /emergency/:id/status            | Update emergency status            |
| POST   | /emergency/ambulance/request     | Dispatch nearest available ambulance|

---

## Features at a Glance

| Feature                   | Details                                                   |
|---------------------------|-----------------------------------------------------------|
| Queue Token System        | Issue tokens, see who's ahead, live wait estimate         |
| Wait Time Formula         | `(totalIssued - currentToken) × avgConsultationTime`      |
| Emergency Reporting       | Mild / Moderate / Severe, with location & contact info    |
| Ambulance Dispatch        | Finds nearest available ambulance, shows ETA (6–18 min)  |
| Bed Availability          | ICU + Emergency beds with stepper controls in dashboard   |
| Department Management     | Toggle Open/Closed per department from dashboard          |
| Live Refresh              | Hospital list refreshes every 15 s; dashboard every 20 s  |
| Toast Notifications       | Success/error feedback on every action                    |
| Search & Sort             | Search hospitals by name/address; sort by wait/beds/queue |

---

## Sample Hospitals (seed data)

| Hospital              | Avg Consult | ICU | Emergency | Ambulances |
|-----------------------|-------------|-----|-----------|------------|
| City General Hospital | 10 min      | 5   | 8         | 3          |
| Apollo Specialty      | 15 min      | 12  | 15        | 5          |
| Fortis Malar Hospital | 12 min      | 2   | 4         | 1          |
| SIMS Hospital         | 8 min       | 9   | 11        | 4          |

---

## Emergency Numbers (India)
- **108** — National Ambulance Service
- **112** — Emergency Services Helpline
