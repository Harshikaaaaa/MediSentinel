import pandas as pd
import numpy as np
from sklearn.cluster import DBSCAN, KMeans
from sklearn.ensemble import IsolationForest

# Epsilon for roughly 2km radius
EPSILON = 0.02
MIN_SAMPLES = 3

def run_dbscan(df):
    if len(df) < MIN_SAMPLES:
        return np.full(len(df), -1)
    coords = df[['latitude', 'longitude']].values
    db = DBSCAN(eps=EPSILON, min_samples=MIN_SAMPLES).fit(coords)
    return db.labels_

def run_kmeans(df):
    # Dynamically pick k based on number of samples
    k = max(1, len(df) // 5)
    if k == 0 or len(df) < 3:
        return np.full(len(df), 0)
    coords = df[['latitude', 'longitude']].values
    kmeans = KMeans(n_clusters=k, random_state=42, n_init='auto').fit(coords)
    return kmeans.labels_

def run_isolation_forest(df):
    if len(df) < 5:
        return np.ones(len(df))
    # We add case count or time to features if available
    # Here we just use spatial isolation as a proxy for "abnormal reporting location"
    coords = df[['latitude', 'longitude']].values
    iso = IsolationForest(contamination=0.1, random_state=42).fit(coords)
    return iso.predict(coords) # Returns -1 for anomalies, 1 for normal
