import pandas as pd
import numpy as np
try:
    from models import run_dbscan, run_kmeans, run_isolation_forest
except ImportError:
    from ml.models import run_dbscan, run_kmeans, run_isolation_forest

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
            
            # EPIDEMIOLOGICAL OUTBREAK RULE:
            # Significant outbreak requires >= 8 cases, or >= 7 cases for priority communicable symptoms (Fever, Diarrhea, Cough, Breathing).
            # Baseline symptom reports of 1-6 cases are normal community occurrences, not active outbreaks.
            is_priority = any(p in symptom.lower() for p in ['fever', 'diarrhea', 'cough', 'breathing'])
            threshold = 7 if is_priority else 8
            if case_count < threshold:
                continue

            village_id = 23
            if 'village_id' in cluster_data.columns:
                valid_ids = []
                for v_val in cluster_data['village_id']:
                    if pd.notna(v_val):
                        try:
                            v_int = int(float(v_val))
                            if v_int > 0:
                                valid_ids.append(v_int)
                        except (ValueError, TypeError):
                            continue
                if valid_ids:
                    village_id = max(set(valid_ids), key=valid_ids.count)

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
