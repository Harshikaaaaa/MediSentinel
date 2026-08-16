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


class VillageInfo(BaseModel):
    name: str
    state: str
    latitude: float
    longitude: float

class SymptomReport(BaseModel):
    village_id: Optional[int] = None
    village_info: Optional[VillageInfo] = None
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
        vid = report.village_id
        # If a dynamic village is provided, upsert it first
        if report.village_info and not vid:
            # Try to find existing first
            existing = supabase.table("villages").select("id").eq("name", report.village_info.name).eq("state", report.village_info.state).execute()
            if existing.data:
                vid = existing.data[0]["id"]
            else:
                # Insert new village (using mock district as state for simplicity if district isn't provided)
                new_v = supabase.table("villages").insert({
                    "name": report.village_info.name,
                    "district": report.village_info.state, 
                    "state": report.village_info.state,
                    "latitude": report.village_info.latitude,
                    "longitude": report.village_info.longitude,
                    "population": 1000 # default mock population
                }).execute()
                vid = new_v.data[0]["id"]
                
        if not vid:
             raise HTTPException(status_code=400, detail="village_id or village_info required")
             
        data = supabase.table("symptom_reports").insert({
            "village_id": vid,
            "age_group": report.age_group,
            "gender": report.gender,
            "symptom": report.symptom,
            "severity": report.severity,
            "reported_via": report.reported_via
        }).execute()
        
        # Trigger rule engine check for the village here
        from rule_engine import check_for_outbreak
        rule_result = check_for_outbreak(supabase, vid, report.symptom)
        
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
