<?php
session_start();
$isLoggedIn = isset($_SESSION['user']);
$user       = $_SESSION['user'] ?? null;
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Jamzia Enterprises| POS</title>
    <link rel="stylesheet" href="assets/styles.css">
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body>

<?php if (!$isLoggedIn): ?>
<!-- ═══ LOGIN ═══════════════════════════════════════════════════════════════ -->
<div id="login">
    <button class="theme-toggle login-theme-btn" onclick="toggleTheme()" title="Toggle light/dark mode">
        <span class="theme-icon-dark">☀️</span>
        <span class="theme-icon-light">🌙</span>
    </button>
    <div class="login-panel">
        <div class="login-brand">
            <div class="login-hex">IP</div>
            <div>
                <div class="login-brand-name">Jamzia <span>Enterprises</span></div>
                <div style="font-size:11px;color:var(--text3);margin-top:2px;font-family:var(--mono)">Login</div>
            </div>
        </div>
        <h1 class="login-h">Welcome back</h1>
        <p class="login-sub">Sign in to your account to continue</p>
        <div id="login-err" class="login-err"></div>
        <div class="fg">
            <label class="fl">Username</label>
            <input type="text" id="li-u" class="fi" placeholder="Enter username" autocomplete="username">
        </div>
        <div class="fg">
            <label class="fl">Password</label>
            <input type="password" id="li-p" class="fi" placeholder="••••••••" autocomplete="current-password">
        </div>
        <button onclick="doLogin()" class="login-btn" id="login-btn">Sign In</button>
    </div>
</div>

<?php else: ?>
<!-- ═══ APP ════════════════════════════════════════════════════════════════ -->
<div id="app" class="on">

    <!-- Sidebar -->
    <aside class="sb" id="sidebar">
        <div class="sb-brand">
            <div class="sb-logo">
                
                <div>
                    <div class="sb-name">Jamzia <span>Enterprises</span></div>
                </div>
            </div>
            <div class="sb-tagline"><div class="dot-live"></div> SYSTEM LIVE</div>
        </div>

        <nav class="sb-nav" id="sb-nav">
            <!-- Rendered by JS based on role -->
        </nav>

        <div class="sb-foot">
            <div class="user-tile" onclick="navigate('profile')">
                <div class="u-av <?= $user['role'] ?>"><?= strtoupper(substr($user['full_name'], 0, 2)) ?></div>
                <div class="u-info">
                    <div class="u-name"><?= htmlspecialchars($user['full_name']) ?></div>
                    <div class="u-role"><?= ucfirst($user['role']) ?></div>
                </div>
            </div>
        </div>
    </aside>

    <!-- Mobile overlay -->
    <div class="sb-overlay" id="sb-overlay" onclick="closeSidebar()"></div>

    <!-- Main -->
    <div class="main">
        <header class="topbar">
            <div class="tb-left">
                <button class="hamburger" id="hamburger" onclick="toggleSidebar()">
                    <span></span><span></span><span></span>
                </button>
                <div>
                    <div class="pg-title" id="pg-title">Dashboard</div>
                    <div class="pg-sub" id="pg-sub">Hardware management system</div>
                </div>
            </div>
            <div class="tb-right" id="tb-actions"></div>
            <button class="theme-toggle" id="theme-toggle" onclick="toggleTheme()" title="Toggle light/dark mode">
                <span class="theme-icon-dark">☀️</span>
                <span class="theme-icon-light">🌙</span>
            </button>
        </header>

        <div class="content" id="main-content">
            <!-- Injected by script.js -->
        </div>
    </div>
</div>

<!-- Receipt / Modal container -->
<div id="modal-root"></div>
<?php endif; ?>

<script>
    // Pass PHP session data to JS
    const SESSION = {
        loggedIn: <?= $isLoggedIn ? 'true' : 'false' ?>,
        user: <?= $isLoggedIn ? json_encode(['id'=>$user['id'],'full_name'=>$user['full_name'],'username'=>$user['username'],'role'=>$user['role']]) : 'null' ?>
    };
</script>
<script src="script/script.js"></script>
</body>
</html>
