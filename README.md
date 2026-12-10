# Smart Roster Manager

Live: https://roster-manager-six.vercel.app
One-line: what it does.

## Features
- (5–6 bullets: generate, weekly offs, conflicts, backups, add leave, manual edits, views)

## Tech stack
React + TypeScript + Tailwind (Vite), Supabase (Postgres), date-fns, deployed on Vercel.

## Setup
1. Clone, npm install
2. .env.local with VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example)
3. Run supabase/schema.sql, then supabase/seed.sql in the Supabase SQL Editor
4. npm run dev → open → Generate roster (January 2027)
Reset demo data: run seed.sql again, then Generate.

## Demo scenarios (January 2027)
- Rahul on leave 12–13 Jan → GlowCo gaps, backups Sneha/Priya
- Vikram on leave 8 Jan → Zestify CS gap
- Ritu on leave 20 Jan → UrbanThread CS still covered, Retention gap
- Isha's pending leave 15 Jan → ignored

## Tell us how you think
1. How did you model employees, brands, processes, pods?
2. How does the system generate a roster and check constraints?
3. Single-resource brands vs multi-employee brands?
4. What happens when someone running all of a brand's processes is unavailable?
5. Conflicting requirements or insufficient staffing?
6. What's automated vs under human control, and why?
7. If the team and brands doubled, what would you change?
8. With one more week, what would you improve first?

## Assumptions
## How I used AI
## Known limitations
