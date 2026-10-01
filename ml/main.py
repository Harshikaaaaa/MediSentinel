import os
import time
import schedule
import pandas as pd
import numpy as np
from supabase import create_client, Client
from dotenv import load_dotenv
from sklearn.cluster import DBSCAN
from datetime import datetime, timedelta

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# DBSCAN Parameters
EPSILON = 0.02  # Approximately 2km radius
MIN_SAMPLES = 3 # Minimum 3 cases to form a cluster/outbreak

def run_outbreak_detection():
    print(f"[{datetime.now()}] Running ML Outbreak Detection...")
    
    # 1. Fetch recent symptom reports (last 7 days)
    seven_days_ago = (datetime.now() - timedelta(days=7)).isoformat()
    
    response = supabase.table('symptom_reports') \
        .select('*') \
        .gte('created_at', seven_days_ago) \
        .execute()
        
    reports = response.data
    if not reports or len(reports) < MIN_SAMPLES:
        print("Not enough recent reports to detect outbreaks.")
        return

    # Convert to DataFrame for easier manipulation
    df = pd.DataFrame(reports)
    
    # Make sure we have valid lat/long
    df = df.dropna(subset=['latitude', 'longitude'])
    if len(df) < MIN_SAMPLES:
        return

    # 2. Extract major symptom categories (e.g. "Fever" from "Fever - High Grade")
    df['major_symptom'] = df['symptom'].apply(lambda x: x.split(' - ')[0] if isinstance(x, str) else str(x))
    
    # Process each major symptom independently
    unique_symptoms = df['major_symptom'].unique()
    
    detected_outbreaks = []

    for symptom in unique_symptoms:
        symptom_df = df[df['major_symptom'] == symptom]
        
        if len(symptom_df) < MIN_SAMPLES:
            continue
            
        # Prepare coordinates for DBSCAN
        coords = symptom_df[['latitude', 'longitude']].values
        
        # Run DBSCAN Clustering
        db = DBSCAN(eps=EPSILON, min_samples=MIN_SAMPLES).fit(coords)
        
        # Add cluster labels back to dataframe
        symptom_df['cluster'] = db.labels_
        
        # -1 means noise (not in a cluster). We care about clusters 0, 1, 2...
        clusters = symptom_df[symptom_df['cluster'] != -1]
        
        if not clusters.empty:
            unique_clusters = clusters['cluster'].unique()
            
            for cluster_id in unique_clusters:
                cluster_data = clusters[clusters['cluster'] == cluster_id]
                
                # Calculate cluster center
                center_lat = cluster_data['latitude'].mean()
                center_lon = cluster_data['longitude'].mean()
                case_count = len(cluster_data)
                
                # Get most common pincode/village in this cluster
                villages = cluster_data['village_name'].dropna().unique()
                pincodes = cluster_data['pincode'].dropna().unique()
                
                location_str = ", ".join(villages) if len(villages) > 0 else f"Pincodes: {', '.join(pincodes)}"
                
                # Create an alert payload
                alert = {
                    "title": f"Possible {symptom} Outbreak Detected!",
                    "description": f"ML detected a spatial cluster of {case_count} cases of '{symptom}' in the last 7 days around {location_str} (Lat: {center_lat:.4f}, Lon: {center_lon:.4f}). Immediate review required.",
                    "type": "System",
                    "severity": "high",
                    "resolved": False,
                    # Map directly to the database alert fields
                    # Assuming alerts table has user_id, title, description, severity, status, created_at
                }
                detected_outbreaks.append(alert)
                
    # 3. Push Alerts to Database
    if detected_outbreaks:
        print(f"Detected {len(detected_outbreaks)} potential outbreaks. Pushing to database...")
        # We insert these as system alerts. In MediSentinel, alerts table usually has 'title', 'message', 'type'
        # Let's check the schema. Usually it's 'title', 'description', 'severity'
        for outbreak in detected_outbreaks:
            # Before inserting, let's check if a similar alert was created in the last 24 hours to avoid spam
            one_day_ago = (datetime.now() - timedelta(days=1)).isoformat()
            existing = supabase.table('alerts') \
                .select('*') \
                .eq('title', outbreak['title']) \
                .gte('created_at', one_day_ago) \
                .execute()
                
            if len(existing.data) == 0:
                # No recent duplicate alert, safe to insert
                try:
                    # Depending on your exact schema, we might need a user_id (can be null for system)
                    supabase.table('alerts').insert({
                        "title": outbreak['title'],
                        "description": outbreak['description'],
                        "severity": outbreak['severity'],
                        "status": "pending" # Or whatever your default status is
                    }).execute()
                    print(f"-> Created Alert: {outbreak['title']}")
                except Exception as e:
                    print(f"Failed to insert alert: {e}")
            else:
                print(f"-> Alert already exists for {outbreak['title']}, skipping to avoid spam.")
    else:
        print("No anomalies detected.")

if __name__ == "__main__":
    print("Starting MediSentinel ML Engine...")
    # Run once immediately on startup
    run_outbreak_detection()
    
    # Schedule to run every 1 hour
    schedule.every(1).hours.do(run_outbreak_detection)
    
    while True:
        schedule.run_pending()
        time.sleep(60)
