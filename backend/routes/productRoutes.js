const express = require('express');
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadMerch } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.post('/', verifyToken, uploadMerch.single('image'), createProduct);
router.put('/:id', verifyToken, uploadMerch.single('image'), updateProduct);
router.delete('/:id', verifyToken, deleteProduct);

module.exports = router;