# BPVision AI — API Documentation

> Base URL: `http://localhost:8000` (development) | `https://api.bpvision.ai` (production)
> API Version: v1
> Authentication: Bearer token (JWT) via Firebase Auth

---

## Authentication

All protected endpoints require an `Authorization` header:

```http
Authorization: Bearer <firebase_id_token>
```

Obtain the token by signing in via Firebase Authentication in the client app.

---

## Response Format

All responses follow this structure:

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message",
  "errors": []
}
```

### Error Response

```json
{
  "success": false,
  "data": null,
  "message": "Validation error",
  "errors": [
    { "field": "systolic", "msg": "Value must be between 60 and 300" }
  ]
}
```

---

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created |
| `400` | Bad Request / Validation Error |
| `401` | Unauthorized (missing/invalid token) |
| `403` | Forbidden (insufficient permissions) |
| `404` | Not Found |
| `409` | Conflict (duplicate entry) |
| `422` | Unprocessable Entity |
| `429` | Rate Limited |
| `500` | Internal Server Error |

---

## Endpoints

---

### 🔐 Auth

#### POST `/api/v1/auth/register`

Register a new user with email and password.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!",
  "full_name": "John Smith",
  "date_of_birth": "1961-03-15",
  "gender": "male",
  "phone": "+1-555-0147"
}
```

**Response `201`:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-...",
      "email": "john@example.com",
      "full_name": "John Smith",
      "role": "patient",
      "created_at": "2026-06-27T07:00:00Z"
    },
    "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

#### POST `/api/v1/auth/login`

Sign in with email + password.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "...", "email": "...", "full_name": "..." }
  }
}
```

---

#### POST `/api/v1/auth/firebase`

Exchange a Firebase ID token for a session.

```json
{ "firebase_token": "eyJhbGc..." }
```

---

### 👤 Users

#### GET `/api/v1/users/me`
Returns the current authenticated user's profile.

**Response:**
```json
{
  "id": "a1b2c3d4-...",
  "email": "john@example.com",
  "full_name": "John Smith",
  "date_of_birth": "1961-03-15",
  "role": "patient",
  "units": "mmHg",
  "dark_mode": true,
  "notification_enabled": true
}
```

---

#### PATCH `/api/v1/users/me`
Update profile fields.

```json
{
  "full_name": "John A. Smith",
  "phone": "+1-555-9999",
  "dark_mode": false
}
```

---

### 💉 BP Readings

#### GET `/api/v1/readings`

List all BP readings for the authenticated user.

**Query Parameters:**

| Param | Type | Description |
|-------|------|-------------|
| `limit` | integer | Max results (default: 50, max: 200) |
| `offset` | integer | Pagination offset |
| `from` | date | Start date `YYYY-MM-DD` |
| `to` | date | End date `YYYY-MM-DD` |
| `status` | string | Filter by `bp_status` |
| `source` | string | Filter by source (`manual`, `camera`, etc.) |

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "readings": [
      {
        "id": "uuid...",
        "systolic": 128,
        "diastolic": 82,
        "pulse": 68,
        "mean_arterial_pressure": 97.33,
        "pulse_pressure": 46,
        "bp_status": "elevated",
        "source": "manual",
        "recorded_at": "2026-06-27T07:30:00Z",
        "tags": ["morning"],
        "arm": "left",
        "body_position": "sitting"
      }
    ],
    "total": 182,
    "limit": 50,
    "offset": 0
  }
}
```

---

#### POST `/api/v1/readings`

Create a new BP reading.

**Request Body:**
```json
{
  "systolic": 132,
  "diastolic": 84,
  "pulse": 70,
  "recorded_at": "2026-06-27T08:00:00Z",
  "timezone": "America/New_York",
  "tags": ["morning", "before_medication"],
  "arm": "left",
  "body_position": "sitting",
  "user_notes": "Felt a bit stressed this morning"
}
```

**Response `201`:**
```json
{
  "success": true,
  "data": {
    "reading": { ... },
    "bp_status": "elevated",
    "health_score_impact": -2.5,
    "ai_insight": "Your reading is slightly elevated. Try to rest for 10 minutes and re-measure."
  }
}
```

---

#### GET `/api/v1/readings/{id}`

Get a single reading by ID.

---

#### DELETE `/api/v1/readings/{id}`

Soft-delete a reading (sets `deleted_at`).

---

#### GET `/api/v1/readings/stats`

Aggregated statistics for a time period.

**Query:** `?from=2026-01-01&to=2026-06-30`

**Response:**
```json
{
  "avg_systolic": 134.2,
  "avg_diastolic": 85.1,
  "avg_pulse": 69.3,
  "max_systolic": 158,
  "min_systolic": 118,
  "total_readings": 182,
  "status_distribution": {
    "normal": 24,
    "elevated": 89,
    "stage_1": 61,
    "stage_2": 8,
    "hypertensive_crisis": 0
  },
  "trend": "improving",
  "trend_percentage": -8.5
}
```

---

### 📸 OCR / Image Upload

#### POST `/api/v1/ocr/upload`

Upload a BP monitor photo for OCR extraction.

**Content-Type:** `multipart/form-data`

