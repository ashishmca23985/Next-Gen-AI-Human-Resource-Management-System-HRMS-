const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504]);
const MODEL_CANDIDATES = ['gemini-flash-latest', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const parseGeminiJson = (text) => {
  const cleaned = text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
};

const normalizeResult = (raw) => {
  const matchScore = Number(raw.matchScore ?? 0);
  return {
    matchScore: Math.max(0, Math.min(100, Number.isFinite(matchScore) ? matchScore : 0)),
    skillMatches: {
      matched: Array.isArray(raw?.skillMatches?.matched) ? raw.skillMatches.matched : [],
      missing: Array.isArray(raw?.skillMatches?.missing) ? raw.skillMatches.missing : []
    },
    experienceEvaluation: raw.experienceEvaluation || 'No experience summary generated.',
    reasoning: raw.reasoning || 'No detailed reasoning generated.',
    recommendation: raw.recommendation || 'Shortlist'
  };
};

const evaluateResume = async (resumeText, jobDescription) => {
  const prompt = `
    You are an expert HR Recruiter. Evaluate the following candidate resume against the provided job description.
    
    Job Description:
    ${jobDescription}
    
    Candidate Resume:
    ${resumeText}
    
    Return the evaluation in STRICT JSON format with the following keys:
    {
      "matchScore": (number between 0 and 100),
      "skillMatches": {
        "matched": [list of skills found in both],
        "missing": [list of critical skills missing from resume]
      },
      "experienceEvaluation": (short summary of candidate's experience relevance),
      "reasoning": (detailed natural language explanation of why the candidate got this score),
      "recommendation": (one of: "Highly Recommended", "Shortlist", "Rejected")
    }
  `;

  let lastError = null;

  for (const modelName of MODEL_CANDIDATES) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        const parsed = parseGeminiJson(text);
        return normalizeResult(parsed);
      } catch (error) {
        const statusCode = error?.status;
        lastError = error;
        const retryable = RETRYABLE_STATUS_CODES.has(statusCode);
        const canRetryAttempt = retryable && attempt < 3;
        if (canRetryAttempt) {
          await sleep(800 * attempt);
          continue;
        }
        if (!retryable) {
          break;
        }
      }
    }
  }

  console.error('Gemini AI Error:', lastError);
  const statusCode = lastError?.status;
  const isRetryableFailure = RETRYABLE_STATUS_CODES.has(statusCode);
  const finalError = new Error(
    isRetryableFailure
      ? 'AI service is temporarily busy. Please retry in a few seconds.'
      : 'AI Evaluation failed due to invalid model response.'
  );
  finalError.statusCode = isRetryableFailure ? 503 : 500;
  throw finalError;
};

module.exports = { evaluateResume };
