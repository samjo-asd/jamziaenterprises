-- ═══════════════════════════════════════════════════════════════
--  IronPoint POS — Database Schema
--  Run this in phpMyAdmin: Import → select this file → Go
-- ═══════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS inventorypos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE inventorypos;

-- ── ACCOUNTS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('admin','cashier') NOT NULL DEFAULT 'cashier',
    active        TINYINT(1) NOT NULL DEFAULT 1,
    last_login    DATETIME NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── CATEGORIES ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── INVENTORY ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    sku         VARCHAR(50)  NULL UNIQUE,
    name        VARCHAR(255) NOT NULL,
    brand       VARCHAR(100) NULL,
    category_id INT UNSIGNED NULL,
    location    VARCHAR(100) NULL,
    price       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    cost        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stock       DECIMAL(10,3) NOT NULL DEFAULT 0.000,
    min_stock   DECIMAL(10,3) NOT NULL DEFAULT 5.000,
    unit        VARCHAR(30)   NOT NULL DEFAULT 'pcs',
    description TEXT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- ── TRANSACTIONS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tx_id           VARCHAR(20)   NOT NULL UNIQUE,
    cashier_id      INT UNSIGNED  NULL,
    cashier_name    VARCHAR(100)  NOT NULL,
    subtotal        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount_type   VARCHAR(10)   NOT NULL DEFAULT 'none',
    discount_value  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    item_count      INT           NOT NULL DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cashier_id) REFERENCES accounts(id) ON DELETE SET NULL
);

-- ── TRANSACTION ITEMS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tx_items (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    transaction_id INT UNSIGNED  NOT NULL,
    inventory_id   INT UNSIGNED  NULL,
    sku            VARCHAR(50)   NULL,
    item_name      VARCHAR(255)  NOT NULL,
    price          DECIMAL(10,2) NOT NULL,
    qty            DECIMAL(10,3) NOT NULL,
    unit           VARCHAR(30)   NOT NULL DEFAULT 'pcs',
    subtotal       DECIMAL(10,2) NOT NULL,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id)   REFERENCES inventory(id)    ON DELETE SET NULL
);

-- ── SEED ACCOUNTS (passwords set via setup.php) ───────────────
-- DO NOT insert accounts with hardcoded hashes here.
-- Instead, open http://localhost/inventorypos/setup.php after import.

-- ── SAMPLE CATEGORIES ─────────────────────────────────────────
INSERT IGNORE INTO categories (name, description) VALUES
    ('Power Tools',       'Electric and battery-powered tools'),
    ('Hand Tools',        'Manual tools for everyday use'),
    ('Fasteners',         'Screws, bolts, nails, and anchors'),
    ('Plumbing',          'Pipes, fittings, and fixtures'),
    ('Electrical',        'Wiring, outlets, and electrical supplies'),
    ('Paints & Finishes', 'Paints, primers, and varnishes'),
    ('Safety',            'PPE and safety equipment'),
    ('Hardware',          'General hardware and fittings');

-- ── SAMPLE INVENTORY ──────────────────────────────────────────
INSERT IGNORE INTO inventory (sku, name, brand, category_id, location, price, cost, stock, min_stock, unit) VALUES
    ('HW-001', '10mm Concrete Drill Bit',  'Bosch',   1, 'Aisle 1',   85.00,  45.00, 120, 20, 'pcs'),
    ('HW-002', 'Angle Grinder 4"',         'Makita',  1, 'Aisle 1', 1850.00, 980.00,  15,  5, 'pcs'),
    ('HW-003', 'Claw Hammer 16oz',         'Stanley', 2, 'Aisle 2',  320.00, 180.00,  40, 10, 'pcs'),
    ('HW-004', 'Flathead Screwdriver Set', 'Tolsen',  2, 'Aisle 2',  250.00, 130.00,  35, 10, 'set'),
    ('HW-005', '2" Wood Screw (100pcs)',   NULL,      3, 'Aisle 3',   75.00,  40.00, 200, 50, 'box'),
    ('HW-006', '1/2" PVC Elbow',           'Emerald', 4, 'Aisle 4',   18.50,   9.00, 300, 80, 'pcs'),
    ('HW-007', 'Electrical Tape',          '3M',      5, 'Aisle 5',   45.00,  22.00, 150, 30, 'roll'),
    ('HW-008', 'Concrete Paint (4L)',      'Davies',  6, 'Aisle 6',  680.00, 380.00,  25,  8, 'pcs'),
    ('HW-009', 'Safety Gloves (Pair)',     NULL,      7, 'Aisle 7',   95.00,  50.00,  60, 15, 'pair'),
    ('HW-010', 'G.I. Wire #16 (1kg)',      NULL,      8, 'Aisle 8',  120.00,  65.00,  80, 20, 'kg');
