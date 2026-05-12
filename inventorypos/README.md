# IronPoint POS — Setup Guide

## Requirements
- XAMPP (PHP 8.1+ and MySQL 5.7+)
- A modern web browser

---

## Installation (3 steps)

### Step 1 — Copy files
Place the `inventorypos` folder inside XAMPP's htdocs:
```
C:/xampp/htdocs/inventorypos/
```

### Step 2 — Import the database
1. Open the **XAMPP Control Panel** → Start **Apache** and **MySQL**
2. Go to **http://localhost/phpmyadmin**
3. Click **Import** → choose `database/schema.sql` → click **Go**

### Step 3 — Create accounts
Open **http://localhost/inventorypos/setup.php** in your browser.
- Set a password for the **admin** account
- Set a password for the **cashier** account
- Click **Create Accounts & Continue**
- Log in, then **delete setup.php** from your server

---

## File Structure

```
inventorypos/
├── index.php           — App shell (login + main layout)
├── setup.php           — First-time account setup (delete after use)
├── database/
│   ├── db.php          — PDO database connection config
│   └── schema.sql      — Database tables + sample data (import once)
├── api/
│   └── api.php         — All backend API endpoints
├── assets/
│   └── styles.css      — Full responsive stylesheet
└── script/
    └── script.js       — All frontend/UI logic
```

---

## Role Permissions

| Feature           | Admin | Cashier     |
|-------------------|-------|-------------|
| Dashboard         | ✅    | ❌          |
| Point of Sale     | ✅    | ✅          |
| Inventory (view)  | ✅    | ✅          |
| Inventory (edit)  | ✅    | ❌          |
| Transactions      | ✅    | ✅ (own only)|
| Daily Report      | ✅    | ❌          |
| Accounts          | ✅    | ❌          |
| Categories        | ✅    | ❌          |
| My Profile        | ✅    | ✅          |
