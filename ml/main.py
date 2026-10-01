import os
import time
import schedule
import pandas as pd
from datetime import datetime, timedelta
from supabase import create_client, Client
from dotenv import load_dotenv
from classifier import classify_and_detect_outbreaks

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def run_pipeline():
    print(f"[{datetime.now()}] Running Advanced ML Pipeline (Ensemble)...")
    seven_days_ago = (datetime.now() - timedelta(days=7)).isoformat()
    
    response = supabase.table('symptom_reports').select('*').gte('created_at', seven_days_ago).execute()
    reports = response.data
    if not reports:
        print("No reports found.")
        return
        
    df = pd.DataFrame(reports)
    df = df.dropna(subset=['latitude', 'longitude'])
    if len(df) == 0:
        return
        
    outbreaks = classify_and_detect_outbreaks(df)
    
    if outbreaks:
        print(f"Detected {len(outbreaks)} classified alerts. Pushing...")
        for ob in outbreaks:
            # Avoid duplicates
            one_day_ago = (datetime.now() - timedelta(days=1)).isoformat()
            existing = supabase.table('alerts') \
                .select('*') \
                .eq('village_id', ob['village_id']) \
                .eq('symptom', ob['symptom']) \
                .gte('created_at', one_day_ago) \
                .execute()
                
            if len(existing.data) == 0:
                try:
                    supabase.table('alerts').insert({
                        "village_id": ob['village_id'],
                        "symptom": ob['symptom'],
                        "case_count": ob['case_count'],
                        "status": ob['status'],
                        "created_by": None
                    }).execute()
                    print(f"-> Created Alert: {ob['symptom']} ({ob['status']})")
                except Exception as e:
                    print(f"Failed to insert alert: {e}")
    else:
        print("No anomalies/outbreaks detected.")

if __name__ == "__main__":
    print("Starting MediSentinel Advanced ML Engine...")
    run_pipeline()
    schedule.every(1).hours.do(run_pipeline)
    while True:
        schedule.run_pending()
        time.sleep(60)
