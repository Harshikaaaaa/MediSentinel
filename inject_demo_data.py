#!/usr/bin/env python3
"""
MediSentinel Demo Data Injector
================================
Zero-Dependency Script (100% Python Standard Library).
No external libraries needed (no supabase, no python-dotenv, no requests).

Injects:
- 20 Doctors & ASHA workers (randomly distributed, totaling 20) with approved status (ID verification bypassed).
- 250 realistic patient records distributed across India, mapped to the created workers' jurisdictions.

DO NOT RUN AUTOMATICALLY — Execute manually when ready:
    python inject_demo_data.py
"""

import os
import sys
import uuid
import random
import json
import ssl
import urllib.request
import urllib.error
from pathlib import Path


# 1. Pure-Python Environment Variable Loader (Zero Dependencies)
def load_env_file():
    root = Path(__file__).resolve().parent
    env_paths = [
        root / "backend" / ".env",
        root / ".env",
        root / "mobile" / ".env"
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

load_env_file()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("\n[ERROR] SUPABASE_URL or SUPABASE_KEY not found in backend/.env or .env.")
    print("Please ensure your environment variables are configured before running.\n")
    sys.exit(1)


# 2. Pure-Python Supabase REST / Auth Client (urllib.request)
def supabase_request(endpoint, method="GET", payload=None, extra_headers=None):
    """
    Executes an HTTPS request to Supabase PostgREST or Auth Admin API.
    Zero external packages required.
    """
    url = f"{SUPABASE_URL.rstrip('/')}{endpoint}"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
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


# 3. Rich Indian Demographic Data Pools
FIRST_NAMES_MALE = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna",
    "Ishaan", "Shaurya", "Atharv", "Dhruv", "Kabir", "Rudra", "Om", "Advik", "Kian",
    "Rohan", "Ananya", "Devansh", "Raghav", "Siddharth", "Vikram", "Pranav", "Rajesh",
    "Suresh", "Ramesh", "Manoj", "Dinesh", "Karthik", "Ganesh", "Vijay", "Murugan",
    "Selvam", "Senthil", "Venkatesh", "Anand", "Naveen", "Prakash", "Amit", "Rahul"
]

FIRST_NAMES_FEMALE = [
    "Saanvi", "Aanya", "Aadhya", "Aaradhya", "Ananya", "Pari", "Anika", "Navya", "Angel",
    "Diya", "Myra", "Sara", "Ira", "Kavya", "Avani", "Riya", "Prisha", "Isha", "Meera",
    "Aditi", "Pooja", "Priya", "Sunita", "Lakshmi", "Devi", "Radha", "Deepa", "Shanti",
    "Kavita", "Saranya", "Malathi", "Divya", "Swathi", "Sneha", "Anjali", "Neha", "Preeti"
]

LAST_NAMES = [
    "Sharma", "Verma", "Patel", "Reddy", "Kumar", "Singh", "Gupta", "Nair", "Iyer",
    "Menon", "Pillai", "Rao", "Choudhury", "Mukherjee", "Chatterjee", "Banerjee", "Das",
    "Ghosh", "Joshi", "Kulkarni", "Deshmukh", "Patil", "Bhat", "Hegde", "Shetty", "Gowda",
    "Murthy", "Naidu", "Chowdhury", "Bose", "Sen", "Dutta", "Sengupta", "Roy", "Mitra"
]

