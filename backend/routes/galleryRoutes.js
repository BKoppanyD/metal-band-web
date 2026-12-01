const express = require('express');
const {
  getAllGalleryImages,
  createGalleryImages,
  deleteGalleryImage
} = require('../controllers/galleryController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadGallery } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getAllGalleryImages);
router.post('/', verifyToken, uploadGallery.array('images', 12), createGalleryImages);
router.delete('/:id', verifyToken, deleteGalleryImage);

module.exports = router;