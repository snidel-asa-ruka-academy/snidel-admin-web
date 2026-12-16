# SNIDEL × ASA & RUKA — Only-Staff Admin Portal (`snidel-admin-web`)

Dedicated internal **Only-Staff & Admin Backoffice** built with **Next.js App Router, TypeScript strict, Tailwind CSS v4, TanStack Query, and Zustand**, following the SNIDEL Light Editorial design system (`Cambria` + `Noto Serif` fallback, warm Ivory/Cream/Charcoal palette).

---

## Ecosystem Links

| Component | URL |
| --- | --- |
| **Live Admin Portal** | https://snidel-admin-web.vercel.app/login |
| **Editorial Landing Page** | https://snidel-asa-ruka.vercel.app |
| **Core Backend & Store App Repo** | https://github.com/snidel-asa-ruka-academy/SNIDEL-STORE-X-RUKASA-Academy-Product |
| **Backend API (Production)** | https://store-api-production-4dc20049.up.railway.app/actuator/health |

---

## Role-Based Access & Security

- **Only-Staff Login (`/login`):** Authenticates directly against the backend MySQL `users` table (`POST /api/v1/staff/auth/login`, BCrypt + HS256 JWT). Public sign-up and customer Google login are disabled.
- **Strict Guards (`AuthGuard` & `AdminShell`):**
  - `CUSTOMER` accounts are immediately signed out and blocked (`403`).
  - `LOCKED` accounts are blocked (`423 ACCOUNT_LOCKED`).
  - **`STAFF`:** Access to Overview (`/`), Orders & Shipments/COD/Refunds (`/orders`, `/orders/[code]`), Products/Variants/Images (`/products`), and Categories (`/categories`).
  - **`ADMIN`:** Full `STAFF` permissions plus Staff Account Management & Provisioning (`/users`, `POST /api/v1/admin/users`, `PATCH /api/v1/admin/users/{userId}`).

---

## Local Development

```powershell
cp .env.example .env.local
pnpm install
pnpm dev          # http://localhost:3001
```

Type-check & production build:

```powershell
pnpm exec tsc --noEmit
pnpm build
```

---

## Style & Agent Guidelines

- Design tokens, **Cambria** typography, and component rules: [style.md](./style.md)
- CLI / Agent development rules: [AGENTS.md](./AGENTS.md)
