USE metal_band_db;

-- ==========================================
-- 1. MEGLÉVŐ TÁBLA BŐVÍTÉSE (concerts.ticket_clicks)
-- ==========================================
SET @col_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'concerts'
    AND COLUMN_NAME = 'ticket_clicks'
);

SET @add_col_sql := IF(
  @col_exists = 0,
  'ALTER TABLE concerts ADD COLUMN ticket_clicks INT NOT NULL DEFAULT 0 AFTER status',
  'SELECT 1'
);

PREPARE stmt FROM @add_col_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ==========================================
-- 2. OLDALBEÁLLÍTÁSOK (Hero videó, Visszaszámláló, EPK bio, Poll)
-- ==========================================
CREATE TABLE IF NOT EXISTS site_settings (
  id INT PRIMARY KEY DEFAULT 1,
  hero_video_url VARCHAR(500) DEFAULT NULL,
  countdown_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  countdown_title_hu VARCHAR(150) NOT NULL DEFAULT 'KÖVETKEZŐ SINGLE MEGJELENÉS',
  countdown_title_en VARCHAR(150) NOT NULL DEFAULT 'NEXT SINGLE RELEASE',
  countdown_target_date DATETIME DEFAULT NULL,
  countdown_cta_label_hu VARCHAR(80) NOT NULL DEFAULT 'Előmentés / Koncertek',
  countdown_cta_label_en VARCHAR(80) NOT NULL DEFAULT 'Pre-Save / Tour Dates',
  countdown_cta_url VARCHAR(500) DEFAULT '#koncertek',
  band_bio_short_hu TEXT DEFAULT NULL,
  band_bio_short_en TEXT DEFAULT NULL,
  band_bio_long_hu TEXT DEFAULT NULL,
  band_bio_long_en TEXT DEFAULT NULL,
  epk_stats_monthly_listeners VARCHAR(50) NOT NULL DEFAULT '18 500+',
  epk_stats_total_streams VARCHAR(50) NOT NULL DEFAULT '420 000+',
  epk_stats_shows_played VARCHAR(50) NOT NULL DEFAULT '65+',
  booking_email VARCHAR(150) NOT NULL DEFAULT 'booking@ashenveil.hu',
  press_email VARCHAR(150) NOT NULL DEFAULT 'press@ashenveil.hu',
  poll_question_hu VARCHAR(200) NOT NULL DEFAULT 'Melyik dal kerüljön be biztosan a következő koncert setlistjébe?',
  poll_question_en VARCHAR(200) NOT NULL DEFAULT 'Which track should definitely make the next live setlist?',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ==========================================
-- 3. DALOK & DALSZÖVEGEK (Lyrics Vault + Mini Audio Player)
-- ==========================================
CREATE TABLE IF NOT EXISTS tracks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  release_id INT NOT NULL,
  track_number INT NOT NULL DEFAULT 1,
  title VARCHAR(150) NOT NULL,
  duration VARCHAR(10) NOT NULL DEFAULT '03:45',
  audio_url VARCHAR(500) DEFAULT NULL,
  tuning VARCHAR(60) DEFAULT NULL,
  credits VARCHAR(255) DEFAULT NULL,
  story TEXT DEFAULT NULL,
  lyrics TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tracks_release (release_id),
  CONSTRAINT fk_tracks_release
    FOREIGN KEY (release_id) REFERENCES releases(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ==========================================
-- 4. MERCH WEBSHOP (Termékek, Rendelések, Tételek)
-- ==========================================
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category ENUM('tshirt', 'hoodie', 'music', 'accessory') NOT NULL DEFAULT 'tshirt',
  price INT NOT NULL,
  description TEXT DEFAULT NULL,
  image_url VARCHAR(500) NOT NULL,
  has_sizes BOOLEAN NOT NULL DEFAULT TRUE,
  stock_s INT NOT NULL DEFAULT 0,
  stock_m INT NOT NULL DEFAULT 0,
  stock_l INT NOT NULL DEFAULT 0,
  stock_xl INT NOT NULL DEFAULT 0,
  stock_xxl INT NOT NULL DEFAULT 0,
  stock_onesize INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(40) DEFAULT NULL,
  shipping_country VARCHAR(80) NOT NULL DEFAULT 'Magyarország',
  shipping_zip VARCHAR(20) NOT NULL,
  shipping_city VARCHAR(100) NOT NULL,
  shipping_address VARCHAR(255) NOT NULL,
  note TEXT DEFAULT NULL,
  total_amount INT NOT NULL,
  status ENUM('new', 'packed', 'shipped', 'cancelled') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_orders_created (created_at),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT DEFAULT NULL,
  product_name VARCHAR(150) NOT NULL,
  size VARCHAR(20) NOT NULL DEFAULT 'ONE_SIZE',
  quantity INT NOT NULL DEFAULT 1,
  unit_price INT NOT NULL,
  INDEX idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- ==========================================
-- 5. KONCERT- ÉS STÚDIÓ GALÉRIA
-- ==========================================
CREATE TABLE IF NOT EXISTS gallery_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  image_url VARCHAR(500) NOT NULL,
  category ENUM('Live', 'Studio', 'Backstage') NOT NULL DEFAULT 'Live',
  caption VARCHAR(255) DEFAULT NULL,
  event_date DATE DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_gallery_category (category)
) ENGINE=InnoDB;

-- ==========================================
-- 6. SZERVEZŐI EPK LETÖLTHETŐ ANYAGOK
-- ==========================================
CREATE TABLE IF NOT EXISTS epk_assets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  asset_type ENUM('logo', 'photo', 'rider', 'stageplot', 'other') NOT NULL DEFAULT 'other',
  file_url VARCHAR(500) NOT NULL,
  file_size_label VARCHAR(40) DEFAULT NULL,
  description VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ==========================================
-- 7. SETLIST SZAVAZÁS (Fan Poll)
-- ==========================================
CREATE TABLE IF NOT EXISTS poll_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  song_title VARCHAR(150) NOT NULL,
  album_label VARCHAR(120) DEFAULT NULL,
  votes_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS poll_votes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  option_id INT NOT NULL,
  voter_hash VARCHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_poll_votes_option
    FOREIGN KEY (option_id) REFERENCES poll_options(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ==========================================
-- 8. VIP DROP-ÉRTESÍTŐ / HÍRLEVÉL
-- ==========================================
CREATE TABLE IF NOT EXISTS subscribers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  language ENUM('hu', 'en') NOT NULL DEFAULT 'hu',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_subscribers_created (created_at)
) ENGINE=InnoDB;

-- ==========================================
-- MINTAADATOK (SEED – DUPLIKÁCIÓMENTESEN)
-- ==========================================

INSERT IGNORE INTO site_settings (
  id,
  hero_video_url,
  countdown_enabled,
  countdown_title_hu,
  countdown_title_en,
  countdown_target_date,
  countdown_cta_label_hu,
  countdown_cta_label_en,
  countdown_cta_url,
  band_bio_short_hu,
  band_bio_short_en,
  band_bio_long_hu,
  band_bio_long_en,
  epk_stats_monthly_listeners,
  epk_stats_total_streams,
  epk_stats_shows_played,
  booking_email,
  press_email,
  poll_question_hu,
  poll_question_en
) VALUES (
  1,
  NULL,
  TRUE,
  'ÚJ SINGLE PREMIER — "ASTRAL DECAY"',
  'NEW SINGLE PREMIERE — "ASTRAL DECAY"',
  '2027-01-15 18:00:00',
  'Koncertdátumok',
  'Tour Dates',
  '#koncertek',
  'Az ASHEN VEIL egy budapesti modern metal / post-hardcore zenekar, amely a mélyre hangolt riffeket atmoszférikus szinti-rétegekkel és filmszerű, nagy dinamikájú élő produkcióval ötvözi.',
  'ASHEN VEIL is a Budapest-based modern metal / post-hardcore band blending low-tuned riffs with atmospheric synth textures and a cinematic, high-impact live show.',
  'A 2023-ban alakult ASHEN VEIL rövid idő alatt a hazai modern metal színtér egyik legmeghatározóbb új formációjává vált. Hangzásukban a modern metalcore súlya és a post-hardcore dallamos, érzelmes világa találkozik precíz, szinkronizált élő produkcióval.\n\nA zenekar 2024-es debütáló nagylemeze és a 2025-ös Shattered Horizon EP után számos teltházas klubbulit és nemzetközi vendégszereplést tudhat maga mögött. Élő műsoruk teljes in-ear monitorozással, automatizált backing trackekkel és pontosan összehangolt fény- és színpadképpel valósul meg.',
  'Formed in 2023, ASHEN VEIL quickly emerged as one of Hungary''s standout modern metal acts. Their sound merges the crushing weight of contemporary metalcore with soaring post-hardcore melodies and cinematic post-production.\n\nFollowing their 2024 debut album and the 2025 Shattered Horizon EP, the band has delivered sold-out club shows and regional support slots across Central Europe. Their live production runs on a fully automated in-ear monitoring and backing rig for stadium-grade tightness on any stage.',
  '18 500+',
  '420 000+',
  '65+',
  'booking@ashenveil.hu',
  'press@ashenveil.hu',
  'Melyik dal kerüljön be biztosan a következő koncert setlistjébe?',
  'Which song should definitely make the next live setlist?'
);

-- Mintakattintások a meglévő koncertekhez (csak ha még minden 0)
UPDATE concerts SET ticket_clicks = 148 WHERE id = 1 AND ticket_clicks = 0;
UPDATE concerts SET ticket_clicks = 94 WHERE id = 2 AND ticket_clicks = 0;
UPDATE concerts SET ticket_clicks = 76 WHERE id = 3 AND ticket_clicks = 0;
UPDATE concerts SET ticket_clicks = 62 WHERE id = 4 AND ticket_clicks = 0;
UPDATE concerts SET ticket_clicks = 115 WHERE id = 5 AND ticket_clicks = 0;

-- Dalok és dalszövegek (Lyrics Vault)
INSERT INTO tracks (release_id, track_number, title, duration, audio_url, tuning, credits, story, lyrics)
SELECT 1, 1, 'Hollow Frequencies', '03:52', NULL, 'Drop F#', 'Mix & Master: Ashen Veil Studio • Synth: Szabó Máté',
  'Az első dal, amelyben teljes mértékben ötvöztük az ambient szinti-rétegeket a 7 húros breakdownokkal.',
  '[Verse 1]\nStatic fills the room before the lights go out\nEvery signal fades into a hollow sound\nWe built these walls from echoes in the dark\nWaiting for a frequency to leave a mark\n\n[Chorus]\nCan you hear me through the static haze?\nLost inside the weight of endless days\nPull me from the silence, break the glass\nNothing built in shadow ever lasts\n\n[Breakdown]\nTUNE OUT THE NOISE.\nSILENCE THE VOID.'
FROM DUAL
WHERE EXISTS (SELECT 1 FROM releases WHERE id = 1)
  AND NOT EXISTS (SELECT 1 FROM tracks WHERE title = 'Hollow Frequencies');

INSERT INTO tracks (release_id, track_number, title, duration, audio_url, tuning, credits, story, lyrics)
SELECT 2, 1, 'Shattered Horizon', '04:08', NULL, 'Drop G', 'Mix & Master: Ashen Veil Studio',
  'A 2025-ös EP címadó tétele, amely élőben a koncertnyitó számunk.',
  '[Verse 1]\nRed skies burning over concrete streets\nCounting every heartbeat as the skyline meets\n\n[Chorus]\nWe stand upon a shattered horizon\nScreaming at the edge of the night\nEven when the embers are dying\nWe will carry the fire into light'
FROM DUAL
WHERE EXISTS (SELECT 1 FROM releases WHERE id = 2)
  AND NOT EXISTS (SELECT 1 FROM tracks WHERE title = 'Shattered Horizon');

INSERT INTO tracks (release_id, track_number, title, duration, audio_url, tuning, credits, story, lyrics)
SELECT 2, 2, 'Glass Memory', '03:34', NULL, 'Drop G', 'Mix & Master: Ashen Veil Studio',
  'Post-hardcore ihletésű, tiszta vokálközpontú tétel hatalmas fináléval.',
  '[Verse 1]\nFragments of a voice I used to know\nFrozen underneath the neon glow\n\n[Chorus]\nHold on to this glass memory\nBefore it slips away from me'
FROM DUAL
WHERE EXISTS (SELECT 1 FROM releases WHERE id = 2)
  AND NOT EXISTS (SELECT 1 FROM tracks WHERE title = 'Glass Memory');

INSERT INTO tracks (release_id, track_number, title, duration, audio_url, tuning, credits, story, lyrics)
SELECT 3, 1, 'Weight of Silence', '04:21', NULL, 'Drop A', 'Mix & Master: Ashen Veil Studio',
  'A debütáló album záró és legfontosabb közönségkedvenc dala.',
  '[Verse 1]\nCarry the weight of everything unsaid\nShadows dancing slow inside my head\n\n[Chorus]\nThe weight of silence pulls us down\nUntil we scream without a sound'
FROM DUAL
WHERE EXISTS (SELECT 1 FROM releases WHERE id = 3)
  AND NOT EXISTS (SELECT 1 FROM tracks WHERE title = 'Weight of Silence');

-- Merch termékek
INSERT INTO products (name, category, price, description, image_url, has_sizes, stock_s, stock_m, stock_l, stock_xl, stock_xxl, stock_onesize, is_active)
SELECT 'Hollow Frequencies Oversized Póló', 'tshirt', 10900,
  '240 g/m² prémium pamut oversized fekete póló, elöl minimalista logóval, hátul vörös-fehér Hollow Frequencies grafikával.',
  'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
  TRUE, 6, 12, 15, 10, 4, 0, TRUE
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Hollow Frequencies Oversized Póló');

INSERT INTO products (name, category, price, description, image_url, has_sizes, stock_s, stock_m, stock_l, stock_xl, stock_xxl, stock_onesize, is_active)
SELECT 'Ashen Veil Tour 2026 Heavy Hoodie', 'hoodie', 21900,
  '420 g/m² vastag, belül bolyhozott kapucnis pulóver hímzett mellkaslogóval és 2026/2027 turnédátumokkal a hátán.',
  'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80',
  TRUE, 3, 8, 9, 6, 2, 0, TRUE
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Ashen Veil Tour 2026 Heavy Hoodie');

INSERT INTO products (name, category, price, description, image_url, has_sizes, stock_s, stock_m, stock_l, stock_xl, stock_xxl, stock_onesize, is_active)
SELECT 'Weight of Silence – Limitált Digipak CD', 'music', 5490,
  '12 oldalas dalszövegkönyvvel ellátott limitált kiadású digipak CD, dedikált változatban is kérhető megjegyzésben.',
  'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=800&q=80',
  FALSE, 0, 0, 0, 0, 0, 28, TRUE
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Weight of Silence – Limitált Digipak CD');

-- Galéria fotók
INSERT INTO gallery_images (image_url, category, caption, event_date)
SELECT 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80', 'Live', 'Barba Negra Blue Stage – Teltházas zárókoncert', '2026-10-18'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM gallery_images WHERE caption = 'Barba Negra Blue Stage – Teltházas zárókoncert');

INSERT INTO gallery_images (image_url, category, caption, event_date)
SELECT 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80', 'Studio', 'Hollow Frequencies – Gitár és mix session', '2026-09-05'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM gallery_images WHERE caption = 'Hollow Frequencies – Gitár és mix session');

INSERT INTO gallery_images (image_url, category, caption, event_date)
SELECT 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80', 'Backstage', 'Beállás és in-ear ellenőrzés kapunyitás előtt', '2026-10-18'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM gallery_images WHERE caption = 'Beállás és in-ear ellenőrzés kapunyitás előtt');

-- Setlist szavazás opciók
INSERT INTO poll_options (song_title, album_label, votes_count)
SELECT 'Hollow Frequencies', 'Single (2026)', 42
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM poll_options WHERE song_title = 'Hollow Frequencies');

INSERT INTO poll_options (song_title, album_label, votes_count)
SELECT 'Shattered Horizon', 'Shattered Horizon EP (2025)', 31
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM poll_options WHERE song_title = 'Shattered Horizon');

INSERT INTO poll_options (song_title, album_label, votes_count)
SELECT 'Glass Memory', 'Shattered Horizon EP (2025)', 27
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM poll_options WHERE song_title = 'Glass Memory');

INSERT INTO poll_options (song_title, album_label, votes_count)
SELECT 'Weight of Silence', 'Weight of Silence (2024)', 38
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM poll_options WHERE song_title = 'Weight of Silence');

-- VIP feliratkozók minta
INSERT IGNORE INTO subscribers (email, language) VALUES
('rajongo1@pelda.hu', 'hu'),
('metalhead.vienna@example.com', 'en');