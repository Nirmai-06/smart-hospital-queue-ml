"""
app.py  —  ML Wait Time Prediction API
=======================================
Endpoints:
  GET  /           → health check
  POST /predict    → returns predicted wait time
 
Start with:
  python app.py
 
Department encoding (must match generate_dataset.py):
  0 = General Medicine
  1 = Orthopedic
  2 = Cardiology
  3 = Emergency
  4 = Pediatrics
"""
 
from flask import Flask, request, jsonify
import joblib
import pandas as pd
import os
 
app = Flask(__name__)
 
# ── Load model once at startup ────────────────────────────────────────────────
MODEL_PATH    = os.path.join(os.path.dirname(__file__), "model", "wait_time_model.pkl")
FEATURES_PATH = os.path.join(os.path.dirname(__file__), "model", "feature_names.pkl")
 
model        = joblib.load(MODEL_PATH)
feature_names = joblib.load(FEATURES_PATH)
 
# Department name → integer mapping (same order as training)
DEPARTMENT_MAP = {
    "General Medicine": 0,
    "Orthopedic":       1,
    "Cardiology":       2,
    "Emergency":        3,
    "Pediatrics":       4,
}
 
# ── CORS helper (avoids needing flask-cors package) ───────────────────────────
@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"]  = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response
 
@app.route("/predict", methods=["OPTIONS"])
def options():
    return jsonify({}), 200
 
# ── Health check ──────────────────────────────────────────────────────────────
@app.route("/", methods=["GET"])
def health():
    return jsonify({
        "status":  "ok",
        "service": "Hospital Wait Time ML API",
        "model":   "RandomForestRegressor",
        "version": "1.0"
    })
 
# ── Main prediction endpoint ──────────────────────────────────────────────────
@app.route("/predict", methods=["POST"])
def predict():
    """
    Expects JSON body:
    {
      "patients_ahead":        15,
      "doctors_available":     3,
      "avg_consultation_time": 10,
      "severity_level":        2,
      "department":            "General Medicine"   ← string or integer
    }
 
    Returns:
    {
      "predicted_wait_time": 45.4,
      "unit": "minutes",
      "confidence_label": "Moderate wait"
    }
    """
    body = request.get_json(force=True)
    if not body:
        return jsonify({"error": "Request body must be JSON"}), 400
 
    # ── Validate required fields ──────────────────────────────────────────────
    required = ["patients_ahead", "doctors_available",
                "avg_consultation_time", "severity_level", "department"]
    missing  = [f for f in required if f not in body]
    if missing:
        return jsonify({"error": f"Missing fields: {missing}"}), 422
 
    try:
        # ── Encode department (accept string name or integer) ─────────────────
        dept = body["department"]
        if isinstance(dept, str):
            if dept not in DEPARTMENT_MAP:
                return jsonify({
                    "error": f"Unknown department '{dept}'. "
                             f"Valid: {list(DEPARTMENT_MAP.keys())}"
                }), 422
            dept_encoded = DEPARTMENT_MAP[dept]
        else:
            dept_encoded = int(dept)    # already an integer
 
        # ── Build feature DataFrame (order must match training) ───────────────
        input_df = pd.DataFrame([{
            "patients_ahead":        int(body["patients_ahead"]),
            "doctors_available":     int(body["doctors_available"]),
            "avg_consultation_time": float(body["avg_consultation_time"]),
            "severity_level":        int(body["severity_level"]),
            "department":            dept_encoded,
        }])[feature_names]   # enforce column order
 
        # ── Predict ───────────────────────────────────────────────────────────
        prediction = model.predict(input_df)[0]
        wait_min   = round(float(prediction), 1)
 
        # ── Friendly label ────────────────────────────────────────────────────
        if wait_min < 20:
            label = "Short wait"
        elif wait_min < 50:
            label = "Moderate wait"
        else:
            label = "Long wait"
 
        return jsonify({
            "predicted_wait_time": wait_min,
            "unit":                "minutes",
            "confidence_label":    label,
        })
 
    except (ValueError, KeyError) as e:
        return jsonify({"error": f"Invalid input: {str(e)}"}), 422
    except Exception as e:
        return jsonify({"error": f"Prediction failed: {str(e)}"}), 500
 
 
if __name__ == "__main__":
    print("\n🤖  ML Wait Time API  →  http://localhost:5001\n")
    # Port 5001 to avoid conflict with your existing Node backend on 5000
    app.run(debug=True, port=5001)