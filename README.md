# IncidentDesk

Full-stack incident response console generated from the Superdesign IncidentDesk Overview canvas. Next.js App Router UI plus a REST API and a MongoDB (Atlas) database via Prisma.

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
cp .env.example .env   # then set DATABASE_URL (MongoDB Atlas) and AUTH_SECRET
npx prisma generate
npx prisma db push     # creates collections and unique indexes in MongoDB
npx tsx prisma/seed.ts
npm run dev
```

### MongoDB Atlas notes

- Create a free cluster at https://cloud.mongodb.com, add a database user, and allow your IP under Network Access.
- Put the connection string in `.env` as `DATABASE_URL`, with the database name `/incidentdesk` before the `?`.
- URL-encode special characters in the password (for example `@` becomes `%40`).
- Prisma needs a replica set for writes, which Atlas provides. A plain local `mongod` will not work unless it is started as a replica set.

Open [http://localhost:3000](http://localhost:3000).

Demo login: `jane.d@incidentdesk.com` / `password123`

## API

All routes except `POST /api/auth/login` and `POST /api/auth/signup` require the session cookie.

- `POST /api/auth/signup` `{ name, email, password }` (public, password min 8 characters, signs the user in)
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
