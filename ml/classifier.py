import pandas as pd
import numpy as np
from models import run_dbscan, run_kmeans, run_isolation_forest

def classify_and_detect_outbreaks(df):
    # 1. Prepare data
    df = df.copy()
    df['major_symptom'] = df['symptom'].apply(lambda x: x.split(' - ')[0] if isinstance(x, str) else str(x))
    
    outbreaks = []
    unique_symptoms = df['major_symptom'].unique()
    
    for symptom in unique_symptoms:
        symptom_df = df[df['major_symptom'] == symptom].copy()
        if len(symptom_df) < 3:
            continue
            
        # 2. Run Ensembles
        dbscan_labels = run_dbscan(symptom_df)
        kmeans_labels = run_kmeans(symptom_df)
        iso_labels = run_isolation_forest(symptom_df)
        
        symptom_df['dbscan_cluster'] = dbscan_labels
        symptom_df['kmeans_cluster'] = kmeans_labels
        symptom_df['anomaly'] = iso_labels
        
        # 3. Analyze Results
        # We group by dbscan_cluster (if present) or kmeans cluster to define spatial groups
        dbscan_clusters = symptom_df[symptom_df['dbscan_cluster'] != -1]['dbscan_cluster'].unique()
        
        for cid in dbscan_clusters:
            cluster_data = symptom_df[symptom_df['dbscan_cluster'] == cid]
            case_count = len(cluster_data)
            village_id = cluster_data['village_id'].mode().iloc[0] if 'village_id' in cluster_data.columns else 0
            anomaly_count = len(cluster_data[cluster_data['anomaly'] == -1])
            
            # Rule Engine for Severity
            severity = "Low"
            if case_count >= 5 and anomaly_count > 0:
                severity = "High"
            elif case_count >= 3:
                severity = "Low"
            
            outbreaks.append({
                "village_id": int(village_id),
                "symptom": symptom,
                "case_count": case_count,
                "status": severity
            })
            
        # Find anomalies outside of DBSCAN clusters (Warnings)
        noise_data = symptom_df[symptom_df['dbscan_cluster'] == -1]
        for _, row in noise_data.iterrows():
            if row['anomaly'] == -1:
                outbreaks.append({
                    "village_id": int(row.get('village_id', 0)),
                    "symptom": symptom,
                    "case_count": 1,
                    "status": "Warning"
                })
                
    return outbreaks
