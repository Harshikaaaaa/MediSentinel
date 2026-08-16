# MediSentinel: Next-Generation Real-Time Disease Surveillance Network

## Overview
MediSentinel is an integrated platform for real-time symptom reporting and outbreak detection. It bridges the gap between grassroots health workers (like ASHA workers) and high-level medical officials through instantaneous cloud syncing.

Traditional disease surveillance is slow and heavily reliant on manual paperwork, leading to delayed outbreak detection. MediSentinel solves this by providing a highly accessible **Telegram Bot** for low-bandwidth environments, paired with a robust **Web Dashboard** for comprehensive data entry and monitoring.

### Core Features
- **Omni-Channel Reporting**: ASHA workers can report symptoms via a Secure Web Portal or an intuitive Telegram Bot.
- **Geospatial Intelligence**: Automated geographic mapping using the Zippopotam.us Pincode API for precise location tagging.
- **Advanced Symptom Tracking**: Detailed multi-symptom matrices based on standardized WHO guidelines.
- **Real-Time Heatmaps**: Interactive, map-based visualization of symptom clusters and active outbreaks (powered by Leaflet).
- **Role-Based Access (RLS)**: Hierarchical access control mapping ASHA workers to specific Villages, and Doctors/Officials to larger Districts.
- **Automated Alerts**: An integrated Rule Engine automatically flags anomalous spikes in symptoms for immediate intervention.

## Technical Architecture
- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Python + FastAPI
- **Database**: Supabase (PostgreSQL) with Row-Level Security
- **Bot Integration**: Python Telegram Bot API

---

## Developer Setup

Because this project is fully Dockerized, getting it running on a brand new machine is incredibly easy. You do not need to install Python, Node.js, or manage any virtual environments locally.

*If you are a non-technical teammate looking for simple instructions to run this project, please read `run_project.md` instead!*

### Prerequisites
1. Install [Git](https://git-scm.com/)
2. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd MediSentinel
```

### 2. Start the Application
Open a terminal in the root `MediSentinel` folder and run:
```bash
docker-compose up -d --build
```

### 3. Access the App
- **Frontend Web App:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **Telegram Bot:** Open Telegram and send `/start` to your bot.
