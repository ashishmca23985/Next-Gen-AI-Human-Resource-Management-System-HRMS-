const mongoose = require('mongoose');

const voiceScreeningSchema = new mongoose.Schema({
  candidateName: {
    type: String,
    required: true
  },
  candidateEmail: {
    type: String,
    required: true
  },
  jobTitle: {
    type: String,
    default: ''
  },
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  audioUrl: String,
  transcript: String,
  durationSeconds: Number,
  status: {
    type: String,
    enum: ['Processing', 'Completed', 'Failed'],
    default: 'Processing'
  },
  analysis: {
    communicationQuality: Number,
    confidence: Number,
    technicalMatch: Number,
    sentiment: String,
    summary: String,
    recommendation: String,
    strengths: [String],
    opportunities: [String]
  }
}, { timestamps: true });

module.exports = mongoose.model('VoiceScreening', voiceScreeningSchema);
