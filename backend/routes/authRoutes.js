const express = require('express');
const { login, getMe } = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', login);
router.get('/me', verifyToken, getMe);

module.exports = router;