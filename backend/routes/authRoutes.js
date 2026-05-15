const express = require('express');
const { registerUser, getMe } = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', verifyToken, registerUser);
router.get('/me', verifyToken, getMe);

module.exports = router;
