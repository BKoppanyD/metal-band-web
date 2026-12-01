const { pool } = require('../config/db');
const { removeLocalUpload } = require('../middleware/uploadMiddleware');

const VALID_TYPES = ['Single', 'EP', 'Album'];

async function getAllReleases(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT r.id, r.title, r.release_type, r.release_year, r.cover_url,
              r.spotify_embed_url, r.youtube_embed_url, r.created_at,
              (SELECT COUNT(*) FROM tracks t WHERE t.release_id = r.id) AS track_count
       FROM releases r
       ORDER BY r.release_year DESC, r.id DESC`
    );
    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function createRelease(req, res, next) {
  try {
    const {
      title,
      release_type = 'Single',
      release_year,
      cover_url = '',
      spotify_embed_url = null,
      youtube_embed_url = null
    } = req.body;

    const uploadedCoverUrl = req.file ? `/uploads/covers/${req.file.filename}` : null;
    const finalCoverUrl = uploadedCoverUrl || cover_url.trim();

    if (!title || !release_year || !finalCoverUrl) {
      if (uploadedCoverUrl) removeLocalUpload(uploadedCoverUrl);
      return res.status(400).json({
        message: 'A cím, a megjelenési év és a borítókép (fájl vagy URL) megadása kötelező.'
      });
    }

    if (!VALID_TYPES.includes(release_type)) {
      if (uploadedCoverUrl) removeLocalUpload(uploadedCoverUrl);
      return res.status(400).json({
        message: 'Érvénytelen kiadvány típus. Engedélyezett értékek: Single, EP, Album.'
      });
    }

    const parsedYear = Number(release_year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
      if (uploadedCoverUrl) removeLocalUpload(uploadedCoverUrl);
      return res.status(400).json({
        message: 'Érvénytelen megjelenési év.'
      });
    }

    const cleanSpotify =
      spotify_embed_url && spotify_embed_url.trim() !== ''
        ? spotify_embed_url.trim()
        : null;
    const cleanYoutube =
      youtube_embed_url && youtube_embed_url.trim() !== ''
        ? youtube_embed_url.trim()
        : null;

    const [result] = await pool.execute(
      'INSERT INTO releases (title, release_type, release_year, cover_url, spotify_embed_url, youtube_embed_url) VALUES (?, ?, ?, ?, ?, ?)',
      [
        title.trim(),
        release_type,
        parsedYear,
        finalCoverUrl,
        cleanSpotify,
        cleanYoutube
      ]
    );

    const [createdRows] = await pool.execute(
      `SELECT r.id, r.title, r.release_type, r.release_year, r.cover_url,
              r.spotify_embed_url, r.youtube_embed_url, r.created_at,
              0 AS track_count
       FROM releases r
       WHERE r.id = ?`,
      [result.insertId]
    );

    return res.status(201).json(createdRows[0]);
  } catch (error) {
    if (req.file) {
      removeLocalUpload(`/uploads/covers/${req.file.filename}`);
    }
    return next(error);
  }
}

async function deleteRelease(req, res, next) {
  try {
    const { id } = req.params;

    const [existingRows] = await pool.execute(
      'SELECT cover_url FROM releases WHERE id = ? LIMIT 1',
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'A törölni kívánt kiadvány nem található.' });
    }

    const [trackRows] = await pool.execute(
      'SELECT audio_url FROM tracks WHERE release_id = ?',
      [id]
    );

    const coverUrl = existingRows[0].cover_url || '';

    await pool.execute('DELETE FROM releases WHERE id = ?', [id]);

    if (coverUrl) {
      removeLocalUpload(coverUrl);
    }

    trackRows.forEach((track) => {
      if (track.audio_url) {
        removeLocalUpload(track.audio_url);
      }
    });

    return res.status(200).json({
      message: 'Kiadvány sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllReleases,
  createRelease,
  deleteRelease
};