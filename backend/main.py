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
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class SymptomReport(BaseModel):
    village_id: Optional[int] = None
    village_info: Optional[VillageInfo] = None
    patient_id: Optional[int] = None
    age_group: Optional[str] = None
    gender: Optional[str] = None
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
    pincode: Optional[str] = None

class UpdateUserStatusRequest(BaseModel):
    status: str

class TelegramAuthRequest(BaseModel):
    chat_id: str
    phone_number: str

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
                lat = report.village_info.latitude
                lon = report.village_info.longitude
                if not lat or not lon:
                    try:
                        import urllib.request
                        import urllib.parse
                        import json
                        q = urllib.parse.quote(f"{report.village_info.name}, {report.village_info.state}, India")
                        req = urllib.request.Request(f"https://nominatim.openstreetmap.org/search?q={q}&format=json&limit=1", headers={"User-Agent": "MediSentinel/1.0"})
                        with urllib.request.urlopen(req) as response:
                            data = json.loads(response.read().decode())
                            if len(data) > 0:
                                lat = float(data[0]["lat"])
                                lon = float(data[0]["lon"])
                            elif getattr(report, 'pincode', None):
                                q2 = urllib.parse.quote(f"{report.pincode}, India")
                                req2 = urllib.request.Request(f"https://nominatim.openstreetmap.org/search?q={q2}&format=json&limit=1", headers={"User-Agent": "MediSentinel/1.0"})
                                with urllib.request.urlopen(req2) as response2:
                                    data2 = json.loads(response2.read().decode())
                                    if len(data2) > 0:
                                        lat = float(data2["lat"])
                                        lon = float(data2["lon"])
                    except Exception:
                        pass
                new_v = supabase.table("villages").insert({
                    "name": report.village_info.name,
                    "district": getattr(report, 'pincode', report.village_info.state), 
                    "state": report.village_info.state,
                    "latitude": lat or 20.5937,
                    "longitude": lon or 78.9629,
                    "population": 1000
                }).execute()
                vid = new_v.data[0]["id"]
                
        if not vid:
             raise HTTPException(status_code=400, detail="village_id or village_info required")
             
        data = supabase.table("symptom_reports").insert({
            "village_id": vid,
            "patient_id": report.patient_id,
            "pincode": getattr(report, 'pincode', None),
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


import math

def calculate_haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0 # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

@app.get("/api/villages")
def get_villages(user_id: Optional[str] = None):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        user = _get_user_filter(user_id)
        if user and user.get("role") == "Doctor":
            jurisdiction_v_ids = _get_doctor_village_ids(supabase, user)
            
            # Find doctor's reference coordinates
            ref_lat, ref_lon = None, None
            if jurisdiction_v_ids:
                v_res = supabase.table("villages").select("latitude, longitude").in_("id", jurisdiction_v_ids).execute()
                for v in v_res.data:
                    if v.get("latitude") and v.get("longitude"):
                        ref_lat, ref_lon = float(v["latitude"]), float(v["longitude"])
                        break
            if ref_lat is None or ref_lon is None:
                if user.get("latitude") and user.get("longitude"):
                    ref_lat, ref_lon = float(user["latitude"]), float(user["longitude"])
            
            all_villages = supabase.table("villages").select("*").execute().data
            matched = []
            for v in all_villages:
                if v["id"] in jurisdiction_v_ids:
                    matched.append(v)
                elif ref_lat and ref_lon and v.get("latitude") and v.get("longitude"):
                    dist_km = calculate_haversine_km(ref_lat, ref_lon, float(v["latitude"]), float(v["longitude"]))
                    if dist_km <= 250.0:
                        matched.append(v)
            return {"status": "success", "data": matched}
            
        data = supabase.table("villages").select("*").execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/fix_villages")
def fix_villages():
    if supabase:
        supabase.table("villages").update({"district": "Salem, 636001"}).eq("name", "Salem Fort").execute()
        supabase.table("villages").update({"district": "Coimbatore, 641006"}).eq("name", "Coimbatore Tidel Park").execute()
    return {"status": "fixed"}

def _get_user_filter(user_id: Optional[str]):
    if not user_id or not supabase:
        return None
    user_data = supabase.table("users").select("role, pincode, assigned_district, village, latitude, longitude").eq("id", user_id).execute()
    if user_data.data:
        return user_data.data[0]
    return None

def _get_doctor_village_ids(supabase_client, user):
    search_tokens = []
    for k in ("pincode", "assigned_district", "village"):
        val = user.get(k)
        if val:
            search_tokens.extend([x.strip().lower() for x in str(val).split(",") if x.strip()])
    if not search_tokens:
        return []
    v_data = supabase_client.table("villages").select("id, district, name, state").execute()
    matched = []
    for v in v_data.data:
        v_dist = (v.get("district") or "").lower()
        v_name = (v.get("name") or "").lower()
        v_state = (v.get("state") or "").lower()
        if any(t in v_dist or t in v_name or t in v_state or v_name in t for t in search_tokens):
            matched.append(v["id"])
    return matched

@app.get("/api/alerts")
def get_alerts(user_id: Optional[str] = None):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        user = _get_user_filter(user_id)
        if user and user.get("role") == "Doctor":
            jurisdiction_v_ids = _get_doctor_village_ids(supabase, user)
            
            # Find doctor's reference coordinates
            ref_lat, ref_lon = None, None
            if jurisdiction_v_ids:
                v_res = supabase.table("villages").select("latitude, longitude").in_("id", jurisdiction_v_ids).execute()
                for v in v_res.data:
                    if v.get("latitude") and v.get("longitude"):
                        ref_lat, ref_lon = float(v["latitude"]), float(v["longitude"])
                        break
            if ref_lat is None or ref_lon is None:
                if user.get("latitude") and user.get("longitude"):
                    ref_lat, ref_lon = float(user["latitude"]), float(user["longitude"])
                    
            # Fetch all active alerts
            alerts_data = supabase.table("alerts").select("*, villages(id, name, district, state, latitude, longitude)").neq("status", "Resolved").execute()
            
            filtered = []
            for alert in alerts_data.data:
                vid = alert.get("village_id")
                is_jurisdiction = vid in jurisdiction_v_ids
                v_info = alert.get("villages") or {}
                v_lat = v_info.get("latitude")
                v_lon = v_info.get("longitude")
                
                dist_km = None
                if ref_lat is not None and ref_lon is not None and v_lat is not None and v_lon is not None:
                    dist_km = round(calculate_haversine_km(ref_lat, ref_lon, float(v_lat), float(v_lon)), 1)
                
                # Doctor sees jurisdiction alerts PLUS regional outbreaks within 250 km
                if is_jurisdiction or (dist_km is not None and dist_km <= 250.0):
                    alert_copy = dict(alert)
                    alert_copy["is_jurisdiction"] = is_jurisdiction
                    alert_copy["distance_km"] = 0.0 if is_jurisdiction else dist_km
                    filtered.append(alert_copy)
                    
            # Sort: Local jurisdiction alerts first (distance 0), then ascending by distance
            filtered.sort(key=lambda a: (0 if a.get("is_jurisdiction") else 1, a.get("distance_km") or 999))
            return {"status": "success", "data": filtered}
            
        elif user and user.get("role") == "ASHA":
            query = supabase.table("alerts").select("*, villages(id, name, district, state, latitude, longitude)").eq("status", "Active")
            data = query.execute()
            return {"status": "success", "data": data.data}
        else:
            # Admins or Officials see all
            query = supabase.table("alerts").select("*, villages(id, name, district, state, latitude, longitude)")
            data = query.execute()
            return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/asha/nearby-alerts")
def get_nearby_asha_alerts(
    user_id: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    radius_km: float = 50.0
):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    
    ref_lat = None
    ref_lon = None

    # Priority 1: Check ASHA worker's assigned jurisdiction in users profile
    if user_id:
        try:
            u_res = supabase.table('users').select('latitude, longitude, village, pincode').eq('id', user_id).execute()
            if u_res.data:
                u_data = u_res.data[0]
                if u_data.get('latitude') is not None and u_data.get('longitude') is not None:
                    ref_lat = float(u_data['latitude'])
                    ref_lon = float(u_data['longitude'])
                
                # If still none, check villages table by village name or pincode
                if ref_lat is None or ref_lon is None:
                    v_name = (u_data.get('village') or '').lower()
                    p_code = (u_data.get('pincode') or '').strip()
                    v_res = supabase.table('villages').select('latitude, longitude, district, name').execute()
                    for v in v_res.data:
                        vn = (v.get('name') or '').lower()
                        vd = (v.get('district') or '').lower()
                        if (v_name and (v_name in vn or vn in v_name)) or (p_code and p_code in vd):
                            if v.get('latitude') is not None and v.get('longitude') is not None:
                                ref_lat = float(v['latitude'])
                                ref_lon = float(v['longitude'])
                                break
        except Exception as e:
            print("Error finding worker coordinates:", e)

    # Priority 2: Fallback to explicitly passed coordinates (e.g. from mobile GPS)
    if ref_lat is None or ref_lon is None:
        if latitude is not None and longitude is not None:
            ref_lat = latitude
            ref_lon = longitude

    if ref_lat is None or ref_lon is None:
        return {"status": "success", "alerts": [], "message": "Worker coordinates unavailable"}

    try:
        # Fetch active or warning alerts (status != Resolved)
        alerts_res = supabase.table('alerts').select('*').neq('status', 'Resolved').execute()
        if not alerts_res.data:
            return {"status": "success", "alerts": []}
            
        # Fetch villages to get their coordinates
        v_ids = list(set([a['village_id'] for a in alerts_res.data if a.get('village_id')]))
        villages_map = {}
        if v_ids:
            v_res = supabase.table('villages').select('id, name, district, state, latitude, longitude').in_('id', v_ids).execute()
            for v in v_res.data:
                villages_map[v['id']] = v

        nearby = []
        for alert in alerts_res.data:
            vid = alert.get('village_id')
            v_info = villages_map.get(vid)
            if not v_info:
                continue
            
            v_lat = v_info.get('latitude')
            v_lon = v_info.get('longitude')
            if v_lat is None or v_lon is None:
                continue
                
            dist_km = calculate_haversine_km(float(ref_lat), float(ref_lon), float(v_lat), float(v_lon))
            if dist_km <= radius_km:
                nearby.append({
                    "id": alert.get("id"),
                    "village_id": vid,
                    "village_name": v_info.get("name", "Unknown Locality"),
                    "district": v_info.get("district", ""),
                    "state": v_info.get("state", ""),
                    "symptom": alert.get("symptom", "Unspecified Illness"),
                    "case_count": alert.get("case_count", 1),
                    "status": alert.get("status", "Active"),
                    "distance_km": round(dist_km, 1),
                    "source": "ML Anomaly Detection" if not alert.get("created_by") else "Health Authority Alert",
                    "created_at": alert.get("created_at")
                })

        # Sort by closest distance first
        nearby.sort(key=lambda x: x["distance_km"])
        return {
            "status": "success",
            "alerts": nearby,
            "worker_location": {"latitude": ref_lat, "longitude": ref_lon}
        }
    except Exception as e:
        print("Error calculating nearby alerts:", e)
        raise HTTPException(status_code=500, detail=str(e))



class CreateAlertRequest(BaseModel):
    village_id: int
    symptom: str
    case_count: int
    status: str = "Active"
    created_by: Optional[str] = None

@app.post("/api/alerts")
def create_alert(req: CreateAlertRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        data = supabase.table("alerts").insert({
            "village_id": req.village_id,
            "symptom": req.symptom,
            "case_count": req.case_count,
            "status": req.status,
            "created_by": req.created_by
        }).execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        print("ERROR in create_alert:", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/alerts/{alert_id}")
def delete_alert(alert_id: int, user_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        # Verify permissions
        user = _get_user_filter(user_id)
        if not user:
            raise HTTPException(status_code=401, detail="Unauthorized")
            
        if user.get("role") == "Admin":
            supabase.table("alerts").delete().eq("id", alert_id).execute()
        elif user.get("role") == "Doctor":
            # Only delete if created by them
            alert = supabase.table("alerts").select("created_by").eq("id", alert_id).execute()
            if not alert.data or alert.data[0].get("created_by") != user_id:
                raise HTTPException(status_code=403, detail="You can only delete alerts you created")
            supabase.table("alerts").delete().eq("id", alert_id).execute()
        else:
            raise HTTPException(status_code=403, detail="Forbidden")
            
        return {"status": "success"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/activity/recent")
def get_recent_activity(user_id: Optional[str] = None):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        query = supabase.table("symptom_reports") \
            .select("id, symptom, severity, age_group, gender, created_at, village_id, patient_id, users(full_name, role), villages(name, district, state), patients(name, unique_id, abha_id)") \
            .order("created_at", desc=True) \
            .limit(9)
            
        user = _get_user_filter(user_id)
        if user and user.get("role") == "Doctor":
            v_ids = _get_doctor_village_ids(supabase, user)
            if v_ids:
                query = query.in_("village_id", v_ids)
            else:
                return {"status": "success", "data": []}
        
        data = query.execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/reports")
def get_all_reports(user_id: Optional[str] = None):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        query = supabase.table("symptom_reports") \
            .select("id, symptom, severity, age_group, gender, created_at, reported_via, village_id, patient_id, users(full_name, role), villages(name, district, state), patients(name, unique_id, abha_id)") \
            .order("created_at", desc=True)
            
        user = _get_user_filter(user_id)
        if user and user.get("role") == "Doctor":
            v_ids = _get_doctor_village_ids(supabase, user)
            if v_ids:
                query = query.in_("village_id", v_ids)
            else:
                return {"status": "success", "data": []}
                    
        data = query.execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/reports/{report_id}")
def delete_report(report_id: int):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        supabase.table("symptom_reports").delete().eq("id", report_id).execute()
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class CreatePatientRequest(BaseModel):
    name: str
    age_group: str
    gender: str
    address: Optional[str] = None
    abha_id: Optional[str] = None
    pincode: str
    village_id: Optional[int] = None
    created_by: Optional[str] = None
    unique_id: Optional[str] = None

@app.post("/api/patients")
def create_patient(req: CreatePatientRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        import random
        unique_id = req.unique_id or str(random.randint(10000000000000, 99999999999999))
        data = supabase.table("patients").insert({
            "unique_id": unique_id,
            "name": req.name,
            "age_group": req.age_group,
            "gender": req.gender,
            "address": req.address,
            "abha_id": req.abha_id,
            "pincode": req.pincode,
            "village_id": req.village_id,
            "created_by": req.created_by
        }).execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        print("ERROR in create_patient:", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/patients")
def get_patients(pincode: Optional[str] = None):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        query = supabase.table("patients").select("*")
        if pincode:
            pins = [p.strip() for p in pincode.split(",") if p.strip()]
            if len(pins) == 1:
                query = query.eq("pincode", pins[0])
            elif len(pins) > 1:
                query = query.in_("pincode", pins)
        data = query.execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class UpdatePatientRequest(BaseModel):
    name: Optional[str] = None
    age_group: Optional[str] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    abha_id: Optional[str] = None

@app.put("/api/patients/{patient_id}")
def update_patient(patient_id: int, req: UpdatePatientRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        update_data = {}
        if req.name is not None:
            update_data["name"] = req.name
        if req.age_group is not None:
            update_data["age_group"] = req.age_group
        if req.gender is not None:
            update_data["gender"] = req.gender
        if req.address is not None:
            update_data["address"] = req.address
        if req.abha_id is not None:
            update_data["abha_id"] = req.abha_id
            
        data = supabase.table("patients").update(update_data).eq("id", patient_id).execute()
        return {"status": "success", "data": data.data}
    except Exception as e:
        print("ERROR in update_patient:", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/patients/{patient_id}")
def delete_patient(patient_id: int):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        supabase.table("patients").delete().eq("id", patient_id).execute()
        return {"status": "success"}
    except Exception as e:
        print("ERROR in delete_patient:", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/users")
def get_users():
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    try:
        # Return all users including deleted for the admin panel restore feature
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
                lat = req.village_info.latitude
                lon = req.village_info.longitude
                if not lat or not lon:
                    try:
                        import urllib.request
                        import urllib.parse
                        import json
                        q = urllib.parse.quote(f"{req.village_info.name}, {req.village_info.state}, India")
                        request_obj = urllib.request.Request(f"https://nominatim.openstreetmap.org/search?q={q}&format=json&limit=1", headers={"User-Agent": "MediSentinel/1.0"})
                        with urllib.request.urlopen(request_obj) as response:
                            data = json.loads(response.read().decode())
                            if len(data) > 0:
                                lat = float(data[0]["lat"])
                                lon = float(data[0]["lon"])
                            elif req.pincode:
                                q2 = urllib.parse.quote(f"{req.pincode}, India")
                                req2 = urllib.request.Request(f"https://nominatim.openstreetmap.org/search?q={q2}&format=json&limit=1", headers={"User-Agent": "MediSentinel/1.0"})
                                with urllib.request.urlopen(req2) as response2:
                                    data2 = json.loads(response2.read().decode())
                                    if len(data2) > 0:
                                        lat = float(data2[0]["lat"])
                                        lon = float(data2[0]["lon"])
                    except Exception:
                        pass
                
                new_v = supabase.table("villages").insert({
                    "name": req.village_info.name,
                    "district": req.village_info.state, 
                    "state": req.village_info.state,
                    "latitude": lat or 20.5937,
                    "longitude": lon or 78.9629,
                    "population": 1000
                }).execute()
                vid = new_v.data[0]["id"]
                
        # 3. Insert into users table
        supabase.table("users").insert({
            "id": user_id,
            "full_name": req.full_name,
            "role": req.role,
            "village": vid,
            "assigned_district": req.assigned_district,
            "pincode": req.pincode
        }).execute()
        
        return {"status": "success", "user_id": user_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class UpdatePincodeRequest(BaseModel):
    pincodes: str

@app.put("/api/users/{user_id}/pincodes")
def update_user_pincodes(user_id: str, req: UpdatePincodeRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        supabase.table("users").update({"pincode": req.pincodes, "assigned_district": req.pincodes}).eq("id", user_id).execute()
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/users/{user_id}/status")
def update_user_status(user_id: str, req: UpdateUserStatusRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        data = supabase.table("users").update({"status": req.status}).eq("id", user_id).execute()
        if not data.data:
            raise HTTPException(status_code=404, detail="User not found")
        return {"status": "success", "data": data.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/users/{user_id}")
def delete_user(user_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        user_data = supabase.table("users").select("full_name").eq("id", user_id).execute()
        if user_data.data:
            old_name = user_data.data[0]["full_name"]
            new_name = f"{old_name}-deleted"
            # Keep the user in the database, but mark as deleted and rename
            supabase.table("users").update({"full_name": new_name, "status": "deleted"}).eq("id", user_id).execute()
        # We don't delete from Auth anymore because we want to be able to restore them.
        # Instead, the frontend/backend checks their 'status' == 'deleted'.
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/users/{user_id}/restore")
def restore_user(user_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        user_data = supabase.table("users").select("full_name").eq("id", user_id).execute()
        if user_data.data:
            old_name = user_data.data[0]["full_name"]
            new_name = old_name.replace("-deleted", "")
            supabase.table("users").update({"full_name": new_name, "status": "approved"}).eq("id", user_id).execute()
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/telegram/auth/{chat_id}")
def check_telegram_auth(chat_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        data = supabase.table("users").select("id, status, full_name, village, role").eq("telegram_chat_id", chat_id).execute()
        if data.data:
            return {"authenticated": True, "user": data.data[0]}
        return {"authenticated": False}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/telegram/auth")
def link_telegram_auth(req: TelegramAuthRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database not configured")
    try:
        clean_phone = "".join(filter(str.isdigit, req.phone_number))
        if len(clean_phone) > 10: clean_phone = clean_phone[-10:]
        
        users = supabase.table("users").select("*").execute()
        for u in users.data:
            db_phone = "".join(filter(str.isdigit, u.get("phone_number") or ""))
            if len(db_phone) > 10: db_phone = db_phone[-10:]
            
            if db_phone == clean_phone and clean_phone != "":
                if u.get("status") != "approved":
                    raise HTTPException(status_code=403, detail="Account pending or rejected")
                supabase.table("users").update({"telegram_chat_id": req.chat_id}).eq("id", u["id"]).execute()
                return {"status": "success", "user": u}
                
        raise HTTPException(status_code=404, detail="Phone number not registered")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class AshRegisterRequest(BaseModel):
    full_name: str
    phone_number: str
    password: str
    village: Optional[str] = None
    pincode: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    id_proof_url: str
    role: Optional[str] = "ASHA"

@app.post("/api/asha/register")
def asha_register(req: AshRegisterRequest):
    phone = req.phone_number.strip()
    if len(phone) == 10 and phone.isdigit():
        phone = f"+91 {phone[:5]} {phone[5:]}"
    elif len(phone) == 12 and phone.startswith("91"):
         phone = f"+91 {phone[2:7]} {phone[7:]}"

    # Extract clean 10 digit phone number to generate a phantom email
    clean_phone = "".join(filter(str.isdigit, phone))
    if len(clean_phone) > 10: clean_phone = clean_phone[-10:]
    phantom_email = f"{clean_phone}@medisentinel.in"
    
    try:
        # Register in Supabase Auth so they can log into the web dashboard
        auth_res = supabase.auth.admin.create_user({
            "email": phantom_email,
            "password": req.password,
            "email_confirm": True
        })
        user_id = auth_res.user.id
    except Exception as e:
        # If email exists (e.g., they already registered), we can try to fetch their ID, 
        # or just fail the registration
        print("Auth creation failed, maybe already exists:", e)
        raise HTTPException(status_code=400, detail="Phone number already registered")

    import base64
    
    id_proof_url_to_save = req.id_proof_url
    if id_proof_url_to_save.startswith("data:image"):
        try:
            header, encoded = id_proof_url_to_save.split(",", 1)
            file_extension = header.split(";")[0].split("/")[1]
            file_data = base64.b64decode(encoded)
            file_name = f"id_proof_{user_id}.{file_extension}"
            
            supabase.storage.from_("id-proofs").upload(
                path=file_name,
                file=file_data,
                file_options={"content-type": f"image/{file_extension}"}
            )
            id_proof_url_to_save = supabase.storage.from_("id-proofs").get_public_url(file_name)
        except Exception as e:
            print("Storage upload failed:", e)
            # If it fails (e.g. bucket doesn't exist), fallback to just storing base64
            id_proof_url_to_save = req.id_proof_url

    data = {
        "id": user_id,
        "role": req.role,

        "full_name": req.full_name,
        "phone_number": phone,
        "password": req.password,
        "village": req.village,
        "pincode": req.pincode,
        "latitude": req.latitude,
        "longitude": req.longitude,
        "status": "pending",
        "id_proof_url": id_proof_url_to_save
    }

    try:
        res = supabase.table('users').insert(data).execute()
        return {"status": "success", "user": res.data[0]}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

class AshaLoginRequest(BaseModel):
    phone_number: str
    password: str

@app.post("/api/asha/login")
def asha_login(req: AshaLoginRequest):
    phone = req.phone_number.strip()
    if len(phone) == 10 and phone.isdigit():
        phone = f"+91 {phone[:5]} {phone[5:]}"
    elif len(phone) == 12 and phone.startswith("91"):
         phone = f"+91 {phone[2:7]} {phone[7:]}"
        
    res = supabase.table('users').select('*').eq('phone_number', phone).eq('password', req.password).execute()
    if not res.data:
        raise HTTPException(status_code=401, detail="Invalid phone number or password")
        
    user = res.data[0]
    if user.get("status") != "approved":
        raise HTTPException(status_code=403, detail=f"Account is {user.get('status')}. Pending admin approval.")
        
    return {"status": "success", "user": user}

@app.get("/api/users/{user_id}")
def get_user_profile(user_id: str):
    res = supabase.table('users').select('*').eq('id', user_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="User not found")
    return {"status": "success", "user": res.data[0]}

class AshaReportRequest(BaseModel):
    reporter_id: str
    village_id: Optional[int] = None
    patient_id: Optional[int] = None
    village_name: Optional[str] = None
    state: Optional[str] = None
    age_group: Optional[str] = None
    gender: Optional[str] = None
    symptom: str
    pincode: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

@app.post("/api/asha/report")
def asha_report(req: AshaReportRequest):
    # Verify reporter approval and assigned jurisdiction
    user_check = supabase.table('users').select('village, pincode, status, role, latitude, longitude').eq('id', req.reporter_id).execute()
    if not user_check.data:
        raise HTTPException(status_code=404, detail="Reporter not found")
    user_data = user_check.data[0]
    if user_data.get("status") != "approved":
        raise HTTPException(status_code=403, detail=f"Account is {user_data.get('status', 'unapproved')}. Only approved ASHA workers can submit reports.")
    
    # Prioritize true 6-digit postal code over locality name
    assigned_pincode = None
    if user_data.get('pincode') and str(user_data.get('pincode')).strip().isdigit() and len(str(user_data.get('pincode')).strip()) == 6:
        assigned_pincode = str(user_data.get('pincode')).strip()
    elif user_data.get('village') and str(user_data.get('village')).strip().isdigit() and len(str(user_data.get('village')).strip()) == 6:
        assigned_pincode = str(user_data.get('village')).strip()
    elif user_data.get('pincode'):
        assigned_pincode = str(user_data.get('pincode')).strip()

    if req.pincode and assigned_pincode and str(req.pincode).strip().isdigit() and assigned_pincode.isdigit():
        if str(req.pincode).strip() != assigned_pincode:
            raise HTTPException(status_code=403, detail=f"ASHA workers can only submit reports from their registered pincode ({assigned_pincode}).")

    vid = req.village_id
    if not vid:
        village_name = req.village_name or user_data.get('village') or 'Unknown Location'
        pincode = req.pincode or assigned_pincode or 'Unknown'
        
        # Check if this village already exists
        v_res = supabase.table('villages').select('id').eq('name', village_name).execute()
        if v_res.data:
            vid = v_res.data[0]['id']
        else:
            lat = req.latitude or user_data.get('latitude')
            lon = req.longitude or user_data.get('longitude')
            # Do not use user's latitude if we are creating a new village! The user's home is not the village's center.
            lat, lon = None, None
            try:
                import urllib.request
                import urllib.parse
                import json
                q = urllib.parse.quote(f"{village_name}, {pincode}, India")
                geo_req = urllib.request.Request(f"https://nominatim.openstreetmap.org/search?q={q}&format=json&limit=1", headers={"User-Agent": "MediSentinel/1.0"})
                with urllib.request.urlopen(geo_req) as response:
                    data = json.loads(response.read().decode())
                    if len(data) > 0:
                        lat = float(data[0]["lat"])
                        lon = float(data[0]["lon"])
                    else:
                        q2 = urllib.parse.quote(f"{pincode}, India")
                        geo_req2 = urllib.request.Request(f"https://nominatim.openstreetmap.org/search?q={q2}&format=json&limit=1", headers={"User-Agent": "MediSentinel/1.0"})
                        with urllib.request.urlopen(geo_req2) as response2:
                            data2 = json.loads(response2.read().decode())
                            if len(data2) > 0:
                                lat = float(data2[0]["lat"])
                                lon = float(data2[0]["lon"])
            except Exception:
                pass
            new_v = supabase.table('villages').insert({
                "name": village_name,
                "district": pincode,
                "state": req.state or "Unknown",
                "latitude": lat or 20.5937,
                "longitude": lon or 78.9629,
                "population": 1000
            }).execute()
            vid = new_v.data[0]['id']
    else:
        # Ensure village exists if ID was provided directly
        v_res = supabase.table('villages').select('id').eq('id', vid).execute()
        if not v_res.data:
            supabase.table('villages').insert({
                "id": vid,
                "name": f"Area {vid}",
                "district": "Unknown",
                "state": "Unknown",
                "latitude": req.latitude or 20.5937,
                "longitude": req.longitude or 78.9629,
                "population": 1000
            }).execute()

    data = {
        "reporter_id": req.reporter_id,
        "village_id": vid,
        "patient_id": req.patient_id,
        "age_group": req.age_group,
        "gender": req.gender,
        "symptom": req.symptom,
        "reported_via": "Mobile App"
    }
    try:
        res = supabase.table('symptom_reports').insert(data).execute()
        return {"status": "success", "report": res.data[0]}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Updated by Harshika
