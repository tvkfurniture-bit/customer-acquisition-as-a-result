# Customer Acquisition as a Result

A production-oriented, automated B2B lead-generation and qualification platform where businesses request **20 genuine prospective customers** in their service area, and AI + technical verification + human QA qualify and deliver verified leads under **Pay-Per-Accepted-Lead** or **Monthly Package** billing.

Built 100% on free Google & GitHub environments with zero paid third-party dependencies.

---

## Architecture Overview

- **Frontend (Static SPA — GitHub Pages):** React 18, TypeScript, Vite, Tailwind CSS v4, `HashRouter`.
- **Authoritative Backend:** Google Apps Script Web App (`gas/*.gs`).
- **Authoritative Database:** 14-sheet Google Spreadsheet (`CAaaR_Database`):
  `Users`, `Sessions`, `Packages`, `Campaigns`, `Subscriptions`, `Leads`, `Disputes`, `Invoices`, `Expenses`, `Referrals`, `Notifications`, `SupportTickets`, `AuditLogs`, `Settings`.
- **Automation & Google Integrations:**
  - **Google Gemini Free Tier:** ICP fit scoring, qualification rationale, outreach openers, and Admin AI Assistant (non-PII only, with automatic deterministic fallback).
  - **Google Public DNS-over-HTTPS + `UrlFetchApp`:** Live HTTP reachability and MX email domain checks.
  - **Google Drive:** Per-client PDF invoice storage (`CAaaR_Invoices`) and 14-day database snapshots (`CAaaR_Backups`).
  - **Gmail (`MailApp`):** Quota-guarded transactional alerts, password resets, and batch delivery digests.
  - **Google Calendar:** Delivery target milestones and 72-hour acceptance-window deadlines.

---

## Step 1 — Set Up the Google Apps Script Backend & Database

1. Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet named **`CAaaR_Database`** (or create a standalone project at [script.google.com](https://script.google.com)).
2. Inside the spreadsheet, open **Extensions → Apps Script**.
3. Create script files matching `gas/` (Apps Script automatically appends `.gs`):
   - `ConfigAndSchema` ← copy from `gas/ConfigAndSchema.gs`
   - `SecurityAndAuth` ← copy from `gas/SecurityAndAuth.gs`
   - `LeadEngineAndAI` ← copy from `gas/LeadEngineAndAI.gs`
   - `BillingAndNotifications` ← copy from `gas/BillingAndNotifications.gs`
   - `AutomationsAndTriggers` ← copy from `gas/AutomationsAndTriggers.gs`
   - `Code` ← copy from `gas/Code.gs`
   - *(Optional for testing)* `apiAndBillingTests` ← copy from `tests/apiAndBillingTests.gs`
4. Open **Project Settings (gear icon) → Script Properties** and add:
   - `ADMIN_BOOTSTRAP_EMAIL`: Your admin login email
   - `ADMIN_BOOTSTRAP_TEMP_PASS`: Temporary strong password (min 8 chars, letters + numbers)
   - `ADMIN_BOOTSTRAP_NAME`: Your name
   - `AUTH_PEPPER`: A long random string for password hashing
   - `GEMINI_API_KEY`: *(Free tier)* Your API key from [Google AI Studio](https://aistudio.google.com/)
   *(Note: Never commit any of these values to GitHub.)*
5. Return to **Editor**, select `initializeDatabase` from the function dropdown, and click **Run**.
   - Grant the requested Google permissions (Sheets, Drive, Gmail, Calendar, External Requests).
   - Verify all 14 tabs appear in `CAaaR_Database`, default `Packages` and `Settings` are seeded, and `ADMIN_BOOTSTRAP_TEMP_PASS` has been automatically deleted from Script Properties.
6. *(Optional)* Run `runAllUnitTests` from `apiAndBillingTests` and inspect **Execution log** to confirm `PASS` results.
7. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - Click **Deploy** and copy the **`/exec` Web App URL**.

---

## Step 2 — Run & Build the Frontend

1. Ensure Node.js 18+ and npm are installed.
2. In the project root, install dependencies:
   ```bash
   npm install
