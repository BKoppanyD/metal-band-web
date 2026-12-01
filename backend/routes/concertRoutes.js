const express = require('express');
const {
  getAllConcerts,
  getConcertById,
  createConcert,
  updateConcert,
  deleteConcert,
  trackConcertClick
} = require('../controllers/concertController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getAllConcerts);
router.get('/:id', getConcertById);
router.post('/:id/click', trackConcertClick);
router.post('/', verifyToken, createConcert);
router.put('/:id', verifyToken, updateConcert);
router.delete('/:id', verifyToken, deleteConcert);

module.exports = router;