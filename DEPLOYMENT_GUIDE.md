# Deployment & Setup Guide
## Saravanan Electricals & Engineering Pvt. Ltd. — Employee Daily Work Tracking Application

This project consists of two decoupled components:
1. **Backend (`backend/Code.gs`)**: Google Apps Script Web App connected to Google Sheets.
2. **Frontend (`frontend/`)**: React.js + Tailwind CSS (Vite) application hosted on Vercel.

---

## Part 1: Google Sheets & Google Apps Script Backend Setup

### Step 1: Create the Google Spreadsheet
1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet.
2. Name it **`Saravanan Daily Work Tracker DB`**.
3. Open **Extensions → Apps Script** from the top menu.

### Step 2: Add the Backend Code
1. In the Apps Script editor, replace everything inside `Code.gs` with the contents of `backend/Code.gs`.
2. *(Optional)* In **Project Settings** (gear icon on the left), check **"Show 'appsscript.json' manifest file in editor"**, then replace its contents with `backend/appsscript.json` (sets timezone to `Asia/Kolkata`).
3. Click **Save** (`Ctrl+S`).

### Step 3: Initialize the Database Tabs
1. In the Apps Script editor toolbar, select the function **`setupDatabase`** from the dropdown and click **Run**.
2. Grant the requested permissions when prompted (Review permissions → Choose your Google account → Advanced → Go to project → Allow).
3. Return to your Google Spreadsheet. You will see 4 tabs automatically created with formatted headers:
   - **`Employees`**
   - **`Departments`** (pre-seeded with all 9 default departments: *Tendering, Design, Project, Fabrication, Powder Coating, Wiring, Assembly, HR, IT*)
   - **`Daily_Updates`**
   - **`Users`** (pre-seeded with starter accounts using SHA-256 salted password hashes)

### Step 4: Deploy Apps Script as a Web App
1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Configure:
   - **Description**: `Saravanan Work Tracker API v1`
   - **Execute as**: **Me** (your Google account)
   - **Who has access**: **Anyone** *(required so the Vercel frontend can send HTTP requests; all data endpoints still enforce HMAC-signed session tokens and role-based access control)*
4. Click **Deploy**.
5. Copy the **Web app URL** (it ends with `/exec`).
6. **Quick Health Check**: Open that `/exec` URL in your browser. You should see:
   ```json
   {"success":true,"message":"Saravanan Electricals & Engineering Work Tracker API is running.","timestamp":"..."}
   ```

---

## Part 2: Starter Login Credentials

Once `setupDatabase` runs, these starter accounts are created in `Users` & `Employees` (passwords are stored as SHA-256 salted hashes, never plaintext):

| Role | Username | Password | Department |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `Admin@123` | IT |
| **Managing Director (MD)** | `md` | `Md@12345` | Project |
| **Project Director (PD)** | `pd` | `Pd@12345` | Project |
| **Department Head** | `project.head` | `Head@123` | Project |
| **Employee** | `emp.project1` | `Emp@1234` | Project |

> **Important**: Log in as `admin` immediately after deployment to reset these starter passwords and add your real employees and Department Heads.

---

## Part 3: Frontend Setup & Vercel Deployment

### Option A: Deploy to Vercel (Recommended)
1. Push this repository to GitHub / GitLab / Bitbucket.
2. Go to [Vercel](https://vercel.com) → **Add New → Project** and import your repository.
3. Configure Project Settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add Environment Variable:
   - **Name**: `VITE_APPS_SCRIPT_URL`
   - **Value**: `https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec` (the URL from Part 1, Step 4)
5. Click **Deploy**.

### How to Update the Apps Script API URL Later
If you create a new Apps Script deployment version with a new URL:
1. Open your project in **Vercel Dashboard → Settings → Environment Variables**.
2. Edit **`VITE_APPS_SCRIPT_URL`** and paste the new `/exec` URL.
3. Go to **Deployments**, click the `...` menu on the latest deployment, and select **Redeploy** (Vite bakes `VITE_*` variables at build time, so a redeploy is required).

### Option B: Run Locally
```bash
cd frontend
cp .env.example .env
# Edit .env and set VITE_APPS_SCRIPT_URL to your Apps Script /exec URL
# (Or leave VITE_APPS_SCRIPT_URL unset to preview in Local Demo Mode)
npm install
npm run dev
```

---

## Part 4: Architecture & Security Notes
- **CORS-safe Communication**: The React frontend sends `POST` requests with `Content-Type: text/plain;charset=utf-8` and `redirect: 'follow'` so browsers do not trigger an `OPTIONS` preflight (which Google Apps Script does not support).
- **Authentication & RBAC**: `login` verifies SHA-256 salted password hashes and returns an HMAC-SHA256 signed 12-hour session token. Every subsequent API call verifies the token signature, expiration, active status, and role permissions on the server side (`Code.gs`).
- **Project Department Categories**: Employees in the `Project` department automatically get `BOQ`, `Quotation`, `Material Supply`, and `Other` in the Daily Work Update form.
