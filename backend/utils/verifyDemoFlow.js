require('dotenv').config();
const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Job = require('../models/Job');
const Candidate = require('../models/Candidate');
const Application = require('../models/Application');

const API_KEY = 'AIzaSyC8sYGxwjF7VUUIpN8Z2_NLkiRMXsp8vr4';
const BACKEND_URL = 'http://localhost:5000';
const PASSWORD = 'DemoPass@123';

const postJson = async (url, body, token) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${url} ${JSON.stringify(data)}`);
  return data;
};

const getJson = async (url, token) => {
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${url} ${JSON.stringify(data)}`);
  return data;
};

const putJson = async (url, body, token) => {
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${url} ${JSON.stringify(data)}`);
  return data;
};

const signUpOrSignIn = async (email) => {
  const signUpUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`;
  const signInUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`;
  const payload = { email, password: PASSWORD, returnSecureToken: true };

  const signUp = await fetch(signUpUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (signUp.ok) return signUp.json();

  return postJson(signInUrl, payload);
};

const main = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const [employees, jobs, candidates, applications] = await Promise.all([
      Employee.countDocuments(),
      Job.countDocuments(),
      Candidate.countDocuments(),
      Application.countDocuments()
    ]);
    console.log(`COUNTS employees=${employees} jobs=${jobs} candidates=${candidates} applications=${applications}`);
    if (employees !== 3 || jobs !== 2 || candidates !== 2 || applications !== 2) {
      throw new Error('Seed counts mismatch');
    }
    await mongoose.disconnect();

    const adminEmail = 'admin.demo@hrms.local';
    const hrEmail = 'hr.demo@hrms.local';
    const employeeEmail = 'employee.demo@hrms.local';

    const adminInitial = await signUpOrSignIn(adminEmail);
    const hrInitial = await signUpOrSignIn(hrEmail);
    const employeeInitial = await signUpOrSignIn(employeeEmail);

    await postJson(`${BACKEND_URL}/api/auth/register`, { role: 'Admin' }, adminInitial.idToken);
    await postJson(`${BACKEND_URL}/api/auth/register`, { role: 'HR' }, hrInitial.idToken);
    await postJson(`${BACKEND_URL}/api/auth/register`, { role: 'Employee' }, employeeInitial.idToken);

    // Re-authenticate to refresh Firebase token after custom claims update.
    const adminAuth = await signUpOrSignIn(adminEmail);
    const hrAuth = await signUpOrSignIn(hrEmail);
    const employeeAuth = await signUpOrSignIn(employeeEmail);

    const adminEmployees = await getJson(`${BACKEND_URL}/api/employees`, adminAuth.idToken);
    const adminStats = await getJson(`${BACKEND_URL}/api/employees/stats`, adminAuth.idToken);
    if (!Array.isArray(adminEmployees) || adminEmployees.length < 3) throw new Error('Admin dashboard data not populated');
    if (!adminStats?.totalEmployees) throw new Error('Admin stats missing');
    console.log('ADMIN_OK');

    const hrJobs = await getJson(`${BACKEND_URL}/api/jobs`, hrAuth.idToken);
    const hrApps = await getJson(`${BACKEND_URL}/api/ai/applications`, hrAuth.idToken);
    if (!Array.isArray(hrJobs) || hrJobs.length < 2) throw new Error('HR jobs not populated');
    if (!Array.isArray(hrApps) || hrApps.length < 2) throw new Error('HR applications not populated');
    console.log('HR_OK');

    const aiScores = hrApps.map((a) => a?.aiResult?.matchScore).filter((s) => typeof s === 'number');
    const hasHigh = aiScores.some((s) => s >= 85);
    const hasLow = aiScores.some((s) => s <= 40);
    if (!hasHigh || !hasLow) throw new Error('AI score spread invalid');

    const meaningfulReasoning = hrApps.every((a) => (a?.aiResult?.reasoning || '').trim().length > 20);
    if (!meaningfulReasoning) throw new Error('AI reasoning quality invalid');
    console.log('AI_OK');

    const me = await getJson(`${BACKEND_URL}/api/auth/me`, employeeAuth.idToken);
    const employeeId = me?.profileId?._id;
    if (!employeeId) throw new Error('Employee profile not linked');

    const profile = await getJson(`${BACKEND_URL}/api/employees/me/profile`, employeeAuth.idToken);
    if (!profile?.email) throw new Error('Employee profile fetch failed');
    await putJson(`${BACKEND_URL}/api/employees/me/profile`, { location: 'Demo City' }, employeeAuth.idToken);

    const attendanceRes = await postJson(`${BACKEND_URL}/api/employees/${employeeId}/attendance`, { status: 'Present' }, employeeAuth.idToken);
    if (!attendanceRes?._id) throw new Error('Attendance mark failed');
    console.log('EMPLOYEE_OK');

    // End-to-end simulation at API level (login -> role routes -> evaluate -> persistence)
    const evalResponse = await postJson(
      `${BACKEND_URL}/api/ai/evaluate`,
      {
        name: 'API Flow Candidate',
        email: `api.flow.${Date.now()}@hrms.local`,
        jobTitle: 'Frontend React Developer (Demo)',
        jobDescription: 'React, JavaScript, APIs, performance optimization',
        resumeUrl: 'demo://resume/api-flow'
      },
      hrAuth.idToken
    );
    if (!evalResponse?.applicationId) throw new Error('AI evaluate API flow failed');
    console.log('E2E_OK');

    console.log('VERIFY_PASS');
    process.exit(0);
  } catch (error) {
    console.error(`VERIFY_FAIL ${error.message}`);
    process.exit(1);
  }
};

main();
