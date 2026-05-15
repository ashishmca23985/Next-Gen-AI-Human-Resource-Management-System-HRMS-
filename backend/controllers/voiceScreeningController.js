const VoiceScreening = require('../models/VoiceScreening');
const User = require('../models/User');
const { uploadAudioBuffer, createTranscription, waitForTranscription } = require('../services/assemblyaiService');
const { analyzeTranscript } = require('../services/voiceAnalysisService');
const { AppError } = require('../middleware/errorMiddleware');

const submitVoiceScreening = async (req, res, next) => {
  const { candidateName, candidateEmail, jobTitle = '' } = req.body;
  const file = req.file;

  if (!candidateName || !candidateEmail) {
    return next(new AppError('candidateName and candidateEmail are required', 400));
  }

  if (!file) {
    return next(new AppError('Audio file is required for voice screening', 400));
  }

  try {
    const requester = await User.findOne({ uid: req.user.uid });
    if (!requester) {
      return next(new AppError('Recruiter not found', 404));
    }

    const screening = await VoiceScreening.create({
      candidateName,
      candidateEmail,
      jobTitle,
      recruiterId: requester._id,
      status: 'Processing'
    });

    const audioUrl = await uploadAudioBuffer(file.buffer, file.originalname);
    const transcriptId = await createTranscription(audioUrl);
    const transcriptResult = await waitForTranscription(transcriptId);
    const analysis = analyzeTranscript(transcriptResult.text || '', jobTitle);

    screening.audioUrl = audioUrl;
    screening.transcript = transcriptResult.text || '';
    screening.durationSeconds = transcriptResult.audio_duration || 0;
    screening.analysis = analysis;
    screening.status = 'Completed';
    await screening.save();

    res.status(201).json(screening);
  } catch (error) {
    console.error('Voice screening error:', error);
    if (error instanceof AppError) {
      return next(error);
    }

    next(new AppError(error.message || 'Voice screening failed', 500));
  }
};

const getVoiceScreenings = async (req, res, next) => {
  try {
    const screenings = await VoiceScreening.find().populate('recruiterId', 'email');
    res.status(200).json(screenings);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

module.exports = {
  submitVoiceScreening,
  getVoiceScreenings
};
