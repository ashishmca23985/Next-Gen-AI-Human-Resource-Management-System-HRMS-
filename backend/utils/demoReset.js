require('dotenv').config();
const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Job = require('../models/Job');
const Candidate = require('../models/Candidate');
const Application = require('../models/Application');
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

const demoEmployeeEmails = [
  'aarav.employee.demo@hrms.local',
  'priya.employee.demo@hrms.local',
  'rohan.employee.demo@hrms.local',
  'employee.demo@hrms.local'
];

const demoCandidateEmails = [
  'neha.candidate.demo@hrms.local',
  'vikram.candidate.demo@hrms.local'
];

const demoJobTitles = [
  'Frontend React Developer (Demo)',
  'Data Analyst Intern (Demo)'
];

const resetDemoData = async () => {
  try {
    await connectWithRetry();
    console.log('Connected to MongoDB');

    const candidates = await Candidate.find({ email: { $in: demoCandidateEmails } }, '_id');
    const candidateIds = candidates.map((c) => c._id);

    const deletedApplications = await Application.deleteMany({
      $or: [
        { candidateId: { $in: candidateIds } },
        { jobTitle: { $in: demoJobTitles } }
      ]
    });
    const deletedCandidates = await Candidate.deleteMany({ email: { $in: demoCandidateEmails } });
    const deletedJobs = await Job.deleteMany({ title: { $in: demoJobTitles } });
    const deletedEmployees = await Employee.deleteMany({ email: { $in: demoEmployeeEmails } });

    console.log(`Deleted applications: ${deletedApplications.deletedCount}`);
    console.log(`Deleted candidates: ${deletedCandidates.deletedCount}`);
    console.log(`Deleted jobs: ${deletedJobs.deletedCount}`);
    console.log(`Deleted employees: ${deletedEmployees.deletedCount}`);
    console.log('Demo reset complete.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Demo reset failed:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

resetDemoData();