| Field | Type | Description |
|-------|------|-------------|
| `file` | file | JPEG/PNG image (max 10MB) |
| `async` | boolean | Use async job (default: false) |

**Response (sync) `200`:**
```json
{
  "success": true,
  "data": {
    "extracted": {
      "systolic": 132,
      "diastolic": 84,
      "pulse": 70,
      "confidence": 0.94
    },
    "needs_confirmation": false,
    "image_id": "uuid...",
    "processing_time_ms": 1240
  }
}
```

**Response (async) `202`:**
```json
{
  "success": true,
  "data": {
    "job_id": "uuid...",
    "status": "pending",
    "poll_url": "/api/v1/ocr/jobs/uuid..."
  }
}
```

---

#### GET `/api/v1/ocr/jobs/{job_id}`

Poll an async OCR job.

```json
{
  "job_id": "uuid...",
  "status": "done",
  "result": {
    "systolic": 132,
    "diastolic": 84,
    "pulse": 70,
    "confidence": 0.91
  }
}
```

---

### 💊 Medications

#### GET `/api/v1/medications`

List active medications.

#### POST `/api/v1/medications`

```json
{
  "name": "Lisinopril",
  "dosage": "10",
  "unit": "mg",
  "frequency": "once_daily",
  "schedule_times": ["08:00"],
  "prescribed_by": "Dr. Alan Park",
  "start_date": "2026-01-15",
  "reminder_enabled": true
}
```

#### GET `/api/v1/medications/{id}/logs`

Get medication adherence logs.

---

### 🏃 Lifestyle

#### POST `/api/v1/lifestyle`

Log a lifestyle entry for the day.

```json
{
  "entry_date": "2026-06-27",
  "sleep_hours": 7.5,
  "sleep_quality": 4,
  "stress_level": 3,
  "water_intake_ml": 2000,
  "weight_kg": 82.5,
  "exercise_minutes": 30,
  "exercise_type": "walking",
  "salt_intake": "low",
  "mood": "good"
}
```

#### GET `/api/v1/lifestyle?from=2026-01-01&to=2026-06-30`

---

### 🤖 AI Analysis

#### GET `/api/v1/ai/analysis`

Get latest AI analysis for the user.

**Response:**
```json
{
  "health_score": 87,
  "risk_score": 22,
  "bp_classification": "Elevated — Improving",
  "insights": [
    "Your BP improved by 17% over 6 months.",
    "Morning readings are consistently higher — typical pattern."
  ],
  "recommendations": [
    "Continue current medication schedule.",
    "Aim for 8 hours of sleep to support BP control."
  ],
  "trend": "improving",
  "generated_at": "2026-06-27T06:00:00Z"
}
```

#### POST `/api/v1/ai/chat`

Chat with the AI health assistant.

```json
{ "message": "Why is my morning BP higher?" }
```

```json
{
  "response": "Morning BP (morning surge) is a natural phenomenon where BP rises as you wake up due to the activation of your sympathetic nervous system...",
  "sources": ["AHA Guidelines 2023"],
  "related_readings": [...]
}
```

---

### 📊 Reports

#### POST `/api/v1/reports`

Generate a report.

```json
{
  "type": "monthly",
  "format": "pdf",
  "date_from": "2026-06-01",
  "date_to": "2026-06-30"
}
```

**Response `202`:**
```json
{
  "report_id": "uuid...",
  "status": "pending",
  "estimated_seconds": 30
}
```

#### GET `/api/v1/reports/{id}`

Check report status and download URL.

```json
{
  "status": "done",
  "file_url": "https://storage.googleapis.com/bpvision/reports/uuid.pdf",
  "file_size": 245678,
  "expires_at": "2026-07-04T00:00:00Z"
}
```

---

### 🔔 Notifications

#### GET `/api/v1/notifications`

List notifications for the user.

**Query:** `?unread_only=true&limit=20`

#### PATCH `/api/v1/notifications/{id}/read`

Mark a notification as read.

#### POST `/api/v1/notifications/mark-all-read`

---

### 🏥 Health

#### GET `/health`

System health check (no auth required).

```json
{
  "status": "ok",
  "version": "1.0.0",
  "database": "connected",
  "redis": "connected",
  "ai_pipeline": "reachable",
  "uptime_seconds": 86400
}
```

---

## Rate Limits

| Endpoint Category | Limit |
|-------------------|-------|
| Auth endpoints | 10 requests/minute |
| OCR upload | 20 requests/hour |
| BP readings (write) | 100 requests/hour |
| General API | 300 requests/minute |
| AI chat | 30 messages/hour |

Rate limit headers are returned on every response:
```
X-RateLimit-Limit: 300
X-RateLimit-Remaining: 299
X-RateLimit-Reset: 1719475200
```

---

## Pagination

Paginated responses include:
```json
{
  "data": { "items": [...], "total": 182, "limit": 50, "offset": 0 }
}
```

Use `offset` and `limit` query params to navigate.

---

## Webhooks (Planned)

BPVision will support webhooks for:
- `reading.created` — New BP reading recorded
- `reading.critical` — Hypertensive crisis detected
- `report.ready` — PDF report generated
- `medication.missed` — Missed dose detected
