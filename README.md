# Gymnastics Club

A full-stack Gymnastics Club management web application built with React, Vite, Tailwind CSS, and an Express TypeScript API.

## Capabilities

- **Administrator Authentication**: Email/password sign-in backed by `bcryptjs` password verification, rolling login rate limiting, and revocable SHA-256 bearer sessions.
- **Dashboard & Analytics**: Club overview metrics, bar chart, recent activity timeline, interactive attendance-by-class donut chart, athlete level distribution, coach workload, and class capacity utilization.
- **Athletes & Coaches**: Searchable directories, detail views, add/edit forms with server-enforced validation, and 4-second Undo Toast deletions.
- **Classes & Enrollments**: Class management with capacity enforcement, coach assignment, and enrollment management preventing duplicates and over-capacity enrollments.
- **Attendance Tracking**: Record, edit, and review attendance with Today / This Week / This Month breakdowns and duplicate/future-date protection.

## Running locally

```bash
npm install
npm run dev
```

The app runs on `http://0.0.0.0:3000`. Seeded administrator credentials can be filled directly on the sign-in screen (`admin@gymnasticsclub.local` / `AdminPassword123!`).
