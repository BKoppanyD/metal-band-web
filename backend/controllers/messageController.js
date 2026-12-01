const { pool } = require('../config/db');
const { sendBookingNotification } = require('../services/emailService');

const VALID_CATEGORIES = ['booking', 'press', 'fan', 'other'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createMessage(req, res, next) {
  try {
    const {
      sender_name,
      sender_email,
      subject,
      category = 'booking',
      message
    } = req.body;

    if (!sender_name || !sender_email || !subject || !message) {
      return res.status(400).json({
        message: 'Minden kötelező mező kitöltése szükséges.'
      });
    }

    if (!EMAIL_REGEX.test(sender_email.trim())) {
      return res.status(400).json({
        message: 'Kérjük, adj meg egy érvényes e-mail címet.'
      });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: 'Érvénytelen üzenetkategória.'
      });
    }

    if (message.trim().length < 10) {
      return res.status(400).json({
        message: 'Az üzenet legalább 10 karakter hosszú legyen.'
      });
    }

    const cleanPayload = {
      sender_name: sender_name.trim(),
      sender_email: sender_email.trim(),
      subject: subject.trim(),
      category,
      message: message.trim()
    };

    const [result] = await pool.execute(
      'INSERT INTO messages (sender_name, sender_email, subject, category, message) VALUES (?, ?, ?, ?, ?)',
      [
        cleanPayload.sender_name,
        cleanPayload.sender_email,
        cleanPayload.subject,
        cleanPayload.category,
        cleanPayload.message
      ]
    );

    // Nem blokkoló e-mail értesítés a menedzsmentnek (SMTP vagy konzol fallback)
    sendBookingNotification(cleanPayload).catch((mailErr) => {
      console.error('[EMAIL HIBA - BOOKING]:', mailErr.message);
    });

    return res.status(201).json({
      message: 'Üzenetedet sikeresen megkaptuk! Hamarosan válaszolunk.',
      id: result.insertId
    });
  } catch (error) {
    return next(error);
  }
}

async function getAllMessages(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT id, sender_name, sender_email, subject, category, message, is_read, created_at FROM messages ORDER BY created_at DESC'
    );
    return res.status(200).json(rows);
  } catch (error) {
    return next(error);
  }
}

async function markMessageReadStatus(req, res, next) {
  try {
    const { id } = req.params;
    const isRead = typeof req.body.is_read === 'boolean' ? req.body.is_read : true;

    const [result] = await pool.execute(
      'UPDATE messages SET is_read = ? WHERE id = ?',
      [isRead ? 1 : 0, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Az üzenet nem található.' });
    }

    const [updatedRows] = await pool.execute(
      'SELECT id, sender_name, sender_email, subject, category, message, is_read, created_at FROM messages WHERE id = ?',
      [id]
    );

    return res.status(200).json(updatedRows[0]);
  } catch (error) {
    return next(error);
  }
}

async function deleteMessage(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM messages WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'A törölni kívánt üzenet nem található.' });
    }

    return res.status(200).json({
      message: 'Üzenet sikeresen törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createMessage,
  getAllMessages,
  markMessageReadStatus,
  deleteMessage
};