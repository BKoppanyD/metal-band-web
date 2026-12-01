const express = require('express');
const {
  getPoll,
  votePoll,
  createPollOption,
  deletePollOption,
  resetPoll,
  updatePollQuestion
} = require('../controllers/pollController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getPoll);
router.post('/vote', votePoll);
router.post('/options', verifyToken, createPollOption);
router.delete('/options/:id', verifyToken, deletePollOption);
router.post('/reset', verifyToken, resetPoll);
router.put('/question', verifyToken, updatePollQuestion);

module.exports = router;