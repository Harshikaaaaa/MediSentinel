import numpy as np
from sklearn.linear_model import LogisticRegression
import joblib
import os

MODEL_PATH = "model.joblib"

def get_or_train_model():
    if os.path.exists(MODEL_PATH):
        return joblib.load(MODEL_PATH)
    
    # Dummy training data (village_population, cases_last_7_days, nearby_alerts)
    X = np.array([
        [1000, 0, 0],
        [1000, 5, 0],
        [2000, 10, 1],
        [1500, 1, 0],
        [3000, 20, 2]
    ])
    # Labels (0 = safe, 1 = outbreak)
    y = np.array([0, 1, 1, 0, 1])
    
    model = LogisticRegression()
    model.fit(X, y)
    
    joblib.dump(model, MODEL_PATH)
    return model

def predict_outbreak(village_population: int, cases_last_7_days: int, nearby_alerts: int):
    model = get_or_train_model()
    
    X_test = np.array([[village_population, cases_last_7_days, nearby_alerts]])
    probability = model.predict_proba(X_test)[0][1]
    
    # Add SHAP explainability
    import shap
    explainer = shap.Explainer(model, np.array([[1500, 5, 0]])) # Background dataset mock
    shap_values = explainer(X_test)
    
    # Generate plain-text explanation
    base_val = shap_values.base_values[0]
    cases_impact = shap_values.values[0][1]
    alerts_impact = shap_values.values[0][2]
    
    reason = []
    if cases_impact > 0.1:
        reason.append(f"High number of cases recently (+{cases_impact:.2f} impact)")
    if alerts_impact > 0.1:
        reason.append(f"Nearby village alerts (+{alerts_impact:.2f} impact)")
        
    if not reason:
        reason.append("Normal baseline risk.")
        
    explanation = {
        "base_value": float(base_val),
        "text_explanation": " | ".join(reason),
        "features": {
            "cases_last_7_days": float(cases_impact),
            "nearby_alerts": float(alerts_impact)
        }
    }
    
    return {
        "probability": float(probability),
        "explanation": explanation
    }

# Updated by Harshika
