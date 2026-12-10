# Smart Roster Manager

**Live:** https://roster-manager-six.vercel.app

A web app that builds the monthly duty roster for a support team working across many D2C brands. It gives everyone their weekly off, keeps every brand's processes covered, and flags the days it can't cover, with suggestions for who could step in.

## Features

- **Generate a month's roster** for 33 employees across 22 brands, 46 processes and 5 pods
- **Weekly offs placed automatically**, honouring each person's preferred day when it doesn't break coverage
- **Conflict detection**: coverage gaps, people with no safe day off, and broken preferences, split into hard (must fix) and soft (preference)
- **Backup suggestions** for every gap: trained backups who aren't on leave that day, or "no trained backup"
- **Handling changes**: add a leave and regenerate to see the new gaps; edit any cell by hand, or assign someone to cover a gap
- **Views**: company, pod, brand, process and employee, plus a per-process coverage row in brand and process views

## Tech stack

React + TypeScript + Tailwind CSS (Vite), Supabase (Postgres), date-fns, deployed on Vercel.

## Setup

1. Clone the repo and run `npm install`
2. Create `.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`)
3. In the Supabase SQL Editor, run `supabase/schema.sql`, then `supabase/seed.sql`
4. Run `npm run dev`, open the app, pick **January 2027** and click **Generate roster**

**Reset the demo data:** run `seed.sql` again, then click Generate. The demo has no login, so anyone with the link can add leave or edit cells.

## Demo scenarios (January 2027)

| Scenario | What the app shows |
|---|---|
| Rahul (only person on GlowCo) on leave 12–13 Jan | Gaps on GlowCo CS, ACC and NDR. CS suggests Sneha and Priya; ACC and NDR show "no trained backup" |
| Vikram (only CS person at Zestify) on leave 8 Jan | Zestify CS gap; suggests Anjali and Arjun |
| Ritu (1 of 3 on UrbanThread CS) on leave 20 Jan | CS still covered (2 of 2); Retention, which she runs alone, shows a gap |
| Isha's leave on 15 Jan is still pending | Ignored: she stays on WORK until it's approved |
| Assign Priya to cover GlowCo CS on 12 Jan | That gap disappears |

## Tell us how you think

**1. How did you model employees, brands, processes, pods and their relationships?**
There are eight tables: `pods`, `employees`, `brands`, `processes`, `assignments`, `holidays`, `leaves` and `roster_entries`. The working-day rule (`calendar_rule`) and `min_staff` sit on the **process**, not the brand, because one brand can run CS every day and NDR only on weekdays. Employees and processes are many-to-many, so `assignments` is a link table, with an `is_backup` flag for people trained to step in. A brand's operating calendar (`processes`) is kept separate from each person's schedule (`roster_entries`, one row per person per day).

**2. How does your system generate a roster and decide whether it satisfies the constraints?**
Generation is a pure TypeScript function (data in, roster and conflicts out). It first fills every person-day: manager edits are kept, approved leave becomes LEAVE, days when all of a person's processes are closed become a free week off, and everything else is WORK. Then, week by week, it places the remaining weekly offs. People with the fewest safe days go first. Each person gets their preferred day if it's safe, otherwise any safe day, otherwise a flagged conflict. A separate validator then checks every open process on every day against `min_staff`, so the same check runs after any edit or new leave.

**3. How did you handle single-resource brands vs brands with multiple employees?**
The same model covers both: a single-person brand is one employee assigned to all its processes, and a multi-person brand spreads its processes across people or has several people sharing one. The scheduler treats them the same way. When people share a process, their offs are spread out so the process stays covered. When one person alone covers a 7-day process, no off day is ever safe, so the app gives the off anyway and flags it rather than hiding it.

**4. What happens when an employee who manages all processes for a brand is unavailable on a required working day?**
Every open process of that brand shows a coverage gap for that day (for example, Rahul's leave creates gaps on GlowCo CS, ACC and NDR). Each gap lists trained backups who aren't on leave that day, or says "no trained backup". The manager can assign a backup to cover with one click; that cell is saved as a manual edit with `cover_process_id`, and the gap clears.

**5. How does your system handle conflicting requirements or insufficient staffing?**
Mandatory coverage always beats preferences. A preferred day off is given only when it's safe; otherwise the person gets another day and a soft PREFERENCE_BROKEN note is logged. When no option meets the hard rules, the app doesn't produce a silently invalid roster. It records a hard conflict (NO_SAFE_OFF or COVERAGE_GAP) with a clear message and backup suggestions, and leaves the decision to the manager.

**6. Which parts did you automate, and which did you leave under human control? Why?**
Automated: building the roster, placing weekly offs, detecting conflicts and suggesting backups, because these are repetitive and error-prone by hand. Human control: approving leave, editing cells, swapping offs and assigning cover, because those involve people and trade-offs the system can't see. Manual edits are saved with `is_manual = true`, and regenerating never overwrites them.

**7. If the company doubled its team and brand count, what would you change?**
I'd make sure every 7-day process has at least one trained backup, since most hard conflicts come from one person alone on a 7-day process. On the technical side: add login with roles (pod leads see and edit only their pod), move generation to a server function, add indexes for monthly queries, and replace some scans in the validator with precomputed maps. The algorithm itself is roughly linear in employees × days, so it scales comfortably.

**8. If you had one more week, what would you improve first?**
Automated tests for the scheduler, built around the demo scenarios. After that: suggesting off-day swaps automatically to resolve gaps, fairer rotation of weekend offs across the month, and an approval flow for pod leads.

## Assumptions

- Weekly offs are counted per Monday–Sunday week (`offs_per_week`, default 1). A week with fewer than 4 days in the month gets no extra off.
- Leave and holidays don't count as the weekly off.
- A working employee covers all their regular processes that are open that day. `cover_process_id` is only for extra cover.
- Pending leave is ignored until it's approved.
- Pod leads with only backup assignments are rostered as working and available to cover.
- Small single-person brands and ACC/Retention processes close on Sundays. GlowCo, PetPal, BloomBaby and Hydra stay 7-day on purpose, to show the single-person conflict.

## How I used AI

I used Claude to help design the data model and the scheduling algorithm, to write parts of the scheduler and the data layer, and to build the UI. I reviewed and tested every step on small examples and on the full data, and fixed bugs along the way: for example, a `findIndex` vs `find` mix-up that broke coverage, a missing key in a lookup map, Supabase's 1,000-row limit truncating the roster, and a missing dependency that broke the Vercel build. I can explain how every part works and why it was built that way.

## Known limitations

- No login: the demo is open, so anyone with the link can change the data.
- The scheduler doesn't yet suggest swaps automatically; it flags gaps and suggests backups.
- Weekend offs aren't rotated for fairness across the month.
- There are no automated tests yet.
