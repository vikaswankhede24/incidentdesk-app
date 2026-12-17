# IncidentDesk

Full-stack incident response console generated from the Superdesign IncidentDesk Overview canvas. Next.js App Router UI plus a REST API and SQLite database.

## Screens

- Overview dashboard
- Incidents list with filters
- Incident details (acknowledge, resolve, activity log)
- Report incident
- Resolution log
- Team members and on-call schedule
- Team settings (notifications, Slack, escalation, alert channels)

## Setup

```bash
cd incidentdesk-app
npm install
cp .env.example .env   # then set AUTH_SECRET to a long random value
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Demo login: `jane.d@incidentdesk.com` / `password123`

## API

All routes except `POST /api/auth/login` require the session cookie.

- `POST /api/auth/login` `{ email, password }`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/incidents` query: `q`, `status`, `severity`, `ownerId`, `page`, `scope`
- `POST /api/incidents` `{ title, description, severity, service }`
- `GET /api/incidents/:id`
- `PATCH /api/incidents/:id` `{ action: "acknowledge" | "resolve" | "close" }`
- `POST /api/incidents/:id/updates` `{ body }`
- `GET/POST /api/team`
- `GET/PUT /api/settings`
- `GET /api/stats`
