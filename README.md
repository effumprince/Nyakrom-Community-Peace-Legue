# Community Peace League

A production-minded community football platform: public live scores, fixtures, standings and match centre, plus a protected admin dashboard for teams, players, fixtures and live match control.

The app is a React + TypeScript frontend. All scores, standings and player statistics are stored or derived in Supabase PostgreSQL. Match events use secure database functions so the browser is not the source of truth.

## Architecture

- **Frontend:** Vite, React 18, TypeScript, React Router, Tailwind CSS
- **Backend:** Supabase Auth, Postgres, Row Level Security, Realtime, Storage
- **Standings:** `league_standings` view from completed fixtures and competition point rules
- **Player stats:** `player_statistics` view from `match_events`
- **Match control:** RPCs such as `start_match`, `record_match_event`, `complete_match`

The public site does not require login. Admin routes require an authenticated staff profile (`SUPER_ADMIN`, `ADMIN`, or `MATCH_OFFICIAL`).

## 1. Create a Supabase project

1. Create a project at [https://supabase.com](https://supabase.com).
2. Copy the **Project URL** and **anon public key** into `.env.local`.
3. Do **not** put the service role key in the frontend.

```bash
cp .env.example .env.local
```

## 2. Run SQL migrations

In the Supabase SQL editor, run in order:

1. `supabase/migrations/001_init.sql`
2. `supabase/migrations/002_storage.sql`

If you use the Supabase CLI:

```bash
supabase db push
```

Enable Realtime for `fixtures` and `match_events` if the migration did not attach them (Dashboard → Database → Publications).

## 3. Create the first super administrator

1. Authentication → Users → Add user (email + password).
2. A `profiles` row is created automatically with role `PUBLIC`.
3. Promote that user:

```sql
update public.profiles
set role = 'SUPER_ADMIN', is_active = true
where email = 'your-admin@email.com';
```

Later administrators are managed in **Admin → Users** (SUPER_ADMIN only).

## 4. Local development

```bash
npm install
npm run dev
```

Open the printed local URL. The public pages work without data; they show empty states until you add competitions, teams and fixtures.

## 5. Production build

```bash
npm run build
npm run preview
```

## 6. Deploy on Vercel

1. Push this repository to GitHub.
2. Import the project in Vercel.
3. Set environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. `vercel.json` rewrites routes to `index.html` for the SPA.

## Roles

| Role | Access |
| --- | --- |
| SUPER_ADMIN | All modules, including user management |
| ADMIN | Teams, players, fixtures, competitions, match control |
| MATCH_OFFICIAL | Match control for assigned fixtures only |
| PUBLIC | No admin access |

Permissions are enforced with RLS and `security definer` functions, not only hidden buttons. Match officials can only mutate matches they are assigned to (`can_control_fixture`).

## Suggested first data

1. Create a competition and publish it.
2. Add teams and register them in the competition.
3. Register players with unique jersey numbers per team.
4. Create a fixture (home and away cannot be the same team).
5. Open Match control → Start match → record goals → End match.
6. Confirm standings and top scorers update from those events.

## Environment variables

See `.env.example`. Only the anon key is used in the browser.

## Project layout

```
src/
  components/   reusable UI
  pages/        public, admin, auth screens
  services/     Supabase queries and RPCs
  hooks/        data + realtime
  contexts/     authentication
  types/        database entities
supabase/migrations/
```
