const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  jobTitle: { type: String, required: true },
  jobDescription: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['Pending', 'Shortlisted', 'Interviewing', 'Rejected', 'Accepted'], 
    default: 'Pending' 
  },
  aiResult: {
    matchScore: { type: Number, min: 0, max: 100 },
    skillMatches: {
      matched: [String],
      missing: [String]
    },
    experienceEvaluation: String,
    reasoning: String,
    recommendation: String
  }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);
