"""
train_model.py
==============
Trains a Random Forest Regressor on the generated dataset.
Outputs:
  - model/wait_time_model.pkl   (trained model)
  - model/feature_names.pkl     (column order for inference)
Run after generate_dataset.py
"""
 
import pandas as pd
import numpy as np
import joblib
import os
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error
 
# ── Load dataset ──────────────────────────────────────────────────────────────
df = pd.read_csv("data/hospital_wait_times.csv")
 
FEATURES = ["patients_ahead", "doctors_available", "avg_consultation_time",
            "severity_level", "department"]
TARGET   = "wait_time"
 
X = df[FEATURES]
y = df[TARGET]
 
# ── Train / test split  (80 % train, 20 % test) ───────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)
print(f"Training samples : {len(X_train)}")
print(f"Testing  samples : {len(X_test)}")
 
# ── Train Random Forest ───────────────────────────────────────────────────────
#   n_estimators: number of decision trees (100 is a solid default)
#   max_depth   : limits tree depth to reduce overfitting
#   random_state: reproducibility
model = RandomForestRegressor(
    n_estimators=100,
    max_depth=10,
    random_state=42,
    n_jobs=-1        # use all CPU cores for speed
)
model.fit(X_train, y_train)
print("\n✅  Model trained!")
 
# ── Evaluate ──────────────────────────────────────────────────────────────────
y_pred = model.predict(X_test)
 
mae  = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))
 
print(f"\n── Accuracy Metrics (on test set) ──")
print(f"  MAE  (Mean Absolute Error) : {mae:.2f} minutes")
print(f"  RMSE (Root Mean Sq. Error) : {rmse:.2f} minutes")
print(f"  R²   Score                 : {model.score(X_test, y_test):.4f}")
 
# ── Feature importance (insight) ─────────────────────────────────────────────
print(f"\n── Feature Importances ──")
for feat, imp in sorted(zip(FEATURES, model.feature_importances_),
                         key=lambda x: -x[1]):
    bar = "█" * int(imp * 40)
    print(f"  {feat:<25} {bar}  ({imp:.3f})")
 
# ── Save model ────────────────────────────────────────────────────────────────
os.makedirs("model", exist_ok=True)
joblib.dump(model,   "model/wait_time_model.pkl")
joblib.dump(FEATURES, "model/feature_names.pkl")
 
print(f"\n✅  Model saved  →  model/wait_time_model.pkl")
print(f"✅  Feature list →  model/feature_names.pkl")
 
# ── Quick sanity-check prediction ────────────────────────────────────────────
sample = pd.DataFrame([{
    "patients_ahead":        15,
    "doctors_available":     3,
    "avg_consultation_time": 10,
    "severity_level":        2,    # moderate
    "department":            0     # General Medicine
}])
pred = model.predict(sample)[0]
print(f"\n── Sample prediction ──")
print(f"  Input : 15 patients ahead, 3 doctors, 10 min/patient, moderate severity")
print(f"  Output: {pred:.1f} minutes estimated wait")