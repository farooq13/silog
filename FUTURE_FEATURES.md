# Silog — Future Features Roadmap

> **Post-MVP specifications for planned platform enhancements.**

[![Status: Planning](https://img.shields.io/badge/Status-Planning-yellow.svg)](#)
[![Version: v1.1+](https://img.shields.io/badge/Target-v1.1%2B-blue.svg)](#versioning-strategy)

---

## Table of Contents

- [Overview](#overview)
- [Versioning Strategy](#versioning-strategy)
- [v1.1 — Recommendation Letter System](#v11--recommendation-letter-system)
- [v1.2 — Job Board](#v12--job-board)
- [v1.3 — Alumni Network](#v13--alumni-network)
- [v1.5 — Gamification & Engagement](#v15--gamification--engagement)
- [v2.0 — Mobile Application](#v20--mobile-application)
- [v2.0 — Institution Admin Portal](#v20--institution-admin-portal)
- [v3.0 — Platform Expansion](#v30--platform-expansion)
- [Database Extensions](#database-extensions)
- [Additional API Endpoints](#additional-api-endpoints)
- [Technical Debt & Architecture Evolution](#technical-debt--architecture-evolution)
- [Contributing to Future Features](#contributing-to-future-features)

---

## Overview

This document is the **living specification** for all features planned beyond the Silog MVP. It serves as the canonical reference for contributors, reviewers, and stakeholders evaluating the platform's long-term direction.

Each version milestone is grouped by strategic theme. Features within a milestone are designed to be incrementally buildable — you do not need to ship all features in a milestone simultaneously.

**How this document is used:**

- New contributors should read the relevant milestone before opening a feature branch
- Issues referencing these features should link back to the relevant section here
- When a feature is implemented and shipped, its section is updated with the release version and a link to the implementation PR

> **For MVP features and current implementation status, see the main [`README.md`](README.md).**

---

## Versioning Strategy

Silog follows **Semantic Versioning** (`MAJOR.MINOR.PATCH`):

| Component | Meaning |
|---|---|
| `MAJOR` | Breaking API changes or complete architectural overhaul |
| `MINOR` | New features, backward-compatible (each milestone = one minor bump) |
| `PATCH` | Bug fixes, security patches, minor UI polish |

**Release cadence (target):**
- Minor releases: every 4–8 weeks post-MVP
- Patch releases: as needed
- Major version: only when breaking changes are unavoidable

---

## v1.1 — Recommendation Letter System

**Milestone theme:** Formalising the student-supervisor relationship by enabling structured, verifiable professional recommendations.

**Strategic rationale:** Supervisors observing students for 6 months develop a unique, evidence-backed perspective on their capabilities. Silog is positioned to be the most trusted source of SIWES recommendations — far more credible than a standalone email — because recommendations are written within the context of a documented logbook, verifiable by any third party.

---

### Feature Specification

#### REC-01: Recommendation Request (Student)

**User Story:** As a student, I want to formally request a recommendation letter from my supervisor so that I can use it for job applications or further education.

**Acceptance Criteria:**

- Request form fields: purpose (dropdown), deadline date, personal note to supervisor (optional)
- Purpose options: Job Application, Graduate School Admission, Scholarship, Professional Certification, Other
- Request triggers an in-app notification + email to the supervisor
- Student dashboard shows request status: `Pending`, `In Progress`, `Completed`, `Declined`
- Student can send one reminder if no response after 7 calendar days
- Maximum 3 simultaneous outstanding requests per supervisor relationship
- Student can withdraw a pending request before the supervisor starts writing

**Edge Cases:**

- Supervisor account is inactive → request queued, student notified of delay
- Deadline passes without supervisor action → automated escalation flag raised

---

#### REC-02: Recommendation Queue (Supervisor)

**User Story:** As a supervisor, I want to see all outstanding recommendation requests in a managed queue so that I can process them efficiently.

**Acceptance Criteria:**

- Dedicated "Recommendations" tab on supervisor dashboard
- Queue columns: Student Name, Purpose, Date Requested, Deadline, Status
- Colour-coded urgency: Green (>7 days), Amber (3–7 days), Red (<3 days to deadline)
- Can Accept or Decline with a mandatory reason on decline
- Student notified immediately on accept or decline
- Declined requests archived (not deleted) for 90 days

---

#### REC-03: Writing Interface (Supervisor)

**User Story:** As a supervisor, I want a structured writing environment with smart defaults so that I can produce high-quality recommendations efficiently.

**Acceptance Criteria:**

- Rich text editor (Tiptap or Quill) with: bold, italic, bullet lists, paragraph formatting
- Template library with minimum 5 templates:
  - Software Engineering — Technical Role
  - Data/Analytics — Technical Role
  - Management / Leadership Track
  - Graduate School — Research Focus
  - General Professional
- Templates use named placeholders: `{{student_name}}`, `{{duration}}`, `{{company}}`, `{{skill_highlights}}`
- System auto-fills known data: student name, programme duration, company name (from assignment record)
- Supervisor fills in qualitative judgements (strengths, specific examples, overall rating)
- Auto-save every 30 seconds to `draft` state (no explicit save needed)
- Character counter: minimum 200, recommended range 500–800 shown as visual indicator
- Preview mode renders the final PDF layout in-browser before submission
- "Submit" button triggers a confirmation dialog: renders as non-editable after submission

---

#### REC-04: PDF Generation & Letterhead

**Acceptance Criteria:**

- PDF generated server-side (WeasyPrint, reusing the existing report generation pipeline)
- Letterhead includes: supervisor's company/institution name and logo, supervisor name and title, date of issue
- Supervisors can configure their letterhead once in profile settings (used for all future recommendations)
- Signature line with supervisor's typed name (digital signature upload optional)
- Footer: "This recommendation was generated by Silog. Verify authenticity at silog.app/verify/{document_id}"
- Download format: PDF only (DOCX explicitly not offered — recommendations must be tamper-evident)

---

#### REC-05: Student Access & Privacy Controls

**Acceptance Criteria:**

- Completed recommendations appear in student's "Recommendations" section
- Privacy modes:
  - **Private** (default): Only the student can view
  - **Shareable Link**: A unique signed URL, valid for 30 days, viewable by anyone with the link
  - **Employer Visible**: Authorised employers on the Job Board can request access (v1.2 integration)
- Student can download their own recommendation PDF at any time
- Student cannot edit the recommendation content (it is the supervisor's document)
- View log: student can see who opened a shareable link (timestamp + approximate geolocation)

---

#### REC-06: Document Authenticity Verification

**Acceptance Criteria:**

- Every generated recommendation has a unique `document_id` (UUID)
- Public verification endpoint: `GET /api/v1/verify/{document_id}/` returns JSON confirmation (no login required)
- Verification response includes: student name (partial), supervisor name, issue date, and validity status
- Verification page at `silog.app/verify/{document_id}` presents human-readable confirmation
- Documents can be invalidated by the supervisor (e.g., in case of error); invalidated documents show clear warning on verification

---

#### REC-07: Versioning & Revisions

**Acceptance Criteria:**

- Within 7 days of submission, supervisor can request a revision (requires student approval)
- Student approves or rejects revision request
- All versions stored and numbered: `v1`, `v2`, etc.
- Only the latest version is downloadable via the student's primary link
- Version history viewable by both student and supervisor
- Side-by-side diff view between versions

---

### v1.1 Database Extensions

```sql
-- Recommendation requests
CREATE TABLE recommendation_requests (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id      UUID NOT NULL REFERENCES users(id),
    supervisor_id   UUID NOT NULL REFERENCES users(id),
    purpose         VARCHAR(50) NOT NULL,
    deadline        DATE,
    student_note    TEXT,
    status          VARCHAR(20) DEFAULT 'pending'
                    CHECK (status IN ('pending', 'accepted', 'in_progress', 'completed', 'declined', 'withdrawn')),
    decline_reason  TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Recommendation documents (versioned)
CREATE TABLE recommendations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id      UUID NOT NULL REFERENCES recommendation_requests(id),
    version         SMALLINT NOT NULL DEFAULT 1,
    content_html    TEXT,                   -- Rich text content
    status          VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
    document_id     UUID UNIQUE DEFAULT gen_random_uuid(),  -- For public verification
    file_url        VARCHAR(500),           -- Cloudinary URL after PDF generation
    is_current      BOOLEAN DEFAULT TRUE,
    submitted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Recommendation privacy and sharing
CREATE TABLE recommendation_shares (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recommendation_id UUID NOT NULL REFERENCES recommendations(id),
    share_token     VARCHAR(64) UNIQUE NOT NULL,
    expires_at      TIMESTAMPTZ,
    view_count      INTEGER DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Access log for shared recommendations
CREATE TABLE recommendation_access_log (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    share_id            UUID NOT NULL REFERENCES recommendation_shares(id),
    accessed_at         TIMESTAMPTZ DEFAULT NOW(),
    ip_address          INET,
    user_agent          TEXT
);

-- Supervisor letterhead configuration
CREATE TABLE supervisor_letterheads (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supervisor_id   UUID UNIQUE NOT NULL REFERENCES users(id),
    company_name    VARCHAR(255),
    company_logo_url VARCHAR(500),
    supervisor_title VARCHAR(150),
    address_line    TEXT,
    signature_url   VARCHAR(500),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## v1.2 — Job Board

**Milestone theme:** Connecting SIWES graduates with employment and internship opportunities, creating a virtuous cycle where Silog generates placement outcomes.

**Strategic rationale:** Students who use Silog throughout their SIWES programme have a structured, documented record of their skills and experience. The Job Board extends this into post-SIWES career entry, making Silog a platform students want to maintain an account on permanently, not just during the 6-month programme.

---

### Feature Specification

#### JOB-01: Company Registration & Verification

**User Story:** As a recruiting company, I want to create a verified company profile so that students trust the opportunities I post.

**Acceptance Criteria:**

- New user role: `company`
- Company registration fields: company name, industry sector, company size, location, website URL, business registration number, company logo
- Email verification required before any job posting is permitted
- Admin review queue: unverified companies shown with "Pending Verification" badge
- Platform admin can Approve, Reject (with reason), or Request More Documents
- Verified companies receive a blue verification badge on their profile
- Verification can be revoked by admin (e.g., reports of fraudulent postings)

---

#### JOB-02: Job Posting (Company)

**Acceptance Criteria:**

- Job form fields: title, job type, location, salary range (optional, can mark as "Competitive"), description (rich text, min 100 chars), requirements, responsibilities, application deadline, application method (on-platform / email / external URL), category tags, experience level
- Job types: Full-time, Part-time, Internship, Contract, Remote
- Category tags: Software Development, Data & Analytics, Hardware/Embedded, Networking, UI/UX Design, Project Management, Cybersecurity, Other
- Experience levels: Entry-level (0–1 yr), Junior (1–3 yrs), Mid-level (3–5 yrs)
- Draft save + preview before publishing
- Published listings immediately visible on the job board
- Company can edit active listings; edits do not reset applicant list
- Company can mark a listing as "Filled" at any time, which closes applications and archives the listing

---

#### JOB-03: Job Discovery & Search (Student / Alumni)

**Acceptance Criteria:**

- Public job board page (requires login to apply)
- Grid and list view toggle (user preference stored)
- Search: full-text across title, company name, description
- Filter panel: job type, location (state/remote), category, experience level, date posted, salary range slider
- Active filters shown as removable chips; "Clear all" button
- Default sort: most recent; secondary sorts: deadline, salary (if disclosed)
- "New" badge on listings posted within the last 7 days
- Infinite scroll (no pagination clicks)
- Saved/bookmarked jobs accessible from user dashboard
- Filter state persisted in URL query parameters (shareable links)

---

#### JOB-04: Job Application (Student / Alumni)

**Acceptance Criteria:**

- "Apply" button opens an application modal
- Application form: pre-filled from user profile; upload CV (PDF/DOCX, max 5 MB), upload cover letter (optional), answer custom questions if set by company
- One-click apply using saved profile CV (avoid re-upload for returning applicants)
- Submission confirmation shown; application tracked in "My Applications" dashboard
- Cannot apply to the same listing twice
- Application statuses (company-driven): `Submitted`, `Under Review`, `Shortlisted`, `Rejected`, `Offer Extended`
- Applicant notified by email and in-app on each status change

---

#### JOB-05: Company Application Management

**Acceptance Criteria:**

- Company dashboard "Applications" tab grouped by job listing
- Per-listing view: applicant name, application date, CV preview, current status
- Filter applications by status; sort by date, name
- Click applicant: full application detail view (CV, cover letter, profile link to recommendation if public)
- Bulk actions: shortlist selected, reject selected
- Status change sends immediate notification to applicant
- Internal notes on each application (not visible to applicant)
- Export applicant list to CSV per listing

---

#### JOB-06: Job Alerts (Student / Alumni)

**Acceptance Criteria:**

- User can create up to 5 named job alerts
- Each alert: keyword(s), job type, location, category
- Delivery frequency: Instant (as jobs are posted), Daily Digest, Weekly Digest
- Alert delivered via email and in-app notification
- "New jobs match your alert" notification links directly to filtered results
- Manage alerts page: create, edit, pause, delete
- Unsubscribe link included in every alert email

---

#### JOB-07: Automatic Listing Lifecycle

**Acceptance Criteria:**

- Listings auto-expire at 23:59 on the application deadline date
- 3 days before expiry: email reminder sent to company contact
- Expired listings hidden from job board but remain in company dashboard under "Expired"
- Company can extend deadline by up to 30 days once per listing
- Listings with zero applications auto-archived after 90 days of expiry
- Archived listings accessible in company dashboard history

---

### v1.2 Database Extensions

```sql
-- Extended role: company accounts
ALTER TABLE users ADD COLUMN company_name VARCHAR(255);
ALTER TABLE users ADD COLUMN company_website VARCHAR(500);
ALTER TABLE users ADD COLUMN company_size VARCHAR(50);
ALTER TABLE users ADD COLUMN industry VARCHAR(100);
ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE;

-- Job listings
CREATE TABLE job_listings (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id       UUID NOT NULL REFERENCES users(id),
    title            VARCHAR(255) NOT NULL,
    job_type         VARCHAR(30) NOT NULL,
    location         VARCHAR(255),
    is_remote        BOOLEAN DEFAULT FALSE,
    salary_min       INTEGER,
    salary_max       INTEGER,
    salary_currency  CHAR(3) DEFAULT 'NGN',
    description      TEXT NOT NULL,
    requirements     TEXT,
    responsibilities TEXT,
    experience_level VARCHAR(30),
    application_deadline DATE,
    application_method   VARCHAR(20) DEFAULT 'platform',
    external_apply_url   VARCHAR(500),
    status           VARCHAR(20) DEFAULT 'draft'
                     CHECK (status IN ('draft', 'active', 'filled', 'closed', 'expired', 'archived')),
    views_count      INTEGER DEFAULT 0,
    published_at     TIMESTAMPTZ,
    expires_at       TIMESTAMPTZ,
    created_at       TIMESTAMPTZ DEFAULT NOW(),
    updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Many-to-many: job categories/tags
CREATE TABLE job_category_tags (
    job_id   UUID REFERENCES job_listings(id) ON DELETE CASCADE,
    tag      VARCHAR(50) NOT NULL,
    PRIMARY KEY (job_id, tag)
);

-- Job applications
CREATE TABLE job_applications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id          UUID NOT NULL REFERENCES job_listings(id),
    applicant_id    UUID NOT NULL REFERENCES users(id),
    cv_url          VARCHAR(500),
    cover_letter_url VARCHAR(500),
    custom_answers  JSONB,
    status          VARCHAR(30) DEFAULT 'submitted'
                    CHECK (status IN ('submitted', 'under_review', 'shortlisted', 'rejected', 'offer_extended')),
    internal_notes  TEXT,
    applied_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (job_id, applicant_id)
);

-- Saved/bookmarked jobs
CREATE TABLE saved_jobs (
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id      UUID NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
    note        TEXT,
    saved_at    TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, job_id)
);

-- Job alert preferences
CREATE TABLE job_alerts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(100),
    keywords    TEXT,
    job_type    VARCHAR(30),
    location    VARCHAR(100),
    category    VARCHAR(50),
    frequency   VARCHAR(20) DEFAULT 'daily'
                CHECK (frequency IN ('instant', 'daily', 'weekly')),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

---

## v1.3 — Alumni Network

**Milestone theme:** Extending Silog beyond the 6-month programme into an ongoing professional community for SIWES graduates.

**Strategic rationale:** Students who complete SIWES share a unique experience. An alumni network within Silog creates a contextual professional community — unlike LinkedIn, every member here has gone through the programme, making peer mentorship and industry advice immediately relevant.

---

### Feature Specification

#### ALM-01: Enhanced Professional Profile

**Acceptance Criteria:**

- Extended profile sections: Headline, Summary / Bio, Current Position (company + title), Location
- Experience timeline: add post-SIWES roles with company, title, start/end date, description
- Education section: degree, institution, graduation year
- Skills section: pulled from skills tracker + manually added
- Portfolio links: GitHub, personal website, Behance, LinkedIn (external links)
- SIWES snapshot: auto-populated from their Silog logbook (company name, duration, top skills)
- Profile completeness meter (0–100%) with suggestions to reach 100%
- Profile view count shown to profile owner

---

#### ALM-02: Alumni Directory & Discovery

**Acceptance Criteria:**

- Searchable alumni directory (requires login)
- Search by: name, company, industry, skill, institution, graduation year
- Filter by: current location, employment status, industry sector
- Results show: avatar, name, headline, current company, top 3 skills
- "Connect" button on each profile card
- Directory respects privacy settings (users can opt out of directory listing)

---

#### ALM-03: Connection System

**Acceptance Criteria:**

- Send connection request with optional personal note (max 300 chars)
- Recipient receives in-app + email notification
- Recipient can: Accept, Ignore (soft decline), or Block
- Connections are bidirectional — both parties see each other in their network
- "Mutual connections" shown on profile pages
- Connection limit: 500 first-degree connections (extendable in v2)
- Remove connection option available to either party at any time

---

#### ALM-04: Direct Messaging (Connected Users Only)

**Acceptance Criteria:**

- Message inbox accessible from sidebar navigation
- Can only message first-degree connections
- Conversation thread view (WhatsApp-style)
- Messages support: plain text, file attachments (PDF, images, max 10 MB)
- Read receipts (double checkmark)
- Typing indicator
- Message notifications in-app and email (digest, not per-message)
- Report conversation / block user options
- Message retention: 2 years (configurable)

**Implementation Note:** MVP-quality messaging can use standard HTTP polling (check every 30 seconds). Real-time WebSocket upgrade is a v2.0 architectural improvement.

---

#### ALM-05: Privacy Controls

**Acceptance Criteria:**

- Per-section visibility: Public (any Silog user), Network Only (connections), Private (only me)
- Sections individually controllable: profile, experience, contact info, skills, SIWES record
- "Ghost mode": visit profiles without recording view history (optional setting)
- Account deactivation (profile hidden, connections preserved) separate from full account deletion
- Full data export: all user data as JSON (GDPR-aligned)

---


## v1.5 — Gamification & Engagement

**Milestone theme:** Sustaining student motivation throughout the 6-month programme through lightweight positive reinforcement mechanics.

**Strategic rationale:** The biggest challenge with logbook systems is consistency. Students start strong and tail off after week 4. Evidence-based gamification (achievement badges, streaks) has been shown to increase daily active usage without compromising the integrity of logged data.

---

### Feature Specification

#### GAM-01: Achievement Badges

Badges are awarded automatically when conditions are met and displayed on the student profile.

| Badge | Condition |
|---|---|
|  First Entry | Create your first logbook entry |
|  Week One Survivor | Log at least 3 entries in your first week |
|  On Fire | Maintain a 7-day logging streak |
|  Century | Reach 100 total logbook entries |
|  Skill Collector | Tag 25 unique skills across entries |
|  Report Ready | Generate your first professional report |
|  Feedback Seeker | Receive comments from a supervisor on 10 entries |
|  Programme Complete | Reach the end of the 6-month SIWES period with entries filed |
|  Well-Rounded | Log entries in all 5 skill categories |
|  Consistent | Log entries every week for 12 consecutive weeks |

#### GAM-02: Daily Logging Streaks

- Streak counter displayed on dashboard: "🔥 14-day streak"
- Streak increments if at least one entry is published on a given day
- Streak resets to 0 if a full calendar day passes without an entry
- "Streak Freeze": student earns 1 freeze per 14 consecutive days; can spend it to preserve a streak on a missed day (maximum 2 held at once)
- Streak milestone celebrations at 7, 14, 30, 60 days (in-app modal)

#### GAM-03: Progress Leaderboard (Optional & Privacy-Respecting)

- Opt-in only — students must explicitly enable in settings
- Leaderboard scoped to: students at the same institution, or students supervised by the same supervisor
- Rankings by: total entries logged, total hours logged, unique skills tagged, current streak
- No personally identifiable information shown without explicit opt-in
- Supervisor can enable a leaderboard for their student group to encourage healthy competition

#### GAM-04: Completion Percentage

- Dashboard widget: "SIWES Progress: 67% complete"
- Calculated from: `(days elapsed / total SIWES days) × 100`
- Secondary metric: entry coverage — "You've logged entries for 74% of your working days"
- Colour-coded: green (on track), amber (slightly behind), red (significantly behind)

---

## v2.0 — Mobile Application

**Milestone theme:** A first-class native mobile experience for students who primarily access Silog on their phones.

**Technology decision:** React Native (Expo) — shares business logic and component patterns with the existing React web codebase.

### Feature Scope (Mobile v2.0)

- Full authentication flow (login, register, token refresh)
- Logbook entry creation (optimised for mobile input with voice-to-text integration)
- Quick-add entry widget (shortcut from home screen)
- Offline mode: compose entries locally; sync when connection restores
- Push notifications (replacing in-app polling)
- View logbook, skills tracker, analytics charts
- Supervisor: view students, add comments
- Download generated reports to device Files app

### Features Deferred to Mobile v2.1+

- Report generation (complex UI — remains web-only initially)
- Job Board browsing
- Alumni Network messaging

---

## v2.0 — Institution Admin Portal

**Milestone theme:** Giving universities and polytechnics programme-wide oversight of SIWES deployment, enabling data-driven programme quality improvement.

**Target user:** SIWES Coordinator / Head of Department (not accessible to students or regular supervisors)

### Feature Scope

#### INST-01: Programme Dashboard

- Total registered students, active students, programme completion rates
- Institution-wide skills trends: what are students across the cohort learning?
- Company performance: which placement companies are generating the best student outcomes (hours, skills, supervisor engagement)?
- Supervisor performance metrics: average response time to student entries, approval rates

#### INST-02: Student Oversight

- View all students (with filters: department, year, active/completed, at-risk)
- Drill into individual student profiles and logbooks (read-only)
- Manual intervention: reassign supervisors, reset report submission windows
- Export full cohort data (anonymised) for programme evaluation reports

#### INST-03: Programme Configuration

- Set SIWES programme start/end dates for each cohort
- Configure required entry minimums (e.g., "minimum 3 entries/week")
- Upload institution report template (used by all students)
- Set grading criteria (hours target, minimum skills logged, etc.)
- Customise institution branding on all generated reports and emails

#### INST-04: Bulk Operations

- Bulk-import students from CSV (name, email, department, matric number)
- Bulk-assign academic supervisors to student cohorts
- Bulk-send announcements to all enrolled students

---

## v3.0 — Platform Expansion

These are long-horizon features representing the evolution of Silog from a single-institution tool to a national SIWES management platform.

| Feature | Description |
|---|---|
| **Multi-Institution Support** | Tenanted architecture — each institution gets an isolated environment with shared infrastructure |
| **ITF Integration** | API integration with the Industrial Training Fund (ITF) for automatic programme registration, funding verification, and official SIWES certificate generation |
| **Company Ecosystem Portal** | A dedicated portal for industry partners to browse pre-screened students for internship placements, view aggregated skills data, and provide structured internship feedback |
| **Accreditation Module** | Auto-generate ITF-compliant reports for departmental accreditation reviews |
| **Analytics API (Institutional)** | Open analytics API for Nigerian institutions and research bodies to query anonymised, aggregated SIWES programme data |

---

## Database Extensions

All future database changes follow the same conventions as the MVP schema:

- UUIDs as primary keys
- `created_at` / `updated_at` timestamps on all mutable tables
- Soft deletes where permanent deletion would break audit trails
- Indexes on all foreign keys and frequently filtered columns
- No column in a production migration is removed without a two-release deprecation cycle

Each version milestone's database extension is documented in its respective section above and will be translated into Django migration files under `backend/apps/{app}/migrations/` when development begins.

---

## Additional API Endpoints

All future endpoints follow the same conventions established in the MVP:

- Prefix: `/api/v1/` (no version bump for minor releases unless breaking changes occur)
- Authentication: Bearer JWT on all non-public endpoints
- Response format: `{ "data": {...}, "meta": {...} }` for list responses; `{ "data": {...} }` for single objects
- Error format: `{ "error": { "code": "...", "message": "...", "details": {...} } }`
- Pagination: cursor-based for lists that can grow large (notifications, messages, applications)

Full OpenAPI specs for each feature will be authored in the corresponding milestone's feature branch and merged into the running Swagger documentation at `/api/v1/docs/`.

---

## Technical Debt & Architecture Evolution

The following architectural improvements are acknowledged and planned alongside feature development:

| Item | Current MVP State | Target State | Milestone |
|---|---|---|---|
| Notification delivery | Polling (30-second interval) | WebSocket (Django Channels) | v1.3 (messaging requires it) |
| Media storage | Cloudinary (third-party) | Self-hosted S3-compatible (MinIO) or keep Cloudinary | Evaluate at v1.2 |
| Background tasks | Celery + Redis | Evaluate Django-Q2 or keep Celery | v1.4 review |
| Test coverage | ~60% target (MVP) | >80% (post-v1.2) | Ongoing |
| API rate limiting | Basic DRF throttling | Redis-backed sliding window rate limiter | v1.2 |
| Search | PostgreSQL `ILIKE` full-text search | Elasticsearch / Meilisearch (when data volume justifies) | v2.0 |
| Caching | None (MVP) | Per-view Redis caching for analytics endpoints | v1.1 |
| CI/CD | Manual deployment | GitHub Actions pipeline (test → build → deploy) | v1.1 |

---

## Contributing to Future Features

If you want to work on a feature from this roadmap:

1. **Check for an open issue** — search for the feature code (e.g., `REC-01`, `JOB-03`) in the issue tracker
2. **Open a discussion** if no issue exists — describe your proposed implementation approach before writing code
3. **Reference this document** — link to the relevant section in your PR description so reviewers can verify against the spec
4. **Update this document** — when a feature ships, add the release version and PR link under the relevant heading

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the full development workflow.

---

<p align="center">
  Silog Future Features Roadmap · Last updated: 2025 · <a href="README.md">← Back to README</a>
</p>