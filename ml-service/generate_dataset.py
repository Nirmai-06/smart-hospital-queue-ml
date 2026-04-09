"""
generate_dataset.py
===================
Creates a realistic synthetic dataset for hospital wait time prediction.
Run this first — it produces: data/hospital_wait_times.csv
"""
 
import numpy as np
import pandas as pd
import os
 
# ── Reproducibility ──────────────────────────────────────────────────────────
np.random.seed(42)
N = 500   # number of rows (feel free to increase)
 
# ── Department list (matches your hospitals.json) ────────────────────────────
DEPARTMENTS = ["General Medicine", "Orthopedic", "Cardiology", "Emergency", "Pediatrics"]
DEPT_INDEX  = {d: i for i, d in enumerate(DEPARTMENTS)}   # encode to integer
 
# ── Generate raw features ─────────────────────────────────────────────────────
patients_ahead        = np.random.randint(0, 40, N)           # 0–39 patients
doctors_available     = np.random.randint(1, 6, N)            # 1–5 doctors
avg_consultation_time = np.random.randint(5, 25, N)           # 5–25 min/patient
severity_level        = np.random.choice([1, 2, 3], N,        # 1=normal, 2=moderate, 3=emergency
                                         p=[0.6, 0.3, 0.1])
department            = np.random.choice(DEPARTMENTS, N)
department_encoded    = np.array([DEPT_INDEX[d] for d in department])
 
# ── Realistic wait_time formula ───────────────────────────────────────────────
#   Base wait  = (patients_ahead / doctors_available) × avg_consultation_time
#   Severity boost: emergencies are seen much faster
#   Noise: ±10% randomness to mimic real variability
 
base_wait = (patients_ahead / doctors_available) * avg_consultation_time
 
severity_multiplier = np.where(severity_level == 3, 0.3,   # emergency → bumped to front
                      np.where(severity_level == 2, 0.7,   # moderate  → some priority
                               1.0))                        # normal    → standard queue
 
noise    = np.random.normal(0, 3, N)                        # ±3 min noise
wait_raw = base_wait * severity_multiplier + noise
 
# Clamp to realistic bounds (1 min minimum, 120 min maximum)
wait_time = np.clip(wait_raw, 1, 120).round(1)
 
# ── Assemble DataFrame ────────────────────────────────────────────────────────
df = pd.DataFrame({
    "patients_ahead":        patients_ahead,
    "doctors_available":     doctors_available,
    "avg_consultation_time": avg_consultation_time,
    "severity_level":        severity_level,
    "department":            department_encoded,   # integer encoding
    "wait_time":             wait_time,
})
 
# ── Save ──────────────────────────────────────────────────────────────────────
os.makedirs("data", exist_ok=True)
df.to_csv("data/hospital_wait_times.csv", index=False)
 
print(f"✅  Dataset saved  →  data/hospital_wait_times.csv")
print(f"    Rows   : {len(df)}")
print(f"    Columns: {list(df.columns)}")
print(f"\n── First 5 rows ──")
print(df.head())
print(f"\n── Target (wait_time) stats ──")
print(df["wait_time"].describe().round(2))