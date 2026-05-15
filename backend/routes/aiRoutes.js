const express = require('express');
const multer = require('multer');
const { submitApplication, getApplications } = require('../controllers/aiController');
const { submitVoiceScreening, getVoiceScreenings } = require('../controllers/voiceScreeningController');
const { verifyToken, authorizeRole } = require('../middleware/authMiddleware');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/evaluate', verifyToken, authorizeRole(['Admin', 'HR']), upload.single('resume'), submitApplication);
router.post('/voice-screening', verifyToken, authorizeRole(['Admin', 'HR']), upload.single('audio'), submitVoiceScreening);
router.get('/applications', verifyToken, authorizeRole(['Admin', 'HR']), getApplications);
router.get('/voice-screenings', verifyToken, authorizeRole(['Admin', 'HR']), getVoiceScreenings);

module.exports = router;
