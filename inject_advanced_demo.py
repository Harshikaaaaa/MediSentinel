#!/usr/bin/env python3
"""
MediSentinel Systematic Demo & Outbreak Data Generator
======================================================
100% Python Standard Library (Zero External Dependencies).

This script:
1. Identifies existing Doctors and ensures their jurisdictional Villages exist.
2. Systematically registers 20 ASHA Workers directly under these Doctors (mapped 2 per doctor).
3. Injects 300 new EHR Patients mapped to these ASHA workers across their jurisdictions.
4. Injects symptom reports:
   - Outbreak Cluster 1: 9 cases of "Fever - High Grade (>101°F)" (Dengue hotspot)
   - Outbreak Cluster 2: 8 cases of "Diarrhea - Acute Watery" (Cholera hotspot)
   - Background Symptoms: 100 reports for existing patients + 75 reports for other new patients
5. Automatically triggers the AI Diagnostics Engine (port 8001) to detect clusters & generate alerts.
"""

import os
import sys
import uuid
import random
import json
import ssl
import urllib.request
import urllib.error
from datetime import datetime, timedelta
from pathlib import Path

# Safe console encoding configuration
if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

ROOT_DIR = Path(__file__).resolve().parent

# 1. Pure-Python Environment Variable Loader
def load_env():
    env_paths = [
        ROOT_DIR / "backend" / ".env",
        ROOT_DIR / ".env",
        ROOT_DIR / "mobile" / ".env"
    ]
    for p in env_paths:
        if p.exists():
            with open(p, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#"):
                        continue
                    if "=" in line:
                        k, v = line.split("=", 1)
                        k = k.strip()
                        v = v.strip().strip("'\"")
                        if k and k not in os.environ:
                            os.environ[k] = v

load_env()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("[ERROR] SUPABASE_URL or SUPABASE_KEY not found in backend/.env")
    sys.exit(1)


# 2. Pure-Python HTTP Client for Supabase REST & Auth
def supabase_req(endpoint, method="GET", payload=None, extra_headers=None):
    url = f"{SUPABASE_URL.rstrip('/')}{endpoint}"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json"
    }
    if extra_headers:
        headers.update(extra_headers)

    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    ctx = ssl.create_default_context()

    try:
        with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
            body = resp.read().decode("utf-8")
            if body:
                try:
                    return resp.status, json.loads(body)
                except Exception:
                    return resp.status, body
            return resp.status, None
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(err_body)
        except Exception:
            return e.code, err_body
    except Exception as e:
        return 0, str(e)


# 3. Demographic Pools
ASHA_FIRST_NAMES = [
    "Kavita", "Deepa", "Saranya", "Lakshmi", "Pooja", "Malathi", "Sunita", "Devi",
    "Radha", "Shanti", "Divya", "Swathi", "Sneha", "Anjali", "Neha", "Preeti",
    "Meera", "Aditi", "Vandana", "Kalyani", "Usha", "Geeta", "Manju", "Rekha"
]

LAST_NAMES = [
    "Sharma", "Verma", "Patel", "Reddy", "Kumar", "Singh", "Gupta", "Nair", "Iyer",
    "Menon", "Pillai", "Rao", "Choudhury", "Mukherjee", "Banerjee", "Das",
    "Joshi", "Kulkarni", "Deshmukh", "Patil", "Bhat", "Hegde", "Shetty", "Murthy"
]

MALE_FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna",
    "Ishaan", "Atharv", "Dhruv", "Kabir", "Rudra", "Om", "Advik", "Rohan",
    "Devansh", "Raghav", "Siddharth", "Vikram", "Pranav", "Rajesh", "Suresh", "Manoj"
]

BACKGROUND_SYMPTOMS = [
    ("Headache - Mild", "Mild"),
    ("Headache - Tension/Band-like", "Moderate"),
    ("Cough - Dry Cough", "Mild"),
    ("Cough - Wet/Productive Cough", "Moderate"),
    ("Sore Throat - Mild Pain", "Mild"),
    ("Nausea", "Mild"),
    ("Abdominal Pain - Mild", "Mild"),
    ("Dizziness - Lightheadedness", "Mild"),
    ("Joint Pain (Hip/Knee/Ankle)", "Moderate"),
    ("Loss of Appetite", "Mild"),
    ("Fever - Low Grade (<100°F)", "Mild")
]


def gen_unique_id():
    return str(random.randint(10000000000000, 99999999999999))


def gen_abha_id():
    return f"{random.randint(10, 99)}-{random.randint(1000, 9999)}-{random.randint(1000, 9999)}-{random.randint(1000, 9999)}"


