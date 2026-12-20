# ShiftFlow — Staff Rota & Payroll Planner

A weekly staff rota and payroll planner for small businesses (cafés, salons,
cleaning teams, shops) — built by **Salehin Shahed**, Founder & CEO of
[FlowCraft Agency](https://flowcraftagency.webflow.io/).

**Live demo:** https://salehin-shahed.github.io/shiftflow-rota/
**Repo:** https://github.com/salehin-shahed/shiftflow-rota

## What it does

- **Weekly rota board** — Monday–Sunday board with a fictional 10-person café
  team and 32 seeded shifts, always opening on the current week. Previous /
  next / today week navigation, plus **copy previous week** (duplicates are
  skipped automatically).
- **Smart shift editing** — add, edit and delete shifts with real validation:
  end-after-start, break shorter than the shift, and **overlap detection** so
  nobody can be double-booked. Unassigned shifts stay visibly "Open".
- **Assign best fit** — one click fills an open shift with the best person by
  role match, no time clash, and hours still under their weekly limit; the
  shift becomes "Pending" until they confirm.
- **Coverage check** — every day is scored for thin cover (fewer than 3 staff),
  missing manager/supervisor duty lead, and open shifts, with plain-English
  recommendations and a 0–100 rota-health score.
- **Payroll summary** — paid hours (breaks excluded), overtime at 1.5× beyond
  40 hours, per-person gross pay, weekly total and blended cost per hour.
- **Team hours** — hours vs each person's weekly max with progress bars and
  over-limit warnings; add new team members with role, rate and max hours.
- **Share & export** — copy-ready rota summary message for WhatsApp/email,
  CSV export of the week, and a print stylesheet for the staff-room wall.
- **Search & filters** — by name/role/note, role, and status.
- **Hours-per-day chart** — hand-drawn canvas chart; amber bars flag days with
  coverage problems.

Everything runs in the browser: data persists in `localStorage`, with a
one-click demo reset. No server, no sign-up, nothing is sent anywhere.

## Tech

Pure HTML, CSS and JavaScript — no framework, no build step, no dependencies,
no external fonts or images. Mobile responsive.

## Run it locally

Open `index.html` in any modern browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Why it exists

ShiftFlow is Day 9 of a daily GitHub project series: one real, sellable
business tool per day, doubling as a FlowCraft Agency portfolio demo and lead
magnet. A tailored version — your roles, rates and branding, inside a premium
website with booking and payments — is exactly the kind of complete business
solution FlowCraft builds for small-business owners.

## Files

- `index.html` — page structure
- `css/style.css` — styling, responsive layout, print rules
- `js/data.js` — fictional demo team and seeded rota
- `js/app.js` — scheduling logic, coverage/payroll engine, rendering
