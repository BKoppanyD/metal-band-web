const express = require('express');
const {
  getSettings,
  updateSettings,
  uploadHeroVideo,
  deleteHeroVideo
} = require('../controllers/settingsController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadVideo } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getSettings);
router.put('/', verifyToken, updateSettings);
router.post('/hero-video', verifyToken, uploadVideo.single('video'), uploadHeroVideo);
router.delete('/hero-video', verifyToken, deleteHeroVideo);

module.exports = router;