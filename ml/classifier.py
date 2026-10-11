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
        # Outbreak surveillance threshold: minimum 5 cases required to assess cluster
        if len(symptom_df) < 5:
            continue
            
        # 2. Run Ensembles
        dbscan_labels = run_dbscan(symptom_df)
        kmeans_labels = run_kmeans(symptom_df)
        iso_labels = run_isolation_forest(symptom_df)
        
        symptom_df['dbscan_cluster'] = dbscan_labels
        symptom_df['kmeans_cluster'] = kmeans_labels
        symptom_df['anomaly'] = iso_labels
        
        # 3. Analyze Spatial Clusters
        # DBSCAN clusters (excluding noise label -1)
        dbscan_clusters = symptom_df[symptom_df['dbscan_cluster'] != -1]['dbscan_cluster'].unique()
        
        for cid in dbscan_clusters:
            cluster_data = symptom_df[symptom_df['dbscan_cluster'] == cid]
            case_count = len(cluster_data)
            
            # STRICT OUTBREAK RULE:
            # An outbreak requires at least 5 geographically clustered cases.
            # 1-4 isolated cases are normal baseline occurrences, NEVER an outbreak alert.
            if case_count < 5:
                continue

            village_id = 31
            if 'village_id' in cluster_data.columns:
                for v_val in cluster_data['village_id']:
                    if pd.notna(v_val):
                        try:
                            v_int = int(float(v_val))
                            if v_int > 0:
                                village_id = v_int
                                break
                        except (ValueError, TypeError):
                            continue

            # Severity classification based on cluster size
            if case_count >= 8:
                severity = "High"
            else:
                severity = "Active"
            
            outbreaks.append({
                "village_id": village_id,
                "symptom": symptom,
                "case_count": int(case_count),
                "status": severity
            })
            
    return outbreaks
