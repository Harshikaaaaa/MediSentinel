# 🚀 MediSentinel — Complete Beginner's Quickstart Guide 

Welcome to **MediSentinel**! This guide is written specifically for beginners. You don't need to be an expert programmer or know how to configure servers. Just follow these steps step-by-step.

---

## 📋 What You Need Before Starting (Prerequisites)

1. **Docker Desktop** (Required)  
   - Download for Windows / Mac: [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)  
   - Install it, open the app, and **make sure it is running in the background** (you will see a green icon in the bottom-left of Docker Desktop).
2. **Git** or just download this project folder as a ZIP and extract it.
3. *(Optional)* **Python 3.10+** (if you want to inject fake test data with one command).

---

## ⚡ Step 1: Open Terminal in the Project Folder

1. Open your terminal or command prompt:
   - **Windows**: Press `Win + R`, type `powershell`, press Enter.
   - **Mac / Linux**: Open `Terminal`.
2. Navigate (`cd`) into your downloaded `MediSentinel` folder:
   ```bash
   cd path/to/MediSentinel
   ```
   *(On Windows, you can also simply right-click inside the `MediSentinel` folder and click **"Open in Terminal"**).*

---

## 🐳 Step 2: Start the Project with Docker (One Command)

Copy and paste this single command into your terminal and press Enter:

```bash
docker compose up -d --build
```

> **⏳ Note for First-Time Users:**  
> The very first time you run this, Docker will download and build the dependencies for the Web Dashboard, Backend API, Telegram Bot, and ML Engine. This takes **2 to 4 minutes**.  
> Once it prints `Started` or `Running` next to all 4 services, you are live!

---

## 🌐 Step 3: Open the Apps in Your Web Browser

Once Docker is running, open your web browser (Chrome, Edge, Safari, Firefox) and visit:

| Service | Browser Link | What It Does |
| :--- | :--- | :--- |
| **Web Dashboard & Portals** | **[http://localhost:3000](http://localhost:3000)** | Full app: Outbreak Map, ASHA forms, Patients list & Alerts |
| **Backend API (Swagger Docs)** | **[http://localhost:8000/docs](http://localhost:8000/docs)** | Interactive API documentation & live endpoint tester |
| **AI Diagnostics Engine** | **[http://localhost:8001/docs](http://localhost:8001/docs)** | DBSCAN & Isolation Forest clustering endpoints |

---

## 🔑 Step 4: Ready-to-Use Demo Logins

Go to **[http://localhost:3000/login](http://localhost:3000/login)** to log in. You don't even need to create an account — use any of these pre-configured accounts:

### 1. ASHA Worker (Salem Outbreak Zone)
*Use this account to see the active 50 km proximity outbreak warning banner and test symptom reporting:*
- **Email or 10-digit Phone**: `971015517` *(or `971015517@medisentinel.in`)*
- **Password**: `password123`

### 2. ASHA Worker (Bengaluru Urban)
- **Email or 10-digit Phone**: `971165912` *(or `971165912@medisentinel.in`)*
- **Password**: `password123`

### 3. Quick Access to Pages Without Login
The web application allows viewing key intelligence pages directly:
- **Public Outbreak Map**: [http://localhost:3000/dashboard](http://localhost:3000/dashboard)
- **AI Diagnostics Explorer**: [http://localhost:3000/ai-system](http://localhost:3000/ai-system)
- **National Patient Records (EHR)**: [http://localhost:3000/patients](http://localhost:3000/patients)
- **System Admin Panel**: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## 💉 Step 5: (Optional) Inject Fresh Demo Data

Want to populate the database with **300+ realistic patient records**, **20 ASHA workers**, and a real AI-detected cluster in Salem?

Open PowerShell / Terminal in the project folder and run:

```bash
python inject_advanced_demo.py
```

*(This script has **zero external dependencies** — it runs using standard Python with no extra pip installs required!)*

---

## 📱 Step 6: (Optional) Run the Mobile App on Your Phone

If you want to test the mobile app with real phone GPS:

1. Download **Expo Go** from the App Store (iPhone) or Google Play Store (Android).
2. In a new terminal window, navigate to the `mobile` folder:
   ```bash
   cd mobile
   ipconfig -- paste your wifi ipv4 in the backend of mobile .env file
   npm install
   npx expo start
   ```
3. Scan the QR code that appears on your terminal with your phone camera (iOS) or Expo Go app (Android).

---

## 🛑 How to Stop or Restart the App

### To stop everything:
```bash
docker compose down
```

### To restart again later:
```bash
docker compose up -d
```

### To completely reset and rebuild fresh:
```bash
docker compose down --rmi all -v
docker compose build --no-cache
docker compose up -d
```

---

## ❓ Common Beginner Questions & Troubleshooting

### 1. Error: *"Cannot connect to the Docker daemon"*
- **Fix**: Docker Desktop is not running! Open the Docker Desktop application on your computer and wait until the whale icon stops animating and shows green.

### 2. Error: *"Port 3000 or 8000 is already in use"*
- **Fix**: Another app is using that port. Either close that program, or run:
  ```bash
  docker compose down
  ```
  and then start again.

### 3. The Map is Empty or has No Patients
- **Fix**: Run the demo generator script to fill the database:
  ```bash
  python inject_advanced_demo.py
  ```

---
*Created for MediSentinel — Next-Generation Epidemiological Surveillance & AI Intelligence Network.*
