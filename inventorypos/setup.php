<?php
/**
 * IronPoint POS — First-Time Setup
 *
 * Visit this page ONCE after importing schema.sql to create your accounts.
 * Then DELETE this file from your server.
 *
 * URL: http://localhost/inventorypos/setup.php
 */

include 'database/db.php';

$message = '';
$done    = false;

// Check if accounts already exist
$existing = $pdo->query("SELECT COUNT(*) FROM accounts")->fetchColumn();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    if ($existing > 0 && empty($_POST['force'])) {
        $message = 'error:Accounts already exist. Check "Force re-create" to overwrite them.';
    } else {
        $adminPass   = trim($_POST['admin_pass']   ?? '');
        $cashierPass = trim($_POST['cashier_pass'] ?? '');
        $adminName   = trim($_POST['admin_name']   ?? 'Administrator');
        $cashierName = trim($_POST['cashier_name'] ?? 'Default Cashier');

        if (strlen($adminPass) < 6 || strlen($cashierPass) < 6) {
            $message = 'error:Passwords must be at least 6 characters.';
        } else {
            if (!empty($_POST['force'])) {
                $pdo->exec("DELETE FROM accounts");
            }

            $pdo->prepare("INSERT IGNORE INTO accounts (full_name, username, password_hash, role, active) VALUES (?, 'admin', ?, 'admin', 1)")
                ->execute([$adminName, password_hash($adminPass, PASSWORD_DEFAULT)]);

            $pdo->prepare("INSERT IGNORE INTO accounts (full_name, username, password_hash, role, active) VALUES (?, 'cashier', ?, 'cashier', 1)")
                ->execute([$cashierName, password_hash($cashierPass, PASSWORD_DEFAULT)]);

            $message = 'success:Accounts created! You can now log in. Delete setup.php from your server.';
            $done    = true;
        }
    }
}

[$msgType, $msgText] = $message ? explode(':', $message, 2) : ['', ''];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>IronPoint POS — Setup</title>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;600&display=swap" rel="stylesheet">
    <style>
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0a0b0d; font-family: 'IBM Plex Sans', sans-serif; color: #cdd3e8; padding: 20px; }
        .card { width: 440px; background: #0f1115; border: 1px solid #2a2f42; border-radius: 12px; padding: 36px; }
        .brand { display: flex; align-items: center; gap: 12px; margin-bottom: 28px; }
        .hex { width: 38px; height: 38px; background: rgba(201,162,39,.1); border: 1px solid #c9a227; clip-path: polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%); display: flex; align-items: center; justify-content: center; font-family: 'IBM Plex Mono', monospace; font-size: 10px; font-weight: 600; color: #e8c252; }
        .brand-name { font-size: 17px; font-weight: 600; }
        .brand-name span { color: #e8c252; }
        h2 { font-size: 18px; font-weight: 600; margin-bottom: 6px; }
        .sub { font-size: 13px; color: #4a5068; margin-bottom: 24px; }
        .section { background: #151720; border: 1px solid #1f2333; border-radius: 8px; padding: 16px; margin-bottom: 14px; }
        .section-title { font-size: 11px; color: #c9a227; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; margin-bottom: 12px; }
        label { font-size: 11px; color: #7d8399; font-weight: 500; text-transform: uppercase; letter-spacing: .04em; display: block; margin-bottom: 5px; }
        input[type=text], input[type=password] { width: 100%; padding: 9px 11px; border-radius: 6px; border: 1px solid #2a2f42; background: #1c1f2a; color: #cdd3e8; font-size: 13px; font-family: 'IBM Plex Sans', sans-serif; margin-bottom: 12px; transition: border-color .15s; }
        input:focus { outline: none; border-color: #c9a227; }
        .checkbox-row { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
        .checkbox-row input { width: auto; margin: 0; }
        .checkbox-row label { margin: 0; font-size: 12px; text-transform: none; letter-spacing: 0; color: #e57060; }
        .btn { width: 100%; padding: 11px; border: none; border-radius: 6px; background: #c9a227; color: #0a0b0d; font-size: 14px; font-weight: 600; cursor: pointer; font-family: 'IBM Plex Sans', sans-serif; margin-top: 8px; transition: opacity .15s; }
        .btn:hover { opacity: .9; }
        .btn:disabled { opacity: .5; cursor: not-allowed; }
        .msg { padding: 10px 14px; border-radius: 6px; font-size: 13px; margin-bottom: 16px; }
        .msg.success { background: rgba(61,153,112,.12); border: 1px solid rgba(61,153,112,.3); color: #5cc89a; }
        .msg.error   { background: rgba(192,57,43,.12);  border: 1px solid rgba(192,57,43,.3);  color: #e57060; }
        .go-btn { display: block; text-align: center; margin-top: 14px; padding: 11px; background: #3d9970; border-radius: 6px; color: #fff; font-weight: 600; font-size: 14px; text-decoration: none; }
        .warning { background: rgba(212,130,26,.1); border: 1px solid rgba(212,130,26,.25); border-radius: 8px; padding: 12px 14px; font-size: 12.5px; color: #f0a84a; margin-bottom: 18px; }
    </style>
</head>
<body>
<div class="card">
    <div class="brand">
        <div class="hex">IP</div>
        <div class="brand-name">IronPoint <span>Hardware</span></div>
    </div>

    <h2>First-Time Setup</h2>
    <p class="sub">Create your admin and cashier accounts to get started.</p>

    <?php if ($msgText): ?>
        <div class="msg <?= $msgType ?>"><?= htmlspecialchars($msgText) ?></div>
    <?php endif; ?>

    <?php if ($done): ?>
        <a href="index.php" class="go-btn">→ Go to Login</a>
        <p style="font-size:12px;color:#4a5068;text-align:center;margin-top:12px">⚠ Delete setup.php from your server after login.</p>
    <?php else: ?>

        <?php if ($existing > 0): ?>
        <div class="warning">⚠ <?= $existing ?> account(s) already exist in the database.</div>
        <?php endif; ?>

        <form method="POST">
            <div class="section">
                <div class="section-title">Admin Account</div>
                <label>Full Name</label>
                <input type="text" name="admin_name" value="Administrator" required>
                <label>Username (fixed: admin)</label>
                <input type="text" value="admin" disabled style="opacity:.5">
                <label>Password *</label>
                <input type="password" name="admin_pass" placeholder="Min 6 characters" required>
            </div>

            <div class="section">
                <div class="section-title">Cashier Account</div>
                <label>Full Name</label>
                <input type="text" name="cashier_name" value="Default Cashier" required>
                <label>Username (fixed: cashier)</label>
                <input type="text" value="cashier" disabled style="opacity:.5">
                <label>Password *</label>
                <input type="password" name="cashier_pass" placeholder="Min 6 characters" required>
            </div>

            <?php if ($existing > 0): ?>
            <div class="checkbox-row" style="margin-bottom:10px">
                <input type="checkbox" name="force" id="force" value="1">
                <label for="force">Force re-create (deletes existing accounts)</label>
            </div>
            <?php endif; ?>

            <button type="submit" class="btn">Create Accounts & Continue</button>
        </form>
    <?php endif; ?>
</div>
</body>
</html>
