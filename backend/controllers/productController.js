const { pool } = require('../config/db');
const { removeLocalUpload } = require('../middleware/uploadMiddleware');

const VALID_CATEGORIES = ['tshirt', 'hoodie', 'music', 'accessory'];
const VALID_AVAILABILITY = ['available', 'limited', 'sold_out'];

function parseBoolean(value, fallback = true) {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1' || value === 1) return true;
  if (value === 'false' || value === '0' || value === 0) return false;
  return fallback;
}

function parsePositiveInt(value, fallback = -1) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.floor(num);
}

function normalizeBuyUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

async function getAllProducts(req, res, next) {
  try {
    const includeInactive = req.query.all === 'true';
    const sql = includeInactive
      ? `SELECT id, name, category, price, description, image_url, buy_url, availability, is_active, created_at
         FROM products
         ORDER BY created_at DESC, id DESC`
      : `SELECT id, name, category, price, description, image_url, buy_url, availability, is_active, created_at
         FROM products
         WHERE is_active = 1
         ORDER BY created_at DESC, id DESC`;

    const [rows] = await pool.execute(sql);
    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function getProductById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      `SELECT id, name, category, price, description, image_url, buy_url, availability, is_active, created_at
       FROM products
       WHERE id = ? LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'A keresett merch termék nem található.' });
    }

    return res.status(200).json(rows[0]);
  } catch (error) {
    return next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    const {
      name,
      category = 'tshirt',
      price,
      description = '',
      image_url = '',
      buy_url = '',
      availability = 'available',
      is_active = true
    } = req.body;

    const uploadedImageUrl = req.file ? `/uploads/merch/${req.file.filename}` : null;
    const finalImageUrl = uploadedImageUrl || String(image_url).trim();
    const finalBuyUrl = normalizeBuyUrl(buy_url);

    if (!name || !name.trim() || !price || !finalImageUrl || !finalBuyUrl) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({
        message:
          'A terméknév, az ár, a vásárlási link és a termékkép (fájl vagy URL) megadása kötelező.'
      });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'Érvénytelen termékkategória.' });
    }

    if (!VALID_AVAILABILITY.includes(availability)) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'Érvénytelen elérhetőségi státusz.' });
    }

    const parsedPrice = parsePositiveInt(price);
    if (parsedPrice <= 0) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'Az árnak pozitív egész számnak kell lennie.' });
    }

    const activeFlag = parseBoolean(is_active, true);

    const [result] = await pool.execute(
      `INSERT INTO products (
        name, category, price, description, image_url, buy_url, availability, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        category,
        parsedPrice,
        String(description).trim() || null,
        finalImageUrl,
        finalBuyUrl,
        availability,
        activeFlag ? 1 : 0
      ]
    );

    const [createdRows] = await pool.execute(
      `SELECT id, name, category, price, description, image_url, buy_url, availability, is_active, created_at
       FROM products
       WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json(createdRows[0]);
  } catch (error) {
    if (req.file) {
      removeLocalUpload(`/uploads/merch/${req.file.filename}`);
    }
    return next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const uploadedImageUrl = req.file ? `/uploads/merch/${req.file.filename}` : null;

    const [existingRows] = await pool.execute(
      'SELECT * FROM products WHERE id = ? LIMIT 1',
      [id]
    );

    if (existingRows.length === 0) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(404).json({ message: 'A módosítani kívánt termék nem található.' });
    }

    const current = existingRows[0];
    const {
      name,
      category,
      price,
      description,
      image_url,
      buy_url,
      availability,
      is_active
    } = req.body;

    if (!name || !name.trim()) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'A terméknév megadása kötelező.' });
    }

    const nextCategory = category || current.category;
    if (!VALID_CATEGORIES.includes(nextCategory)) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'Érvénytelen termékkategória.' });
    }

    const nextAvailability = availability || current.availability || 'available';
    if (!VALID_AVAILABILITY.includes(nextAvailability)) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'Érvénytelen elérhetőségi státusz.' });
    }

    const parsedPrice = parsePositiveInt(price ?? current.price);
    if (parsedPrice <= 0) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'Érvénytelen ár.' });
    }

    const nextBuyUrl =
      buy_url !== undefined ? normalizeBuyUrl(buy_url) : current.buy_url;
    if (!nextBuyUrl) {
      if (uploadedImageUrl) removeLocalUpload(uploadedImageUrl);
      return res.status(400).json({ message: 'A vásárlási link megadása kötelező.' });
    }

    let nextImageUrl = current.image_url;
    let shouldDeleteOldImage = false;

    if (uploadedImageUrl) {
      nextImageUrl = uploadedImageUrl;
      shouldDeleteOldImage = true;
    } else if (image_url !== undefined && String(image_url).trim() !== '') {
      nextImageUrl = String(image_url).trim();
      if (current.image_url !== nextImageUrl) {
        shouldDeleteOldImage = true;
      }
    }

    const activeFlag = parseBoolean(is_active, Boolean(current.is_active));

    await pool.execute(
      `UPDATE products SET
        name = ?,
        category = ?,
        price = ?,
        description = ?,
        image_url = ?,
        buy_url = ?,
        availability = ?,
        is_active = ?
       WHERE id = ?`,
      [
        name.trim(),
        nextCategory,
        parsedPrice,
        description !== undefined ? (String(description).trim() || null) : current.description,
        nextImageUrl,
        nextBuyUrl,
        nextAvailability,
        activeFlag ? 1 : 0,
        id
      ]
    );

    if (shouldDeleteOldImage && current.image_url && current.image_url !== nextImageUrl) {
      removeLocalUpload(current.image_url);
    }

    const [updatedRows] = await pool.execute(
      `SELECT id, name, category, price, description, image_url, buy_url, availability, is_active, created_at
       FROM products
       WHERE id = ? LIMIT 1`,
      [id]
    );

    return res.status(200).json(updatedRows[0]);
  } catch (error) {
    if (req.file) {
      removeLocalUpload(`/uploads/merch/${req.file.filename}`);
    }
    return next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.execute(
      'SELECT image_url FROM products WHERE id = ? LIMIT 1',
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'A törölni kívánt termék nem található.' });
    }

    const imageUrl = existingRows[0].image_url;
    await pool.execute('DELETE FROM products WHERE id = ?', [id]);

    if (imageUrl) {
      removeLocalUpload(imageUrl);
    }

    return res.status(200).json({
      message: 'Termék sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};