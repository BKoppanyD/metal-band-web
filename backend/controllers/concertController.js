const { pool } = require('../config/db');

const VALID_STATUSES = ['active', 'sold_out', 'cancelled'];

async function getAllConcerts(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, event_date, city, venue, country, ticket_url, status, ticket_clicks, created_at
       FROM concerts
       ORDER BY event_date ASC`
    );
    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function getConcertById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      `SELECT id, event_date, city, venue, country, ticket_url, status, ticket_clicks, created_at
       FROM concerts
       WHERE id = ? LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'A keresett koncert nem található.' });
    }

    return res.status(200).json(rows[0]);
  } catch (error) {
    return next(error);
  }
}

async function createConcert(req, res, next) {
  try {
    const {
      event_date,
      city,
      venue,
      country = 'Magyarország',
      ticket_url = null,
      status = 'active'
    } = req.body;

    if (!event_date || !city || !venue) {
      return res.status(400).json({
        message: 'A dátum, a város és a helyszín megadása kötelező.'
      });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: 'Érvénytelen státusz. Engedélyezett értékek: active, sold_out, cancelled.'
      });
    }

    const cleanTicketUrl = ticket_url && ticket_url.trim() !== '' ? ticket_url.trim() : null;

    const [result] = await pool.execute(
      'INSERT INTO concerts (event_date, city, venue, country, ticket_url, status) VALUES (?, ?, ?, ?, ?, ?)',
      [event_date, city.trim(), venue.trim(), country.trim(), cleanTicketUrl, status]
    );

    const [createdRows] = await pool.execute(
      `SELECT id, event_date, city, venue, country, ticket_url, status, ticket_clicks, created_at
       FROM concerts
       WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json(createdRows[0]);
  } catch (error) {
    return next(error);
  }
}

async function updateConcert(req, res, next) {
  try {
    const { id } = req.params;
    const {
      event_date,
      city,
      venue,
      country = 'Magyarország',
      ticket_url = null,
      status = 'active'
    } = req.body;

    if (!event_date || !city || !venue) {
      return res.status(400).json({
        message: 'A dátum, a város és a helyszín megadása kötelező.'
      });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: 'Érvénytelen státusz. Engedélyezett értékek: active, sold_out, cancelled.'
      });
    }

    const cleanTicketUrl = ticket_url && ticket_url.trim() !== '' ? ticket_url.trim() : null;

    const [result] = await pool.execute(
      'UPDATE concerts SET event_date = ?, city = ?, venue = ?, country = ?, ticket_url = ?, status = ? WHERE id = ?',
      [event_date, city.trim(), venue.trim(), country.trim(), cleanTicketUrl, status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'A módosítani kívánt koncert nem található.' });
    }

    const [updatedRows] = await pool.execute(
      `SELECT id, event_date, city, venue, country, ticket_url, status, ticket_clicks, created_at
       FROM concerts
       WHERE id = ?`,
      [id]
    );

    return res.status(200).json(updatedRows[0]);
  } catch (error) {
    return next(error);
  }
}

async function deleteConcert(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM concerts WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'A törölni kívánt koncert nem található.' });
    }

    return res.status(200).json({
      message: 'Koncert sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

async function trackConcertClick(req, res, next) {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      'UPDATE concerts SET ticket_clicks = ticket_clicks + 1 WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'A koncert nem található.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, ticket_clicks FROM concerts WHERE id = ? LIMIT 1',
      [id]
    );

    return res.status(200).json(rows[0]);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllConcerts,
  getConcertById,
  createConcert,
  updateConcert,
  deleteConcert,
  trackConcertClick
};