INDIAN_LOCATIONS = [
    {
        "city": "Chennai",
        "district": "Chennai",
        "state": "Tamil Nadu",
        "village": "Triplicane",
        "pincode": "600014",
        "latitude": 13.05108,
        "longitude": 80.26721,
        "streets": ["Bharathi Salai", "Big Street", "Ice House Road", "Triplicane High Road", "Venkatarangam Street"]
    },
    {
        "city": "Chennai",
        "district": "Chennai",
        "state": "Tamil Nadu",
        "village": "Anna Nagar",
        "pincode": "600040",
        "latitude": 13.08500,
        "longitude": 80.21000,
        "streets": ["2nd Avenue", "Shanthi Colony", "Roundtana Main Rd", "12th Main Road", "Plot 45, Anna Nagar West"]
    },
    {
        "city": "Coimbatore",
        "district": "Coimbatore",
        "state": "Tamil Nadu",
        "village": "RS Puram",
        "pincode": "641002",
        "latitude": 11.00890,
        "longitude": 76.95020,
        "streets": ["DB Road", "East Lokmanya St", "Cowley Brown Road", "West Sambandam Rd", "Lawley Road"]
    },
    {
        "city": "Coimbatore",
        "district": "Coimbatore",
        "state": "Tamil Nadu",
        "village": "Peelamedu",
        "pincode": "641006",
        "latitude": 11.03804,
        "longitude": 76.98694,
        "streets": ["Avinashi Road", "Hope College", "VK Road", "PSG Tech Lane", "Balu Street"]
    },
    {
        "city": "Bengaluru",
        "district": "Bengaluru Urban",
        "state": "Karnataka",
        "village": "Indiranagar",
        "pincode": "560038",
        "latitude": 12.97837,
        "longitude": 77.64083,
        "streets": ["100 Feet Road", "12th Main Road", "CMH Road", "HAL 2nd Stage", "Doopanahalli"]
    },
    {
        "city": "Bengaluru",
        "district": "Bengaluru Urban",
        "state": "Karnataka",
        "village": "Koramangala",
        "pincode": "560034",
        "latitude": 12.93524,
        "longitude": 77.62448,
        "streets": ["80 Feet Road", "4th Block Main", "Jyoti Nivas College Rd", "Koramangala 1st Block", "ST Bed Area"]
    },
    {
        "city": "Mumbai",
        "district": "Mumbai Suburban",
        "state": "Maharashtra",
        "village": "Bandra West",
        "pincode": "400050",
        "latitude": 19.05956,
        "longitude": 72.82953,
        "streets": ["Hill Road", "Turner Road", "Pali Hill", "Perry Cross Road", "Chapel Road"]
    },
    {
        "city": "Mumbai",
        "district": "Mumbai Suburban",
        "state": "Maharashtra",
        "village": "Andheri East",
        "pincode": "400069",
        "latitude": 19.11365,
        "longitude": 72.86973,
        "streets": ["JB Nagar", "Sahar Road", "Chakala Main St", "Marol Military Road", "Pump House Colony"]
    },
    {
        "city": "New Delhi",
        "district": "New Delhi",
        "state": "Delhi",
        "village": "Connaught Place",
        "pincode": "110001",
        "latitude": 28.63150,
        "longitude": 77.21672,
        "streets": ["Barakhamba Road", "Janpath", "Tolstoy Marg", "Babar Road", "Hanuman Road"]
    },
    {
        "city": "New Delhi",
        "district": "South Delhi",
        "state": "Delhi",
        "village": "Saket",
        "pincode": "110017",
        "latitude": 28.52443,
        "longitude": 77.20662,
        "streets": ["Press Enclave Marg", "J Block", "Anupam Complex", "Neb Sarai Road", "Saket Residential Block D"]
    },
    {
        "city": "Kolkata",
        "district": "Kolkata",
        "state": "West Bengal",
        "village": "Park Street",
        "pincode": "700016",
        "latitude": 22.55349,
        "longitude": 88.35641,
        "streets": ["Mother Teresa Sarani", "Russell Street", "Camac Street", "Middleton Row", "Free School Street"]
    },
    {
        "city": "Kolkata",
        "district": "North 24 Parganas",
        "state": "West Bengal",
        "village": "Salt Lake Sector 1",
        "pincode": "700064",
        "latitude": 22.58672,
        "longitude": 88.41703,
        "streets": ["BD Block", "CA Block", "Ultadanga Link Road", "Bidhannagar Main", "AD Island"]
    },
    {
        "city": "Hyderabad",
        "district": "Hyderabad",
        "state": "Telangana",
        "village": "Banjara Hills",
        "pincode": "500034",
        "latitude": 17.41558,
        "longitude": 78.43579,
        "streets": ["Road No 12", "Road No 1", "Mithila Nagar", "MLA Colony", "Minerva Complex Lane"]
    },
    {
        "city": "Kochi",
        "district": "Ernakulam",
        "state": "Kerala",
        "village": "Kadavanthra",
        "pincode": "682020",
        "latitude": 9.96743,
        "longitude": 76.29958,
        "streets": ["KP Vallon Road", "Girinagar", "Gandhinagar", "Kaloor-Kadavanthra Road", "Jawahar Nagar"]
    },
    {
        "city": "Ahmedabad",
        "district": "Ahmedabad",
        "state": "Gujarat",
        "village": "Navrangpura",
        "pincode": "380009",
        "latitude": 23.03654,
        "longitude": 72.56114,
        "streets": ["CG Road", "Commerce Six Roads", "University Road", "Swastik Cross Road", "Mithakhali"]
    },
    {
        "city": "Jaipur",
        "district": "Jaipur",
        "state": "Rajasthan",
        "village": "Malviya Nagar",
        "pincode": "302017",
        "latitude": 26.85324,
        "longitude": 75.80521,
        "streets": ["Calgiri Marg", "Sector 3 Main", "Pradhan Marg", "Gaurav Tower Road", "Apex Mall Lane"]
    },
    {
        "city": "Lucknow",
        "district": "Lucknow",
        "state": "Uttar Pradesh",
        "village": "Hazratganj",
        "pincode": "226001",
        "latitude": 26.84671,
        "longitude": 80.94617,
        "streets": ["MG Marg", "Ashok Marg", "Shahnajaf Road", "Sapru Marg", "Janpath Market Road"]
    },
    {
        "city": "Pune",
        "district": "Pune",
        "state": "Maharashtra",
        "village": "Kothrud",
        "pincode": "411038",
        "latitude": 18.50735,
        "longitude": 73.80765,
        "streets": ["Paud Road", "Karve Road", "Mayur Colony", "Dahanukar Colony", "Paramhans Nagar"]
    },
    {
        "city": "Salem",
        "district": "Salem",
        "state": "Tamil Nadu",
        "village": "Fairlands",
        "pincode": "636016",
        "latitude": 11.67432,
        "longitude": 78.13891,
        "streets": ["Brindavan Road", "Sarada College Road", "Alagapuram", "Ramakrishna Road", "Meyyanur"]
    },
    {
        "city": "Madurai",
        "district": "Madurai",
        "state": "Tamil Nadu",
        "village": "KK Nagar",
        "pincode": "625020",
        "latitude": 9.92520,
        "longitude": 78.14560,
        "streets": ["East 5th Street", "Collector Office Road", "Mellur Main Rd", "Sundaram Park", "Lake View Road"]
    }
]

