# 🏠 Home Maintenance Helpdesk — Full-Stack AI & Real-Time Service Platform

A production-grade, multi-platform home maintenance and facility management platform connecting **Residents**, **Field Technicians**, and **Operations Managers**. Built with **FastAPI**, **React (TypeScript)**, **React Native (Expo)**, **PostgreSQL**, **WebSockets**, and **Google Gemini AI**.

---

## ✨ Key Features

### 👤 Role-Based Multi-Client Experience

- **Resident Mobile App (React Native / Expo):**
  - Browse dynamic service categories (`fixed`, `hourly`, `per_room`, `per_sqft`) and select add-ons.
  - Book services with address management, preferred date/time slots, and instant cost calculation.
  - Track real-time technician assignment and live status updates (`open` → `assigned` → `in_progress` → `resolved` → `closed`).
  - **Flexible UPI & QR Billing:** Pay partial or full balances via UPI deep links (`upi://pay`), scan on-site technician QR codes, and submit UTR transaction references.
  - **7-Day Post-Service Warranty:** Reopen closed tickets within 7 days if an issue recurs.
  - **24/7 Gemini AI Support Assistant:** Context-aware chatbot that checks live ticket status, pending bills, and troubleshoots issues with one-tap service booking.
  - **In-App Live Chat & Recorded Voice Calls:** Real-time messaging and safety-recorded voice calls with assigned technicians and coordinators.
- **Technician Mobile App (React Native / Expo):**
  - Receive instant WebSocket + Expo Push job offers with proximity details.
  - Accept or decline assignments (declines automatically trigger AI reassignment to the next best technician).
  - **On-Site Billing & QR Generator:** Add itemized extra parts/labor, deduct advance payments, and display a dynamic UPI QR code on-site for instant settlement.
  - Communicate with residents via live request chat and recorded voice calls.
- **Operations Manager Web Dashboard (React + Vite + Tailwind CSS):**
  - Real-time KPI overview, request distribution analytics, and live WebSocket alerts.
  - Technician roster management, service catalog & pricing configuration, and manual dispatch override.
  - **Full Financial & Communication Audit:** Inspect itemized invoices, UTR settlement references, live request chat transcripts, and play back recorded call audio directly in the browser.

### 🤖 AI & Real-Time Architecture

- **Two-Stage AI Technician Dispatch (`gemini-2.5-flash`):** Combines SQL proximity/workload filtering (matching postal code, locality, and active job count) with Gemini structured JSON output (`response_schema`) to infer ticket urgency and rank candidates—backed by a deterministic mathematical fallback engine so dispatch never fails if the AI API is offline.
- **Bi-Directional WebSockets + Push Notifications:** Custom `LiveConnectionManager` syncs React Query caches across Web and Mobile in real time without polling overhead, paired with Expo Push notifications for background alerts.

---

## 🏗️ Monorepo Structure

```text
home-maintenance-helpdesk/
├── backend/                  # FastAPI + SQLAlchemy 2.0 + Alembic + PostgreSQL
│   ├── alembic/              # Database schema migrations
│   ├── app/
│   │   ├── core/             # Config (Pydantic BaseSettings), DB session, Argon2 & JWT security
│   │   ├── models/           # SQLAlchemy ORM models (Users, Requests, Bills, Messages, CallLogs, AI Chat)
│   │   ├── routers/          # Modular REST & WebSocket endpoints
│   │   ├── schemas/          # Strict Pydantic v2 request/response contracts
│   │   └── services/         # Gemini AI matcher, AI chatbot, WebSocket/Push notifier
│   ├── tests/                # Pytest integration suite (auth, RBAC, billing, warranty flow)
│   ├── seed_all.py           # Idempotent database seeder
│   └── Dockerfile
├── web/                      # React 19 + TypeScript + Vite + Tailwind Manager Dashboard
│   └── src/
│       ├── api/              # Axios client with automatic 401 token-expiry logout
│       ├── components/       # Badges, live chat panel, audio call playback, charts
│       ├── features/         # Overview, Requests, Catalog, Technicians, Users
│       └── lib/              # Auth context, live WebSocket hook, currency/address formatters
└── mobile/                   # React Native + Expo Router (Resident & Technician Apps)
    └── src/
        ├── app/              # File-based routing: (auth), (resident), (technician)
        ├── components/       # UPI QR billing modal, Live Chat modal, In-App Call recorder, AI Chatbot
        └── services/         # Typed API layer, SecureStore/AsyncStorage token persistence, WebSocket sync
```

## 📸 Screenshots

- **🚧 Coming soon.**
