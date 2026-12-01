const express = require('express');
const {
  subscribe,
  getAllSubscribers,
  deleteSubscriber,
  exportSubscribersCsv
} = require('../controllers/subscriberController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', subscribe);
router.get('/', verifyToken, getAllSubscribers);
router.get('/export', verifyToken, exportSubscribersCsv);
router.delete('/:id', verifyToken, deleteSubscriber);

module.exports = router;