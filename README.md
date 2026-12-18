# IncidentDesk (MERN Stack)

Full-stack incident response console built on the **MERN** stack (**MongoDB + Mongoose**, **Express**, **React + Vite + Tailwind CSS**, **Node.js**) in plain JavaScript.

## Architecture

- `server/` — Node.js + Express REST API and Mongoose models (`server/src/index.js`)
- `client/` — React + Vite + React Router + Tailwind CSS v4 frontend (`client/src/App.jsx`)

## Screens

- Overview dashboard (`/`)
- Incidents list with filters (`/incidents`)
- Incident details — acknowledge, resolve, close, assign owner, activity log (`/incidents/:id`)
- Report incident (`/incidents/new`)
- Resolution log with CSV export (`/history`)
- Team members and on-call schedule (`/team`)
- Team settings — notifications, Slack/Zoom integrations, escalation policies, alert channels (`/settings`)

## Setup

```bash
npm run install:all
cp .env.example .env   # then set DATABASE_URL (MongoDB) and AUTH_SECRET
npm run db:seed
npm run dev
```

- Frontend (Vite): [http://localhost:5173](http://localhost:5173)
- Backend API (Express): [http://localhost:5000](http://localhost:5000)

Demo login: `jane.d@incidentdesk.com` / `password123`

## Production Build

```bash
npm run build
npm start
```

When `client/dist` exists, Express serves the built React app and all `/api/*` endpoints from `PORT` (default `5000`).

## API

All routes except `POST /api/auth/login` and `POST /api/auth/signup` require the session cookie.

- `POST /api/auth/signup` `{ name, email, password }` (public, password min 8 characters, signs the user in)
- `POST /api/auth/login` `{ email, password }`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/incidents` query: `q`, `status`, `severity`, `ownerId`, `page`, `scope`
- `POST /api/incidents` `{ title, description, severity, service }`
- `GET /api/incidents/export` query: `status`
- `GET /api/incidents/:id`
- `PATCH /api/incidents/:id` `{ action: "acknowledge" | "resolve" | "close" }` or `{ status, ownerId }`
- `POST /api/incidents/:id/updates` `{ body }`
- `GET/POST /api/team`
- `GET/PUT /api/settings`
- `POST/PATCH/DELETE /api/settings/channels`
- `POST/PATCH/DELETE /api/settings/policies`
- `GET /api/stats`
