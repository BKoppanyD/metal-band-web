const { pool } = require('../config/db');
const { removeLocalUpload } = require('../middleware/uploadMiddleware');

const VALID_CATEGORIES = ['Live', 'Studio', 'Backstage'];

async function getAllGalleryImages(req, res, next) {
  try {
    const { category } = req.query;

    if (category && VALID_CATEGORIES.includes(category)) {
      const [rows] = await pool.execute(
        `SELECT id, image_url, category, caption, event_date, created_at
         FROM gallery_images
         WHERE category = ?
         ORDER BY COALESCE(event_date, DATE(created_at)) DESC, id DESC`,
        [category]
      );
      return res.status(200).json(rows);
    }

    const [rows] = await pool.execute(
      `SELECT id, image_url, category, caption, event_date, created_at
       FROM gallery_images
       ORDER BY COALESCE(event_date, DATE(created_at)) DESC, id DESC`
    );

    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function createGalleryImages(req, res, next) {
  const uploadedFiles = Array.isArray(req.files) ? req.files : [];
  const uploadedUrls = uploadedFiles.map((file) => `/uploads/gallery/${file.filename}`);

  try {
    const {
      category = 'Live',
      caption = '',
      event_date = '',
      image_url = ''
    } = req.body;

    if (!VALID_CATEGORIES.includes(category)) {
      uploadedUrls.forEach(removeLocalUpload);
      return res.status(400).json({
        message: 'Érvénytelen galéria kategória. Engedélyezett: Live, Studio, Backstage.'
      });
    }

    const cleanCaption = String(caption).trim() || null;
    const cleanDate = String(event_date).trim() || null;
    const externalUrl = String(image_url).trim();

    if (uploadedUrls.length === 0 && !externalUrl) {
      return res.status(400).json({
        message: 'Legalább egy képfájl feltöltése vagy egy külső kép URL megadása kötelező.'
      });
    }

    const urlsToInsert = uploadedUrls.length > 0 ? uploadedUrls : [externalUrl];
    const insertedIds = [];

    for (const url of urlsToInsert) {
      const [result] = await pool.execute(
        `INSERT INTO gallery_images (image_url, category, caption, event_date)
         VALUES (?, ?, ?, ?)`,
        [url, category, cleanCaption, cleanDate]
      );
      insertedIds.push(result.insertId);
    }

    const placeholders = insertedIds.map(() => '?').join(', ');
    const [createdRows] = await pool.execute(
      `SELECT id, image_url, category, caption, event_date, created_at
       FROM gallery_images
       WHERE id IN (${placeholders})
       ORDER BY id DESC`,
      insertedIds
    );

    return res.status(201).json(createdRows);
  } catch (error) {
    uploadedUrls.forEach(removeLocalUpload);
    return next(error);
  }
}

async function deleteGalleryImage(req, res, next) {
  try {
    const { id } = req.params;

    const [existingRows] = await pool.execute(
      'SELECT image_url FROM gallery_images WHERE id = ? LIMIT 1',
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'A törölni kívánt kép nem található.' });
    }

    const imageUrl = existingRows[0].image_url;

    await pool.execute('DELETE FROM gallery_images WHERE id = ?', [id]);

    if (imageUrl) {
      removeLocalUpload(imageUrl);
    }

    return res.status(200).json({
      message: 'Galériakép sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllGalleryImages,
  createGalleryImages,
  deleteGalleryImage
};