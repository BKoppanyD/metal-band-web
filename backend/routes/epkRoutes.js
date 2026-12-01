const express = require('express');
const {
  getAllEpkAssets,
  createEpkAsset,
  downloadEpkAsset,
  deleteEpkAsset
} = require('../controllers/epkController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadEpk } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/assets', getAllEpkAssets);
router.get('/assets/:id/download', downloadEpkAsset);
router.post('/assets', verifyToken, uploadEpk.single('file'), createEpkAsset);
router.delete('/assets/:id', verifyToken, deleteEpkAsset);

module.exports = router;