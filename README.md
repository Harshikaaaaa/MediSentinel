# MediSentinel

A disease outbreak monitoring system using Telegram, FastAPI, and Vite/React.

## Getting Started on a New PC

Because this project is fully Dockerized, getting it running on a brand new machine is incredibly easy. You do not need to install Python, Node.js, or manage any virtual environments locally.

### Prerequisites
1. Install [Git](https://git-scm.com/)
2. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd MediSentinel
```

### 2. Configure Environment Variables
Since `.env` files contain sensitive API keys, they are usually not pushed to GitHub. You will need to recreate them on your new PC.

**Create `backend/.env`:**
```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_service_role_key
```

**Create `frontend/.env`:**
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Create `bot/.env`:**
```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
```

*(Note: The bot's `BACKEND_URL` is automatically handled by Docker Compose).*

### 3. Start the Application
Open a terminal in the root `MediSentinel` folder and run:
```bash
docker-compose up -d --build
```

Docker will automatically download the required Linux images, install the exact Python/Node dependencies, and start the services.

### 4. Access the App
- **Frontend Web App:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **Telegram Bot:** Open Telegram and send `/start` to your bot.

### Stopping the App
To stop the application, run:
```bash
docker-compose down
```
*(Add the `-v` flag if you want to wipe the anonymous volumes, such as the `node_modules` cache).* 
