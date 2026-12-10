# Nimbus CRM — SaaS Admin Dashboard

A modern, responsive CRM & revenue dashboard built with **Next.js, TypeScript, Tailwind CSS and shadcn/ui**.
It ships with realistic sample data so every screen can be explored instantly — no sign-up required.

> **Live demo:** https://nonoking123456.github.io/nimbus-crm/ · click **“Continue as demo user”** on the sign-in page.

---

## Features

**Dashboard**
- KPI cards (revenue, orders, new customers, average order value) with period-over-period change
- Revenue trend chart with previous-period comparison, switchable between 30 days / 90 days / 12 months
- Sales-by-channel donut chart, top customers, recent orders and an activity timeline

**Customers**
- Search, status & plan filters, sortable columns and pagination
- Row selection with bulk delete and one-click **undo**
- Slide-over detail panel: contact info, health score, notes and invoice history
- Add / edit form with inline validation
- Export to CSV

**Orders**
- Status tabs with live counts, date-range filter, search and sorting
- Invoice drawer with line items and contextual actions (mark as paid, refund, retry, send reminder)
- Summary cards for collected / outstanding / refunded / failed amounts

**Settings**
- Profile, team management (invite, change role, remove), notification preferences, theme and billing

**Polish**
- Light & dark mode, fully responsive (mobile navigation drawer)
- Global search palette (**Ctrl / ⌘ + K**) across pages, customers and invoices
- Loading skeletons, empty states, toasts and confirmation dialogs
- Data persists in `localStorage`; “Reset demo data” from the user menu

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS v4, shadcn/ui (Base UI), lucide-react icons |
| Charts | Recharts |
| Data | Seeded mock data generated with Faker (`scripts/generate-data.mjs`) |

The data layer lives in `src/lib/store.tsx` behind a small API (`addCustomer`, `updateCustomer`, `setOrderStatus`, …),
so it can be swapped for a real REST/GraphQL backend (e.g. Spring Boot, Node, Supabase) without touching the UI.

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

Regenerate the sample data:

```bash
node scripts/generate-data.mjs
```

## Project structure

```
src/
  app/
    page.tsx                 # Sign-in
    (app)/layout.tsx         # Authenticated shell (sidebar + top bar)
    (app)/dashboard/         # Overview & analytics
    (app)/customers/         # Customer management
    (app)/orders/            # Orders & invoices
    (app)/settings/          # Profile, team, notifications, billing
  components/                # App shell, search palette, shared table pieces, forms
  components/ui/             # shadcn/ui primitives
  lib/                       # Store, metrics, formatting helpers, types
  data/                      # Generated JSON sample data
```

## Deploy

The app builds to a fully static site (`out/`). Every push to `main` is deployed to **GitHub Pages** by
`.github/workflows/deploy.yml`, which sets `PAGES_BASE_PATH` to the repository name. It also runs on Vercel, Netlify or
any static host.
