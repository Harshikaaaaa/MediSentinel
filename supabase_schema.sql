-- Supabase Schema for MediSentinel

-- 1. Create Roles enum
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('ASHA', 'Doctor', 'Official');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Create Users table (extends auth.users)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role user_role NOT NULL,
    full_name TEXT NOT NULL,
    phone_number TEXT,
    village TEXT,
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

-- 4. Create Symptom Reports table
CREATE TABLE IF NOT EXISTS symptom_reports (
    id SERIAL PRIMARY KEY,
    reporter_id UUID REFERENCES users(id),
    village_id INTEGER REFERENCES villages(id),
    age_group TEXT NOT NULL, -- e.g., '0-5', '6-14', '15-59', '60+'
    gender TEXT NOT NULL, -- 'Male', 'Female', 'Other'
    symptom TEXT NOT NULL,
    severity TEXT, -- 'Mild', 'Moderate', 'Severe'
    reported_via TEXT NOT NULL, -- 'Web', 'Telegram'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Create Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    village_id INTEGER REFERENCES villages(id),
    symptom TEXT NOT NULL,
    case_count INTEGER NOT NULL,
    status TEXT DEFAULT 'Active', -- 'Active', 'Resolved'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- 6. Create ML Predictions table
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

DO $$ BEGIN
  CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read access for villages" ON villages FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Public insert for reports" ON symptom_reports FOR INSERT WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read access for reports" ON symptom_reports FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read access for alerts" ON alerts FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read access for ml_predictions" ON ml_predictions FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Public insert access for villages" ON villages FOR INSERT WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null;
END $$;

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
