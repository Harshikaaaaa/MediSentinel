# MediSentinel: Next-Generation Real-Time Disease Surveillance Network

## Overview
MediSentinel is an integrated platform for real-time symptom reporting and outbreak detection. It bridges the gap between grassroots health workers (like ASHA workers) and high-level medical officials through instantaneous cloud syncing.

Traditional disease surveillance is slow and heavily reliant on manual paperwork, leading to delayed outbreak detection. MediSentinel solves this by providing a highly accessible **Telegram Bot** and **React Native Mobile App** for low-bandwidth environments, paired with a robust **Web Dashboard** for comprehensive data entry, monitoring, and advanced AI-driven diagnostics.

### Core Features & Latest Updates
- **Omni-Channel Reporting**: ASHA workers can report symptoms via a Secure Web Portal, an intuitive Telegram Bot, or the dedicated **Expo Mobile App**.
- **Advanced Machine Learning Engine**: A containerized ML pipeline running three distinct ensemble algorithms:
  - *DBSCAN*: Spatial density clustering for localized outbreaks.
  - *K-Means*: Dynamic geographical symptom grouping.
  - *Isolation Forest*: Anomaly & outlier detection for rapid spikes.
- **AI Engine Diagnostics**: A dedicated "AI System" page for Admins to monitor real-time classifier health, recent execution times, and live pipeline logs streaming via FastAPI.
- **Geospatial Intelligence & Heatmaps**: Interactive Leaflet maps with dynamic color-coding based on severity (Warning, Low-Level, High-Risk, and Manual Outbreaks).
- **Doctor Manual Alerts**: Doctors can actively declare manual outbreaks, visualize them distinctly on the map (hollow vs filled red circles), and manage/delete their own alerts.
- **Nationwide Visibility Rules**: Doctors automatically see all alerts within their assigned pincodes, while also gaining visibility into critical "High-Risk" and "Manual" alerts across the entire country.
- **Role-Based Access (RLS)**: Hierarchical access control mapping ASHA workers to specific Villages, and Doctors/Officials to larger Districts.
- **User Control Panel**: Advanced admin tooling to manage users and restore deleted accounts.
- **Patient Management System (EHR)**: ASHA workers can add, store, and manage patients linked to their specific pincode/village, including assigning unique 14-digit IDs and storing optional ABHA IDs. 
- **Mobile Tab Navigation**: Refactored the mobile app to feature a sleek bottom tab layout with dedicated screens for ASHA Home, Patients, and Report forms.

## Technical Architecture
- **Frontend**: React + Vite + Tailwind CSS
- **Mobile**: React Native + Expo
- **Backend**: Python + FastAPI
- **Machine Learning**: Python + Scikit-Learn + FastAPI
- **Database**: Supabase (PostgreSQL) with Row-Level Security
- **Bot Integration**: Python Telegram Bot API

---

## Developer Setup

Because this project is mostly Dockerized, getting it running on a brand new machine is incredibly easy. 

### Prerequisites
1. Install [Git](https://git-scm.com/)
2. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/)
3. Install Node.js & npm (Required for the Mobile Expo App)

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd MediSentinel
```

### 2. Start the Cloud Infrastructure (Web, Backend, ML, Bot)
Open a terminal in the root `MediSentinel` folder and run:
```bash
docker-compose up -d --build
```

### 3. Access the Cloud Apps
- **Frontend Web App:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **ML API Status:** http://localhost:8001/api/ai/status
- **Telegram Bot:** Open Telegram and send `/start` to your bot.

### 4. Start the Mobile App (Expo)
The Mobile app runs separately because it needs to connect to your physical phone.

**CRITICAL STEP BEFORE RUNNING:**
Before starting the mobile app, you **must** update the IP address in your `.env` file so your phone can talk to your laptop's backend.
1. Find your laptop's local IPv4 address (e.g., `192.168.1.5`). You can find this by running `ipconfig` (Windows) or `ifconfig` (Mac/Linux) in your terminal.
2. Open `mobile/.env`.
3. Change the Backend URL from localhost to your IP address:
   `EXPO_PUBLIC_BACKEND_URL=http://192.168.X.X:8000`

*(If you leave it as `127.0.0.1` or `localhost`, the app on your phone will try to connect to the phone itself, and it will fail to load data!)*

Once updated, start the app:
```bash
cd mobile
npm install
npx expo start
```
Download the **Expo Go** app on your iOS or Android device, ensure your phone is on the same WiFi network as your laptop, and scan the QR code in your terminal to launch MediSentinel Mobile!
