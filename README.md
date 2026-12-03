# PMC Parcel Desk

Parcel intake and tracking for the PMC logistics team. It replaces the paper register.

- **Logistics**: take a photo of the parcel, fill in a short form (item, quantity, from, for whom, project or mockup room, courier, tracking number, notes), then Submit. A "Thank you" popup shows the parcel's reference number (e.g. `PMC-261126-004`).
- **Admin**: a live dashboard (refreshes every 30 s) with:
  - counts for *Received today*, *In store now*, *Last 7 days* and *Active projects*
  - search, plus filters for date and project
  - a photo and details view, and **Delete** on every parcel
  - **Clear project**, which removes all of a project's parcels at once when the project is complete
  - a **Team** page to add staff, reset passwords and deactivate people who leave

## Tech

Next.js 15 (App Router, TypeScript) · Prisma ORM · Microsoft SQL Server · Tailwind CSS 4 · JWT sessions in HTTP-only cookies · bcrypt passwords · Zod validation.

## Getting started

Requires Node.js 20+.

```bash
npm install
cp .env.example .env          # set DATABASE_URL (SQL Server) and a long random AUTH_SECRET
npx prisma migrate deploy     # creates the tables
npm run db:seed               # creates the first admin + logistics accounts
npm run dev                   # http://localhost:3000
```

The first admin and logistics accounts are created from the `SEED_*` values you set in `.env`.
**Never commit real passwords.** After the first login, change them under Team → Reset password.

To use it from phones on the office Wi-Fi, run `npm run dev -- -H 0.0.0.0` and open `http://<this-pc-ip>:3000`.
The camera button needs **HTTPS** on phones (or localhost), so put production behind HTTPS.

## Production

```bash
npm run build
npm start      # applies database migrations, creates the first accounts if missing, then starts the app
```

On Render or similar hosts, use `npm install && npm run build` as the build command and `npm start` as the start command.

- Set `NODE_ENV=production`, a strong `AUTH_SECRET`, and `TZ` (used for "today" counts).
- Create an empty `ParcelDesk` database in SQL Server and set `DATABASE_URL` (see `.env.example`). TCP/IP must be enabled on the instance.
- For the evening digest email, set the `SMTP_*` and `DIGEST_*` values. Test with `npm run digest:send`.
- Photos are saved to `UPLOAD_DIR` on disk. Back it up together with the database.

## How it works

| Area | Where |
|------|-------|
| Route protection (role-based) | `src/middleware.ts`, `src/lib/auth.ts` |
| Parcel create / delete API | `src/app/api/parcels/route.ts` |
| Protected photo serving | `src/app/api/parcels/[id]/photo/route.ts` |
| Logistics form (camera, compression, thank-you popup) | `src/app/logistics/` |
| Admin dashboard | `src/app/admin/Dashboard.tsx` |
| Team management | `src/app/admin/users/`, `src/app/api/users/` |
| Data model | `prisma/schema.prisma` |

**Security:**
- Photos are checked by their file signature (JPG/PNG/WebP only, max 10 MB) and stored outside the public folder.
- Logistics staff can only see photos of parcels they logged.
- Logins are rate-limited.
- Deactivating an account takes effect on the user's next request.

**Delete is a soft delete.** The parcel disappears from the dashboard but stays in the database with who removed it and when, which keeps an audit trail.
