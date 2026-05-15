const { AppError } = require('../middleware/errorMiddleware');

const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY;
if (!ASSEMBLYAI_API_KEY) {
  console.warn('Warning: ASSEMBLYAI_API_KEY is not set. Voice transcription will fail without it.');
}

const uploadAudioBuffer = async (buffer, filename = 'audio.wav') => {
  if (!ASSEMBLYAI_API_KEY) {
    throw new AppError('AssemblyAI API key is missing', 500);
  }

  const response = await fetch('https://api.assemblyai.com/v2/upload', {
    method: 'POST',
    headers: {
      authorization: ASSEMBLYAI_API_KEY,
      'content-type': 'application/octet-stream',
    },
    body: buffer
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new AppError(`AssemblyAI upload error: ${errorText}`, response.status);
  }

  const data = await response.json();
  return data.upload_url;
};

const createTranscription = async (audioUrl) => {
  const response = await fetch('https://api.assemblyai.com/v2/transcript', {
    method: 'POST',
    headers: {
      authorization: ASSEMBLYAI_API_KEY,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
    audio_url: audioUrl,
    speech_models: ['universal-2'],
    format_text: true
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new AppError(`AssemblyAI transcription creation failed: ${errorText}`, response.status);
  }

  const data = await response.json();
  return data.id;
};

const getTranscription = async (transcriptId) => {
  const response = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
    method: 'GET',
    headers: {
      authorization: ASSEMBLYAI_API_KEY
    }
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new AppError(`AssemblyAI transcript retrieval failed: ${errorText}`, response.status);
  }

  return response.json();
};

const waitForTranscription = async (transcriptId) => {
  const maxAttempts = 20;
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  let attempts = 0;
  while (attempts < maxAttempts) {
    const transcript = await getTranscription(transcriptId);
    if (transcript.status === 'completed') {
      return transcript;
    }
    if (transcript.status === 'error') {
      throw new AppError(`Transcription processing failed: ${transcript.error}`, 500);
    }
    await delay(2500);
    attempts += 1;
  }

  throw new AppError('Transcription timed out. Please try again with a shorter audio file.', 504);
};

module.exports = {
  uploadAudioBuffer,
  createTranscription,
  waitForTranscription
};
