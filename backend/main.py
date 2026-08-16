import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = FastAPI(title="MediSentinel API")

# Supabase setup
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if SUPABASE_URL and SUPABASE_KEY:
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
else:
    print("Warning: Supabase credentials not found. DB operations will fail.")
    supabase = None


class SymptomReport(BaseModel):
    village_id: int
    age_group: str
    gender: str
    symptom: str
    severity: Optional[str] = None
    reported_via: str


@app.get("/")
def read_root():
    return {"status": "active", "service": "MediSentinel Backend"}


@app.post("/api/symptoms")
def report_symptom(report: SymptomReport):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    
    try:
        data = supabase.table("symptom_reports").insert({
            "village_id": report.village_id,
            "age_group": report.age_group,
            "gender": report.gender,
            "symptom": report.symptom,
            "severity": report.severity,
            "reported_via": report.reported_via
        }).execute()
        
        # Trigger rule engine check for the village here
        from rule_engine import check_for_outbreak
        rule_result = check_for_outbreak(supabase, report.village_id, report.symptom)
        
        return {"status": "success", "data": data.data, "rule_engine": rule_result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/villages")
def get_villages():
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        data = supabase.table("villages").select("*").execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/alerts")
def get_alerts():
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        data = supabase.table("alerts").select("*").eq("status", "Active").execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
