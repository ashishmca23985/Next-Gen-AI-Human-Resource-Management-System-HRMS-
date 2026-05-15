# 📡 API Documentation

## Base URL
`http://localhost:5000/api`

---

## 1. Authentication

### Sync User
`POST /auth/register`
Synchronizes Firebase user with MongoDB and sets Custom Claims.

**Request Body:**
```json
{
  "email": "user@example.com",
  "role": "Admin",
  "uid": "firebase_uid_here"
}
```

### Get Current User
`GET /auth/me`
Requires Bearer Token.

---

## 2. AI & Recruitment

### Evaluate Resume
`POST /ai/evaluate`
Multipart form-data.

**Body:**
- `resume`: File (PDF)
- `jobDescription`: String
- `jobTitle`: String

**Response:**
```json
{
  "aiResult": {
    "matchScore": 85,
    "skillMatches": { "matched": ["React", "Node"], "missing": ["Zod"] },
    "experienceEvaluation": "Strong background in full-stack dev.",
    "recommendation": "Highly Recommended"
  }
}
```

### Voice Screening
`POST /ai/voice-screening`
Multipart form-data.

**Body:**
- `audio`: Audio file (MP3/WAV)
- `candidateName`: String
- `candidateEmail`: String
- `jobTitle`: String

**Response:**
```json
{
  "candidateName": "Jane Doe",
  "candidateEmail": "jane@example.com",
  "analysis": {
    "communicationQuality": 82,
    "confidence": 75,
    "technicalMatch": 60,
    "sentiment": "Neutral",
    "summary": "Candidate speaks clearly and has relevant experience.",
    "recommendation": "Shortlist"
  }
}
```

### List Voice Screenings
`GET /ai/voice-screenings`
Requires Admin/HR role.

**Response:**
```json
[
  {
    "candidateName": "Jane Doe",
    "jobTitle": "Software Engineer",
    "analysis": { "recommendation": "Shortlist" },
    "status": "Completed"
  }
]
```

---

## 3. Employee Management

### Get Stats
`GET /employees/stats`
Requires Admin/HR role.

**Response:**
```json
{
  "totalEmployees": 10,
  "departmentDistribution": [
    { "_id": "Engineering", "count": 5 }
  ]
}
```

### Mark Attendance
`POST /employees/:id/attendance`
Requires valid token.

**Body:**
```json
{ "status": "Present" }
```

---

## 4. Payroll

### Create Payroll
`POST /payroll`
Requires Admin/HR role.

**Body:**
- `employeeId`: Employee document ID
- `month`: String in `YYYY-MM`
- `baseSalary`: Number
- `hra`: Number
- `bonus`: Number
- `taxDeduction`: Number
- `otherDeductions`: Number
- `notes`: String (optional)

### List Payroll Records
`GET /payroll`
Requires Admin/HR role.

### Employee Payroll History
`GET /payroll/me`
Requires Employee role.

### Download Payslip
`GET /payroll/:id/payslip`
Returns a PDF payslip file.
