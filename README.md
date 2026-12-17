# AFI Weekly Cadence (prototype)

Web app for the weekly AFI cadence call: locations submit points by Tuesday, managers review, and the
dashboard shows each location as Green (reviewed), Amber (not reviewed) or Red (not updated) before the
Wednesday 3 PM IST call. Works on desktop and mobile, and can be installed to a phone's home screen.

**Demo mode:** all data is sample data stored in your own browser. Nothing is shared between devices yet.
The Supabase database (shared data, real logins, reminders, Power BI feed) comes in later phases.

## Demo logins (password `demo123`)

| Username | Role |
| --- | --- |
| `anand` | Admin and presenter |
| `presenter` | Presenter |
| `Chennaione_mgr` | Location manager, Chennai One |
| `Featherlite_tm` | Team member, Featherlite |

Every location follows the same pattern, location name without spaces plus `_mgr` or `_tm`, for example `MBP152_mgr` or `Egypt_tm`.

## Screens

- **Dashboard:** readiness tiles and counts, with Country / State / City / Location / Building / Floor filters.
- **Present:** location-by-location view of Highlights, Lowlights, Key discussion points and the task tracker, then AFI updates. Arrow keys move between locations.
- **My points:** team members edit last week's points (copied forward), add points, set on-hold with an external dependency, and submit.
- **Review:** managers approve or send back with a comment.
- **Reports:** location-wise Excel export.
- **Admin:** AFI organization updates, deadlines, locations, demo reset.

## Rules

- Ageing = (completion date, or today) - start date - on-hold days, in calendar days.
- Deadlines (IST, editable in Admin): submit Tuesday 6 PM, review Wednesday 12 PM, lock Wednesday 3 PM.
- A new week opens Thursday 00:00 IST; open tasks carry over.

## Run locally

```
npm install
npm run dev
```

Pushing to `main` deploys to GitHub Pages through `.github/workflows/pages.yml`.
In the repository's Settings > Pages, set Source to "GitHub Actions" once.
