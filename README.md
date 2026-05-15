# Next-Gen AI Human Resource Management System (HRMS)

## 🚀 Highlights
* 🤖 AI-powered resume screening (automated scoring & reasoning)
* 🎙️ Voice-based candidate screening with transcription and recruiter insights
* 💰 Payroll module with salary slips, monthly payroll calculation, earnings/deductions, and downloadable PDFs
* 👥 Multi-role system (Admin, HR, Employee dashboards)
* 📊 Real-time employee tracking & analytics
* ⚡ Fully automated hiring pipeline

## 🚀 Project Overview
Next-Gen AI HRMS is a multi-role human resource platform that combines recruitment automation, employee operations, and role-based dashboards in one system. It enables Admin, HR, and Employee users to work in a single workflow from candidate screening to attendance and performance tracking.

## 🎯 Problem Statement
Traditional HR workflows are fragmented: recruiting tools, attendance sheets, employee records, and performance data usually live in different systems. This leads to slow hiring, manual errors, and poor visibility for management.

## 💡 Solution
This project centralizes key HR workflows:
- AI-powered resume screening against job descriptions
- Voice-based candidate screening with audio upload, transcription, and hiring recommendation
- Payroll management with salary slip generation and downloadable PDFs
- Role-based dashboards for Admin, HR, and Employee users
- Employee attendance and performance management
- Secure authentication and authorization via Firebase RBAC

## 🧠 AI Pipeline (Step-by-Step)
1. HR uploads a PDF resume and provides job details.
2. Backend extracts text from PDF using `pdf-parse`.
3. Extracted resume text and job description are sent to Gemini.
4. Gemini returns strict JSON with:
   - `matchScore`
   - `skillMatches` (`matched` and `missing`)
   - `experienceEvaluation`
   - `reasoning`
   - `recommendation`
5. Candidate and application data are saved to MongoDB.
6. HR dashboard displays evaluation history and detailed scoring.

## 🏗️ Architecture
### Frontend
- React + Vite + TailwindCSS
- Role-based routes and dashboards
- Axios-based API integration

### Backend
- Node.js + Express API
- Firebase token verification + role authorization middleware
- MongoDB/Mongoose models for users, employees, candidates, applications, and jobs

### Core Data Flow
`Firebase Auth -> Bearer Token -> Express Middleware -> Role-Scoped API -> MongoDB -> Dashboard UI`

## 👥 User Roles & Features
### Admin / Management
- View organization analytics (employee count, department distribution, role distribution)
- Create, update, and delete employee records
- Add employee performance entries

### HR Recruiter
- Create and view job postings
- Upload resumes (PDF) and evaluate via AI
- Review evaluation history with search, filters, and details

### Employee
- View profile data
- Update profile fields (name, phone, location, about)
- Mark attendance (one punch-in per day)
- View monthly attendance and performance insights

## ⚙️ Tech Stack
- Frontend: React, TailwindCSS, Vite, Recharts, Lucide
- Backend: Node.js, Express, Mongoose
- Database: MongoDB Atlas
- Authentication & RBAC: Firebase Auth + custom role logic
- AI: Google Gemini API + AssemblyAI voice transcription
- Deployment Target: Vercel (frontend) + Render/Railway (backend)

## 🔐 Security (Firebase RBAC)
- Firebase ID tokens are verified on backend for protected routes.
- Role checks are enforced per endpoint (`Admin`, `HR`, `Employee`).
- Unauthorized actions are blocked at API level (not just UI).
- Attendance endpoint now validates user ownership/role and prevents duplicate mark for the same day.

## 🧪 How It Works (Flow)
1. User signs up/logs in through Firebase.
2. Backend syncs user data and links role profile.
3. Based on role, user is redirected to the correct dashboard.
4. HR creates job and evaluates candidate resume.
5. AI result is stored and appears in evaluation history.
6. Admin monitors org metrics and employee records.
7. Employee updates profile, marks attendance, and checks performance.

## 🛠️ Setup Instructions
### Prerequisites
- Node.js 18+ and npm
- MongoDB Atlas URI
- Firebase project (Authentication enabled)
- Gemini API key

### Backend Setup
1. `cd backend`
2. `npm install`
3. Create `.env` with:
   - `PORT`
   - `NODE_ENV`
   - `MONGO_URI`
   - `GEMINI_API_KEY`
   - `ASSEMBLYAI_API_KEY`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_SERVICE_ACCOUNT_PATH`
4. Place Firebase service account JSON at `backend/config/serviceAccountKey.json`
5. Run: `npm run dev`

### API Overview
- `POST /api/payroll` — Create payroll entry (Admin/HR)
- `GET /api/payroll` — List all payroll records (Admin/HR)
- `GET /api/payroll/me` — Employee payroll history
- `GET /api/payroll/:id/payslip` — Download payslip PDF
- `POST /api/ai/voice-screening` — Upload candidate audio and analyze transcript
- `GET /api/ai/voice-screenings` — List voice screening results (Admin/HR)

### Frontend Setup
1. `cd frontend`
2. `npm install`
3. Configure Firebase client credentials in `frontend/src/config/firebase.js`
4. Run: `npm run dev`

## 🚀 Deployment Guide
### Frontend (Vercel)
1. Import frontend folder into Vercel.
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Configure API base URL in frontend environment (if using env-based setup).

### Backend (Render/Railway)
1. Deploy backend service.
2. Set environment variables from `.env`.
3. Upload/provision Firebase service account securely.
4. Update frontend API base URL to deployed backend URL.

## 📸 Screenshots

Live demonstration of role-based dashboards, payroll management, and voice candidate screening.

### Admin Dashboard
![Admin](assets/admin_dashboard.png)

### HR Dashboard
![HR](assets/HR_dashboard.png)

### Employee Dashboard
![Employee](assets/employee_dashboard.png)

## 🔮 Future Enhancements
- Job-to-candidate auto-ranking queue
- Interview scheduler integration
- Calendar and email notifications
- Audit logs and compliance reports
- Advanced AI explainability panels
