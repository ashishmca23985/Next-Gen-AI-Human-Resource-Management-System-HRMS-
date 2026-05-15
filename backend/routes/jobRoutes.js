const express = require('express');
const { createJob, getJobs } = require('../controllers/jobController');
const { verifyToken, authorizeRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', verifyToken, authorizeRole(['Admin', 'HR']), getJobs);
router.post('/', verifyToken, authorizeRole(['Admin', 'HR']), createJob);

module.exports = router;
