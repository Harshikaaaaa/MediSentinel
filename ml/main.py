import os
import time
import schedule
import pandas as pd
import threading
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
from supabase import create_client, Client
from dotenv import load_dotenv
from classifier import classify_and_detect_outbreaks

load_dotenv(override=True)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

last_run_time = None
status_logs = []

def run_pipeline():
    global last_run_time, status_logs
    last_run_time = datetime.now().isoformat()
    msg = f"[{datetime.now()}] Running Advanced ML Pipeline (Ensemble)..."
    print(msg)
    status_logs.append(msg)
    seven_days_ago = (datetime.now() - timedelta(days=7)).isoformat()
    
    response = supabase.table('symptom_reports').select('*').gte('created_at', seven_days_ago).execute()
    reports = response.data
    if not reports:
        status_logs.append(f"[{datetime.now()}] No reports found.")
        print("No reports found.")
        return
        
    df = pd.DataFrame(reports)
    df = df.dropna(subset=['latitude', 'longitude'])
    if len(df) == 0:
        return
        
    outbreaks = classify_and_detect_outbreaks(df)
    
    if outbreaks:
        msg = f"Detected {len(outbreaks)} classified alerts. Pushing..."
        print(msg)
        status_logs.append(f"[{datetime.now()}] " + msg)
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
        msg = "No anomalies/outbreaks detected."
        print(msg)
        status_logs.append(f"[{datetime.now()}] " + msg)
        
    # Keep logs tidy
    if len(status_logs) > 50:
        status_logs.pop(0)

def scheduler_thread():
    run_pipeline()
    schedule.every(1).hours.do(run_pipeline)
    while True:
        schedule.run_pending()
        time.sleep(60)

@app.on_event("startup")
def startup_event():
    print("Starting MediSentinel Advanced ML Engine...")
    threading.Thread(target=scheduler_thread, daemon=True).start()

@app.get("/api/ai/status")
def get_status():
    return {
        "online": True,
        "classifiers": ["DBSCAN", "K-Means", "Isolation Forest"],
        "last_runtime": last_run_time,
        "logs": status_logs[-10:]
    }

@app.post("/api/ai/trigger")
@app.get("/api/ai/trigger")
def trigger_pipeline():
    run_pipeline()
    return {
        "status": "success",
        "message": "ML Pipeline executed",
        "last_runtime": last_run_time,
        "logs": status_logs[-5:]
    }