AGE_GROUPS = ["0-5", "6-14", "15-59", "60+"]
AGE_WEIGHTS = [0.15, 0.20, 0.45, 0.20]

GENDERS = ["Male", "Female", "Transgender"]
GENDER_WEIGHTS = [0.49, 0.49, 0.02]


def generate_phone_number(index):
    # Generates unique +91 98XXX XXXXX numbers
    num_part = 9810000000 + (index * 137) + random.randint(1, 99)
    num_str = str(num_part)
    return f"+91 {num_str[:5]} {num_str[5:]}"


def generate_unique_14_digit_id():
    return str(random.randint(10000000000000, 99999999999999))


def generate_abha_id():
    p1 = random.randint(10, 99)
    p2 = random.randint(1000, 9999)
    p3 = random.randint(1000, 9999)
    p4 = random.randint(1000, 9999)
    return f"{p1}-{p2}-{p3}-{p4}"


def main():
    print("=" * 70)
    print("      MEDISENTINEL - COMPREHENSIVE DEMO DATA SEEDER")
    print("      (Zero External Dependencies — Standard Library Engine)")
    print("=" * 70)
    print(f"Connecting to Supabase: {SUPABASE_URL}")

    # 4. Determine random distribution totaling exactly 20 workers
    num_doctors = random.randint(6, 9)
    num_ashas = 20 - num_doctors
    total_workers = 20
    total_patients = 250

    print(f"\n[1/3] Generating {total_workers} Medical Staff:")
    print(f"      • Doctors:      {num_doctors}")
    print(f"      • ASHA Workers: {num_ashas}")
    print(f"      • Total:        {total_workers}")
    print(f"      • ID Verification: BYPASS (status = 'approved')")
    print(f"[2/3] Generating {total_patients} EHR Patients across India.")

    created_users = []
    created_ashas = []

    # Prepare roles list
    roles = (["Doctor"] * num_doctors) + (["ASHA"] * num_ashas)
    random.shuffle(roles)

    id_proof_sample = "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=500"

    print(f"\n[2/3] Registering {total_workers} Medical Staff Accounts...")

    for i in range(total_workers):
        role = roles[i]
        loc = INDIAN_LOCATIONS[i % len(INDIAN_LOCATIONS)]
        
        # Determine name
        if role == "Doctor":
            first_name = random.choice(FIRST_NAMES_MALE if random.random() > 0.5 else FIRST_NAMES_FEMALE)
            last_name = random.choice(LAST_NAMES)
            full_name = f"Dr. {first_name} {last_name}"
        else:
            first_name = random.choice(FIRST_NAMES_FEMALE)
            last_name = random.choice(LAST_NAMES)
            full_name = f"{first_name} {last_name}"

        phone = generate_phone_number(i + 1)
        clean_phone = phone.replace("+91", "").replace(" ", "").strip()
        phantom_email = f"{clean_phone}@medisentinel.in"
        password = "password123"

        user_id = str(uuid.uuid4())

        # 1. Attempt creating user in Supabase Auth Admin (zero-dependency REST)
        auth_status, auth_data = supabase_request(
            "/auth/v1/admin/users",
            method="POST",
            payload={
                "email": phantom_email,
                "password": password,
                "email_confirm": True
            }
        )
        if auth_status in (200, 201) and isinstance(auth_data, dict) and "id" in auth_data:
            user_id = auth_data["id"]

        # 2. Build public.users entry
        user_row = {
            "id": user_id,
            "role": role,
            "full_name": full_name,
            "phone_number": phone,
            "password": password,
            "village": loc["village"] if role == "ASHA" else None,
            "pincode": loc["pincode"],
            "latitude": loc["latitude"],
            "longitude": loc["longitude"],
            "assigned_district": loc["district"] if role == "Doctor" else None,
            "status": "approved",  # Bypassing ID verification as requested
            "id_proof_url": id_proof_sample
        }

        # 3. Upsert user into public.users table
        upsert_status, upsert_data = supabase_request(
            "/rest/v1/users",
            method="POST",
            payload=[user_row],
            extra_headers={"Prefer": "resolution=merge-duplicates,return=representation"}
        )

        if upsert_status in (200, 201):
            created_users.append(user_row)
            if role == "ASHA":
                created_ashas.append(user_row)
            print(f"  ✓ [{i+1:02d}/20] {role:6s} | {full_name:25s} | 📍 {loc['pincode']} ({loc['village'] or loc['district']})")
        else:
            print(f"  [!] Failed to insert user {full_name}: HTTP {upsert_status} - {upsert_data}")

    print(f"\n[✓] Successfully injected {len(created_users)} approved medical personnel!")

    # 5. Generate 250 Patients mapped to ASHA workers and Indian jurisdictions
    print(f"\n[3/3] Injecting {total_patients} Patients into EHR Database...")

    patients_to_insert = []
    used_unique_ids = set()

    for p_idx in range(total_patients):
        # Pick an ASHA worker to associate with
        assigned_asha = created_ashas[p_idx % len(created_ashas)] if created_ashas else created_users[p_idx % len(created_users)]
        
        # Find matching location
        matched_loc = next((l for l in INDIAN_LOCATIONS if l["pincode"] == assigned_asha["pincode"]), INDIAN_LOCATIONS[p_idx % len(INDIAN_LOCATIONS)])

        gender = random.choices(GENDERS, weights=GENDER_WEIGHTS)[0]
        if gender == "Male":
            p_name = f"{random.choice(FIRST_NAMES_MALE)} {random.choice(LAST_NAMES)}"
        elif gender == "Female":
            p_name = f"{random.choice(FIRST_NAMES_FEMALE)} {random.choice(LAST_NAMES)}"
        else:
            p_name = f"{random.choice(FIRST_NAMES_FEMALE)} {random.choice(LAST_NAMES)}"

        age_group = random.choices(AGE_GROUPS, weights=AGE_WEIGHTS)[0]
        
        # Unique 14-digit ID
        uid = generate_unique_14_digit_id()
        while uid in used_unique_ids:
            uid = generate_unique_14_digit_id()
        used_unique_ids.add(uid)

        # ABHA ID (90% of patients have ABHA)
        abha = generate_abha_id() if random.random() > 0.1 else None

        # Realistic Door Number & Street
        door_no = f"{random.randint(1, 450)}"
        if random.random() > 0.6:
            door_no += f"/{random.choice(['A', 'B', 'C', '1', '2'])}"
        street = random.choice(matched_loc["streets"])
        full_address = f"No. {door_no}, {street}, {matched_loc['village']}, {matched_loc['city']}"

        patients_to_insert.append({
            "unique_id": uid,
            "name": p_name,
            "age_group": age_group,
            "gender": gender,
            "address": full_address,
            "abha_id": abha,
            "pincode": matched_loc["pincode"],
            "created_by": assigned_asha["id"]
        })

    # Batch insert patients in chunks of 50
    inserted_count = 0
    batch_size = 50
    for i in range(0, len(patients_to_insert), batch_size):
        chunk = patients_to_insert[i:i + batch_size]
        p_status, p_data = supabase_request(
            "/rest/v1/patients",
            method="POST",
            payload=chunk,
            extra_headers={"Prefer": "return=representation"}
        )
        if p_status in (200, 201):
            batch_len = len(p_data) if isinstance(p_data, list) else len(chunk)
            inserted_count += batch_len
            print(f"      Uploaded batch: {inserted_count}/{total_patients} patients...")
        else:
            print(f"      [!] Error in patient batch {i}-{i+batch_size}: HTTP {p_status} - {p_data}")

    # 6. Output Summary & Credentials Manifest
    root_dir = Path(__file__).resolve().parent
    summary_path = root_dir / "demo_accounts.json"
    demo_credentials = {
        "metadata": {
            "total_workers": len(created_users),
            "doctors": sum(1 for u in created_users if u["role"] == "Doctor"),
            "ashas": sum(1 for u in created_users if u["role"] == "ASHA"),
            "total_patients": inserted_count,
            "default_password": "password123",
            "verification_status": "approved (bypassed)"
        },
        "accounts": [
            {
                "full_name": u["full_name"],
                "role": u["role"],
                "phone_number": u["phone_number"],
                "web_email": f"{u['phone_number'].replace('+91', '').replace(' ', '').strip()}@medisentinel.in",
                "password": u["password"],
                "pincode": u["pincode"],
                "locality": u["village"] or u["assigned_district"]
            }
            for u in created_users
        ]
    }

    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(demo_credentials, f, indent=2)

    print("\n" + "=" * 70)
    print("                     INJECTION COMPLETE!")
    print("=" * 70)
    print(f"✓ {len(created_users)} Staff accounts created (Approved, verified bypass).")
    print(f"✓ {inserted_count} EHR Patient records seeded across India.")
    print(f"✓ Credentials saved to: {summary_path.name}")
    print("\nDEMO LOGIN CREDENTIALS SUMMARY (All passwords: 'password123'):")
    print("-" * 70)
    print(f"{'ROLE':<8} | {'NAME':<24} | {'PHONE NUMBER':<18} | {'PINCODE':<8}")
    print("-" * 70)
    for u in created_users[:10]:
        print(f"{u['role']:<8} | {u['full_name']:<24} | {u['phone_number']:<18} | {u['pincode']:<8}")
    if len(created_users) > 10:
        print(f"... and {len(created_users) - 10} more accounts detailed in demo_accounts.json.")
    print("-" * 70)
    print("\nYou can now log in using:")
    print("  • Mobile App: Any phone number above with password 'password123'")
    print("  • Web App: Any web_email in demo_accounts.json with password 'password123'")
    print("=" * 70 + "\n")


if __name__ == "__main__":
    main()
