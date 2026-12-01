USE metal_band_db;

-- 1. buy_url oszlop hozzáadása (ha még nem létezik)
SET @buy_col := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'buy_url'
);

SET @sql_buy := IF(
  @buy_col = 0,
  'ALTER TABLE products ADD COLUMN buy_url VARCHAR(500) DEFAULT NULL AFTER image_url',
  'SELECT 1'
);

PREPARE stmt_buy FROM @sql_buy;
EXECUTE stmt_buy;
DEALLOCATE PREPARE stmt_buy;

-- 2. availability oszlop hozzáadása (available / limited / sold_out)
SET @avail_col := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'availability'
);

SET @sql_avail := IF(
  @avail_col = 0,
  'ALTER TABLE products ADD COLUMN availability ENUM(''available'', ''limited'', ''sold_out'') NOT NULL DEFAULT ''available'' AFTER buy_url',
  'SELECT 1'
);

PREPARE stmt_avail FROM @sql_avail;
EXECUTE stmt_avail;
DEALLOCATE PREPARE stmt_avail;

-- 3. Minta vásárlási linkek beállítása a meglévő termékekhez
UPDATE products
SET buy_url = 'https://bandcamp.com', availability = 'available'
WHERE id = 1 AND (buy_url IS NULL OR buy_url = '');

UPDATE products
SET buy_url = 'https://bandcamp.com', availability = 'limited'
WHERE id = 2 AND (buy_url IS NULL OR buy_url = '');

UPDATE products
SET buy_url = 'https://bandcamp.com', availability = 'available'
WHERE id = 3 AND (buy_url IS NULL OR buy_url = '');