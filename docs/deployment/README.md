# BPVision AI — Deployment Guide

> Version 1.0 · Last Updated: June 2026

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development Setup (Docker)](#local-development-setup)
3. [First-Time Setup](#first-time-setup)
4. [Environment Variables Reference](#environment-variables)
5. [Database Migrations](#database-migrations)
6. [Vercel Deployment (Next.js Web)](#vercel-deployment)
7. [Railway Deployment (FastAPI Backend)](#railway-deployment)
8. [Firebase Configuration](#firebase-configuration)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Docker | 24+ | [docker.com](https://docker.com) |
| Docker Compose | V2 (bundled) | Included with Docker Desktop |
| Node.js | 20+ | [nodejs.org](https://nodejs.org) |
| Python | 3.11+ | [python.org](https://python.org) |
| Git | 2.40+ | [git-scm.com](https://git-scm.com) |

---

## Local Development Setup

### Step 1 — Clone the Repository

```bash
git clone https://github.com/your-org/bpvision-ai.git
cd bpvision-ai
```

### Step 2 — Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your values. For local dev, the defaults work without changes:

```env
POSTGRES_PASSWORD=bpvision_dev_2024
SECRET_KEY=dev-secret-key-not-for-production
MOCK_OCR=true
```

### Step 3 — Start All Services

```bash
# Production-like (recommended for testing)
docker compose up -d

# Development mode with hot reload
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
```

### Step 4 — Verify Services Are Running

```bash
docker compose ps
```

| Service | URL | Purpose |
|---------|-----|---------|
| **Web** | http://localhost:3000 | Next.js frontend |
| **Backend API** | http://localhost:8000 | FastAPI backend |
| **API Docs** | http://localhost:8000/docs | Swagger UI |
| **AI Pipeline** | http://localhost:8001 | OCR + AI service |
| **MailHog** (dev) | http://localhost:8025 | Email testing |

### Step 5 — Seed Demo Data

The PostgreSQL container automatically runs:
1. `database/schema.sql` — Creates all tables and indexes
2. `database/seed.sql` — Inserts demo user John Smith + 6 months data

**Demo credentials:**
- Email: `john.smith@example.com`
- Password: `demo_password`

### Step 6 — Stop Services

```bash
docker compose down          # Stop but keep data
docker compose down -v       # Stop and delete all data volumes
```

---

## First-Time Setup

### Create Admin User

After services start, create the first admin user:

```bash
docker compose exec backend python -m app.scripts.create_admin \
  --email admin@bpvision.ai \
  --password "secure-admin-password" \
  --name "Admin User"
```

### Verify Database Schema

```bash
docker compose exec postgres psql -U bpvision -d bpvision -c "\dt"
```

### Run DB Schema Manually (if seed didn't apply)

```bash
docker compose exec postgres psql -U bpvision -d bpvision \
  -f /docker-entrypoint-initdb.d/01_schema.sql

docker compose exec postgres psql -U bpvision -d bpvision \
  -f /docker-entrypoint-initdb.d/02_seed.sql
```

---

## Environment Variables

### Critical Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `POSTGRES_PASSWORD` | ✅ | Database password (min 16 chars in production) |
| `SECRET_KEY` | ✅ | JWT signing key (min 64 chars, generate with `openssl rand -hex 32`) |
| `FIREBASE_PROJECT_ID` | ✅ | Firebase project ID for auth |
| `FIREBASE_PRIVATE_KEY` | ✅ | Firebase service account private key |
| `FIREBASE_CLIENT_EMAIL` | ✅ | Firebase service account email |

### Optional Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MOCK_OCR` | `true` | Use fake OCR (no model download needed) |
| `SMTP_HOST` | — | Email server for reports |
| `FCM_SERVER_KEY` | — | Firebase push notifications |

---

## Database Migrations

BPVision uses [Alembic](https://alembic.sqlalchemy.org) for database migrations.

### Initialize Alembic (first time only)

```bash
cd backend
alembic init alembic
```

### Create a New Migration

```bash
alembic revision --autogenerate -m "add_new_column"
```

### Apply Migrations

```bash
# In container
docker compose exec backend alembic upgrade head

# Locally
cd backend && alembic upgrade head
```

### Rollback

```bash
alembic downgrade -1       # One step back
alembic downgrade base     # Full rollback
```

> [!WARNING]
> Always back up your database before applying migrations in production.

---

## Vercel Deployment (Next.js Web)

### 1. Push to GitHub

```bash
git push origin main
```

### 2. Connect to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Set **Root Directory** to `web`
4. Set **Framework Preset** to `Next.js`

### 3. Configure Environment Variables in Vercel

In Vercel dashboard → Settings → Environment Variables, add:

```
NEXT_PUBLIC_API_URL=https://your-backend.railway.app
NEXT_PUBLIC_AI_URL=https://your-ai.railway.app
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

### 4. Deploy

Click **Deploy**. Vercel handles CI/CD automatically on every push to `main`.

**Custom Domain:** Settings → Domains → Add `app.bpvision.ai`

---

## Railway Deployment (FastAPI Backend)

### 1. Create Railway Project

```bash
npm install -g @railway/cli
railway login
railway init
```

### 2. Deploy Backend

```bash
cd backend
railway up
```

### 3. Add PostgreSQL Database

In Railway dashboard → New → Database → PostgreSQL.

Copy the `DATABASE_URL` from the PostgreSQL service and add to your backend service environment variables.

### 4. Configure Environment Variables

In Railway → Your Service → Variables:

```
DATABASE_URL=postgresql+asyncpg://...@...railway.app/railway
REDIS_URL=redis://...railway.app:6379
SECRET_KEY=your-production-secret-key-64-chars
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=...
FIREBASE_CLIENT_EMAIL=...
CORS_ORIGINS=https://your-app.vercel.app
ENVIRONMENT=production
```

### 5. Configure Domain

Railway → Settings → Networking → Generate Domain or add custom domain.

---

## Firebase Configuration

### Step 1 — Create Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → Name it `bpvision-ai`
3. Enable Google Analytics (optional)

### Step 2 — Enable Authentication

1. Build → Authentication → Get Started
2. Enable **Email/Password** provider
3. Enable **Google** provider (optional)

### Step 3 — Get Service Account (Backend)

1. Project Settings → Service Accounts
2. Click **Generate new private key**
3. Download JSON file
4. Extract values for:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_PRIVATE_KEY` (the private key string)
   - `FIREBASE_CLIENT_EMAIL`

### Step 4 — Get Web App Config (Frontend)

1. Project Settings → Your Apps → Web App → Add App
2. Copy the `firebaseConfig` object values into your `.env`

### Step 5 — Set Up Firebase Storage (for BP images)

1. Build → Storage → Get Started
2. Choose production mode
3. Set CORS rules:

```json
[
  {
    "origin": ["https://your-app.vercel.app", "http://localhost:3000"],
    "method": ["GET", "POST", "PUT", "DELETE"],
    "responseHeader": ["Content-Type"],
    "maxAgeSeconds": 3600
  }
]
```

### Step 6 — Enable Cloud Messaging (Push Notifications)

1. Project Settings → Cloud Messaging
2. Copy **Server key** → set as `FCM_SERVER_KEY`

---

## Troubleshooting

### Problem: Database connection refused

```bash
# Check postgres is healthy
docker compose ps postgres
docker compose logs postgres --tail 20
```

**Fix:** Wait 30 seconds for PostgreSQL to initialize, then retry.

### Problem: Backend exits immediately

```bash
docker compose logs backend --tail 50
```

Common causes:
- Missing `SECRET_KEY` environment variable
- `DATABASE_URL` incorrect hostname (use `postgres` not `localhost` inside Docker)

### Problem: OCR not working

```bash
# Ensure MOCK_OCR is set
docker compose exec ai_pipeline env | grep MOCK_OCR
```

If `MOCK_OCR=false`, PaddleOCR models need to be downloaded on first run (~3GB).

```bash
# Force model download
docker compose exec ai_pipeline python -c "from paddleocr import PaddleOCR; PaddleOCR()"
```

### Problem: Web app shows blank page

```bash
docker compose logs web --tail 30
```

- Ensure `NEXT_PUBLIC_API_URL` is set to the correct backend URL
- Check CORS_ORIGINS on backend includes the web URL

### Problem: Hot reload not working on Windows

In `docker-compose.dev.yml`, ensure:
```yaml
environment:
  CHOKIDAR_USEPOLLING: "true"
  WATCHPACK_POLLING: "true"
```

### Problem: Port already in use

```bash
# Find and kill process on port 5432 (Windows)
netstat -ano | findstr :5432
taskkill /PID <PID> /F

# Find and kill process (Linux/Mac)
lsof -ti:5432 | xargs kill -9
```

### Reset Everything (Nuclear Option)

```bash
docker compose down -v --remove-orphans
docker system prune -f
docker compose up -d
```

---

## Health Check Endpoints

| Service | Endpoint | Expected Response |
|---------|----------|------------------|
| Backend | `GET /health` | `{"status": "ok", "database": "connected"}` |
| AI Pipeline | `GET /health` | `{"status": "ok", "mock_ocr": true}` |
| Web | `GET /api/health` | `{"status": "ok"}` |

---

## Useful Commands

```bash
# View real-time logs
docker compose logs -f backend

# Open PostgreSQL shell
docker compose exec postgres psql -U bpvision -d bpvision

# Open Redis CLI
docker compose exec redis redis-cli

# Restart specific service
docker compose restart backend

# Scale backend workers
docker compose up -d --scale backend=2

# Check disk usage
docker system df
```
