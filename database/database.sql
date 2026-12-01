-- Adatbázis létrehozása UTF-8 (magyar ékezetbarát) kódolással
CREATE DATABASE IF NOT EXISTS metal_band_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_hungarian_ci;

USE metal_band_db;

-- Régi táblák törlése tiszta újratelepítéshez
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS releases;
DROP TABLE IF EXISTS concerts;
DROP TABLE IF EXISTS admins;

-- 1. Admin felhasználók táblája
CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Koncertek / Tour Dates táblája
CREATE TABLE concerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_date DATE NOT NULL,
  city VARCHAR(100) NOT NULL,
  venue VARCHAR(150) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Magyarország',
  ticket_url VARCHAR(255) DEFAULT NULL,
  status ENUM('active', 'sold_out', 'cancelled') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_event_date (event_date)
) ENGINE=InnoDB;

-- 3. Diszkográfia / Megjelenések táblája
CREATE TABLE releases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  release_type ENUM('Single', 'EP', 'Album') NOT NULL DEFAULT 'Single',
  release_year INT NOT NULL,
  cover_url VARCHAR(500) NOT NULL,
  spotify_embed_url VARCHAR(500) DEFAULT NULL,
  youtube_embed_url VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Kapcsolat / Booking üzenetek táblája
CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sender_name VARCHAR(100) NOT NULL,
  sender_email VARCHAR(150) NOT NULL,
  subject VARCHAR(150) NOT NULL,
  category ENUM('booking', 'press', 'fan', 'other') NOT NULL DEFAULT 'booking',
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- ==========================================
-- MINTAADATOK (SEED)
-- ==========================================

INSERT INTO concerts (event_date, city, venue, country, ticket_url, status) VALUES
('2026-12-19', 'Budapest', 'Barba Negra Blue Stage', 'Magyarország', 'https://tixa.hu', 'sold_out'),
('2027-01-23', 'Győr', 'Bridge Hallgatói és Oktatói Klub', 'Magyarország', 'https://tixa.hu', 'active'),
('2027-02-06', 'Szeged', 'JATE Klub', 'Magyarország', 'https://tixa.hu', 'active'),
('2027-02-20', 'Debrecen', 'Víztorony', 'Magyarország', 'https://tixa.hu', 'active'),
('2027-03-14', 'Bécs', 'Szene Wien', 'Ausztria', 'https://oeticket.com', 'active');

INSERT INTO releases (title, release_type, release_year, cover_url, spotify_embed_url, youtube_embed_url) VALUES
(
  'Hollow Frequencies',
  'Single',
  2026,
  'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=800&q=80',
  'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0',
  'https://www.youtube.com/embed/jfKfPfyJRdk'
),
(
  'Shattered Horizon',
  'EP',
  2025,
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
  'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0',
  'https://www.youtube.com/embed/jfKfPfyJRdk'
),
(
  'Weight of Silence',
  'Album',
  2024,
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
  'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0',
  'https://www.youtube.com/embed/jfKfPfyJRdk'
);

INSERT INTO messages (sender_name, sender_email, subject, category, message, is_read) VALUES
(
  'Kovács Márton',
  'marton.kovacs@clubbooking.hu',
  'Tavaszi klubturné megkeresés – Pécs',
  'booking',
  'Sziasztok! Április közepére keresünk modern metal / metalcore headliner zenekart a pécsi klubszezon zárására. Kérlek küldjetek technikai ridert és feltételeket.',
  FALSE
),
(
  'Nagy Eszter',
  'eszter@rockpress.hu',
  'Interjúkérés az új single kapcsán',
  'press',
  'Szia csapat! A Hollow Frequencies klippel kapcsolatban szeretnénk egy rövid online interjút készíteni veletek a jövő héten.',
  TRUE
);