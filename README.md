# Shah & Associates — Practice Management CRM

A full-featured CRM and practice management application built for Shah & Associates, a tax consultancy and accounting firm. The system covers client management, service catalogue, time tracking, fee billing, and task compliance — all in a single, responsive web interface.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Repository Structure](#repository-structure)
3. [Prerequisites](#prerequisites)
4. [Step 1 — Clone the Repository](#step-1--clone-the-repository)
5. [Step 2 — Set Up Supabase](#step-2--set-up-supabase)
6. [Step 3 — Deploy the Edge Function](#step-3--deploy-the-edge-function)
7. [Step 4 — Configure Environment Variables](#step-4--configure-environment-variables)
8. [Step 5 — Local Development](#step-5--local-development)
9. [Step 6 — Deploy to Vercel](#step-6--deploy-to-vercel)
10. [Step 7 — First Login & Admin Setup](#step-7--first-login--admin-setup)
11. [Optional — Load Sample Data](#optional--load-sample-data)
12. [Application Features](#application-features)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, Radix UI, shadcn/ui |
| State / Data | TanStack React Query |
| Charts | Recharts |
| Backend / Database | Supabase (PostgreSQL + Auth + Edge Functions) |
| Serverless Functions | Deno (Supabase Edge Functions) |
| Deployment | Vercel |

---

## Repository Structure

```
.
├── database.sql                        # Complete database schema — run once in Supabase
├── seed-data.sql                       # Optional sample data for testing
├── vercel.json                         # Vercel SPA rewrite rule
├── package.json                        # Node dependencies and scripts
├── vite.config.ts                      # Vite build configuration
├── tailwind.config.ts                  # Tailwind CSS configuration
├── tsconfig.json                       # TypeScript configuration
├── components.json                     # shadcn/ui component configuration
│
├── supabase/
│   └── functions/
│       └── invite-user/
│           └── index.ts                # Edge Function: sends team invite emails
│
└── src/
    ├── main.tsx                        # React entry point
    ├── App.tsx                         # Root component: routes, providers
    ├── supabase.ts                     # Supabase client initialisation
    ├── index.css                       # Global styles and Tailwind directives
    ├── vite-env.d.ts                   # Vite environment type declarations
    │
    ├── types/
    │   └── index.ts                    # Shared TypeScript interfaces
    │
    ├── lib/
    │   └── utils.ts                    # Utility helpers (cn() class merger)
    │
    ├── context/
    │   └── AuthContext.tsx             # Auth state: session, profile, role, loading
    │
    ├── hooks/                          # TanStack Query data hooks (one file per domain)
    │   ├── useClients.ts
    │   ├── useServices.ts
    │   ├── useTimeEntries.ts
    │   ├── useFees.ts
    │   ├── useTasks.ts
    │   ├── useTeam.ts
    │   └── useDashboard.ts
    │
    ├── components/
    │   ├── auth/
    │   │   └── SetPasswordOverlay.tsx  # Password-set screen for newly invited users
    │   ├── layout/
    │   │   ├── PageShell.tsx           # Main layout wrapper (sidebar + content area)
    │   │   ├── Sidebar.tsx             # Collapsible navigation sidebar
    │   │   └── Topbar.tsx              # Mobile top bar with hamburger menu
    │   └── ui/                         # Reusable UI primitives (button, dialog, input…)
    │
    └── pages/                          # One file per application route
        ├── auth/LoginPage.tsx
        ├── dashboard/DashboardPage.tsx
        ├── clients/ClientsPage.tsx
        ├── clients/ClientDetailPage.tsx
        ├── services/ServicesPage.tsx
        ├── time-tracking/TimeTrackingPage.tsx
        ├── fees/FeesPage.tsx
        ├── tasks/TasksPage.tsx
        └── team/TeamPage.tsx
```

### Key files explained

| File | Purpose |
|---|---|
| `database.sql` | The single SQL script that creates all tables, indexes, triggers, and Row Level Security policies. Run this once when setting up a new Supabase project. |
| `seed-data.sql` | Optional. Inserts 20 sample clients, 10 services, and ~220 fee/task/time records for demonstration or testing. |
| `supabase/functions/invite-user/index.ts` | Deno edge function that handles team member invitations. Must be deployed to Supabase separately (see Step 3). |
| `src/supabase.ts` | Initialises the Supabase JS client using the two environment variables. |
| `vercel.json` | Tells Vercel to route all requests to `index.html` — required for client-side routing to work correctly. |

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js 18+** — [nodejs.org](https://nodejs.org)
- **npm** (bundled with Node.js)
- **Supabase CLI** — for deploying the Edge Function
  ```bash
  npm install -g supabase
  ```
- A **Supabase account** — [supabase.com](https://supabase.com)
- A **Vercel account** — [vercel.com](https://vercel.com)
- A **GitHub account** with access to this repository

---

## Step 1 — Clone the Repository

```bash
git clone https://github.com/<your-org>/shah-associates-crm.git
cd shah-associates-crm
```

Install dependencies:

```bash
npm install
```

---

## Step 2 — Set Up Supabase

### 2.1 Create a new Supabase project

1. Log in to [supabase.com](https://supabase.com) and open your organisation dashboard.
2. Click **New project**.
3. Choose a name (e.g. `shah-associates`), set a strong database password, and select your preferred region.
4. Wait for the project to finish provisioning (about 1–2 minutes).

### 2.2 Run the database schema

1. In the Supabase dashboard, navigate to **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Open the file `database.sql` from the root of this repository and paste its entire contents into the editor.
4. Click **Run** (or press `Cmd/Ctrl + Enter`).

The script is idempotent (`CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP TRIGGER IF EXISTS`) — it is safe to run multiple times.

**What the script creates:**

| Object | Description |
|---|---|
| `profiles` | One row per team member, auto-created from Supabase Auth |
| `clients` | Core client records with account manager assignment |
| `services` | Catalogue of services (GST, ITR, TDS, Audit, etc.) |
| `client_services` | Which services are assigned to which clients |
| `time_entries` | Manual billable time logs |
| `fee_records` | Per-period fee billing records (monthly / yearly / one-time) |
| `task_records` | Per-period task completion records |
| Triggers | `handle_new_user` (auto-creates profile on signup), `handle_updated_at` (maintains `updated_at` timestamps) |
| RLS Policies | All authenticated users have full read/write access |

Verify the setup by running this query in the SQL Editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

You should see all seven tables listed.

### 2.3 Retrieve your API credentials

1. In the Supabase dashboard, go to **Project Settings** → **API**.
2. Note down the following two values — you will need them in Step 4:
   - **Project URL** — looks like `https://xxxxxxxxxxxxxxxxxxxx.supabase.co`
   - **anon / public key** — a long JWT string under "Project API keys"

### 2.4 Configure authentication settings

1. In the Supabase dashboard, go to **Authentication** → **URL Configuration**.
2. Set **Site URL** to your production Vercel domain (e.g. `https://shah-associates.vercel.app`). You can update this after deploying to Vercel.
3. Under **Redirect URLs**, add:
   - `https://your-vercel-domain.vercel.app/**`
   - `http://localhost:5173/**` (for local development)

---

## Step 3 — Deploy the Edge Function

The `invite-user` Edge Function allows admins to invite new team members by email. It requires the Supabase CLI.

### 3.1 Link your local project to Supabase

```bash
supabase login
supabase link --project-ref <your-project-ref>
```

Your project ref is the identifier in your Supabase project URL:
`https://supabase.com/dashboard/project/<project-ref>`

### 3.2 Deploy the function

```bash
supabase functions deploy invite-user
```

No manual secrets are required — Supabase automatically injects `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` into the function's runtime environment.

### 3.3 Verify the deployment

In the Supabase dashboard, go to **Edge Functions**. You should see `invite-user` listed with a green status indicator.

---

## Step 4 — Configure Environment Variables

### For local development

Create a file named `.env.local` in the project root (this file is already in `.gitignore` and will never be committed):

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
```

Replace the values with the credentials you copied in Step 2.3.

### For Vercel (production)

These are configured in the Vercel project settings — see Step 6.3.

---

## Step 5 — Local Development

Start the development server:

```bash
npm run dev
```

The app will be available at [http://localhost:5173](http://localhost:5173).

Other useful commands:

```bash
npm run build      # Production build → dist/
npm run preview    # Preview the production build locally
```

---

## Step 6 — Deploy to Vercel

### 6.1 Push the repository to GitHub

Ensure all files are committed and pushed to your GitHub repository.

### 6.2 Import the project into Vercel

1. Log in to [vercel.com](https://vercel.com).
2. Click **Add New** → **Project**.
3. Select the GitHub repository containing this project.
4. Vercel will auto-detect the Vite framework. Leave the default build settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

### 6.3 Set environment variables in Vercel

Before clicking Deploy, add the following environment variables under **Environment Variables**:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

### 6.4 Deploy

Click **Deploy**. Vercel will build and publish the application. Once complete, note your production URL (e.g. `https://shah-associates.vercel.app`).

### 6.5 Update Supabase redirect URLs

Return to **Supabase → Authentication → URL Configuration** and ensure your production Vercel URL is listed under both **Site URL** and **Redirect URLs** (see Step 2.4).

> The `vercel.json` at the root of this repository already contains the necessary SPA rewrite rule so that all routes resolve to `index.html`. No additional Vercel configuration is required.

---

## Step 7 — First Login & Admin Setup

### 7.1 Create the admin user

The first user (the firm admin) must be created manually through the Supabase dashboard — there is no public registration page.

1. In the Supabase dashboard, go to **Authentication** → **Users**.
2. Click **Invite user** (or **Add user** → **Create new user**).
3. Enter the admin's email address and a temporary password.
4. Click **Create user**.

### 7.2 Set the admin role

A profile row is automatically created for the new user with the default role `sub_admin`. You must promote this user to `admin` manually:

1. In the Supabase dashboard, go to **Table Editor** → **profiles**.
2. Find the row for the admin user.
3. Set the `role` column to `admin`.
4. Save the change.

### 7.3 Log in

Navigate to the deployed application URL and log in with the admin credentials. You will have full access to all features including the **Team** page for inviting additional users.

### 7.4 Invite additional team members

From within the application, go to **Team** in the sidebar. Use the **Invite Member** button to send an invitation email to each sub-admin user. Invited users will receive an email with a link to set their password and activate their account.

---

## Optional — Load Sample Data

The file `seed-data.sql` contains realistic sample data including 20 clients, 10 services, ~40 time entries, ~110 fee records, and ~70 task records. This is useful for exploring the application before entering live data.

> **Warning:** The seed data references two specific user UUIDs as account managers. Before running it, you must update those UUIDs to match the actual user IDs in your `profiles` table.

To find your user IDs:

```sql
select id, email, full_name from profiles;
```

Open `seed-data.sql`, locate the two placeholder UUIDs (labelled `p1` and `p2` in the comments), replace them with your actual profile UUIDs, then run the script in the Supabase SQL Editor.

---

## Application Features

| Module | Description |
|---|---|
| **Dashboard** | KPI cards, monthly trend charts, fee collection overview, top clients by hours, recent activity |
| **Clients** | Full CRUD, client codes, account manager assignment, active/inactive status, per-client detail view |
| **Services** | Service catalogue with three frequency types (monthly, yearly, one-time), default fees, client assignments |
| **Time Tracking** | Manual time entry logging with client/service filters, bar and area charts |
| **Fees Tracker** | Grid view by client-service vs. month/year; click any cell to record amount, payment status, and date |
| **Task Tracker** | Grid view identical in structure to Fees; tracks completion status, completed-by, and notes per period |
| **Team** | Member list, role display, invite new members (admin only), deactivate members (admin only) |

---

## User Roles

| Role | Capabilities |
|---|---|
| `admin` | Full access to all data and features; can invite and deactivate team members |
| `sub_admin` | Full access to all data and features; cannot manage team members |
