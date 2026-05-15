const Candidate = require('../models/Candidate');
const Application = require('../models/Application');
const extractTextFromPDF = require('../utils/pdfParser');
const { evaluateResume } = require('../services/geminiService');
const { AppError } = require('../middleware/errorMiddleware');

const submitApplication = async (req, res, next) => {
  const { name, email, jobTitle, jobDescription, resumeUrl } = req.body;
  const file = req.file;

  if (!name || !email || !jobTitle || !jobDescription) {
    return next(new AppError('name, email, jobTitle and jobDescription are required', 400));
  }

  if (!file && !resumeUrl) {
    return next(new AppError('Please provide a resume file or URL', 400));
  }

  try {
    let resumeText = '';
    if (file) {
      resumeText = await extractTextFromPDF(file.buffer);
    }

    // Call AI Evaluation
    const aiResult = await evaluateResume(resumeText, jobDescription);

    // Save Candidate
    let candidate = await Candidate.findOne({ email });
    if (!candidate) {
      candidate = await Candidate.create({
        name,
        email,
        resumeUrl: resumeUrl || 'local_upload', // In real app, upload buffer to Firebase Storage first
        skills: aiResult.skillMatches.matched
      });
    } else {
      candidate.name = name;
      candidate.resumeUrl = resumeUrl || candidate.resumeUrl;
      candidate.skills = aiResult.skillMatches?.matched || candidate.skills;
      await candidate.save();
    }

    // Save Application
    const application = await Application.create({
      candidateId: candidate._id,
      jobTitle,
      jobDescription,
      aiResult
    });

    res.status(201).json({
      message: 'Application processed successfully',
      aiResult,
      applicationId: application._id
    });
  } catch (error) {
    next(new AppError(error.message, error.statusCode || 500));
  }
};

const getApplications = async (req, res, next) => {
  try {
    const applications = await Application.find().populate('candidateId').sort('-createdAt');
    res.status(200).json(applications);
  } catch (error) {
    next(new AppError(error.message, error.statusCode || 500));
  }
};

module.exports = { submitApplication, getApplications };
