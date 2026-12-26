<div align="center">

# 💰 Welth

### Your money, understood.

**An AI-powered personal finance platform: scan a receipt, track every account, stay inside your budget.**

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Open_Welth-E9AD57?style=for-the-badge)](https://welth-eight-jet.vercel.app/)

![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![Supabase](https://img.shields.io/badge/PostgreSQL_(Supabase)-1C1C1C?style=flat-square&logo=supabase&logoColor=3ECF8E)
![Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

</div>

---

## 🎯 Why Welth?

Most people don't know where their salary goes. Typing every expense by hand is boring, so they stop.

Welth removes that friction: **upload a bill, let AI fill in the details, and see exactly where your money is going.**

## ✨ Highlights

| | Feature | What you get |
|---|---|---|
| 🧾 | **AI Receipt Scanner** | Upload or photograph a receipt. Gemini reads the merchant, amount, date and category. You review, then save. |
| 📊 | **Live Dashboard** | Balance, income, expenses, savings, cashflow charts and category breakdown. |
| 🎯 | **Smart Budgets** | A monthly budget plus per-category caps, near-limit and over-budget alerts, and one-click rebalancing. |
| 🧠 | **AI Insights** | A financial health score, spending pattern detection and Gemini-written suggestions. |
| 💳 | **Multiple Accounts** | Current and Savings accounts with automatic balance updates. |
| 🔍 | **Powerful Transactions** | Search, filter, sort, bulk delete, graphs and CSV export. |
| 🔁 | **Automation** | Recurring transactions, budget alert emails and monthly reports. |
| 📱 | **Responsive** | Designed for desktop, tablet and mobile. |

## 🛠️ Tech Stack

| Layer | Tools |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, Tailwind CSS, shadcn/ui, Recharts |
| **Backend** | Next.js Server Actions, Prisma ORM, PostgreSQL (Supabase) |
| **AI** | Google Gemini |
| **Auth & Security** | Clerk, Arcjet (rate limiting, bot detection, shield) |
| **Jobs & Email** | Inngest, Resend |
| **Hosting** | Vercel |

## 🏗️ Architecture

```mermaid
flowchart LR
    U([User]) --> N[Next.js App]
    N --> C[Clerk Auth]
    N --> A[Arcjet Protection]
    N --> S[Server Actions]
    S --> P[Prisma] --> D[(PostgreSQL)]
    S --> G[Gemini AI]
    I[Inngest Jobs] --> P
    I --> G
    I --> R[Resend Email]
```

## 🧩 Engineering Highlights

- **Consistent money handling:** a transaction and its account balance are updated inside one database transaction.
- **Transparent health score:** calculated from savings rate, budget discipline, spending trend and cash buffer. No black box.
- **Privacy-aware AI:** the insights prompt receives monthly and category totals, not names, emails or transaction descriptions.
- **Latency fix:** moved server functions to the same region as the database (Singapore) to cut cross-continent round trips.

## 🚀 Run Locally

```bash
git clone https://github.com/Anshu033/welth.git
cd welth
npm install
```

Create a `.env` file:

```env
DATABASE_URL=
DIRECT_URL=

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

GEMINI_API_KEY=
ARCJET_KEY=
RESEND_API_KEY=
INNGEST_DEV=1          # local development only
```

Then:

```bash
npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For background jobs, run `npx inngest-cli@latest dev` in a second terminal.

## 👨‍💻 Author

**Anshu Raj** · B.Tech CSE (AI & DS)

[![GitHub](https://img.shields.io/badge/GitHub-Anshu033-181717?style=flat-square&logo=github)](https://github.com/Anshu033)

---

<div align="center">

⭐ **If you like Welth, give this repo a star!**

</div>
