const express = require('express');
const {
  getAllReleases,
  createRelease,
  deleteRelease
} = require('../controllers/releaseController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadCover } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getAllReleases);
router.post('/', verifyToken, uploadCover.single('cover'), createRelease);
router.delete('/:id', verifyToken, deleteRelease);

module.exports = router;