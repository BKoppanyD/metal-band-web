const express = require('express');
const {
  createMessage,
  getAllMessages,
  markMessageReadStatus,
  deleteMessage
} = require('../controllers/messageController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', createMessage);
router.get('/', verifyToken, getAllMessages);
router.patch('/:id/read', verifyToken, markMessageReadStatus);
router.delete('/:id', verifyToken, deleteMessage);

module.exports = router;