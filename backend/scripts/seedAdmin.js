const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { pool } = require('../config/db');

async function seedAdmin() {
  const username = process.env.ADMIN_DEFAULT_USERNAME || 'admin';
  const password = process.env.ADMIN_DEFAULT_PASSWORD || 'AdminMetal2026!';

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    await pool.execute(
      `INSERT INTO admins (username, password_hash)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
      [username, passwordHash]
    );

    console.log(`Admin felhasználó készen áll: "${username}"`);
  } catch (error) {
    console.error('Hiba az admin seedelése közben:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedAdmin();