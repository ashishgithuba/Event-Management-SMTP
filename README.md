# EventFlow — Event Management & Registration Platform

A full-stack **JavaScript** web application where organizations sign up, create events, build custom no-code landing pages, design dynamic registration forms, manage free ticket categories & seat capacities, publish public event links, collect registrations with QR passes, and track participants from a dashboard.

---

## Tech Stack & Why

| Layer | Technology | Reason for Choice |
| :--- | :--- | :--- |
| **Backend Runtime & API** | **Node.js + Express 5 (JavaScript ESM)** | Lightweight, explicit REST API routing, middleware-driven server-side access control (`requireOrgAuth`, `requireAdminAuth`), and clean separation from the frontend. |
| **Frontend** | **React 19 + Vite + Tailwind CSS (JavaScript JSX)** | Fast SPA navigation, reusable builder components, instant live WYSIWYG landing page preview, and responsive mobile-first styling. |
| **Database & ORM** | **PostgreSQL (`event_management`) + Prisma ORM** | Relational SQL schema with foreign keys, native PostgreSQL `JSONB` columns for dynamic landing page configs & form schemas, and ACID `$transaction` support to prevent race-condition overbooking of seats. |
| **Auth & Security** | **bcryptjs + JWT (`httpOnly` cookies) + Helmet + Zod** | Salted password hashing, stateless HTTP-only cookie sessions immune to XSS token theft, strict client+server Zod validation, and strict server-side tenant isolation. |
| **Email & Tickets** | **Nodemailer + `qrcode`** | Sends HTML confirmation emails with embedded QR codes via SMTP (Gmail/Mailtrap/Resend), with an automatic sandbox `EmailLog` fallback when SMTP credentials are omitted. |
| **File Storage** | **Multer (Local `/uploads` storage)** | Safe MIME-type & 5 MB size-validated uploads for organization logos, event banners, gallery photos, and participant file-upload fields. |
| **Testing** | **Vitest + Supertest** | End-to-end API integration tests verifying auth, cross-org isolation, form validation, seat capacity limits, CSV export, and admin moderation. |

---

## Local Setup Steps

### Prerequisites
- **Node.js** v18+ (tested on v22.14.0)
- **PostgreSQL** (with database `event_management` created)

### 1. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Environment Variables
Copy `.env.example` to `server/.env` and set your PostgreSQL credentials for the `event_management` database:
```bash
cp .env.example server/.env
```
Key variables in `server/.env`:
- `PORT=5000`
- `CLIENT_URL=http://localhost:5173`
- `DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/event_management?schema=public"`
- `JWT_SECRET="..."` (change in production)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` (platform admin credentials)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` *(optional — leave blank to log email confirmations in sandbox mode without crashing)*

### 3. Push Schema to PostgreSQL & Seed Sample Data
```bash
npm run db:push
npm run db:seed
```

### 4. Run Development Servers (API + React Client)
```bash
npm run dev
```
- **Frontend (React + Vite):** http://localhost:5173
- **Backend API (Node.js + Express):** http://localhost:5000

### 5. Run Tests & Production Build
```bash
npm test
npm run build
```

---

## Test Credentials

### Demo Organization Accounts (Seeded)
- **Primary Org:** `events@techspark.org` / `DemoOrg123!`
- **Secondary Org (for testing isolation):** `club@campuscode.edu` / `DemoOrg123!`
- **Sample Public Event URL:** `http://localhost:5173/event/techfest-2027`

