const crypto = require('crypto');
const { pool } = require('../config/db');

function buildVoterHash(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : req.ip || req.socket?.remoteAddress || 'unknown';

  const userAgent = req.headers['user-agent'] || 'unknown';
  const salt = process.env.JWT_SECRET || 'ashen_veil_poll_salt';

  return crypto
    .createHash('sha256')
    .update(`${clientIp}|${userAgent}|${salt}`)
    .digest('hex');
}

async function buildPollResponse(req) {
  const voterHash = buildVoterHash(req);

  const [settingsRows] = await pool.execute(
    'SELECT poll_question_hu, poll_question_en FROM site_settings WHERE id = 1 LIMIT 1'
  );

  const [options] = await pool.execute(
    `SELECT id, song_title, album_label, votes_count, created_at
     FROM poll_options
     ORDER BY votes_count DESC, id ASC`
  );

  const [voteRows] = await pool.execute(
    'SELECT option_id FROM poll_votes WHERE voter_hash = ? LIMIT 1',
    [voterHash]
  );

  const totalVotes = options.reduce((sum, opt) => sum + Number(opt.votes_count || 0), 0);
  const votedOptionId = voteRows.length > 0 ? Number(voteRows[0].option_id) : null;

  const formattedOptions = options.map((opt) => {
    const count = Number(opt.votes_count || 0);
    const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
    return {
      id: opt.id,
      song_title: opt.song_title,
      album_label: opt.album_label,
      votes_count: count,
      percentage
    };
  });

  return {
    question_hu:
      settingsRows[0]?.poll_question_hu ||
      'Melyik dal kerüljön be biztosan a következő koncert setlistjébe?',
    question_en:
      settingsRows[0]?.poll_question_en ||
      'Which song should definitely make the next live setlist?',
    total_votes: totalVotes,
    has_voted: votedOptionId !== null,
    voted_option_id: votedOptionId,
    options: formattedOptions
  };
}

async function getPoll(req, res, next) {
  try {
    const payload = await buildPollResponse(req);
    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
}

async function votePoll(req, res, next) {
  const optionId = Number(req.body?.option_id);

  if (!Number.isInteger(optionId) || optionId <= 0) {
    return res.status(400).json({
      message: 'Érvénytelen dalválasztás.'
    });
  }

  const voterHash = buildVoterHash(req);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existingVote] = await connection.execute(
      'SELECT id, option_id FROM poll_votes WHERE voter_hash = ? LIMIT 1 FOR UPDATE',
      [voterHash]
    );

    if (existingVote.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: 'Már leadtad a szavazatodat erre a setlist szavazásra!'
      });
    }

    const [optionRows] = await connection.execute(
      'SELECT id FROM poll_options WHERE id = ? LIMIT 1 FOR UPDATE',
      [optionId]
    );

    if (optionRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: 'A kiválasztott dal nem található.'
      });
    }

    await connection.execute(
      'INSERT INTO poll_votes (option_id, voter_hash) VALUES (?, ?)',
      [optionId, voterHash]
    );

    await connection.execute(
      'UPDATE poll_options SET votes_count = votes_count + 1 WHERE id = ?',
      [optionId]
    );

    await connection.commit();

    const updatedPoll = await buildPollResponse(req);
    return res.status(200).json(updatedPoll);
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Már leadtad a szavazatodat erre a setlist szavazásra!'
      });
    }
    return next(error);
  } finally {
    connection.release();
  }
}

async function createPollOption(req, res, next) {
  try {
    const { song_title, album_label = '' } = req.body;

    if (!song_title || !song_title.trim()) {
      return res.status(400).json({
        message: 'A dal címének megadása kötelező.'
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO poll_options (song_title, album_label, votes_count) VALUES (?, ?, 0)',
      [song_title.trim(), String(album_label).trim() || null]
    );

    const [createdRows] = await pool.execute(
      'SELECT id, song_title, album_label, votes_count, created_at FROM poll_options WHERE id = ? LIMIT 1',
      [result.insertId]
    );

    return res.status(201).json(createdRows[0]);
  } catch (error) {
    return next(error);
  }
}

async function deletePollOption(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM poll_options WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'A törölni kívánt opció nem található.'
      });
    }

    return res.status(200).json({
      message: 'Szavazási opció törölve.',
      id: Number(id)
    });
  } catch (error) {
    return next(error);
  }
}

async function updatePollQuestion(req, res, next) {
  try {
    const { poll_question_hu, poll_question_en } = req.body;

    if (!poll_question_hu || !poll_question_hu.trim()) {
      return res.status(400).json({
        message: 'A magyar szavazási kérdés megadása kötelező.'
      });
    }

    const cleanHu = poll_question_hu.trim();
    const cleanEn =
      poll_question_en && poll_question_en.trim() ? poll_question_en.trim() : cleanHu;

    await pool.execute('INSERT IGNORE INTO site_settings (id) VALUES (1)');
    await pool.execute(
      'UPDATE site_settings SET poll_question_hu = ?, poll_question_en = ? WHERE id = 1',
      [cleanHu, cleanEn]
    );

    const updatedPoll = await buildPollResponse(req);
    return res.status(200).json(updatedPoll);
  } catch (error) {
    return next(error);
  }
}

async function resetPoll(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM poll_votes');
    await connection.execute('UPDATE poll_options SET votes_count = 0');
    await connection.commit();

    const updatedPoll = await buildPollResponse(req);
    return res.status(200).json(updatedPoll);
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
}

module.exports = {
  getPoll,
  votePoll,
  createPollOption,
  deletePollOption,
  updatePollQuestion,
  resetPoll
};