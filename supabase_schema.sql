-- Supabase Schema for MediSentinel

-- 1. Create Roles enum
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('ASHA', 'Doctor', 'Official', 'Admin');
EXCEPTION
    WHEN duplicate_object THEN 
        -- If enum exists, safely try to add 'Admin'
        ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'Admin';
END $$;

-- 2. Create Users table (extends auth.users but can also hold standalone ASHA users)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role user_role NOT NULL,
    full_name TEXT NOT NULL,
    phone_number TEXT,
    password TEXT,
    village TEXT, -- stores village_id for ASHA
    pincode TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    assigned_district TEXT, -- stores district name for Doctor/Official
    status TEXT DEFAULT 'approved', -- 'pending', 'approved', 'rejected'
    id_proof_url TEXT,
    telegram_chat_id TEXT UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Villages table
CREATE TABLE IF NOT EXISTS villages (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    district TEXT NOT NULL,
    state TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    population INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create Patients table (EHR)
CREATE TABLE IF NOT EXISTS patients (
    id SERIAL PRIMARY KEY,
    unique_id TEXT UNIQUE NOT NULL, -- 14 digit generated number
    name TEXT NOT NULL,
    age_group TEXT NOT NULL,
    gender TEXT NOT NULL,
    address TEXT,
    abha_id TEXT,
    pincode TEXT NOT NULL,
    village_id INTEGER REFERENCES villages(id),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Create Symptom Reports table
CREATE TABLE IF NOT EXISTS symptom_reports (
    id SERIAL PRIMARY KEY,
    reporter_id UUID REFERENCES users(id),
    village_id INTEGER REFERENCES villages(id),
    patient_id INTEGER REFERENCES patients(id), -- Nullable for backwards compatibility
    age_group TEXT, -- Nullable now
    gender TEXT, -- Nullable now
    symptom TEXT NOT NULL,
    severity TEXT, -- 'Mild', 'Moderate', 'Severe'
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    pincode TEXT,
    reported_via TEXT NOT NULL, -- 'Web', 'Telegram'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Create Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    village_id INTEGER REFERENCES villages(id),
    symptom TEXT NOT NULL,
    case_count INTEGER NOT NULL,
    status TEXT DEFAULT 'Active', -- 'Active', 'Resolved'
    created_by UUID REFERENCES users(id), -- Tracks which Doctor raised it, NULL if AI
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- 7. Create ML Predictions table
CREATE TABLE IF NOT EXISTS ml_predictions (
    id SERIAL PRIMARY KEY,
    village_id INTEGER REFERENCES villages(id),
    prediction_score DOUBLE PRECISION NOT NULL,
    shap_explanation JSONB,
    model_version TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Set up Row Level Security (RLS)

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE symptom_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_predictions ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- RLS POLICIES (Role-Based Access Control)
-- ==========================================

-- Users Table: All authenticated users can view the directory (avoids infinite recursion)
DO $$ BEGIN
  CREATE POLICY "Users view own profile" ON users FOR SELECT USING (auth.role() = 'authenticated');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Villages Table: Anyone logged in can read villages. Only Admins can insert/update, OR backend service key (bypasses RLS) for dynamic creation.
DO $$ BEGIN
  CREATE POLICY "Authenticated read villages" ON villages FOR SELECT USING (auth.role() = 'authenticated');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Symptom Reports: ASHA inserts for own village. ASHA reads own village. Doctors/Officials read own district. Admins read all.
DO $$ BEGIN
  CREATE POLICY "ASHA insert own village" ON symptom_reports FOR INSERT WITH CHECK (
    (SELECT role::text FROM users WHERE id = auth.uid()) = 'ASHA' AND
    village_id = CAST((SELECT village FROM users WHERE id = auth.uid()) AS INTEGER)
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Role based read for reports" ON symptom_reports FOR SELECT USING (
    ((SELECT role::text FROM users WHERE id = auth.uid()) = 'ASHA' AND village_id = CAST((SELECT village FROM users WHERE id = auth.uid()) AS INTEGER))
    OR ((SELECT role::text FROM users WHERE id = auth.uid()) IN ('Doctor', 'Official') AND (SELECT district FROM villages WHERE id = village_id) = (SELECT assigned_district FROM users WHERE id = auth.uid()))
    OR (SELECT role::text FROM users WHERE id = auth.uid()) = 'Admin'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Alerts & ML Predictions: Read-only for Doctor, Official, Admin. (Backend creates them using service key).
DO $$ BEGIN
  CREATE POLICY "High level read for alerts" ON alerts FOR SELECT USING (
    ((SELECT role::text FROM users WHERE id = auth.uid()) IN ('Doctor', 'Official') AND (SELECT district FROM villages WHERE id = village_id) = (SELECT assigned_district FROM users WHERE id = auth.uid()))
    OR (SELECT role::text FROM users WHERE id = auth.uid()) = 'Admin'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "High level read for ml_predictions" ON ml_predictions FOR SELECT USING (
    ((SELECT role::text FROM users WHERE id = auth.uid()) IN ('Doctor', 'Official') AND (SELECT district FROM villages WHERE id = village_id) = (SELECT assigned_district FROM users WHERE id = auth.uid()))
    OR (SELECT role::text FROM users WHERE id = auth.uid()) = 'Admin'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ==========================================
-- SEED DATA
-- ==========================================

-- Insert Demo Villages
INSERT INTO villages (id, name, district, state, latitude, longitude, population)
VALUES 
    (1, 'Palampur', 'Kangra', 'Himachal Pradesh', 32.1109, 76.5363, 1000),
    (2, 'Bhakra', 'Bilaspur', 'Himachal Pradesh', 31.3963, 76.4357, 1200),
    (3, 'Nako', 'Kinnaur', 'Himachal Pradesh', 31.8814, 78.6276, 800),
    (4, 'Dharamshala', 'Kangra', 'Himachal Pradesh', 32.2190, 76.3234, 5000),
    (5, 'Manali', 'Kullu', 'Himachal Pradesh', 32.2396, 77.1887, 8000),
    (6, 'Shimla', 'Shimla', 'Himachal Pradesh', 31.1048, 77.1734, 15000)
ON CONFLICT (id) DO NOTHING;

-- Adjust the primary key sequence so it doesn't conflict with manual inserts
SELECT setval('villages_id_seq', (SELECT MAX(id) FROM villages));

# Updated by Harshika
