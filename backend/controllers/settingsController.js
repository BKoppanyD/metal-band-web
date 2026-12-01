const { pool } = require('../config/db');
const { removeLocalUpload } = require('../middleware/uploadMiddleware');

async function ensureSettingsRow() {
  const [rows] = await pool.execute('SELECT * FROM site_settings WHERE id = 1 LIMIT 1');
  if (rows.length > 0) {
    return rows[0];
  }

  await pool.execute('INSERT IGNORE INTO site_settings (id) VALUES (1)');
  const [createdRows] = await pool.execute('SELECT * FROM site_settings WHERE id = 1 LIMIT 1');
  return createdRows[0];
}

function normalizeMysqlDateTime(value) {
  if (!value || String(value).trim() === '') return null;
  const trimmed = String(value).trim();
  // Támogatja a HTML datetime-local ("YYYY-MM-DDTHH:mm") és MySQL formátumot is
  const formatted = trimmed.replace('T', ' ');
  return formatted.length === 16 ? `${formatted}:00` : formatted;
}

async function getSettings(req, res, next) {
  try {
    const settings = await ensureSettingsRow();
    return res.status(200).json(settings);
  } catch (error) {
    return next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const current = await ensureSettingsRow();
    const body = req.body || {};

    const countdownEnabled =
      typeof body.countdown_enabled === 'boolean'
        ? body.countdown_enabled
        : body.countdown_enabled !== undefined
        ? Boolean(Number(body.countdown_enabled))
        : Boolean(current.countdown_enabled);

    const nextValues = {
      hero_video_url:
        body.hero_video_url !== undefined
          ? body.hero_video_url
            ? String(body.hero_video_url).trim()
            : null
          : current.hero_video_url,
      countdown_enabled: countdownEnabled ? 1 : 0,
      countdown_title_hu:
        body.countdown_title_hu !== undefined
          ? String(body.countdown_title_hu).trim()
          : current.countdown_title_hu,
      countdown_title_en:
        body.countdown_title_en !== undefined
          ? String(body.countdown_title_en).trim()
          : current.countdown_title_en,
      countdown_target_date:
        body.countdown_target_date !== undefined
          ? normalizeMysqlDateTime(body.countdown_target_date)
          : current.countdown_target_date,
      countdown_cta_label_hu:
        body.countdown_cta_label_hu !== undefined
          ? String(body.countdown_cta_label_hu).trim()
          : current.countdown_cta_label_hu,
      countdown_cta_label_en:
        body.countdown_cta_label_en !== undefined
          ? String(body.countdown_cta_label_en).trim()
          : current.countdown_cta_label_en,
      countdown_cta_url:
        body.countdown_cta_url !== undefined
          ? String(body.countdown_cta_url).trim() || '#koncertek'
          : current.countdown_cta_url,
      band_bio_short_hu:
        body.band_bio_short_hu !== undefined
          ? String(body.band_bio_short_hu).trim()
          : current.band_bio_short_hu,
      band_bio_short_en:
        body.band_bio_short_en !== undefined
          ? String(body.band_bio_short_en).trim()
          : current.band_bio_short_en,
      band_bio_long_hu:
        body.band_bio_long_hu !== undefined
          ? String(body.band_bio_long_hu).trim()
          : current.band_bio_long_hu,
      band_bio_long_en:
        body.band_bio_long_en !== undefined
          ? String(body.band_bio_long_en).trim()
          : current.band_bio_long_en,
      epk_stats_monthly_listeners:
        body.epk_stats_monthly_listeners !== undefined
          ? String(body.epk_stats_monthly_listeners).trim()
          : current.epk_stats_monthly_listeners,
      epk_stats_total_streams:
        body.epk_stats_total_streams !== undefined
          ? String(body.epk_stats_total_streams).trim()
          : current.epk_stats_total_streams,
      epk_stats_shows_played:
        body.epk_stats_shows_played !== undefined
          ? String(body.epk_stats_shows_played).trim()
          : current.epk_stats_shows_played,
      booking_email:
        body.booking_email !== undefined
          ? String(body.booking_email).trim()
          : current.booking_email,
      press_email:
        body.press_email !== undefined
          ? String(body.press_email).trim()
          : current.press_email,
      poll_question_hu:
        body.poll_question_hu !== undefined
          ? String(body.poll_question_hu).trim()
          : current.poll_question_hu,
      poll_question_en:
        body.poll_question_en !== undefined
          ? String(body.poll_question_en).trim()
          : current.poll_question_en
    };

    await pool.execute(
      `UPDATE site_settings SET
        hero_video_url = ?,
        countdown_enabled = ?,
        countdown_title_hu = ?,
        countdown_title_en = ?,
        countdown_target_date = ?,
        countdown_cta_label_hu = ?,
        countdown_cta_label_en = ?,
        countdown_cta_url = ?,
        band_bio_short_hu = ?,
        band_bio_short_en = ?,
        band_bio_long_hu = ?,
        band_bio_long_en = ?,
        epk_stats_monthly_listeners = ?,
        epk_stats_total_streams = ?,
        epk_stats_shows_played = ?,
        booking_email = ?,
        press_email = ?,
        poll_question_hu = ?,
        poll_question_en = ?
      WHERE id = 1`,
      [
        nextValues.hero_video_url,
        nextValues.countdown_enabled,
        nextValues.countdown_title_hu,
        nextValues.countdown_title_en,
        nextValues.countdown_target_date,
        nextValues.countdown_cta_label_hu,
        nextValues.countdown_cta_label_en,
        nextValues.countdown_cta_url,
        nextValues.band_bio_short_hu,
        nextValues.band_bio_short_en,
        nextValues.band_bio_long_hu,
        nextValues.band_bio_long_en,
        nextValues.epk_stats_monthly_listeners,
        nextValues.epk_stats_total_streams,
        nextValues.epk_stats_shows_played,
        nextValues.booking_email,
        nextValues.press_email,
        nextValues.poll_question_hu,
        nextValues.poll_question_en
      ]
    );

    const updated = await ensureSettingsRow();
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
}

async function uploadHeroVideo(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'Nem érkezett videófájl. Tölts fel egy MP4 vagy WEBM videót.'
      });
    }

    const current = await ensureSettingsRow();
    const newVideoUrl = `/uploads/videos/${req.file.filename}`;

    await pool.execute('UPDATE site_settings SET hero_video_url = ? WHERE id = 1', [
      newVideoUrl
    ]);

    if (current.hero_video_url && current.hero_video_url !== newVideoUrl) {
      removeLocalUpload(current.hero_video_url);
    }

    const updated = await ensureSettingsRow();
    return res.status(200).json(updated);
  } catch (error) {
    if (req.file) {
      removeLocalUpload(`/uploads/videos/${req.file.filename}`);
    }
    return next(error);
  }
}

async function deleteHeroVideo(req, res, next) {
  try {
    const current = await ensureSettingsRow();

    if (current.hero_video_url) {
      removeLocalUpload(current.hero_video_url);
    }

    await pool.execute('UPDATE site_settings SET hero_video_url = NULL WHERE id = 1');
    const updated = await ensureSettingsRow();

    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getSettings,
  updateSettings,
  uploadHeroVideo,
  deleteHeroVideo
};