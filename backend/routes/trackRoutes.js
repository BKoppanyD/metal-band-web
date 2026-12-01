const express = require('express');
const {
  getAllTracks,
  getTracksByRelease,
  createTrack,
  updateTrack,
  deleteTrack
} = require('../controllers/trackController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadAudio } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getAllTracks);
router.get('/release/:releaseId', getTracksByRelease);
router.post('/', verifyToken, uploadAudio.single('audio'), createTrack);
router.put('/:id', verifyToken, uploadAudio.single('audio'), updateTrack);
router.delete('/:id', verifyToken, deleteTrack);

module.exports = router;