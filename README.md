# MediSentinel: Comprehensive Real-Time Disease Surveillance & Outbreak Intelligence Network

[![Status](https://img.shields.io/badge/Status-Production%20Ready-emerald.svg)]()
[![Stack](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python%203.11-blue.svg)]()
[![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20Vite%20%7C%20Tailwind-purple.svg)]()
[![Mobile](https://img.shields.io/badge/Mobile-React%20Native%20%7C%20Expo-black.svg)]()
[![AI](https://img.shields.io/badge/ML%20Engine-DBSCAN%20%7C%20K--Means%20%7C%20Isolation%20Forest-orange.svg)]()
[![Database](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-green.svg)]()

---

## 1. Executive Summary & Vision

**MediSentinel** is a next-generation, cloud-integrated epidemiological surveillance and rapid-response platform. It unifies grassroots community healthcare workers (**ASHA workers**), **District Doctors**, **State Health Officials**, and **System Administrators** into a single, cohesive, zero-latency network.

### The Problem
Traditional public health reporting in developing regions suffers from severe fragmentation, paper-based latency (often taking 2 to 3 weeks for outbreak detection), lack of geolocation verification, and absent electronic health records (EHR) at the village level.

### The MediSentinel Solution
- **Instantaneous Multi-Channel Reporting**: Real-time reporting via an offline-capable **React Native / Expo Mobile App**, an intuitive **Telegram Bot**, and a secure **Web Portal**.
- **Edge Geospatial Geofencing & Anti-Spoofing**: Strict GPS verification locking ASHA field workers to their assigned pin codes and village boundaries.
- **50 km Proximity Outbreak Radar**: Automated proximity alerts notifying field workers within 50 km of an active outbreak without requiring user intervention.
- **AI Diagnostics & Clustering Ensemble**: Microservice running **DBSCAN**, **K-Means**, and **Isolation Forest** algorithms on port `8001` to automatically cluster symptoms, detect spatial anomalies, and trigger high-severity outbreak alerts.
- **National Electronic Health Records (EHR)**: Full patient management tracking unique 14-digit IDs, national **ABHA IDs** (Ayushman Bharat Digital Mission), demographics, and complete longitudinal symptom histories.

---

## 2. System Architecture

![MediSentinel Architecture Diagram](architecture_diagram.png)

```mermaid
graph TD
    subgraph Grassroots Field Layer
        A[ASHA Worker - Expo Mobile App] -->|GPS Verified Reports & EHR| B(FastAPI Gateway :8000)
        T[Community Telegram Bot] -->|Quick Symptom Logging| B
    end

    subgraph Surveillance & Medical Officials
        W[Web Dashboard - React / Vite :3000] -->|Live Heatmaps & RLS| B
        DOC[District Doctors] -->|Manual Outbreak Overrides| B
        ADM[System Admins] -->|User Governance & EHR Directory| B
    end

    subgraph Data & Persistence Layer
        B <-->|PostgREST & Service Role| DB[(Supabase PostgreSQL)]
        DB -->|Auth & Storage| AUTH[Supabase Auth Admin]
    end

    subgraph Machine Learning Pipeline
        ML[ML Container :8001] <-->|Hourly Cron / On-Demand /api/ai/trigger| DB
        ML -->|DBSCAN Spatial Density| DB
        ML -->|Isolation Forest Outlier Spike| DB
        ML -->|K-Means Regional Grouping| DB
    end
```

---

## 3. Technology Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Web Frontend** | React 18, Vite, Tailwind CSS | Single Page App, Leaflet maps, i18next multilingual support |
| **Mobile App** | React Native, Expo Router, TypeScript | Cross-platform (iOS/Android), `expo-location`, `expo-image-picker` |
| **Backend Core** | Python 3.11, FastAPI, Uvicorn | Async REST API, Pydantic validation, Haversine geospatial calculations |
| **Machine Learning** | Scikit-Learn, Pandas, NumPy, FastAPI | DBSCAN (spatial clustering), Isolation Forest (spike anomaly), K-Means |
| **Database & Auth** | Supabase (PostgreSQL 15) | Row-Level Security (RLS), Auth Admin API, realtime subscriptions |
| **Bot Gateway** | Python Telegram Bot API | Webhook & polling integration with inline selection keyboards |
| **DevOps / Infra** | Docker, Docker Compose | Fully containerized multi-service deployment |

---

## 4. In-Depth Feature Breakdown

### 4.1. Patient Management & EHR (Ayushman Bharat Compliant)
- **14-Digit Unique System ID**: Automatically generated on patient creation (read-only/greyed-out to prevent duplication), fully searchable in all directories.
- **ABHA ID Integration**: Stores standard 14-digit Indian ABHA IDs (`XX-XXXX-XXXX-XXXX`) linked to central national digital health records.
- **Demographic Tracking**: Categorizes age brackets (`0-5`, `6-14`, `15-59`, `60+`), gender (`Male`, `Female`, `Transgender`), door number, street, locality, and pin code.
- **Editable Patient Profiles**: Real-time modal editing on both web and mobile; updates propagate throughout the surveillance network.
- **Role-Based EHR Scoping**:
  - **ASHA Workers**: Scoped strictly to patients within their assigned village/pin code.
  - **Administrators**: Nationwide administrative directory displaying all 550+ records with cross-field filtering and delete capabilities.

### 4.2. GPS Verification & Anti-Spoofing Geofencing
- **Automatic GPS Acquisition**: Mobile app queries high-accuracy device location via `expo-location`.
- **Jurisdictional Lock**: ASHA workers are locked to their assigned pin code. If their GPS coordinates fall outside their assigned jurisdiction, symptom submissions are disabled with a visual location mismatch alert.
- **GPS Verified Badge**: Submissions authenticated within jurisdiction display an authenticated `GPS Verified` badge with live latitude/longitude tags.

### 4.3. 50 km Autonomous Outbreak Warning Banner
- **Proximity Alert Radar**: Integrated across the mobile app home screen, symptom reporting form, and web layout.
- **Haversine Geolocation Engine**:
  $$\text{Distance} = 2R \cdot \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta \text{lat}}{2}\right) + \cos(\text{lat}_1)\cos(\text{lat}_2)\sin^2\left(\frac{\Delta \text{lon}}{2}\right)}\right)$$
- If an active outbreak is detected within **50 kilometers** of the worker's current coordinates, an amber warning banner appears:
  > *"Active Outbreak Alert: Diarrhea outbreak reported at Triplicane (14.2 km away). Exercise caution."*
- Purely informative banner designed to prepare field health workers without blocking workflows.

### 4.4. Interactive Anatomy & Symptom Selector
- **Interactive Body Part Selector**: Mobile and web apps feature a visual human body selector segmented into:
  - **Head & Neck**: Fever, Headache, Dizziness, Vision Problems, Sore Throat, Confusion.
  - **Chest & Upper Back**: Cough, Breathing Difficulty, Chest Pain, Wheezing.
  - **Abdomen**: Abdominal Pain, Nausea, Diarrhea, Vomiting, Loss of Appetite.
  - **Pelvis**: Pelvic Pain, Painful Urination.
  - **Arms / Legs**: Joint Pain, Swelling (Edema), Muscle Weakness, Rashes.
- **Severity Sub-Classification**: Detailed sub-symptoms (e.g., `Fever - High Grade (>101°F)`, `Diarrhea - Watery/Frequent`, `Cough - Wet/Productive`).

### 4.5. AI & Machine Learning Diagnostics Engine (Port 8001)
- **Containerized Microservice**: Dedicated FastAPI container (`medisentinel-ml-1`) running on port `8001`.
- **Ensemble Algorithms**:
  1. **DBSCAN (`eps=0.02`, `min_samples=3`)**: Groups spatial contagion clusters within approximately 2 km radius.
  2. **Isolation Forest (`contamination=0.1`)**: Detects abnormal reporting spikes that deviate from historical baselines.
  3. **K-Means**: Partitions broad regional data into geographic centroid zones.
- **Strict Outbreak Thresholds**:
  - $\ge 5$ clustered cases required for an outbreak alert (`Active`).
  - $\ge 8$ clustered cases classified as a **High-Risk Outbreak** (`High`).
  - Isolated reports ($1 \text{ to } 4$ cases) are classified as normal baseline activity and never trigger false outbreak alerts.
- **Diagnostics Dashboard (`/ai-system`)**: Real-time telemetry monitoring classifier health, execution timestamps, and live pipeline logs.

### 4.6. Disease Heatmap & Geospatial Intelligence
- **Interactive Leaflet Heatmap**: Dynamic circle markers rendered at true city coordinates across India (Salem, Chennai, Bengaluru, Mumbai, Delhi, Kolkata, Kochi, Ahmedabad, Jaipur, Coimbatore).
- **Severity Color-Coding**:
  - **Green (Solid)**: Safe baseline activity / no active alerts.
  - **Red (Hollow)**: Doctor-declared manual outbreak.
  - **Red (Solid)**: AI-detected high-risk outbreak cluster ($\ge 8$ cases).
- **Consolidated Multi-Symptom Popups**: Clicking a marker opens a breakdown of active cases in that specific jurisdiction.

### 4.7. User Governance & Administration Panel
- **Multi-Tab Administration (`/admin`)**:
  - **User Directory**: View approved staff, roles, and assigned districts/villages.
  - **Patients (EHR)**: Search, view, and manage all nationwide patient records with real-time counters.
  - **Pending Approvals**: Review uploaded ID credentials and approve/reject staff accounts.
  - **Deleted Accounts**: Restore previously deactivated personnel without database data loss.
- **Doctor Jurisdiction Pin Code Editor**: Admins can dynamically edit pin codes assigned to district doctors directly from the UI.

---

## 5. Database Schema & Data Models

### `users`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `UUID (PK)` | Supabase Auth ID or generated UUID |
| `role` | `user_role ENUM` | `'ASHA'`, `'Doctor'`, `'Official'`, `'Admin'` |
| `full_name` | `TEXT` | Medical personnel full name |
| `phone_number` | `TEXT` | Contact phone number (used for mobile login) |
| `password` | `TEXT` | Password hash / demo password |
| `village` | `TEXT` | Assigned locality / village name |
| `pincode` | `TEXT` | Assigned 6-digit postal pin code (or comma-separated) |
| `latitude` | `DOUBLE PRECISION`| Primary operational latitude |
| `longitude`| `DOUBLE PRECISION`| Primary operational longitude |
| `assigned_district`| `TEXT` | District name for Doctors/Officials |
| `status` | `TEXT` | `'pending'`, `'approved'`, `'rejected'`, `'deleted'` |
| `id_proof_url` | `TEXT` | S3 / Unsplash / Storage URL to uploaded ID |

### `villages`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `SERIAL (PK)` | Unique village identifier |
| `name` | `TEXT` | Village or locality name (e.g. Triplicane, Salem Fort) |
| `district` | `TEXT` | District identifier / pin code |
| `state` | `TEXT` | Indian state (e.g. Tamil Nadu, Karnataka) |
| `latitude` | `DOUBLE PRECISION`| Geographic centroid latitude |
| `longitude`| `DOUBLE PRECISION`| Geographic centroid longitude |
| `population`| `INTEGER` | Registered local population |

### `patients`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `SERIAL (PK)` | Unique patient database ID |
| `unique_id` | `TEXT (UNIQUE)` | 14-digit generated identification number |
| `name` | `TEXT` | Patient full name |
| `age_group` | `TEXT` | `'0-5'`, `'6-14'`, `'15-59'`, `'60+'` |
| `gender` | `TEXT` | `'Male'`, `'Female'`, `'Transgender'` |
| `address` | `TEXT` | Door number, street, locality |
| `abha_id` | `TEXT (NULLABLE)`| Ayushman Bharat Health Account ID |
| `pincode` | `TEXT` | Resident pin code |
| `village_id`| `INTEGER (FK)` | References `villages(id)` |
| `created_by`| `UUID (FK)` | References `users(id)` (ASHA worker) |

### `symptom_reports`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `SERIAL (PK)` | Report primary key |
| `reporter_id` | `UUID (FK)` | Submitting ASHA worker ID |
| `village_id` | `INTEGER (FK)` | Affected locality ID |
| `patient_id` | `INTEGER (FK)` | Affected patient ID |
| `symptom` | `TEXT` | Major symptom and sub-category string |
| `severity` | `TEXT` | `'Mild'`, `'Moderate'`, `'Severe'` |
| `latitude` | `DOUBLE PRECISION`| GPS captured reporting latitude |
| `longitude`| `DOUBLE PRECISION`| GPS captured reporting longitude |
| `pincode` | `TEXT` | Pin code where symptom was documented |
| `reported_via`| `TEXT` | `'Mobile'`, `'Web'`, `'Telegram'` |
| `created_at` | `TIMESTAMP` | ISO timestamp of diagnosis |

### `alerts`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `SERIAL (PK)` | Alert ID |
| `village_id` | `INTEGER (FK)` | Locality under outbreak |
| `symptom` | `TEXT` | Outbreak symptom category |
| `case_count` | `INTEGER` | Number of verified cases |
| `status` | `TEXT` | `'High'`, `'Active'`, `'Resolved'` |
| `created_by` | `UUID (FK/NULL)` | Doctor ID if manual, `NULL` if AI detected |

---

## 6. REST API Reference Catalog

### Core Gateway (`http://localhost:8000`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/villages` | Retrieves all registered villages with coordinates |
| `GET` | `/api/alerts` | Retrieves active alerts (supports `user_id` doctor filtering) |
| `POST`| `/api/alerts` | Doctor declares a manual outbreak alert |
| `DELETE`| `/api/alerts/{id}`| Doctor/Admin resolves and deletes an alert |
| `GET` | `/api/asha/nearby-alerts` | Computes active outbreaks within 50 km using Haversine |
| `GET` | `/api/patients` | Fetches patients (filtered by `pincode` or nationwide for Admin) |
| `POST`| `/api/patients` | Registers a new patient with 14-digit Unique ID |
| `PUT` | `/api/patients/{id}` | Updates existing patient demographics / address / ABHA ID |
| `DELETE`| `/api/patients/{id}` | Deletes a patient record |
| `GET` | `/api/symptom-reports` | Fetches historical symptom reports |
| `POST`| `/api/symptom-reports` | Logs verified symptom cases (triggers rule engine) |
| `GET` | `/api/users` | Admin directory of all registered personnel |
| `PUT` | `/api/users/{id}/status`| Updates user approval status (`approved`, `rejected`) |
| `PUT` | `/api/users/{id}/pincodes`| Modifies Doctor assigned pin code coverage |
| `POST`| `/api/users/{id}/restore`| Restores deactivated user accounts |

### AI Diagnostics Microservice (`http://localhost:8001`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/ai/status` | Returns online status, active classifiers, and recent logs |
| `GET` / `POST` | `/api/ai/trigger` | Manually triggers the DBSCAN + Isolation Forest ensemble pipeline |

---

## 7. Developer & Demonstration Setup

### 7.1. Prerequisites
- [Docker Desktop](https://www.docker.com/) (installed and running)
- [Node.js](https://nodejs.org/) v18+ and `npm`
- [Python 3.11+](https://www.python.org/)
- [Expo Go App](https://expo.dev/go) on iOS or Android

### 7.2. Step-by-Step Installation

```bash
# 1. Clone the repository
git clone https://github.com/Harshikaaaaa/MediSentinel.git
cd MediSentinel

# 2. Launch Cloud Services via Docker Compose
# Starts Web App (:3000), FastAPI Backend (:8000), ML Engine (:8001), and Telegram Bot
docker compose up -d --build
```

### 7.3. Configure & Launch the Mobile App (Expo)

To run the mobile app on a physical device, set your machine's local IPv4 address so the phone can reach the backend.

1. Open PowerShell or terminal and run `ipconfig` (Windows) or `ifconfig` (macOS/Linux).
2. Note your IPv4 Address (e.g. `192.168.1.15`).
3. Open `mobile/.env` and configure:
   ```env
   EXPO_PUBLIC_BACKEND_URL=http://192.168.1.15:8000
   EXPO_PUBLIC_SUPABASE_URL=https://hdimvkacyjulwxjggybs.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   ```
4. Start the Expo development server:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
5. Open **Expo Go** on your phone (connected to the same Wi-Fi network) and scan the displayed QR code.

---

## 8. Demo Accounts Manifest

All demo accounts use the standard password: **`password123`**

### System Administrators
- **Web Login:** `admin@medisentinel.in` / `password123`
- **Permissions:** Full system access, User Governance, Nationwide EHR directory, AI Diagnostics monitoring.

### District Doctors
| Doctor Name | Web Email | Assigned Jurisdiction | Pin Code Coverage |
| :--- | :--- | :--- | :--- |
| **Dr. Testinggg** | `testinggg@medisentinel.in` | Salem Fort | `636001` |
| **Dr. Radha Murthy** | `radha.murthy@medisentinel.in` | Bengaluru Urban | `560038` |
| **Dr. Riya Sen** | `riya.sen@medisentinel.in` | Mumbai Suburban | `400050` |
| **Dr. Kavya Chowdhury**| `kavya.chowdhury@medisentinel.in`| New Delhi | `110001` |
| **Dr. Senthil Verma** | `senthil.verma@medisentinel.in`| North 24 Parganas | `700064` |

### ASHA Field Workers (Mobile App & Web)
| ASHA Worker Name | Mobile Login (Phone) | Web Login Email | Jurisdiction | Pin Code |
| :--- | :--- | :--- | :--- | :--- |
| **Rekha Verma** | `+91 9710 15517` | `971015517@medisentinel.in` | Salem Fort | `636001` |
| **Meera Bhat** | `+91 9720 18843` | `972018843@medisentinel.in` | Salem Fort | `636001` |
| **Rekha Singh** | `+91 9711 65912` | `971165912@medisentinel.in` | Bengaluru Urban | `560038` |
| **Kalyani Patil** | `+91 9712 25799` | `971225799@medisentinel.in` | Bengaluru Urban | `560034` |
| **Preeti Shetty** | `+91 9713 14812` | `971314812@medisentinel.in` | Mumbai Suburban | `400050` |
| **Saranya Nair** | `+91 9714 83910` | `971483910@medisentinel.in` | Mumbai Suburban | `400069` |
| **Radha Bhat** | `+91 9715 28411` | `971528411@medisentinel.in` | New Delhi | `110001` |

*Complete 20-worker credential listings are archived in [`demo_accounts.json`](./demo_accounts.json).*

---

## 9. Seed Scripts & Data Injection

MediSentinel includes zero-dependency seed scripts built entirely on the Python standard library (`urllib.request`, `json`, `ssl`):

- **[`inject_demo_data.py`](./inject_demo_data.py)**: Seeds 20 approved medical workers and 250 realistic EHR patient records across India.
- **[`inject_advanced_demo.py`](./inject_advanced_demo.py)**: Systematically provisions 20 ASHA workers mapped under existing doctors, registers 300 additional EHR patients, injects 2 distinct contagion hotspots (`Fever - High Grade` and `Diarrhea - Watery`), and triggers the AI clustering pipeline.

```bash
# Execute the data generator (Zero pip dependencies required):
python inject_advanced_demo.py
```

---

## 10. Verification & Testing Checklist

- [x] **Web Dashboard**: Navigating to `http://localhost:3000` displays the interactive Leaflet heatmap with distinct outbreak clusters in Salem and Chennai.
- [x] **AI Diagnostics System**: Visiting `/ai-system` shows real-time status (`System Online`), active classifiers (`DBSCAN`, `K-Means`, `Isolation Forest`), and live pipeline logs.
- [x] **Admin Patients Directory**: Navigating to `/admin` -> `Patients (EHR)` or `/patients` as an Admin displays the 550+ patient records with 14-digit IDs, ABHA numbers, and search functionality.
- [x] **Mobile App GPS Geofencing**: Logging into the mobile app as `+91 9710 15517` verifies location against pin code `636001`, displays the `GPS Verified` badge, and enables symptom submissions.
- [x] **50 km Radar Banner**: ASHA workers within 50 km of an active outbreak receive the amber alert banner with real-time distance calculations.

---

## 11. License & Acknowledgments

MediSentinel is developed for open, collaborative public health surveillance. Built with support for grassroots community health missions across India.
