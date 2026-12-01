const express = require('express');
const {
  getAnalyticsOverview,
  triggerTestEmail
} = require('../controllers/analyticsController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/overview', verifyToken, getAnalyticsOverview);
router.post('/test-email', verifyToken, triggerTestEmail);

module.exports = router;