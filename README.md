<div align="center">

# 🩺 BPVision AI

**AI-Powered Blood Pressure Monitoring Platform for Healthcare**

[![CI Status](https://github.com/your-org/bpvision-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/bpvision-ai/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python)](https://python.org)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)](https://nextjs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://docker.com)

*Designed for elderly users · HIPAA-inspired · Camera OCR · AI insights*

</div>

---

## 📋 Overview

BPVision AI is a full-stack healthcare platform that enables patients — especially elderly users — to monitor blood pressure trends, receive AI-powered health insights, share reports with doctors, and manage medications. It features a camera-based OCR system to read BP monitor displays automatically.

---

## ✨ Features

### For Patients
- 📸 **Camera OCR** — Photograph your BP monitor; AI extracts the numbers automatically
- 📊 **Smart Dashboard** — Color-coded readings, trend graphs, health score (A–F grade)
- 🤖 **AI Health Assistant** — Chat with an AI advisor about your readings and lifestyle
- 💊 **Medication Reminders** — Track medications with smart notification reminders
- 🏃 **Lifestyle Tracking** — Log sleep, exercise, stress, water intake, weight
- 📄 **PDF Reports** — One-tap doctor-ready reports (daily, weekly, monthly)
- 👨‍👩‍👧 **Family Accounts** — Share monitoring with family members or caregivers
- 🔔 **Smart Alerts** — Instant notifications for critical readings

### For Doctors / Caregivers
- 🏥 **Patient Overview** — Monitor multiple patients from one dashboard
- 📝 **Doctor Notes** — Add clinical notes linked to patient readings
- 📤 **Report Sharing** — Receive automated PDF reports via email

### Technical Highlights
- ♿ **Accessibility First** — Large fonts, high contrast mode, screen reader support
- 🌍 **Multi-language** — Internationalized for global deployment
- 🔒 **HIPAA-Inspired** — Audit logs, soft deletes, encrypted storage
- ⚡ **Real-time** — WebSocket-based live notifications
- 📱 **PWA Ready** — Works offline, installable on mobile

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 15, TypeScript, Tailwind CSS, shadcn/ui |
| **Backend** | FastAPI (Python 3.11), SQLAlchemy, asyncpg |
| **AI / OCR** | PaddleOCR, OpenCV, Google Gemini API |
| **Database** | PostgreSQL 16 |
| **Cache / Queue** | Redis 7 |
| **Auth** | Firebase Authentication |
| **Storage** | Firebase Storage / S3-compatible |
| **Containerization** | Docker, Docker Compose |
| **CI/CD** | GitHub Actions |
| **Deployment** | Vercel (web) · Railway (backend) · Supabase (db option) |

---

## 🚀 Quick Start (Docker Compose)

### Prerequisites
- Docker Desktop 24+ ([download](https://docker.com))
- Git

### 1 — Clone

```bash
git clone https://github.com/your-org/bpvision-ai.git
cd bpvision-ai
```

### 2 — Configure

```bash
cp .env.example .env
# Edit .env with your values (defaults work for local dev)
```

### 3 — Start

```bash
docker compose up -d
```

### 4 — Open

| Service | URL |
|---------|-----|
| 🌐 Web App | http://localhost:3000 |
| 📡 API Docs | http://localhost:8000/docs |
| 🤖 AI Pipeline | http://localhost:8001/docs |

### Demo Login

```
Email:    john.smith@example.com
Password: demo_password
```

---

## 📁 Project Structure

```
bpvision-ai/
├── 📁 backend/                # FastAPI REST API
│   ├── app/
│   │   ├── api/              # Route handlers (v1)
│   │   ├── core/             # Config, security, database
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # Business logic
│   │   └── main.py           # FastAPI app entry point
│   ├── tests/                # pytest test suite
│   ├── Dockerfile
│   └── requirements.txt
│
├── 📁 ai_pipeline/            # OCR + AI analysis service
│   ├── app/
│   │   ├── ocr/              # PaddleOCR integration
│   │   ├── analysis/         # BP classification, health scoring
│   │   └── main.py
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
│
├── 📁 web/                    # Next.js 15 frontend
│   ├── app/                  # App Router pages
│   ├── components/           # Reusable UI components
│   ├── lib/                  # API client, utilities
│   ├── public/               # Static assets
│   ├── Dockerfile
│   └── package.json
│
├── 📁 database/
│   ├── schema.sql            # Complete PostgreSQL schema
│   └── seed.sql              # Demo data (John Smith, 6 months)
│
├── 📁 docs/
│   ├── api/README.md         # API documentation
│   ├── deployment/README.md  # Deployment guide
│   └── user-guide/README.md  # User guide (plain language)
│
├── 📁 .github/
│   └── workflows/ci.yml      # GitHub Actions CI/CD
│
├── docker-compose.yml         # Production stack
├── docker-compose.dev.yml     # Development overrides (hot reload)
├── .env.example               # Environment variable template
└── README.md                  # This file
```

---

## 📸 Screenshots

> *Screenshot placeholders — replace with actual screenshots*

| Dashboard | Reading Entry | AI Chat |
|-----------|--------------|---------|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Add Reading](docs/screenshots/add-reading.png) | ![AI Chat](docs/screenshots/ai-chat.png) |

| Camera OCR | Medications | PDF Report |
|-----------|------------|-----------|
| ![Camera](docs/screenshots/camera-ocr.png) | ![Meds](docs/screenshots/medications.png) | ![Report](docs/screenshots/report.png) |

---

## 🗄️ Database Schema

The schema includes 15+ tables covering:

- `users` — Patients, doctors, caregivers, admins
- `bp_readings` — Blood pressure readings with generated columns (MAP, pulse pressure)
- `bp_images` + `ocr_results` + `ocr_jobs` — Camera capture pipeline
- `medications` + `medication_logs` — Medication management and adherence
- `lifestyle_entries` — Daily health log
- `ai_analyses` — AI-generated insights and predictions
- `health_scores` — Daily/monthly health scores (A–F grading)
- `notifications` — In-app and push notifications
- `reports` — Generated PDF/Excel/CSV reports
- `doctor_notes` — Clinical notes from visits
- `audit_logs` — HIPAA-inspired immutable audit trail

See [database/schema.sql](database/schema.sql) for the complete schema.

---

## 🧪 Running Tests

### Backend

```bash
cd backend
pip install -r requirements.txt -r requirements-dev.txt
pytest tests/ -v --cov=app
```

### Web

```bash
cd web
npm ci
npm run test
npm run lint
```

### AI Pipeline

```bash
cd ai_pipeline
MOCK_OCR=true pytest tests/ -v
```

---

## 🌐 Deployment

| Platform | Service | Guide |
|----------|---------|-------|
| **Vercel** | Next.js Web | [docs/deployment/README.md](docs/deployment/README.md#vercel-deployment) |
| **Railway** | FastAPI Backend + AI | [docs/deployment/README.md](docs/deployment/README.md#railway-deployment) |
| **Supabase** | PostgreSQL | [docs/deployment/README.md](docs/deployment/README.md#database-migrations) |
| **Firebase** | Auth + Storage | [docs/deployment/README.md](docs/deployment/README.md#firebase-configuration) |

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/your-feature-name`
3. **Write** tests for your changes
4. **Ensure** all tests pass: `pytest` + `npm run test`
5. **Lint** your code: `ruff check backend/` + `npm run lint --prefix web`
6. **Commit** with conventional commits: `feat: add weekly PDF report generation`
7. **Push** and open a **Pull Request** targeting `develop`

### Code Style

- **Python:** [ruff](https://github.com/astral-sh/ruff) + [mypy](https://mypy.readthedocs.io)
- **TypeScript:** ESLint + Prettier (config included)
- **SQL:** Lower-case keywords, underscore naming

### Branch Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready code only |
| `develop` | Integration branch for features |
| `feature/*` | Feature development |
| `fix/*` | Bug fixes |

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

```
MIT License
Copyright (c) 2026 BPVision AI
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction...
```

---

## 🙏 Acknowledgments

- [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) — OCR engine
- [FastAPI](https://fastapi.tiangolo.com) — High-performance Python API framework
- [Next.js](https://nextjs.org) — React framework
- [shadcn/ui](https://ui.shadcn.com) — Accessible component library
- [American Heart Association](https://heart.org) — BP classification guidelines

---

<div align="center">

Built with ❤️ for better heart health · [Report Issues](https://github.com/your-org/bpvision-ai/issues) · [Request Features](https://github.com/your-org/bpvision-ai/discussions)

</div>
