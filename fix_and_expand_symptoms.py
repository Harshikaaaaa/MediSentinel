import os
import sys
import json
import random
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

# Load environment
def load_env():
    env_paths = [ROOT_DIR / "backend" / ".env", ROOT_DIR / ".env"]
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
    print("[ERROR] Supabase credentials not found")
    sys.exit(1)


def supa_req(endpoint, method="GET", payload=None, extra_headers=None):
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


REALISTIC_SYMPTOMS = [
    ("Headache - Mild", "Mild"),
    ("Headache - Tension/Band-like", "Moderate"),
    ("Headache - Severe", "Moderate"),
    ("Cough - Dry Cough", "Mild"),
    ("Cough - Wet/Productive Cough", "Moderate"),
    ("Sore Throat - Mild Pain", "Mild"),
    ("Nausea", "Mild"),
    ("Abdominal Pain - Mild", "Mild"),
    ("Dizziness - Lightheadedness", "Mild"),
    ("Joint Pain (Hip/Knee/Ankle)", "Moderate"),
    ("Joint Pain (Shoulder/Elbow/Wrist)", "Moderate"),
    ("Loss of Appetite", "Mild"),
    ("Fever - Low Grade (<100°F)", "Mild"),
    ("Nasal Congestion - Runny Nose", "Mild"),
    ("Breathing Difficulty - Mild Shortness of Breath", "Moderate"),
    ("Loss of Taste/Smell - Partial Loss", "Mild")
]


def main():
    print("=" * 70)
    print("     MEDISENTINEL - SYMPTOMS EXPANSION & ML FIX ENGINE")
    print("=" * 70)

    # 1. Purge erroneous 1-case false alarms from alerts table
    print("\n[1/4] Cleaning up false-alarm 1-case alerts in database...")
    status, false_alerts = supa_req("/rest/v1/alerts?case_count=lt.5&select=id,symptom,case_count,status")
    if status == 200 and false_alerts:
        print(f"      Found {len(false_alerts)} false alerts (case_count < 5). Purging...")
        del_status, _ = supa_req("/rest/v1/alerts?case_count=lt.5", method="DELETE")
        print(f"      [OK] Purged false alerts (HTTP {del_status}).")
    else:
        print("      No false 1-case alerts found.")

    # 2. Query all existing patients and existing symptom report patient IDs
    print("\n[2/4] Querying existing patients and symptom records...")
    p_status, all_patients = supa_req("/rest/v1/patients?select=id,name,pincode,village_id,created_by,gender,age_group&limit=600")
    if p_status != 200 or not all_patients:
        print("[!] Failed to fetch patients from database")
        sys.exit(1)

    r_status, existing_reports = supa_req("/rest/v1/symptom_reports?select=patient_id")
    reported_patient_ids = set()
    if r_status == 200 and existing_reports:
        for r in existing_reports:
            if r.get("patient_id"):
                reported_patient_ids.add(r["patient_id"])

    print(f"      Total patients in database: {len(all_patients)}")
    print(f"      Patients currently with symptom reports: {len(reported_patient_ids)}")

    # Find patients without symptom reports
    patients_without_symptoms = [p for p in all_patients if p["id"] not in reported_patient_ids]
    print(f"      Patients without symptoms: {len(patients_without_symptoms)}")

    # Select 200 patients (from those without symptoms first, or random sample)
    if len(patients_without_symptoms) >= 200:
        target_patients = random.sample(patients_without_symptoms, 200)
    else:
        target_patients = list(patients_without_symptoms)
        remainder = 200 - len(target_patients)
        other_patients = [p for p in all_patients if p["id"] in reported_patient_ids]
        if other_patients:
            target_patients.extend(random.sample(other_patients, min(remainder, len(other_patients))))

    print(f"      Selected {len(target_patients)} patients to add symptoms to.")

    # Fetch users for coordinates
    u_status, users = supa_req("/rest/v1/users?select=id,latitude,longitude,pincode,village")
    user_coords = {}
    if u_status == 200 and users:
        for u in users:
            user_coords[u["id"]] = {
                "lat": u.get("latitude") or 13.05108,
                "lon": u.get("longitude") or 80.26721,
                "pincode": u.get("pincode") or "600014"
            }

    # 3. Generate 200 new symptom reports
    print(f"\n[3/4] Generating 200 realistic symptom reports...")
    now = datetime.utcnow()
    new_symptom_reports = []

    for p in target_patients:
        sym, sev = random.choice(REALISTIC_SYMPTOMS)
        rep_time = (now - timedelta(days=random.randint(1, 6), hours=random.randint(1, 14))).isoformat()

        creator_info = user_coords.get(p.get("created_by"), {
            "lat": 13.05108, "lon": 80.26721, "pincode": p.get("pincode") or "600014"
        })

        lat = creator_info["lat"] + random.uniform(-0.003, 0.003)
        lon = creator_info["lon"] + random.uniform(-0.003, 0.003)

        new_symptom_reports.append({
            "reporter_id": p.get("created_by"),
            "village_id": p.get("village_id"),
            "patient_id": p["id"],
            "age_group": p.get("age_group", "15-59"),
            "gender": p.get("gender", "Female"),
            "symptom": sym,
            "severity": sev,
            "latitude": lat,
            "longitude": lon,
            "pincode": p.get("pincode") or creator_info["pincode"],
            "reported_via": random.choice(["Mobile", "Web"]),
            "created_at": rep_time
        })

    # Batch upload in chunks of 50
    batch_size = 50
    uploaded_count = 0
    for i in range(0, len(new_symptom_reports), batch_size):
        chunk = new_symptom_reports[i:i + batch_size]
        ins_status, ins_data = supa_req(
            "/rest/v1/symptom_reports",
            method="POST",
            payload=chunk,
            extra_headers={"Prefer": "return=representation"}
        )
        if ins_status in (200, 201):
            uploaded_count += len(ins_data) if isinstance(ins_data, list) else len(chunk)
            print(f"      Uploaded batch: {uploaded_count}/{len(new_symptom_reports)} symptom reports...")
        else:
            print(f"      [!] Error uploading batch {i}: HTTP {ins_status} - {ins_data}")

    print(f"\n      [OK] Successfully uploaded {uploaded_count} additional symptom reports!")

    # 4. Check total symptom reports in database
    _, total_reports_res = supa_req("/rest/v1/symptom_reports?select=id")
    total_in_db = len(total_reports_res) if isinstance(total_reports_res, list) else 0
    print(f"      Total symptom reports now in database: {total_in_db}")

    print("\n[4/4] Finished symptom expansion.")
    print("=" * 70)


if __name__ == "__main__":
    main()
