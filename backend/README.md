# TECH565 SPHERE SKILLS — Backend (Modular 23-App DRF Architecture)

## Architecture & Tech Stack
- **Django + DRF + SimpleJWT** (with Refresh Token Rotation & Blacklisting)
- **PostgreSQL** (`config/settings/base.py` parses `DATABASE_URL` or `POSTGRES_*` env vars; `config/settings/prod.py` enforces PostgreSQL + HTTPS)
- **Redis & Celery** (`config/celery.py` for async transactional emails, AI question generation, auto-submission expiry sweeps, and PDF certificate dispatch)
- **OpenAI API & Sandbox Execution** (`ai_engine/` for structured JSON question generation & grading hints; `grading/` with external `CODE_SANDBOX_URL` execution)
- **ReportLab + QRCode + Pillow** (`certificates/pdf_generator.py` generating Landscape A4 branded certificates with scannable public verification QR codes)
- **drf-spectacular** (`/api/v1/schema/`, `/api/v1/docs/` Swagger UI, `/api/v1/redoc/`)
- **23 Modular Apps**: `accounts`, `students`, `instructors`, `courses`, `categories`, `curriculum`, `lessons`, `enrollments`, `learning_materials`, `assignments`, `question_bank`, `ai_engine`, `submissions`, `grading`, `examinations`, `certificates`, `payments`, `notifications`, `messaging`, `analytics`, `contact`, `audit_logs`, `core`.

## Complete API Surface (`/api/v1/`)
- **Auth**: `/auth/register/`, `/auth/login/` (`/auth/token/`), `/auth/logout/` (blacklists refresh), `/auth/token/refresh/`, `/auth/verify-email/`, `/auth/password/reset/`, `/auth/password/reset/confirm/`, `/auth/password/change/`, `/auth/me/`
- **Students & Instructors**: `/students/me/`, `/students/profile/`, `/students/progress/`, `/instructors/`, `/instructors/me/`, `/instructors/students/`, `/instructor/analytics/`
- **Courses, Categories, Curriculum & Lessons**:
  - `/courses/`, `/courses/categories/`, `/courses/{slug}/`, `/courses/{id}/curriculum/`, `/courses/{id}/enroll/`
  - `/curriculum/modules/`, `/curriculum/modules/{id}/`, `/curriculum/topics/`, `/curriculum/topics/{id}/`
  - `/lessons/`, `/lessons/{id}/`, `/lessons/{id}/complete/`, `/lessons/{id}/toggle/`, `/learning-materials/`
  - `/enrollments/`, `/enrollments/{id}/`, `/enrollments/{id}/progress/`, `/enrollments/{id}/approve/`, `/enrollments/{id}/reject/`
- **Assignments & Question Bank**:
  - `/questions/`, `/questions/{id}/`, `/questions/approve/`
  - `/assignments/`, `/assignments/{id}/`, `/assignments/{id}/attach-questions/`, `/assignments/{id}/publish/`, `/admin/assignments/`
- **AI Engine**:
  - `/ai/generate-questions/`, `/ai/generation-jobs/`, `/ai/generation-jobs/{id}/`, `/ai/questions/{id}/regenerate/`, `/ai/grade-theory/`
- **Timed Assignment Engine & Submissions**:
  - `/assignments/{id}/start/`, `/assignments/{id}/attempts/`, `/assignments/attempts/{id}/save-answer/`, `/assignments/attempts/{id}/submit/`, `/submissions/`
- **Automatic Grading, Code Sandbox & Review System**:
  - `/assignments/attempts/{id}/result/`, `/assignments/attempts/{id}/review/`
  - `/submissions/{id}/grade/`, `/grading/grades/{id}/override/`, `/grading/grades/{id}/release/`
- **Final Examinations & Topic Performance Reports**:
  - `/examinations/`, `/examinations/{id}/`, `/examinations/{id}/start/`
  - `/examinations/attempts/{id}/save-answer/`, `/examinations/attempts/{id}/submit/`
  - `/examinations/attempts/{id}/result/`, `/examinations/attempts/{id}/review/`, `/admin/examinations/`
- **Certificates & Verification**:
  - `/certificates/`, `/certificates/eligibility/?course={id}`, `/certificates/{id}/preview/`, `/certificates/{id}/download/`, `/certificates/verify/{certificate_id}/`
  - `/admin/certificates/`, `/admin/certificates/{id}/revoke/`
- **Certificate Payments (Moniepoint 8103273004 — TECH565SPHERESKILLS)**:
  - `/payments/`, `/payments/settings/`, `/payments/certificate/`, `/payments/{id}/upload-receipt/`, `/payments/{id}/status/`
  - `/admin/payments/`, `/admin/payments/settings/`, `/admin/payments/{id}/approve/`, `/admin/payments/{id}/reject/`
- **Notifications, Messaging, Contact & Analytics**:
  - `/notifications/`, `/notifications/{id}/read/`, `/notifications/read-all/`, `/admin/notifications/broadcast/`
  - `/messages/`, `/messages/conversations/`, `/messages/conversations/{id}/`
  - `/contact/`, `/admin/contact/`, `/admin/contact/{id}/`
  - `/admin/analytics/`, `/admin/dashboard/`, `/instructor/analytics/`
- **Admin Users, Catalog & Audit Logs**: `/admin/users/`, `/admin/users/{id}/`, `/admin/users/{id}/activate/`, `/admin/users/{id}/deactivate/`, `/admin/students/`, `/admin/instructors/`, `/admin/categories/`, `/admin/courses/`, `/audit-logs/`
- **Docs**: `/schema/`, `/docs/`, `/redoc/`

## Local Development Setup
```powershell
python backend/manage.py migrate
python backend/manage.py seed_accounts
python backend/manage.py seed_catalog
python backend/manage.py runserver 8000
```

## Automated Tests & OpenAPI Schema Validation
```powershell
cd backend
python manage.py check
python manage.py spectacular --validate --fail-on-warn --file schema.yml
python manage.py test -v 2
```
