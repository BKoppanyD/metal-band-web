const { pool } = require('../config/db');
const { removeLocalUpload } = require('../middleware/uploadMiddleware');

async function getAllTracks(req, res, next) {
  try {
    const { release_id } = req.query;

    if (release_id) {
      const [rows] = await pool.execute(
        `SELECT t.id, t.release_id, t.track_number, t.title, t.duration, t.audio_url,
                t.tuning, t.credits, t.story, t.lyrics, t.created_at,
                r.title AS release_title, r.cover_url AS release_cover_url
         FROM tracks t
         INNER JOIN releases r ON r.id = t.release_id
         WHERE t.release_id = ?
         ORDER BY t.track_number ASC, t.id ASC`,
        [release_id]
      );
      return res.status(200).json(rows);
    }

    const [rows] = await pool.execute(
      `SELECT t.id, t.release_id, t.track_number, t.title, t.duration, t.audio_url,
              t.tuning, t.credits, t.story, t.lyrics, t.created_at,
              r.title AS release_title, r.cover_url AS release_cover_url
       FROM tracks t
       INNER JOIN releases r ON r.id = t.release_id
       ORDER BY r.release_year DESC, t.release_id DESC, t.track_number ASC, t.id ASC`
    );

    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function getTracksByRelease(req, res, next) {
  try {
    const { releaseId } = req.params;

    const [rows] = await pool.execute(
      `SELECT t.id, t.release_id, t.track_number, t.title, t.duration, t.audio_url,
              t.tuning, t.credits, t.story, t.lyrics, t.created_at,
              r.title AS release_title, r.cover_url AS release_cover_url
       FROM tracks t
       INNER JOIN releases r ON r.id = t.release_id
       WHERE t.release_id = ?
       ORDER BY t.track_number ASC, t.id ASC`,
      [releaseId]
    );

    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function createTrack(req, res, next) {
  try {
    const {
      release_id,
      track_number = 1,
      title,
      duration = '03:45',
      audio_url = '',
      tuning = '',
      credits = '',
      story = '',
      lyrics = ''
    } = req.body;

    const uploadedAudioUrl = req.file ? `/uploads/audio/${req.file.filename}` : null;

    if (!release_id || !title || !title.trim()) {
      if (uploadedAudioUrl) removeLocalUpload(uploadedAudioUrl);
      return res.status(400).json({
        message: 'A kiadvány azonosítója és a dal címe kötelező.'
      });
    }

    const [releaseRows] = await pool.execute(
      'SELECT id FROM releases WHERE id = ? LIMIT 1',
      [release_id]
    );

    if (releaseRows.length === 0) {
      if (uploadedAudioUrl) removeLocalUpload(uploadedAudioUrl);
      return res.status(404).json({
        message: 'A kiválasztott kiadvány nem található.'
      });
    }

    const finalAudioUrl =
      uploadedAudioUrl || (audio_url && audio_url.trim() !== '' ? audio_url.trim() : null);

    const parsedTrackNumber = Number(track_number) > 0 ? Number(track_number) : 1;

    const [result] = await pool.execute(
      `INSERT INTO tracks
        (release_id, track_number, title, duration, audio_url, tuning, credits, story, lyrics)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(release_id),
        parsedTrackNumber,
        title.trim(),
        duration && duration.trim() ? duration.trim() : '03:45',
        finalAudioUrl,
        tuning && tuning.trim() ? tuning.trim() : null,
        credits && credits.trim() ? credits.trim() : null,
        story && story.trim() ? story.trim() : null,
        lyrics && lyrics.trim() ? lyrics.trim() : null
      ]
    );

    const [createdRows] = await pool.execute(
      `SELECT t.id, t.release_id, t.track_number, t.title, t.duration, t.audio_url,
              t.tuning, t.credits, t.story, t.lyrics, t.created_at,
              r.title AS release_title, r.cover_url AS release_cover_url
       FROM tracks t
       INNER JOIN releases r ON r.id = t.release_id
       WHERE t.id = ? LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json(createdRows[0]);
  } catch (error) {
    if (req.file) {
      removeLocalUpload(`/uploads/audio/${req.file.filename}`);
    }
    return next(error);
  }
}

async function updateTrack(req, res, next) {
  try {
    const { id } = req.params;
    const uploadedAudioUrl = req.file ? `/uploads/audio/${req.file.filename}` : null;

    const [existingRows] = await pool.execute(
      'SELECT * FROM tracks WHERE id = ? LIMIT 1',
      [id]
    );

    if (existingRows.length === 0) {
      if (uploadedAudioUrl) removeLocalUpload(uploadedAudioUrl);
      return res.status(404).json({
        message: 'A módosítani kívánt dal nem található.'
      });
    }

    const current = existingRows[0];
    const {
      track_number,
      title,
      duration,
      audio_url,
      remove_audio,
      tuning,
      credits,
      story,
      lyrics
    } = req.body;

    if (!title || !title.trim()) {
      if (uploadedAudioUrl) removeLocalUpload(uploadedAudioUrl);
      return res.status(400).json({
        message: 'A dal címe kötelező.'
      });
    }

    let nextAudioUrl = current.audio_url;
    let shouldRemoveOldFile = false;

    if (uploadedAudioUrl) {
      nextAudioUrl = uploadedAudioUrl;
      shouldRemoveOldFile = true;
    } else if (remove_audio === 'true' || remove_audio === true) {
      nextAudioUrl = null;
      shouldRemoveOldFile = true;
    } else if (audio_url !== undefined) {
      const trimmedUrl = String(audio_url).trim();
      nextAudioUrl = trimmedUrl !== '' ? trimmedUrl : null;
      if (current.audio_url && current.audio_url !== nextAudioUrl) {
        shouldRemoveOldFile = true;
      }
    }

    const parsedTrackNumber =
      Number(track_number) > 0 ? Number(track_number) : current.track_number;

    await pool.execute(
      `UPDATE tracks SET
        track_number = ?,
        title = ?,
        duration = ?,
        audio_url = ?,
        tuning = ?,
        credits = ?,
        story = ?,
        lyrics = ?
       WHERE id = ?`,
      [
        parsedTrackNumber,
        title.trim(),
        duration && duration.trim() ? duration.trim() : current.duration,
        nextAudioUrl,
        tuning !== undefined ? (tuning.trim() || null) : current.tuning,
        credits !== undefined ? (credits.trim() || null) : current.credits,
        story !== undefined ? (story.trim() || null) : current.story,
        lyrics !== undefined ? (lyrics.trim() || null) : current.lyrics,
        id
      ]
    );

    if (shouldRemoveOldFile && current.audio_url && current.audio_url !== nextAudioUrl) {
      removeLocalUpload(current.audio_url);
    }

    const [updatedRows] = await pool.execute(
      `SELECT t.id, t.release_id, t.track_number, t.title, t.duration, t.audio_url,
              t.tuning, t.credits, t.story, t.lyrics, t.created_at,
              r.title AS release_title, r.cover_url AS release_cover_url
       FROM tracks t
       INNER JOIN releases r ON r.id = t.release_id
       WHERE t.id = ? LIMIT 1`,
      [id]
    );

    return res.status(200).json(updatedRows[0]);
  } catch (error) {
    if (req.file) {
      removeLocalUpload(`/uploads/audio/${req.file.filename}`);
    }
    return next(error);
  }
}

async function deleteTrack(req, res, next) {
  try {
    const { id } = req.params;

    const [existingRows] = await pool.execute(
      'SELECT audio_url FROM tracks WHERE id = ? LIMIT 1',
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: 'A törölni kívánt dal nem található.'
      });
    }

    const audioUrl = existingRows[0].audio_url;

    await pool.execute('DELETE FROM tracks WHERE id = ?', [id]);

    if (audioUrl) {
      removeLocalUpload(audioUrl);
    }

    return res.status(200).json({
      message: 'Dal sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllTracks,
  getTracksByRelease,
  createTrack,
  updateTrack,
  deleteTrack
};