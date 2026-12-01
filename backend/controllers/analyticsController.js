const { pool } = require('../config/db');
const { getEmailStatus, sendTestEmail } = require('../services/emailService');

function buildLastSixMonthsKeys() {
  const now = new Date();
  const keys = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    keys.push(`${yyyy}-${mm}`);
  }
  return keys;
}

async function getAnalyticsOverview(req, res, next) {
  try {
    const [
      [concertStats],
      [topConcerts],
      [messageStats],
      [messageCategories],
      [monthlyMessageRows],
      [subscriberStats],
      [subscriberLangs],
      [monthlySubRows],
      [pollRows],
      [contentCounts],
      emailStatus
    ] = await Promise.all([
      pool.execute(
        `SELECT
           COUNT(*) AS total_concerts,
           SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_concerts,
           COALESCE(SUM(ticket_clicks), 0) AS total_ticket_clicks
         FROM concerts`
      ),
      pool.execute(
        `SELECT id, event_date, city, venue, country, status, ticket_clicks
         FROM concerts
         ORDER BY ticket_clicks DESC, event_date ASC
         LIMIT 8`
      ),
      pool.execute(
        `SELECT
           COUNT(*) AS total_messages,
           SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) AS unread_messages
         FROM messages`
      ),
      pool.execute(
        `SELECT category, COUNT(*) AS count
         FROM messages
         GROUP BY category
         ORDER BY count DESC`
      ),
      pool.execute(
        `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month_key, COUNT(*) AS count
         FROM messages
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
         GROUP BY month_key
         ORDER BY month_key ASC`
      ),
      pool.execute('SELECT COUNT(*) AS total_subscribers FROM subscribers'),
      pool.execute(
        `SELECT language, COUNT(*) AS count
         FROM subscribers
         GROUP BY language
         ORDER BY count DESC`
      ),
      pool.execute(
        `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month_key, COUNT(*) AS count
         FROM subscribers
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
         GROUP BY month_key
         ORDER BY month_key ASC`
      ),
      pool.execute(
        `SELECT id, song_title, album_label, votes_count
         FROM poll_options
         ORDER BY votes_count DESC, id ASC`
      ),
      pool.execute(
        `SELECT
           (SELECT COUNT(*) FROM releases) AS total_releases,
           (SELECT COUNT(*) FROM tracks) AS total_tracks,
           (SELECT COUNT(*) FROM products) AS total_products,
           (SELECT COUNT(*) FROM gallery_images) AS total_gallery,
           (SELECT COUNT(*) FROM epk_assets) AS total_epk_assets`
      ),
      getEmailStatus()
    ]);

    const monthKeys = buildLastSixMonthsKeys();
    const msgMap = new Map(
      monthlyMessageRows.map((row) => [row.month_key, Number(row.count || 0)])
    );
    const subMap = new Map(
      monthlySubRows.map((row) => [row.month_key, Number(row.count || 0)])
    );

    const monthlyTrend = monthKeys.map((monthKey) => ({
      month: monthKey,
      messages: msgMap.get(monthKey) || 0,
      subscribers: subMap.get(monthKey) || 0
    }));

    const totalPollVotes = pollRows.reduce(
      (sum, row) => sum + Number(row.votes_count || 0),
      0
    );

    return res.status(200).json({
      summary: {
        total_concerts: Number(concertStats[0]?.total_concerts || 0),
        active_concerts: Number(concertStats[0]?.active_concerts || 0),
        total_ticket_clicks: Number(concertStats[0]?.total_ticket_clicks || 0),
        total_messages: Number(messageStats[0]?.total_messages || 0),
        unread_messages: Number(messageStats[0]?.unread_messages || 0),
        total_subscribers: Number(subscriberStats[0]?.total_subscribers || 0),
        total_poll_votes: totalPollVotes,
        total_releases: Number(contentCounts[0]?.total_releases || 0),
        total_tracks: Number(contentCounts[0]?.total_tracks || 0),
        total_products: Number(contentCounts[0]?.total_products || 0),
        total_gallery: Number(contentCounts[0]?.total_gallery || 0),
        total_epk_assets: Number(contentCounts[0]?.total_epk_assets || 0)
      },
      topConcerts,
      monthlyTrend,
      messagesByCategory: messageCategories.map((row) => ({
        category: row.category,
        count: Number(row.count || 0)
      })),
      subscribersByLanguage: subscriberLangs.map((row) => ({
        language: row.language,
        count: Number(row.count || 0)
      })),
      pollResults: pollRows,
      emailStatus
    });
  } catch (error) {
    return next(error);
  }
}

async function triggerTestEmail(req, res, next) {
  try {
    const result = await sendTestEmail();
    const message =
      result.mode === 'smtp'
        ? 'Teszt e-mail sikeresen elküldve SMTP-n keresztül!'
        : 'SMTP nincs beállítva — a teszt e-mail biztonságosan kinyomtatva a backend konzolba.';

    return res.status(200).json({
      message,
      result
    });
  } catch (error) {
    return res.status(502).json({
      message: `SMTP küldési hiba: ${error.message}`
    });
  }
}

module.exports = {
  getAnalyticsOverview,
  triggerTestEmail
};