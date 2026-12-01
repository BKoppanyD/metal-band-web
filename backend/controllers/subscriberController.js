const { pool } = require('../config/db');
const { sendSubscriberWelcome } = require('../services/emailService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_LANGS = ['hu', 'en'];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function subscribe(req, res, next) {
  try {
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    const rawLang = String(req.body?.language || 'hu').trim().toLowerCase();
    const language = VALID_LANGS.includes(rawLang) ? rawLang : 'hu';

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({
        message: 'Kérjük, adj meg egy érvényes e-mail címet.'
      });
    }

    try {
      const [result] = await pool.execute(
        'INSERT INTO subscribers (email, language) VALUES (?, ?)',
        [rawEmail, language]
      );

      sendSubscriberWelcome({ email: rawEmail, language }).catch((mailErr) => {
        console.error('[EMAIL HIBA - VIP]:', mailErr.message);
      });

      return res.status(201).json({
        message: 'Sikeresen feliratkoztál a VIP Drop-értesítőre!',
        id: result.insertId
      });
    } catch (insertErr) {
      if (insertErr.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          message: 'Ez az e-mail cím már fel van iratkozva a VIP listára.'
        });
      }
      throw insertErr;
    }
  } catch (error) {
    return next(error);
  }
}

async function getAllSubscribers(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT id, email, language, created_at FROM subscribers ORDER BY created_at DESC, id DESC'
    );
    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function deleteSubscriber(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM subscribers WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'A törölni kívánt feliratkozó nem található.'
      });
    }

    return res.status(200).json({
      message: 'Feliratkozó sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

async function exportSubscribersCsv(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT id, email, language, created_at FROM subscribers ORDER BY created_at DESC, id DESC'
    );

    const header = ['ID', 'Email', 'Nyelv', 'Feliratkozás dátuma']
      .map(escapeCsvCell)
      .join(',');

    const dataLines = rows.map((row) =>
      [row.id, row.email, String(row.language || 'hu').toUpperCase(), row.created_at]
        .map(escapeCsvCell)
        .join(',')
    );

    const csvContent = `\uFEFF${[header, ...dataLines].join('\r\n')}`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="ashen-veil-vip-subscribers.csv"'
    );

    return res.status(200).send(csvContent);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  subscribe,
  getAllSubscribers,
  deleteSubscriber,
  exportSubscribersCsv
};