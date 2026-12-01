const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const { UPLOADS_ROOT, removeLocalUpload } = require('../middleware/uploadMiddleware');

const VALID_ASSET_TYPES = ['logo', 'photo', 'rider', 'stageplot', 'other'];

function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

async function getAllEpkAssets(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, title, asset_type, file_url, file_size_label, description, created_at
       FROM epk_assets
       ORDER BY FIELD(asset_type, 'rider', 'stageplot', 'logo', 'photo', 'other'), id DESC`
    );
    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function createEpkAsset(req, res, next) {
  const uploadedUrl = req.file ? `/uploads/epk/${req.file.filename}` : null;

  try {
    const {
      title,
      asset_type = 'other',
      file_url = '',
      file_size_label = '',
      description = ''
    } = req.body;

    const finalUrl = uploadedUrl || String(file_url).trim();

    if (!title || !title.trim() || !finalUrl) {
      if (uploadedUrl) removeLocalUpload(uploadedUrl);
      return res.status(400).json({
        message: 'A fájl megnevezése és a feltöltött fájl (vagy külső link) megadása kötelező.'
      });
    }

    if (!VALID_ASSET_TYPES.includes(asset_type)) {
      if (uploadedUrl) removeLocalUpload(uploadedUrl);
      return res.status(400).json({
        message: 'Érvénytelen EPK fájltípus.'
      });
    }

    const computedSize = req.file
      ? formatFileSize(req.file.size)
      : String(file_size_label).trim() || null;

    const [result] = await pool.execute(
      `INSERT INTO epk_assets (title, asset_type, file_url, file_size_label, description)
       VALUES (?, ?, ?, ?, ?)`,
      [
        title.trim(),
        asset_type,
        finalUrl,
        computedSize,
        String(description).trim() || null
      ]
    );

    const [createdRows] = await pool.execute(
      `SELECT id, title, asset_type, file_url, file_size_label, description, created_at
       FROM epk_assets
       WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json(createdRows[0]);
  } catch (error) {
    if (uploadedUrl) removeLocalUpload(uploadedUrl);
    return next(error);
  }
}

async function downloadEpkAsset(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT title, file_url FROM epk_assets WHERE id = ? LIMIT 1',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'A keresett EPK fájl nem található.' });
    }

    const asset = rows[0];

    if (/^https?:\/\//i.test(asset.file_url)) {
      return res.redirect(asset.file_url);
    }

    if (!asset.file_url.startsWith('/uploads/')) {
      return res.status(400).json({ message: 'Érvénytelen fájlútvonal.' });
    }

    const relativePath = asset.file_url.replace(/^\/uploads\//, '');
    const absolutePath = path.resolve(UPLOADS_ROOT, relativePath);

    if (!absolutePath.startsWith(path.resolve(UPLOADS_ROOT)) || !fs.existsSync(absolutePath)) {
      return res.status(404).json({ message: 'A fájl nem található a szerveren.' });
    }

    const ext = path.extname(absolutePath);
    const safeTitle = asset.title
      .replace(/[^a-zA-Z0-9áéíóöőúüűÁÉÍÓÖŐÚÜŰ _-]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    const downloadName = `${safeTitle || 'epk-asset'}${ext}`;

    return res.download(absolutePath, downloadName);
  } catch (error) {
    return next(error);
  }
}

async function deleteEpkAsset(req, res, next) {
  try {
    const { id } = req.params;

    const [existingRows] = await pool.execute(
      'SELECT file_url FROM epk_assets WHERE id = ? LIMIT 1',
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'A törölni kívánt EPK anyag nem található.' });
    }

    const fileUrl = existingRows[0].file_url;

    await pool.execute('DELETE FROM epk_assets WHERE id = ?', [id]);

    if (fileUrl) {
      removeLocalUpload(fileUrl);
    }

    return res.status(200).json({
      message: 'EPK anyag sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllEpkAssets,
  createEpkAsset,
  downloadEpkAsset,
  deleteEpkAsset
};