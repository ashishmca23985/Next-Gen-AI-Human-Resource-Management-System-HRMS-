require('dotenv').config();
const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Job = require('../models/Job');
const Candidate = require('../models/Candidate');
const Application = require('../models/Application');

const DEMO_TAG = '[DEMO_SEED]';
const RETRY_LIMIT = 6;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectWithRetry = async () => {
  let lastError = null;
  for (let attempt = 1; attempt <= RETRY_LIMIT; attempt++) {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      return;
    } catch (error) {
      lastError = error;
      console.error(`Mongo connect failed (attempt ${attempt}/${RETRY_LIMIT}): ${error.message}`);
      if (attempt < RETRY_LIMIT) {
        await sleep(1000 * attempt);
      }
    }
  }
  throw lastError;
};

const demoEmployees = [
  {
    name: 'Aarav Sharma',
    email: 'aarav.employee.demo@hrms.local',
    department: 'Engineering',
    role: 'Software Engineer',
    phone: '+91-9000000001',
    location: 'Bengaluru',
    about: `${DEMO_TAG} Employee profile for attendance and performance demo.`,
    performance: [
      { metric: 'Code Quality', score: 88, feedback: 'Consistently clean PRs and readable code.' },
      { metric: 'Delivery', score: 84, feedback: 'Reliable sprint completion with predictable output.' }
    ]
  },
  {
    name: 'Priya Nair',
    email: 'priya.employee.demo@hrms.local',
    department: 'Design',
    role: 'Product Designer',
    phone: '+91-9000000002',
    location: 'Hyderabad',
    about: `${DEMO_TAG} Employee profile for admin table and edit/delete demo.`
  },
  {
    name: 'Rohan Mehta',
    email: 'rohan.employee.demo@hrms.local',
    department: 'Operations',
    role: 'Operations Analyst',
    phone: '+91-9000000003',
    location: 'Mumbai',
    about: `${DEMO_TAG} Employee profile for department/role analytics demo.`
  }
];

const demoJobs = [
  {
    title: 'Frontend React Developer (Demo)',
    department: 'Engineering',
    location: 'Remote',
    description: `${DEMO_TAG} Build React interfaces, manage state, optimize performance, and collaborate in Agile teams.`,
    status: 'Open'
  },
  {
    title: 'Data Analyst Intern (Demo)',
    department: 'Analytics',
    location: 'Bengaluru',
    description: `${DEMO_TAG} Work with SQL, dashboards, data cleaning, and business reporting.`,
    status: 'Open'
  }
];

const demoCandidates = [
  {
    name: 'Neha Kapoor',
    email: 'neha.candidate.demo@hrms.local',
    resumeUrl: 'demo://resume/good',
    skills: ['react', 'javascript', 'typescript', 'redux', 'css', 'api integration']
  },
  {
    name: 'Vikram Singh',
    email: 'vikram.candidate.demo@hrms.local',
    resumeUrl: 'demo://resume/weak',
    skills: ['excel', 'ms office', 'communication']
  }
];

const demoApplications = [
  {
    candidateEmail: 'neha.candidate.demo@hrms.local',
    jobTitle: 'Frontend React Developer (Demo)',
    jobDescription: `${DEMO_TAG} Build React interfaces, manage state, optimize performance, and collaborate in Agile teams.`,
    status: 'Shortlisted',
    aiResult: {
      matchScore: 89,
      skillMatches: {
        matched: ['react', 'javascript', 'typescript', 'redux', 'api integration'],
        missing: ['unit testing']
      },
      experienceEvaluation: 'Strong frontend alignment with practical React project experience.',
      reasoning: 'Candidate demonstrates strong overlap with required frontend stack and has project depth in React and API integration. Minor gap exists around formal testing exposure.',
      recommendation: 'Highly Recommended'
    }
  },
  {
    candidateEmail: 'vikram.candidate.demo@hrms.local',
    jobTitle: 'Frontend React Developer (Demo)',
    jobDescription: `${DEMO_TAG} Build React interfaces, manage state, optimize performance, and collaborate in Agile teams.`,
    status: 'Rejected',
    aiResult: {
      matchScore: 34,
      skillMatches: {
        matched: ['communication'],
        missing: ['react', 'javascript', 'typescript', 'redux', 'api integration']
      },
      experienceEvaluation: 'Profile is not aligned to frontend engineering requirements.',
      reasoning: 'Resume lacks core frontend technical skills required for React development and does not show evidence of related hands-on experience.',
      recommendation: 'Rejected'
    }
  }
];

const seedDemoData = async () => {
  try {
    await connectWithRetry();
    console.log('Connected to MongoDB');

    for (const emp of demoEmployees) {
      await Employee.findOneAndUpdate(
        { email: emp.email },
        { $set: emp },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Upserted employees: ${demoEmployees.length}`);

    for (const job of demoJobs) {
      await Job.findOneAndUpdate(
        { title: job.title },
        { $set: job },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Upserted jobs: ${demoJobs.length}`);

    const candidateByEmail = {};
    for (const candidate of demoCandidates) {
      const saved = await Candidate.findOneAndUpdate(
        { email: candidate.email },
        { $set: candidate },
        { upsert: true, new: true, runValidators: true }
      );
      candidateByEmail[candidate.email] = saved;
    }
    console.log(`Upserted candidates: ${demoCandidates.length}`);

    for (const app of demoApplications) {
      const candidate = candidateByEmail[app.candidateEmail];
      if (!candidate) continue;
      await Application.findOneAndUpdate(
        { candidateId: candidate._id, jobTitle: app.jobTitle },
        {
          $set: {
            candidateId: candidate._id,
            jobTitle: app.jobTitle,
            jobDescription: app.jobDescription,
            status: app.status,
            aiResult: app.aiResult
          }
        },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Upserted applications: ${demoApplications.length}`);

    console.log('Demo seed complete.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Demo seed failed:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDemoData();
