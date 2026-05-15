const confidenceKeywords = [
  'confident', 'confidently', 'sure', 'certain', 'definitely', 'absolutely', 'strong', 'clear', 'focused', 'prepared'
];
const uncertaintyKeywords = [
  'maybe', 'perhaps', 'kind of', 'sort of', 'probably', 'might', 'could', 'I think', 'I guess'
];
const fillerWords = [
  'um', 'uh', 'like', 'you know', 'so', 'actually', 'basically', 'right', 'well', 'okay', 'honestly'
];
const technicalKeywords = [
  'javascript', 'react', 'node', 'express', 'mongodb', 'api', 'sql', 'python', 'java', 'cloud', 'aws', 'docker',
  'git', 'testing', 'debug', 'automation', 'design', 'algorithm', 'data', 'frontend', 'backend'
];

const normalizeNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

const countMatches = (text, list) => {
  return list.reduce((count, term) => {
    const regex = new RegExp(`\\b${term.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'gi');
    return count + (text.match(regex)?.length || 0);
  }, 0);
};

const splitSentences = (text) => {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
};

const getSentiment = (text) => {
  const positive = ['excellent', 'strong', 'great', 'happy', 'good', 'confident', 'well', 'positive', 'improve'];
  const negative = ['weak', 'poor', 'struggle', 'difficult', 'problem', 'unsure', 'lack', 'not confident'];
  const positiveScore = countMatches(text, positive);
  const negativeScore = countMatches(text, negative);
  if (positiveScore >= negativeScore + 2) return 'Positive';
  if (negativeScore >= positiveScore + 2) return 'Needs Improvement';
  return 'Neutral';
};

const summarizeTranscript = (text) => {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return 'No sufficient transcript content to summarize.';
  return sentences.slice(0, 2).join(' ');
};

const analyzeTranscript = (transcript, jobTitle = '') => {
  const normalizedText = transcript.toLowerCase();
  const totalWords = normalizedText.split(/\s+/).filter(Boolean).length || 1;
  const sentenceCount = splitSentences(transcript).length || 1;
  const fillerCount = countMatches(normalizedText, fillerWords);
  const uncertaintyCount = countMatches(normalizedText, uncertaintyKeywords);
  const confidenceCount = countMatches(normalizedText, confidenceKeywords);
  const technicalCount = countMatches(normalizedText, technicalKeywords);

  const fillerRatio = Math.min(1, fillerCount / Math.max(5, totalWords));
  const clarityScore = Math.max(0, 100 - fillerRatio * 70 - (Math.abs(sentenceCount - totalWords / 15) * 2));
  const confidenceScore = Math.max(0, Math.min(100, 40 + confidenceCount * 8 - uncertaintyCount * 5));
  const technicalMatchScore = Math.max(0, Math.min(100, (technicalCount / 5) * 100));

  const overallScore = Math.round((clarityScore * 0.4) + (confidenceScore * 0.35) + (technicalMatchScore * 0.25));
  const sentiment = getSentiment(normalizedText);

  const strengths = [];
  const opportunities = [];

  if (confidenceScore > 70) strengths.push('Clear confidence and delivery');
  if (clarityScore > 65) strengths.push('Strong communication clarity');
  if (technicalMatchScore > 50) strengths.push('Relevant technical language');
  if (sentiment === 'Positive') strengths.push('Positive tone and professionalism');

  if (fillerRatio > 0.12) opportunities.push('Reduce filler words for sharper delivery');
  if (confidenceScore < 60) opportunities.push('Share more decisive examples to boost confidence');
  if (technicalMatchScore < 30) opportunities.push('Add specific technical keywords or tools');

  const recommendation = overallScore >= 70
    ? 'Highly Recommended'
    : overallScore >= 45
      ? 'Shortlist'
      : 'Further Review';

  return {
    communicationQuality: Math.round(clarityScore),
    confidence: Math.round(confidenceScore),
    technicalMatch: Math.round(technicalMatchScore),
    sentiment,
    summary: summarizeTranscript(transcript),
    recommendation,
    strengths: strengths.length ? strengths : ['Communicates clearly with room to improve.'],
    opportunities: opportunities.length ? opportunities : ['Focus on stronger technical examples and confidence.']
  };
};

module.exports = { analyzeTranscript };
