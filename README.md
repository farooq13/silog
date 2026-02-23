# Silog — SIWES Digital Logbook & Management Platform

> **Bridging the gap between academic learning and real-world industrial experience.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://python.org)
[![Django](https://img.shields.io/badge/Django-5.2+-092E20?logo=django&logoColor=white)](https://djangoproject.com)
[![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18+-4169E1?logo=postgresql&logoColor=white)](https://postgresql.org)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

---

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [MVP Scope](#mvp-scope)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Running Tests](#running-tests)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**Silog** is a full-stack web application that digitizes the Student Industrial Work Experience Scheme (SIWES) workflow for Nigerian university students. The platform replaces paper-based logbooks with a structured digital system, enabling students to document daily activities, track skill acquisition, generate professional reports, and receive real-time feedback from supervisors — all in one place.

This repository contains the **MVP (Minimum Viable Product)** — a production-ready core system built to demonstrate the complete SIWES workflow within a 3–4 week development cycle.

>  For planned post-MVP features (Alumni Network, Job Board, Recommendation System, etc.), see [`FUTURE_FEATURES.md`](FUTURE_FEATURES.md).

---

## Problem Statement

The current SIWES experience in Nigerian universities is plagued by systemic inefficiencies:

| Pain Point | Impact |
|---|---|
| Paper logbooks are lost, damaged, or filled inconsistently | Students lose months of documented work |
| No structured mechanism for supervisor feedback | Students receive little to no guidance during the programme |
| Manual report compilation takes days | Time wasted on formatting instead of learning |
| Institutions have zero visibility into student progress | Poor programme quality control |
| Skills acquired during SIWES are never formally tracked | Graduates cannot articulate what they learned |

Silog eliminates each of these friction points through a purpose-built digital platform designed specifically for the SIWES context.

---

## MVP Scope

This MVP delivers a complete, demonstrable system covering the full SIWES workflow from student onboarding through to final report generation. The following feature set was deliberately scoped to maximise value delivery within the available development timeline.

### In Scope 

| Priority | Feature | Description |
|---|---|---|
| 🔴 Critical | Authentication & Role Management | JWT-based auth with Student and Supervisor roles |
| 🔴 Critical | Digital Logbook (CRUD) | Create, read, update, delete daily logbook entries |
| 🔴 Critical | PDF Report Generator | One-click professional report compilation from entries |
| 🟠 High | Supervisor Dashboard | View assigned students, comment on entries |
| 🟠 High | Weekly Report Approval | Submit → Review → Approve/Revise workflow |
| 🟠 High | Skills Tracker | Tag and visualise skill acquisition over time |
| 🟠 High | Analytics Dashboard | Charts: entries timeline, hours, skills breakdown |
| 🟡 Medium | Logbook Search & Filter | Full-text search with date range filtering |
| 🟡 Medium | In-app Notifications | Alerts for comments, approvals, and status changes |

### Out of Scope (MVP) 

Features deferred to future milestones are documented in [`FUTURE_FEATURES.md`](FUTURE_FEATURES.md). These include the Alumni Network, Job Board, Recommendation Letter System, Gamification, and AI-powered insights.

---

## Architecture

Silog follows a **decoupled client-server architecture** with a React SPA frontend communicating with a Django REST API backend over HTTP/JSON.

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                         │
│                                                             │
│   React + Vite    │  React Router v6  │  Tailwind CSS       │
│   TanStack Query  │  Recharts         │  Axios              │
└─────────────────────────┬───────────────────────────────────┘
                          │  HTTPS / REST API (JSON)
┌─────────────────────────▼───────────────────────────────────┐
│                        API LAYER                            │
│                                                             │
│   Django   │  Django REST Framework  │  Simple JWT          │
│   drf-spectacular (OpenAPI)  │  Celery (async tasks)        │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                      DATA LAYER                             │
│                                                             │
│   PostgreSQL  │  Redis (cache + Celery broker)              │
│   Cloudinary (media storage)                                │ 
└─────────────────────────────────────────────────────────────┘
```

### Design Principles

- **Separation of concerns** — Frontend and backend are independently deployable services
- **API-first** — All business logic is exposed via versioned REST endpoints (`/api/v1/`)
- **Role-based access control (RBAC)** — Enforced at the API layer via DRF permissions; UI adapts accordingly
- **Stateless authentication** — JWTs eliminate server-side session storage
- **Fail-safe defaults** — Endpoints return structured error responses; no raw 500s exposed to clients

---

## Tech Stack

### Backend

| Technology | Version | Purpose |
|---|---|---|
| Python | 3.11+ | Runtime |
| Django | 5.2 LTS | Web framework, ORM, admin |
| Django REST Framework | 3.15+ | REST API toolkit |
| Simple JWT | 5.3+ | JWT authentication |
| drf-spectacular | 0.27+ | OpenAPI 3.0 schema + Swagger UI |
| Celery | 5.3+ | Async task queue (report generation, emails) |
| Redis | 7+ | Celery broker + response caching |
| WeasyPrint | 60+ | PDF generation from HTML templates |
| python-docx | 1.1+ | Word document generation |
| Pillow | 10+ | Image processing |
| psycopg2-binary | 2.9+ | PostgreSQL adapter |
| django-cors-headers | 4.3+ | Cross-Origin Resource Sharing |
| django-environ | 0.11+ | Environment variable management |

### Frontend

| Technology | Version | Purpose |
|---|---|---|
| React | 18+ | UI library |
| Vite | 5+ | Build tool and dev server |
| React Router | 6+ | Client-side routing |
| TanStack Query | 5+ | Server state management, caching |
| Axios | 1.6+ | HTTP client |
| Tailwind CSS | 4+ | Utility-first styling |
| Recharts | 2+ | Chart components |
| React Hook Form | 7+ | Form state management + validation |
| Zod | 3+ | Schema-based form validation |
| date-fns | 3+ | Date manipulation utilities |

### Infrastructure

| Service | Purpose |
|---|---|
| PostgreSQL 18 | Primary database |
| Redis 7 | Task broker + caching |
| Cloudinary | Media file storage (attachments, avatars) |
| Vercel | Frontend deployment |
| Railway / Render | Backend + database deployment |

---

## Features

###  Authentication & User Management

- Student and Supervisor account registration with role selection
- JWT-based authentication (access + refresh token pair)
- Protected routes on both client and server
- User profile management (name, institution, avatar, bio)
- Role-specific dashboard routing on login

###  Digital Logbook

- Structured daily entry form: date, title, description, hours logged, skills tags, attachments
- Save as draft or publish directly
- Full CRUD operations — create, view, edit, soft-delete
- Reverse-chronological list view with pagination (20 entries/page)
- Full-text search across title, description, and skills
- Date range filtering with preset shortcuts (Today, This Week, This Month, All Time)
- Entry status indicators: Draft, Submitted, Approved

###  Skills Tracker

- Inline skill tagging on every logbook entry (autocomplete from previous tags)
- Skills categorised as: Technical, Soft Skills, Tools, Languages / Frameworks
- Skills summary page with bar chart (top skills by frequency)
- Proficiency self-assessment: Beginner → Intermediate → Advanced → Expert
- Skills export to structured JSON for CV/portfolio use

###  Supervisor Dashboard

- Supervisor views a list of all assigned students with key stats (last entry, total hours, pending reports)
- Drill down into individual student logbook
- Comment on specific logbook entries with timestamp attribution
- Flag entries requiring additional detail ("Request Info" workflow)
- Early-warning indicators: students with no activity in 7+ days highlighted

###  Weekly Report Approval

- Student-facing: Submit weekly log summary at end of each week
- Supervisor-facing: Review queue of pending reports with Approve / Request Revision actions
- Revision requests include a mandatory feedback note
- Full approval audit trail (who approved, when, any revision history)
- Email notification (via Celery) on approval or revision request

###  Analytics Dashboard

- **Student view:**
  - Line chart — entries logged over time
  - Bar chart — hours logged per week
  - Pie chart — skill category distribution
  - Progress bar — % completion toward SIWES targets
  - "Needs attention" highlights (streaks broken, hours below target)
- **Supervisor view:**
  - Side-by-side student comparison
  - Aggregate programme statistics
  - At-risk student identification

###  Report Generator

- One-click generation from any date range (weekly, monthly, full SIWES period)
- PDF output: Cover page, Table of Contents, Daily Activities, Skills Summary, Hours Breakdown, Conclusion
- DOCX output: Editable Word document following standard institutional format
- Institution branding: upload logo, set department name — applied to all generated reports
- Async generation via Celery — user notified when ready to download

###  In-app Notifications

- Real-time notification bell (polling-based, upgradeable to WebSocket post-MVP)
- Triggers: new comment on entry, weekly report approved, revision requested, supervisor assigned
- Notifications marked as read individually or in bulk
- Notification history page

---

## API Reference

The API follows REST conventions. All endpoints are prefixed with `/api/v1/`. Authentication is required on all endpoints unless marked **[Public]**.

Full interactive documentation is available at `/api/v1/docs/` (Swagger UI) and `/api/v1/redoc/` (ReDoc) when the server is running.

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/v1/auth/register/` | Register new user (student or supervisor) | Public |
| `POST` | `/api/v1/auth/login/` | Obtain access + refresh token pair | Public |
| `POST` | `/api/v1/auth/token/refresh/` | Refresh access token | Public |
| `POST` | `/api/v1/auth/logout/` | Blacklist refresh token | Required |
| `GET` | `/api/v1/auth/me/` | Get authenticated user profile | Required |
| `PATCH` | `/api/v1/auth/me/` | Update profile (name, avatar, bio) | Required |
| `POST` | `/api/v1/auth/change-password/` | Change password | Required |

### Logbook

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `GET` | `/api/v1/logbook/entries/` | List entries (paginated, filterable) | Student |
| `POST` | `/api/v1/logbook/entries/` | Create new entry | Student |
| `GET` | `/api/v1/logbook/entries/{id}/` | Retrieve single entry | Student / Supervisor |
| `PATCH` | `/api/v1/logbook/entries/{id}/` | Partially update entry | Student (own) |
| `DELETE` | `/api/v1/logbook/entries/{id}/` | Soft-delete entry | Student (own) |
| `GET` | `/api/v1/logbook/entries/search/` | Full-text search with filters | Student |
| `POST` | `/api/v1/logbook/entries/{id}/attachments/` | Upload attachment to entry | Student |
| `DELETE` | `/api/v1/logbook/entries/{id}/attachments/{att_id}/` | Remove attachment | Student (own) |

**Query Parameters for `GET /entries/`:**

```
?search=<keyword>        Full-text search (title, description, skills)
?date_from=YYYY-MM-DD    Filter start date
?date_to=YYYY-MM-DD      Filter end date
?status=draft|published  Filter by entry status
?page=<n>                Pagination (default: 1, page size: 20)
?ordering=entry_date     Sort field (prefix with - for descending)
```

### Skills

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `GET` | `/api/v1/skills/` | Get skill summary (aggregated by skill name) | Student |
| `GET` | `/api/v1/skills/chart-data/` | Get chart-ready skills frequency data | Student |
| `PATCH` | `/api/v1/skills/{id}/` | Update proficiency level on a skill tag | Student |

### Supervisor

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `GET` | `/api/v1/supervisor/students/` | List assigned students with stats | Supervisor |
| `GET` | `/api/v1/supervisor/students/{id}/` | Get specific student profile | Supervisor |
| `GET` | `/api/v1/supervisor/students/{id}/logbook/` | View student logbook entries | Supervisor |
| `GET` | `/api/v1/supervisor/analytics/` | Aggregate analytics across all students | Supervisor |
| `POST` | `/api/v1/logbook/entries/{id}/comments/` | Add comment to entry | Supervisor |
| `PATCH` | `/api/v1/logbook/entries/{id}/comments/{cmt_id}/` | Edit own comment | Supervisor |
| `DELETE` | `/api/v1/logbook/entries/{id}/comments/{cmt_id}/` | Delete own comment | Supervisor |

### Weekly Reports

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `GET` | `/api/v1/reports/weekly/` | List student's weekly reports | Student |
| `POST` | `/api/v1/reports/weekly/` | Submit weekly report | Student |
| `GET` | `/api/v1/reports/weekly/pending/` | List pending reports (supervisor view) | Supervisor |
| `POST` | `/api/v1/reports/weekly/{id}/review/` | Approve or request revision | Supervisor |

### Report Generator

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `POST` | `/api/v1/reports/generate/` | Trigger async report generation | Student |
| `GET` | `/api/v1/reports/generated/` | List generated reports | Student |
| `GET` | `/api/v1/reports/generated/{id}/download/` | Download generated report file | Student |

**Request body for `POST /reports/generate/`:**

```json
{
  "period_start": "2024-07-01",
  "period_end":   "2024-12-31",
  "format":       "pdf"
}
```

### Analytics

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `GET` | `/api/v1/analytics/dashboard/` | Student dashboard chart data | Student |
| `GET` | `/api/v1/analytics/skills/` | Skills acquisition timeline | Student |
| `GET` | `/api/v1/analytics/weekly-summary/` | Weekly hours and entry summary | Student |

### Notifications

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `GET` | `/api/v1/notifications/` | List notifications (unread first) | Any |
| `POST` | `/api/v1/notifications/mark-read/` | Mark one or all notifications as read | Any |

---

## Getting Started

### Prerequisites

Ensure the following are installed on your system:

- **Python** 3.11 or higher
- **Node.js** 18 or higher and **npm** 9+
- **PostgreSQL** 15 or higher
- **Redis** 7 or higher
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/farooq13/silog.git
cd silog
```

### 2. Backend Setup

```bash
# Navigate to the backend directory
cd server

# Create and activate a virtual environment
python -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt

# Copy the example environment file and fill in your values
cp .env.example .env
```

Edit `.env` with your local configuration (see [Environment Variables](#environment-variables)).

```bash
# Apply database migrations
python manage.py migrate

# Create a superuser (for Django Admin access)
python manage.py createsuperuser

# Load seed data for development
python manage.py loaddata fixtures/dev_seed.json

# Start the development server
python manage.py runserver
```

The API will be available at `http://localhost:8000`.
Swagger docs: `http://localhost:8000/api/v1/docs/`

### 3. Start the Celery Worker (Background Tasks)

In a **separate terminal**:

```bash
cd server
source venv/bin/activate
celery -A silog worker --loglevel=info
```

### 4. Frontend Setup

```bash
# Navigate to the frontend directory
cd ../client

# Install Node dependencies
npm install

# Copy and configure environment variables
cp .env.example .env.local
```

```bash
# Start the Vite development server
npm run dev
```

The frontend will be available at `http://localhost:5173`.

### 5. Verify Setup

Open your browser and navigate to `http://localhost:5173`. You should see the Silog Home page. 
---

## Project Structure

```
silog/
│
├── server/                        # Django REST API
│   ├── silog/                      # Project configuration
│   │   ├── settings/
│   │   │   ├── base.py             # Shared settings
│   │   │   ├── development.py      # Dev overrides
│   │   │   └── production.py       # Production overrides
│   │   ├── urls.py                 # Root URL config
│   │   ├── celery.py               # Celery app instance
│   │   └── wsgi.py
│   │
│   ├── apps/
│   │   ├── authentication/         # User registration, login, profile
│   │   │   ├── models.py           # Custom User model
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── permissions.py      # IsStudent, IsSupervisor
│   │   │   └── urls.py
│   │   │
│   │   ├── logbook/                # Logbook entries, attachments
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── filters.py          # DRF filter backends
│   │   │   └── urls.py
│   │   │
│   │   ├── skills/                 # Skills tagging and analytics
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   └── urls.py
│   │   │
│   │   ├── supervisor/             # Supervisor-specific views
│   │   │   ├── views.py
│   │   │   └── urls.py
│   │   │
│   │   ├── reports/                # Weekly reports + PDF/DOCX generator
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── tasks.py            # Celery tasks (async generation)
│   │   │   ├── generators/
│   │   │   │   ├── pdf.py          # WeasyPrint PDF generation
│   │   │   │   └── docx.py         # python-docx DOCX generation
│   │   │   ├── templates/
│   │   │   │   └── reports/        # HTML templates for PDF rendering
│   │   │   └── urls.py
│   │   │
│   │   ├── analytics/              # Dashboard and chart data
│   │   │   ├── views.py
│   │   │   └── urls.py
│   │   │
│   │   └── notifications/          # In-app notification system
│   │       ├── models.py
│   │       ├── serializers.py
│   │       ├── views.py
│   │       └── urls.py
│   │
│   ├── fixtures/
│   │   └── dev_seed.json           # Development seed data
│   ├── requirements.txt
│   ├── manage.py
│   └── .env.example
│
├── frontend/                       # React + Vite SPA
│   ├── public/
│   ├── src/
│   │   ├── api/                    # Axios instances and API call functions
│   │   │   ├── client.js           # Configured Axios instance (interceptors, token refresh)
│   │   │   ├── auth.js
│   │   │   ├── logbook.js
│   │   │   ├── supervisor.js
│   │   │   ├── reports.js
│   │   │   └── analytics.js
│   │   │
│   │   ├── components/             # Reusable UI components
│   │   │   ├── ui/                 # Base components (Button, Input, Modal, Badge)
│   │   │   ├── logbook/            # LogbookCard, EntryForm, AttachmentUploader
│   │   │   ├── charts/             # SkillsChart, HoursChart, EntryTimeline
│   │   │   ├── supervisor/         # StudentCard, CommentThread, ApprovalPanel
│   │   │   └── layout/             # Sidebar, Navbar, NotificationBell, PageShell
│   │   │
│   │   ├── pages/                  # Route-level page components
│   │   │   ├── auth/               # Login.jsx, Register.jsx
│   │   │   ├── student/            # Dashboard, Logbook, SkillsTracker, Analytics
│   │   │   ├── supervisor/         # SupervisorDashboard, StudentDetail
│   │   │   └── shared/             # Profile, NotificationHistory
│   │   │
│   │   ├── hooks/                  # Custom React hooks
│   │   │   ├── useAuth.js          # Auth state + login/logout actions
│   │   │   ├── useLogbook.js       # TanStack Query wrappers for logbook API
│   │   │   └── useNotifications.js
│   │   │
│   │   ├── context/
│   │   │   └── AuthContext.jsx     # Global auth state provider
│   │   │
│   │   ├── utils/                  # Pure utility functions
│   │   │   ├── date.js             # date-fns helpers
│   │   │   ├── format.js           # Number and string formatters
│   │   │   └── validators.js       # Zod schemas
│   │   │
│   │   ├── router/
│   │   │   └── index.jsx           # React Router config + ProtectedRoute
│   │   │
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── .env.example
│
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── PULL_REQUEST_TEMPLATE.md
│
├── FUTURE_FEATURES.md              # Post-MVP roadmap
├── CONTRIBUTING.md
├── LICENSE
└── README.md                       # This file
```

---

## Environment Variables

### Backend (`backend/.env`)

```env
# Django
SECRET_KEY=your-secret-key-here-change-in-production
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/silog_dev

# JWT
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=60
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7

# Redis / Celery
REDIS_URL=redis://localhost:6379/0

# Cloudinary (media storage)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email (development: console backend)
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password

# Frontend URL (for CORS and email links)
FRONTEND_URL=http://localhost:5173

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

### Frontend (`frontend/.env.local`)

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_APP_NAME=Silog
```

---

## Running Tests

### Backend Tests

```bash
cd backend
source venv/bin/activate

# Run all tests
python manage.py test

# Run tests for a specific app
python manage.py test apps.logbook

# Run with coverage report
pip install coverage
coverage run manage.py test
coverage report -m
coverage html                  # Generates htmlcov/index.html
```


---


## Roadmap

The following are planned for future development cycles. See [`FUTURE_FEATURES.md`](FUTURE_FEATURES.md) for detailed specifications.

- [ ] **v1.1** — Recommendation Letter System (student requests, supervisor writes, PDF download)
- [ ] **v1.2** — Job Board (company postings, student applications, saved jobs)
- [ ] **v1.3** — Alumni Network (enhanced profiles, connection graph, messaging)
- [ ] **v1.5** — Gamification (achievement badges, streaks, leaderboard)
- [ ] **v2.0** — Mobile Application (React Native)
- [ ] **v2.0** — Institution Admin Portal (programme-wide oversight and reporting)

---

## Contributing

Contributions are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) for the development workflow, branching strategy, commit message conventions, and code style guidelines before opening a pull request.

---

``` 
#  Credentials (For testing):
  ┌─────────────────────────────────────────────────────┐
  │  Student    student@silog.dev    / SilogDev123!     │
  │  Supervisor supervisor@silog.dev / SilogDev123!     │
  └─────────────────────────────────────────────────────┘
```

<p align="center">
  Built with ❤️ as a SIWES project · Computer Science Department · 2025
</p>