# StudentFlow — Student Task & Assignment Manager

**StudentFlow** is a modern, full-stack Student Task & Assignment Manager web application built with **HTML5, CSS3, Vanilla JavaScript (ES Modules), and Supabase (PostgreSQL + Auth + Row Level Security)**.

It enables students to organize subjects, manage assignments and deadlines, track daily tasks, view interactive calendars, and analyze academic productivity using real PostgreSQL database records.

---

## Features

- **Authentication & Security**: Student registration with email verification, login/logout, persistent session management, password updates, and strict per-student Row Level Security (RLS).
- **Dashboard**: Real-time summary cards (total, pending, completed, overdue assignments, daily tasks, completion percentage), upcoming deadlines, and interactive Chart.js progress visualizations.
- **Assignment Management**: Full CRUD operations, subject linking, deadlines, priorities (`Low`, `Medium`, `High`), statuses (`Pending`, `In Progress`, `Completed`), search, multi-filter toolbar, and detail modal.
- **Daily Task Management**: Create, edit, delete, one-click completion toggle, priority & status filters, and search.
- **Subject Management**: Add, edit, delete subjects with custom color tags, course codes, credits, and subject-wise assignment views.
- **Calendar & Deadlines**: Monthly calendar grid displaying assignments and tasks by date, overdue highlights, and daily schedule inspection.
- **Analytics**: Database-driven completion statistics, subject-wise progress bars, weekly & monthly productivity charts, and priority distribution.
- **Profile & Settings**: Manage student profile details, deadline reminder preferences, and account security.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript (ES2022 Modules) |
| Charts | Chart.js v4 |
| Backend & Auth | Supabase Auth + `@supabase/supabase-js` v2 |
| Database | Supabase PostgreSQL |
| Security | PostgreSQL Row Level Security (RLS) |
| Hosting | Vercel (Static Deployment) |

---

## Project Structure

```text
studentflow/
├── assets/
│   └── logo.svg
├── css/
│   ├── variables.css
│   ├── layout.css
│   ├── components.css
│   └── pages.css
├── database/
│   ├── 01_schema.sql
│   ├── 02_rls_policies.sql
│   └── 03_verify.sql
├── js/
│   ├── config.js
│   ├── supabaseClient.js
│   ├── validators.js
│   ├── auth.js
│   ├── db.js
│   ├── ui.js
│   ├── charts.js
│   └── pages/
│       ├── login.js
│       ├── register.js
│       ├── dashboard.js
│       ├── assignments.js
│       ├── tasks.js
│       ├── subjects.js
│       ├── calendar.js
│       ├── analytics.js
│       ├── profile.js
│       └── settings.js
├── pages/
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── assignments.html
│   ├── tasks.html
│   ├── subjects.html
│   ├── calendar.html
│   ├── analytics.html
│   ├── profile.html
│   └── settings.html
├── tests/
│   └── unit.test.mjs
├── index.html
├── vercel.json
├── .gitignore
└── README.md
```

---

## Supabase Configuration & Database Setup

### 1. Create a Supabase Project
1. Sign in to [Supabase](https://supabase.com/dashboard) and create a new project.
2. Open **Project Settings -> API** and copy:
   - **Project URL**
   - **Publishable key** (or legacy `anon` public key)

### 2. Run Database Setup SQL Scripts
Open the **SQL Editor** in your Supabase Dashboard and execute the scripts in order:
1. Run `database/01_schema.sql` — creates `profiles`, `subjects`, `assignments`, `tasks`, constraints, indexes, `updated_at` triggers, and the automatic `handle_new_user()` profile trigger on `auth.users`.
2. Run `database/02_rls_policies.sql` — enables RLS on all 4 tables and creates strict `TO authenticated` policies using `(select auth.uid())` so every student can only read and modify their own records.
3. Run `database/03_verify.sql` — confirms all tables, RLS flags, policies, and indexes are active.

### 3. Configure Frontend Keys
Update `js/config.js` with your public Supabase URL and Publishable Key:

```js
export const SUPABASE_CONFIG = {
  url: 'https://YOUR_PROJECT_REF.supabase.co',
  publishableKey: 'YOUR_SUPABASE_PUBLISHABLE_KEY',
};
```

> **Security Warning:** Never place your `service_role` or `secret` key in `js/config.js` or any frontend file.

### 4. Configure Auth Redirect URLs
In **Supabase Dashboard -> Authentication -> URL Configuration**:
- Add your local URL (e.g., `http://localhost:3000/pages/login.html`) and your Vercel production URL (e.g., `https://your-app.vercel.app/pages/login.html`) to **Redirect URLs**.

---

## Local Installation & Running

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/studentflow.git
   cd studentflow
   ```
2. Serve the project with any static HTTP server (required for ES Modules):
   ```bash
   npx serve . -l 3000
   ```
   Or using Python:
   ```bash
   python -m http.server 3000
   ```
3. Open `http://localhost:3000` in your browser.

---

## Running Tests

Run the unit & structural verification test suite using Node.js:

```bash
node --test tests/unit.test.mjs
```

---

## Screenshots

> Add screenshots of your running application here after deployment:
> - **Login & Registration**
> - **Dashboard Overview**
> - **Assignments & Tasks**
> - **Calendar & Analytics**

---

## GitHub & Vercel Deployment

1. Push your repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: StudentFlow application"
   git branch -M main
   git remote add origin https://github.com/your-username/studentflow.git
   git push -u origin main
   ```
2. Go to [Vercel](https://vercel.com/), click **Add New -> Project**, and import your GitHub repository.
3. Leave the build command empty (static HTML/CSS/JS) and output directory as `.` (root). `vercel.json` is already configured with security headers.
4. Click **Deploy** and add your Vercel domain to Supabase **Authentication -> URL Configuration -> Redirect URLs**.