### Platform Admin Account (Bonus Module 10)
- **Admin Login URL:** `http://localhost:5173/admin/login`
- **Email:** `admin@eventflow.local`
- **Password:** `AdminPassword123!`

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    Organization ||--o{ Event : "owns"
    Event ||--o{ TicketCategory : "defines"
    Event ||--o{ Registration : "collects"
    TicketCategory ||--o{ Registration : "assigned to"

    Organization {
        string id PK
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
        datetime createdAt
    }

    Admin {
        string id PK
        string email UK
        string name
        string passwordHash
    }

    Event {
        string id PK
        string organizationId FK
        string title
        string slug UK
        string description
        string category
        datetime eventDate
        string startTime
        string endTime
        string mode
        string venue
        string meetingLink
        string bannerUrl
        string logoUrl
        json galleryUrls
        string promoVideoUrl
        int maxCapacity
        datetime regStartDate
        datetime regEndDate
        string status
        json landingConfig
        json formSchema
    }

    TicketCategory {
        string id PK
        string eventId FK
        string name
        string description
        int capacity
        int sortOrder
    }

    Registration {
        string id PK
        string registrationCode UK
        string eventId FK
        string ticketCategoryId FK
        string participantName
        string participantEmail
        string participantPhone
        json formData
        string qrDataUrl
        string emailStatus
        datetime createdAt
    }
```

---

## Features Checklist

### Core Modules (1–9 & 11)
- [x] **Module 1 — Organization Registration & Auth:** Sign-up with logo upload & description, bcrypt password hashing, HTTP-only JWT login/logout, strict server-side tenant isolation on every `/api/events/*` route.
- [x] **Module 2 — Organization Dashboard:** KPIs (total events, active events, total registrations), upcoming vs past events tabs, seat fill progress bars, recent registrations feed, and quick Create Event action.
- [x] **Module 3 — Event Creation:** 3-step creation flow covering basic details, online/offline/hybrid venue & meeting links, contact details, banner & logo uploads.
- [x] **Module 4 — Landing Page Builder:** No-code visual studio with headings, highlights, custom banners/images, colors, fonts, all 7 section types (`About`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`), up/down reordering, and side-by-side + full-page live preview.
- [x] **Module 5 — Dynamic Registration Form Builder:** Quick-add presets (`Full Name`, `Email`, `Phone`, `College/University`, `Course/Branch`, `Year of Study`, `Company`, `Designation`, `Age`, `Gender`, `Address`), custom fields, 9 standard field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), mandatory toggle, custom options, and client + server validation.
- [x] **Module 6 — Ticket Categories & Capacity:** Free multi-category passes (`Student Pass`, `General Pass`, `VIP`), per-category limits, overall event `maxCapacity`, registration start/end window, live remaining seat display, and atomic transaction check preventing overbooking.
- [x] **Module 7 — Publishing & Public Link:** Readable URLs (`/event/:slug`), public registration without login, publish / unpublish (draft) / close / cancel controls.
- [x] **Module 8 — Participant Registration:** Saves all dynamic answers, generates unique `REG-...` ID, stores ticket category, renders confirmation page, and sends confirmation email (SMTP or sandbox log).
- [x] **Module 9 — Event Management Dashboard:** Per-event stats, category breakdown, participant search (name/email/phone/ID), filters (ticket category & date range), participant details modal, CSV export including all dynamic columns, and event edit/close/cancel/delete actions.
- [x] **Module 11 — UI/UX:** Responsive mobile/tablet/desktop layout, toast notifications, loading states, empty states, and client/server validation feedback.

### Bonus Features Implemented
- [x] **Module 10 — Platform Admin Panel:** Separate admin login (`/admin/login`), platform-wide stats, activate/deactivate organizations, and take down/restore events.
- [x] **Downloadable QR Code Ticket:** PNG pass download & print support on the confirmation page.
- [x] **Drag-and-Drop Section Reordering:** HTML5 drag-and-drop alongside up/down buttons in the Landing Page Builder.
- [x] **3 Landing Page Templates:** `Modern Hero`, `Tech Summit`, and `Editorial`.
- [x] **Multiple Event Images & Promotional Video:** Gallery image uploader and YouTube/video embed support.
- [x] **File Upload Field & Min/Max Validation Rules:** Dynamic form supports `file` upload fields plus `minLength`/`maxLength` and `min`/`max` rules.
- [x] **Registrations-Over-Time Chart:** Visual bar chart in the Event Management Dashboard.
- [x] **Automated API Integration Tests:** 6 end-to-end Vitest + Supertest specs.

---

## Assumptions & Known Limitations
1. **Free Registrations:** Per assignment scope, no payment gateway is integrated; all ticket categories are free (`FREE`).
2. **Email Delivery Fallback:** If `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are not set in `server/.env`, confirmation emails are persisted in the `EmailLog` table (`SANDBOX_LOGGED`) so registration flows work reliably offline without SMTP credentials.
3. **File Storage:** Uploaded images and participant files are stored locally under `server/uploads/`. In an ephemeral cloud container (e.g. Render free tier), switching `upload.js` to Cloudinary or S3 is recommended for persistence across restarts.
4. **Seat Concurrency:** Seat capacity checks run inside a Prisma `$transaction` to guarantee consistency against concurrent registration requests.
