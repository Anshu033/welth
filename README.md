# 💰 Welth — AI-Powered Personal Finance Management Platform

Welth is a full-stack personal finance management platform designed to help users track, manage, and understand their finances from a single dashboard.

It combines **financial tracking, AI-powered receipt scanning, budgeting, analytics, recurring transactions, automated reports, and security features** into one modern web application.

🔗 **Live Demo:** [https://welth-eight-jet.vercel.app/](https://welth-eight-jet.vercel.app/)

---

## ✨ Features

### 💳 Account & Transaction Management
- Create and manage multiple financial accounts
- Support for Current and Savings accounts
- Track Income and Expense transactions
- Create, edit, and delete transactions
- Automatic account balance updates
- Set and manage a default account

### 🤖 AI Receipt Scanner
- Upload a receipt directly from the transaction page
- Gemini AI analyzes the receipt
- Automatically extracts:
  - Amount
  - Date
  - Merchant
  - Category
  - Description
- Extracted information is automatically populated into the transaction form

### 📊 Financial Analytics
- Dashboard overview of financial activity
- Recent transactions
- Monthly expense breakdown
- Category-based expense analytics
- Account-level transaction history
- Income, expenses, and net balance analysis

### 💰 Budget Management
- Set a personal budget
- Track spending against the budget
- Monitor budget usage
- Automated budget alerts when spending reaches the configured threshold

### 🔄 Recurring Transactions
- Create recurring transactions
- Support for:
  - Daily
  - Weekly
  - Monthly
  - Yearly
- Automatically process recurring transactions using background jobs

### 🧠 Automated AI Financial Reports
- Scheduled monthly financial reports
- Financial data is analyzed using Gemini AI
- AI-generated insights help users understand their spending patterns
- Reports can be delivered through email

### 🔐 Authentication & Security
- Secure user authentication with Clerk
- Arcjet-powered request protection
- Rate limiting
- Bot detection
- Security checks for protected application routes

### ⚡ Background Automation
Inngest handles scheduled and background workflows including:
- Recurring transactions
- Monthly financial reports
- Budget monitoring
- Automated email notifications

---

## 🛠️ Tech Stack

### Frontend
- Next.js
- React
- JavaScript
- Tailwind CSS
- Recharts

### Backend
- Next.js Server Actions
- Prisma ORM
- PostgreSQL

### Authentication & Security
- Clerk
- Arcjet

### AI
- Google Gemini

### Automation
- Inngest

### Email
- Resend

### Deployment
- Vercel

---

## 🏗️ Architecture

```text
                         ┌─────────────────┐
                         │      User       │
                         └────────┬────────┘
                                  │
                                  ▼
                         ┌─────────────────┐
                         │    Next.js      │
                         │  React Frontend │
                         └────────┬────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
                    ▼                           ▼
              ┌───────────┐              ┌───────────┐
              │   Clerk   │              │  Arcjet   │
              │   Auth    │              │ Security  │
              └───────────┘              └───────────┘
                    │
                    ▼
             ┌──────────────┐
             │ Server       │
             │ Actions      │
             └──────┬───────┘
                    │
                    ▼
             ┌──────────────┐
             │    Prisma    │
             │     ORM      │
             └──────┬───────┘
                    │
                    ▼
             ┌──────────────┐
             │ PostgreSQL   │
             └──────────────┘

       ┌──────────────┐
       │  Gemini AI   │
       └──────┬───────┘
              │
       Receipt Scanning
       Financial Insights

       ┌──────────────┐
       │   Inngest    │
       └──────┬───────┘
              │
       ┌──────┼───────────────┐
       ▼      ▼               ▼
  Recurring  Budget       Monthly Reports
 Transactions Alerts
              │
              ▼
        ┌───────────┐
        │  Resend   │
        │   Email   │
        └───────────┘
Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
