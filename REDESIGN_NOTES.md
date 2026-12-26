# Welth redesign: notes

## How it fits together (useful for interviews)
- `lib/finance.js` — every dashboard figure, the health score and the suggestions, as pure functions.
- `lib/data.js` — one authenticated data load per request, shared by the layout and pages.
- `components/app/` — app shell (sidebar, top bar), tables, budgets, insights, scanner.
- `actions/` — server actions. They check the signed-in user and validate input.

**Health score:** savings rate (40), staying within budget (30), spending vs last month (15),
cash buffer (15). Parts with no data are left out and the rest rescaled to 100.

**Budget rule:** the monthly budget and category caps count expenses on the default account.

## New features
Transactions page, budgets page with category caps and rebalancing, AI insights page,
receipt scanner page (drag and drop, camera, PDF), settings page, notifications, CSV export,
category / account / period filters, collapsible sidebar and mobile menu, loading and error states.

## Bugs fixed
1. Bulk delete corrupted balances (Decimal values were joined as text).
2. Changing the default account reported an error (undefined function).
3. Moving a transaction to another account left the old balance wrong.
4. `/api/seed` could be called publicly in production and replace an account's transactions.
5. Receipt scanning did not require sign-in.
6. A new recurring transaction could be duplicated by the next nightly job (not run here).
7. A transaction query argument could override the user filter.
8. Month-end transactions were missed by budget alerts and monthly reports (not run here).

## Deliberately different from the mockup
- Invented testimonials and figures (99.4% OCR accuracy, $420/mo savings, 256-bit encryption)
  were replaced with statements that are true of the app.
- "Apply recommendation" and "Simulate transfer" became real actions (set a cap, review budget).
- Bank sync and interest-rate advice were left out: nothing in the app supports them.

## Testing
`npm run build` passes. 38 browser checks passed against a local PostgreSQL database, with
Clerk, Arcjet and Gemini replaced by stand-ins and Prisma using a driver adapter.
**Not tested:** real Clerk sign-in and profile screens, real Gemini responses, Arcjet limits,
Inngest jobs, email, camera hardware, Supabase and Vercel.

## Known issues
- `next build` prints an ESLint "Invalid Options" warning (ESLint 8 with a flat config).
- Next.js 15.0.5 has published security advisories; upgrade to a patched 15.x separately.
- Dates saved before this change were stored at local midnight and can show one day early.
- The monthly-report email code still sends to every user in one job.

## Deploy to the existing Vercel project
1. In your local clone: `git checkout -b redesign && git apply --index welth-redesign.patch`
2. `npm install`, then run `npm run dev` with your existing `.env` and try each page.
3. Back up the database, then run `npx prisma migrate deploy` (adds `category_budgets` only).
   If it reports P3005, paste the migration SQL into the Supabase SQL editor instead.
4. Commit and push the branch. Check the Vercel preview, then merge into your production branch.

No new environment variables. Do not create a new Vercel project.