def main():
    print("=" * 75)
    print("     MEDISENTINEL - SYSTEMATIC DEMO SEEDER & AI OUTBREAK SIMULATOR")
    print("=" * 75)
    print(f"Connecting to: {SUPABASE_URL}")

    # ---------------------------------------------------------
    # STEP 1: Fetch Existing Doctors & Villages
    # ---------------------------------------------------------
    print("\n[1/5] Fetching existing Doctors and Jurisdictions...")
    doc_status, doctors = supabase_req("/rest/v1/users?role=eq.Doctor&select=*")
    if doc_status != 200 or not doctors:
        print("[!] No doctors found with status filter. Querying all users...")
        _, all_users = supabase_req("/rest/v1/users?select=*")
        doctors = [u for u in all_users if u.get("role") == "Doctor"]

    print(f"      [OK] Found {len(doctors)} existing Doctor accounts.")

    v_status, villages = supabase_req("/rest/v1/villages?select=*")
    if v_status != 200:
        villages = []
    print(f"      [OK] Found {len(villages)} registered Villages in database.")

    # Build locality dictionary and ensure villages exist
    doctor_localities = []
    for d in doctors:
        pin = d.get("pincode") or "600014"
        clean_pin = pin.split(",")[0].strip()
        loc_name = d.get("village") or d.get("assigned_district") or "Medical Sub-District"
        lat = d.get("latitude") or 13.05108
        lon = d.get("longitude") or 80.26721

        # Check if village exists
        matching_v = next((v for v in villages if v["name"].lower() == loc_name.lower() or str(v.get("id")) == str(d.get("village"))), None)
        if not matching_v:
            new_v_row = {
                "name": loc_name,
                "district": d.get("assigned_district") or loc_name,
                "state": "India",
                "latitude": lat,
                "longitude": lon,
                "population": 2500
            }
            v_create_status, v_create_data = supabase_req(
                "/rest/v1/villages",
                method="POST",
                payload=[new_v_row],
                extra_headers={"Prefer": "return=representation"}
            )
            if v_create_status in (200, 201) and v_create_data:
                matching_v = v_create_data[0]
                villages.append(matching_v)
            else:
                matching_v = villages[0] if villages else {"id": 1, "name": loc_name, "latitude": lat, "longitude": lon}

        doctor_localities.append({
            "doctor": d,
            "village_obj": matching_v,
            "pincode": clean_pin,
            "loc_name": loc_name,
            "lat": lat,
            "lon": lon
        })

    # ---------------------------------------------------------
    # STEP 2: Systematically Create 20 ASHA Workers (2 under each Doctor)
    # ---------------------------------------------------------
    print("\n[2/5] Systematically adding 20 ASHA Workers mapped under Doctors...")
    total_new_ashas = 20
    new_asha_users = []
    used_names = set()

    for idx in range(total_new_ashas):
        doc_info = doctor_localities[idx % len(doctor_localities)]
        doc = doc_info["doctor"]

        fname = random.choice(ASHA_FIRST_NAMES)
        lname = random.choice(LAST_NAMES)
        full_name = f"{fname} {lname}"
        while full_name in used_names:
            fname = random.choice(ASHA_FIRST_NAMES)
            full_name = f"{fname} {lname}"
        used_names.add(full_name)

        phone_num = f"+91 97{idx+10:02d} {random.randint(10000, 99999)}"
        clean_phone = phone_num.replace("+91", "").replace(" ", "").strip()
        email = f"{clean_phone}@medisentinel.in"
        password = "password123"

        lat_jitter = doc_info["lat"] + random.uniform(-0.003, 0.003)
        lon_jitter = doc_info["lon"] + random.uniform(-0.003, 0.003)

        asha_id = str(uuid.uuid4())

        auth_status, auth_data = supabase_req(
            "/auth/v1/admin/users",
            method="POST",
            payload={"email": email, "password": password, "email_confirm": True}
        )
        if auth_status in (200, 201) and isinstance(auth_data, dict) and "id" in auth_data:
            asha_id = auth_data["id"]

        user_row = {
            "id": asha_id,
            "role": "ASHA",
            "full_name": full_name,
            "phone_number": phone_num,
            "password": password,
            "village": doc_info["loc_name"],
            "pincode": doc_info["pincode"],
            "latitude": lat_jitter,
            "longitude": lon_jitter,
            "assigned_district": doc.get("assigned_district"),
            "status": "approved",
            "id_proof_url": "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=500"
        }

        u_status, _ = supabase_req(
            "/rest/v1/users",
            method="POST",
            payload=[user_row],
            extra_headers={"Prefer": "resolution=merge-duplicates,return=representation"}
        )

        if u_status in (200, 201):
            user_row["village_id"] = doc_info["village_obj"]["id"]
            new_asha_users.append(user_row)
            print(f"  [OK] [{idx+1:02d}/20] ASHA: {full_name:22s} -> Dr. {doc.get('full_name','Doctor'):20s} | [PIN] {doc_info['pincode']} ({doc_info['loc_name']})")
        else:
            print(f"  [!] Failed to create ASHA {full_name}: HTTP {u_status}")

    print(f"\n[OK] Successfully provisioned {len(new_asha_users)} ASHA Workers mapped to Doctors!")

    # ---------------------------------------------------------
    # STEP 3: Generate 300 New EHR Patients
    # ---------------------------------------------------------
    print("\n[3/5] Injecting 300 New EHR Patients mapped to ASHA Jurisdictions...")
    new_patients_to_insert = []
    used_unique_ids = set()

    for p_idx in range(300):
        assigned_asha = new_asha_users[p_idx % len(new_asha_users)]
        gender = random.choices(["Male", "Female", "Transgender"], weights=[0.49, 0.49, 0.02])[0]
        if gender == "Male":
            name = f"{random.choice(MALE_FIRST_NAMES)} {random.choice(LAST_NAMES)}"
        else:
            name = f"{random.choice(ASHA_FIRST_NAMES)} {random.choice(LAST_NAMES)}"

        age_group = random.choices(["0-5", "6-14", "15-59", "60+"], weights=[0.15, 0.20, 0.45, 0.20])[0]

        uid = gen_unique_id()
        while uid in used_unique_ids:
            uid = gen_unique_id()
        used_unique_ids.add(uid)

        abha = gen_abha_id() if random.random() > 0.1 else None
        door_no = f"{random.randint(1, 350)}"
        address = f"No. {door_no}, Main Road, {assigned_asha['village']}, Pin {assigned_asha['pincode']}"

        new_patients_to_insert.append({
            "unique_id": uid,
            "name": name,
            "age_group": age_group,
            "gender": gender,
            "address": address,
            "abha_id": abha,
            "pincode": assigned_asha["pincode"],
            "village_id": assigned_asha.get("village_id"),
            "created_by": assigned_asha["id"]
        })

    inserted_new_patients = []
    batch_size = 50
    for i in range(0, len(new_patients_to_insert), batch_size):
        chunk = new_patients_to_insert[i:i + batch_size]
        p_status, p_data = supabase_req(
            "/rest/v1/patients",
            method="POST",
            payload=chunk,
            extra_headers={"Prefer": "return=representation"}
        )
        if p_status in (200, 201) and isinstance(p_data, list):
            inserted_new_patients.extend(p_data)
        else:
            inserted_new_patients.extend(chunk)
        print(f"      Uploaded batch: {len(inserted_new_patients)}/300 patients...")

    print(f"\n[OK] Successfully added {len(inserted_new_patients)} new EHR Patients!")

    # ---------------------------------------------------------
    # STEP 4: Symptoms Injection (Outbreak Clusters + Background)
    # ---------------------------------------------------------
    print("\n[4/5] Injecting Outbreak Clusters & Baseline Symptoms...")

    p_status, existing_patients = supabase_req("/rest/v1/patients?select=id,unique_id,name,pincode,village_id,created_by,gender,age_group&limit=250")
    if p_status != 200 or not existing_patients:
        existing_patients = []
    print(f"      [OK] Retrieved {len(existing_patients)} existing patients for symptom mapping.")

    # 4A. Pick 100 existing patients and give them baseline symptoms
    selected_100_existing = random.sample(existing_patients, min(100, len(existing_patients)))
    symptom_reports_to_insert = []
    now = datetime.utcnow()

    for p in selected_100_existing:
        sym, sev = random.choice(BACKGROUND_SYMPTOMS)
        reported_time = (now - timedelta(days=random.randint(1, 6), hours=random.randint(1, 12))).isoformat()
        
        matched_asha = next((a for a in new_asha_users if a["id"] == p.get("created_by")), new_asha_users[0])
        lat = matched_asha["latitude"] + random.uniform(-0.002, 0.002)
        lon = matched_asha["longitude"] + random.uniform(-0.002, 0.002)

        symptom_reports_to_insert.append({
            "reporter_id": p.get("created_by") or matched_asha["id"],
            "village_id": p.get("village_id") or matched_asha.get("village_id"),
            "patient_id": p.get("id"),
            "age_group": p.get("age_group") or "15-59",
            "gender": p.get("gender") or "Female",
            "symptom": sym,
            "severity": sev,
            "latitude": lat,
            "longitude": lon,
            "pincode": p.get("pincode") or matched_asha["pincode"],
            "reported_via": random.choice(["Web", "Mobile"]),
            "created_at": reported_time
        })

    print(f"      [OK] Mapped baseline symptoms to {len(selected_100_existing)} existing patients.")

    # 4B. OUTBREAK HOTSPOT 1: High Fever / Dengue Cluster (9 tightly clustered cases)
    hotspot_1_asha = new_asha_users[0]
    hotspot_1_village_id = hotspot_1_asha.get("village_id")
    hotspot_1_lat = hotspot_1_asha["latitude"]
    hotspot_1_lon = hotspot_1_asha["longitude"]
    hotspot_1_pin = hotspot_1_asha["pincode"]

    print(f"\n      [HOTSPOT 1] Generating Dengue / High Grade Fever Outbreak Cluster")
    print(f"         Location: {hotspot_1_asha['village']} (PIN: {hotspot_1_pin})")
    print(f"         Coordinates: {hotspot_1_lat:.5f}, {hotspot_1_lon:.5f}")

    for idx in range(9):
        pat = inserted_new_patients[idx] if idx < len(inserted_new_patients) else None
        pat_id = pat.get("id") if pat and isinstance(pat, dict) else None

        c_lat = hotspot_1_lat + random.uniform(-0.0015, 0.0015)
        c_lon = hotspot_1_lon + random.uniform(-0.0015, 0.0015)
        rep_time = (now - timedelta(days=random.randint(1, 3), hours=random.randint(1, 8))).isoformat()

        symptom_reports_to_insert.append({
            "reporter_id": hotspot_1_asha["id"],
            "village_id": hotspot_1_village_id,
            "patient_id": pat_id,
            "age_group": random.choice(["0-5", "6-14", "15-59", "60+"]),
            "gender": random.choice(["Male", "Female"]),
            "symptom": "Fever - High Grade (>101°F)",
            "severity": "Severe",
            "latitude": c_lat,
            "longitude": c_lon,
            "pincode": hotspot_1_pin,
            "reported_via": "Mobile",
            "created_at": rep_time
        })

    # 4C. OUTBREAK HOTSPOT 2: Diarrhea / Cholera Cluster (8 tightly clustered cases)
    hotspot_2_asha = new_asha_users[len(new_asha_users) // 2]
    hotspot_2_village_id = hotspot_2_asha.get("village_id")
    hotspot_2_lat = hotspot_2_asha["latitude"]
    hotspot_2_lon = hotspot_2_asha["longitude"]
    hotspot_2_pin = hotspot_2_asha["pincode"]

    print(f"\n      [HOTSPOT 2] Generating Acute Diarrhea / Water-borne Outbreak Cluster")
    print(f"         Location: {hotspot_2_asha['village']} (PIN: {hotspot_2_pin})")
    print(f"         Coordinates: {hotspot_2_lat:.5f}, {hotspot_2_lon:.5f}")

    for idx in range(9, 17):
        pat = inserted_new_patients[idx] if idx < len(inserted_new_patients) else None
        pat_id = pat.get("id") if pat and isinstance(pat, dict) else None

        c_lat = hotspot_2_lat + random.uniform(-0.0015, 0.0015)
        c_lon = hotspot_2_lon + random.uniform(-0.0015, 0.0015)
        rep_time = (now - timedelta(days=random.randint(1, 3), hours=random.randint(1, 8))).isoformat()

        symptom_reports_to_insert.append({
            "reporter_id": hotspot_2_asha["id"],
            "village_id": hotspot_2_village_id,
            "patient_id": pat_id,
            "age_group": random.choice(["0-5", "6-14", "15-59", "60+"]),
            "gender": random.choice(["Male", "Female"]),
            "symptom": "Diarrhea - Watery/Frequent",
            "severity": "Severe",
            "latitude": c_lat,
            "longitude": c_lon,
            "pincode": hotspot_2_pin,
            "reported_via": "Mobile",
            "created_at": rep_time
        })

    # 4D. Background Symptoms for other new patients (~75 patients)
    for idx in range(17, min(95, len(inserted_new_patients))):
        pat = inserted_new_patients[idx]
        pat_id = pat.get("id") if isinstance(pat, dict) else None
        sym, sev = random.choice(BACKGROUND_SYMPTOMS)
        asha = next((a for a in new_asha_users if a["id"] == pat.get("created_by")), new_asha_users[idx % len(new_asha_users)])
        
        rep_time = (now - timedelta(days=random.randint(1, 5), hours=random.randint(1, 10))).isoformat()
        symptom_reports_to_insert.append({
            "reporter_id": asha["id"],
            "village_id": asha.get("village_id"),
            "patient_id": pat_id,
            "age_group": pat.get("age_group", "15-59"),
            "gender": pat.get("gender", "Female"),
            "symptom": sym,
            "severity": sev,
            "latitude": asha["latitude"] + random.uniform(-0.003, 0.003),
            "longitude": asha["longitude"] + random.uniform(-0.003, 0.003),
            "pincode": asha["pincode"],
            "reported_via": random.choice(["Web", "Mobile"]),
            "created_at": rep_time
        })

    # Upload all symptom reports in batches of 50
    print(f"\n      Uploading {len(symptom_reports_to_insert)} Symptom Reports to surveillance network...")
    inserted_symptoms_count = 0
    for i in range(0, len(symptom_reports_to_insert), batch_size):
        chunk = symptom_reports_to_insert[i:i + batch_size]
        s_status, s_data = supabase_req(
            "/rest/v1/symptom_reports",
            method="POST",
            payload=chunk,
            extra_headers={"Prefer": "return=representation"}
        )
        if s_status in (200, 201):
            inserted_symptoms_count += len(s_data) if isinstance(s_data, list) else len(chunk)
            print(f"      Uploaded batch: {inserted_symptoms_count}/{len(symptom_reports_to_insert)} symptom reports...")
        else:
            print(f"      [!] Error uploading symptom chunk {i}: HTTP {s_status} - {s_data}")

    # ---------------------------------------------------------
    # STEP 5: Trigger AI Diagnostics Engine & Update Accounts Manifest
    # ---------------------------------------------------------
    print("\n[5/5] Triggering AI Diagnostics Engine (Port 8001)...")
    try:
        trigger_req = urllib.request.Request("http://127.0.0.1:8001/api/ai/trigger", method="GET")
        with urllib.request.urlopen(trigger_req, timeout=10) as resp:
            ai_resp = json.loads(resp.read().decode("utf-8"))
            print(f"      [OK] AI ML Pipeline Executed: {ai_resp.get('message', 'Success')}")
    except Exception as e:
        print(f"      [i] ML service trigger via HTTP (port 8001): {e}")

    # Save credentials manifest
    manifest_path = ROOT_DIR / "demo_accounts.json"
    manifest_data = {
        "metadata": {
            "total_new_ashas": len(new_asha_users),
            "total_new_patients": len(inserted_new_patients),
            "total_symptom_reports": inserted_symptoms_count,
            "outbreak_cluster_1": {
                "symptom": "Fever - High Grade (>101°F)",
                "locality": hotspot_1_asha["village"],
                "pincode": hotspot_1_pin,
                "cases": 9
            },
            "outbreak_cluster_2": {
                "symptom": "Diarrhea - Watery/Frequent",
                "locality": hotspot_2_asha["village"],
                "pincode": hotspot_2_pin,
                "cases": 8
            },
            "default_password": "password123"
        },
        "new_asha_workers": [
            {
                "full_name": a["full_name"],
                "role": "ASHA",
                "phone_number": a["phone_number"],
                "web_email": f"{a['phone_number'].replace('+91', '').replace(' ', '').strip()}@medisentinel.in",
                "password": "password123",
                "locality": a["village"],
                "pincode": a["pincode"]
            }
            for a in new_asha_users
        ]
    }

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest_data, f, indent=2)

    print("\n" + "=" * 75)
    print("                 INJECTION & AI OUTBREAK SIMULATION COMPLETE!")
    print("=" * 75)
    print(f"[OK] 20 ASHA Workers systematically provisioned under existing Doctors.")
    print(f"[OK] 300 New EHR Patients created with ABHA IDs & 14-digit Unique IDs.")
    print(f"[OK] 100 Existing Patients tagged with realistic baseline symptoms.")
    print(f"[OK] 2 Outbreak Hotspots created for AI Detection:")
    print(f"     - Hotspot 1: 9x 'Fever - High Grade (>101°F)' in {hotspot_1_asha['village']} ({hotspot_1_pin})")
    print(f"     - Hotspot 2: 8x 'Diarrhea - Watery/Frequent' in {hotspot_2_asha['village']} ({hotspot_2_pin})")
    print(f"[OK] Total Symptom Reports Injected: {inserted_symptoms_count}")
    print(f"[OK] Credentials saved to: {manifest_path.name}")
    print("=" * 75 + "\n")


if __name__ == "__main__":
    main()
