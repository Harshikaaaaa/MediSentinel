import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="MediSentinel API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for dev/college project
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
    reporter_id: Optional[str] = None

class CreateUserRequest(BaseModel):
    email: str
    password: str
    full_name: str
    role: str
    village_info: Optional[VillageInfo] = None
    assigned_district: Optional[str] = None

@app.get("/")
def read_root():
    return {"status": "active", "service": "MediSentinel Backend"}


@app.post("/api/symptoms")
def report_symptom(report: SymptomReport):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    
    try:
        vid = report.village_id
        if report.village_info and not vid:
            existing = supabase.table("villages").select("id").eq("name", report.village_info.name).eq("state", report.village_info.state).execute()
            if existing.data:
                vid = existing.data[0]["id"]
                supabase.table("villages").update({
                    "latitude": report.village_info.latitude,
                    "longitude": report.village_info.longitude
                }).eq("id", vid).execute()
            else:
                new_v = supabase.table("villages").insert({
                    "name": report.village_info.name,
                    "district": report.village_info.state, 
                    "state": report.village_info.state,
                    "latitude": report.village_info.latitude,
                    "longitude": report.village_info.longitude,
                    "population": 1000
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
            "reported_via": report.reported_via,
            "reporter_id": report.reporter_id
        }).execute()
        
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


@app.get("/api/activity/recent")
def get_recent_activity():
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        # Join symptom_reports with users and villages
        data = supabase.table("symptom_reports") \
            .select("id, symptom, severity, age_group, gender, created_at, users(full_name, role), villages(name, district, state)") \
            .order("created_at", desc=True) \
            .limit(15) \
            .execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/users")
def get_users():
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        data = supabase.table("users").select("*").execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/users")
def create_user(req: CreateUserRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        # 1. Create the user in Supabase Auth
        auth_res = supabase.auth.admin.create_user({
            "email": req.email,
            "password": req.password,
            "email_confirm": True
        })
        user_id = auth_res.user.id
        
        # 2. Get or create village if ASHA
        vid = None
        if req.role == 'ASHA' and req.village_info:
            existing = supabase.table("villages").select("id").eq("name", req.village_info.name).eq("state", req.village_info.state).execute()
            if existing.data:
                vid = existing.data[0]["id"]
            else:
                new_v = supabase.table("villages").insert({
                    "name": req.village_info.name,
                    "district": req.village_info.state, 
                    "state": req.village_info.state,
                    "latitude": req.village_info.latitude,
                    "longitude": req.village_info.longitude,
                    "population": 1000
                }).execute()
                vid = new_v.data[0]["id"]
                
        # 3. Insert into users table
        supabase.table("users").insert({
            "id": user_id,
            "full_name": req.full_name,
            "role": req.role,
            "village": vid,
            "assigned_district": req.assigned_district
        }).execute()
        
        return {"status": "success", "user_id": user_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Updated by Harshika
