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
    
    # TODO: Add SHAP explainability here in Phase 2
    explanation = {
        "base_value": 0.5,
        "features": {
            "cases_last_7_days": 0.2 if cases_last_7_days > 5 else 0.0,
            "nearby_alerts": 0.1 if nearby_alerts > 0 else 0.0
        }
    }
    
    return {
        "probability": float(probability),
        "explanation": explanation
    }
