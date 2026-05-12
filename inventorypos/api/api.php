<?php
/**
 * IronPoint POS — API
 * Single entry point for all AJAX requests.
 * Usage: api/api.php?action=<action_name>
 */

include '../database/db.php';
session_start();
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';
$data   = json_decode(file_get_contents('php://input'), true) ?? [];

// ─── Auth guard (skip for login/logout) ─────────────────────────────────────
$publicActions = ['login'];
if (!in_array($action, $publicActions) && empty($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'msg' => 'Unauthorized']);
    exit;
}

$user = $_SESSION['user'] ?? null;

// ─── Router ─────────────────────────────────────────────────────────────────
switch ($action) {

    // ── LOGIN ────────────────────────────────────────────────────────────────
    case 'login':
        $username = trim($data['username'] ?? '');
        $password = $data['password'] ?? '';

        if (!$username || !$password) {
            echo json_encode(['success' => false, 'msg' => 'Username and password are required.']);
            break;
        }

        $stmt = $pdo->prepare("SELECT * FROM accounts WHERE username = ? AND active = 1");
        $stmt->execute([$username]);
        $account = $stmt->fetch();

        if ($account && password_verify($password, $account['password_hash'])) {
            $_SESSION['user'] = $account;
            $pdo->prepare("UPDATE accounts SET last_login = NOW() WHERE id = ?")->execute([$account['id']]);
            echo json_encode(['success' => true, 'role' => $account['role']]);
        } else {
            echo json_encode(['success' => false, 'msg' => 'Invalid username or password.']);
        }
        break;

    // ── LOGOUT ───────────────────────────────────────────────────────────────
    case 'logout':
        session_destroy();
        echo json_encode(['success' => true]);
        break;

    // ── DASHBOARD ────────────────────────────────────────────────────────────
    case 'get_dashboard':
        $totalSKU = $pdo->query("SELECT COUNT(*) FROM inventory")->fetchColumn();
        $outStock = $pdo->query("SELECT COUNT(*) FROM inventory WHERE stock <= 0")->fetchColumn();
        $lowStock = $pdo->query("SELECT COUNT(*) FROM inventory WHERE stock > 0 AND stock <= min_stock")->fetchColumn();
        $invVal   = $pdo->query("SELECT COALESCE(SUM(price*stock),0) FROM inventory")->fetchColumn();
        $totalRev = $pdo->query("SELECT COALESCE(SUM(total),0) FROM transactions")->fetchColumn();
        $totalTx  = $pdo->query("SELECT COUNT(*) FROM transactions")->fetchColumn();
        $todayRev = $pdo->query("SELECT COALESCE(SUM(total),0) FROM transactions WHERE DATE(created_at)=CURDATE()")->fetchColumn();
        $todayTx  = $pdo->query("SELECT COUNT(*) FROM transactions WHERE DATE(created_at)=CURDATE()")->fetchColumn();
        $monthRev = $pdo->query("SELECT COALESCE(SUM(total),0) FROM transactions WHERE YEAR(created_at)=YEAR(NOW()) AND MONTH(created_at)=MONTH(NOW())")->fetchColumn();

        $chartDays = [];
        for ($i = 13; $i >= 0; $i--) {
            $date  = date('Y-m-d', strtotime("-{$i} days"));
            $label = date('D', strtotime("-{$i} days"));
            $s = $pdo->prepare("SELECT COALESCE(SUM(total),0) FROM transactions WHERE DATE(created_at)=?");
            $s->execute([$date]);
            $chartDays[] = ['label' => substr($label,0,2), 'rev' => (float)$s->fetchColumn()];
        }

        $topProducts = $pdo->query("SELECT item_name, SUM(subtotal) as rev, SUM(qty) as qty FROM tx_items GROUP BY item_name ORDER BY rev DESC LIMIT 8")->fetchAll();
        $recent      = $pdo->query("SELECT t.*, COUNT(ti.id) as sku_count FROM transactions t LEFT JOIN tx_items ti ON ti.transaction_id=t.id GROUP BY t.id ORDER BY t.created_at DESC LIMIT 10")->fetchAll();
        $alerts      = $pdo->query("SELECT i.*, c.name as cat FROM inventory i LEFT JOIN categories c ON c.id=i.category_id WHERE i.stock <= i.min_stock ORDER BY i.stock ASC LIMIT 10")->fetchAll();

        echo json_encode([
            'stats'       => compact('totalSKU','outStock','lowStock','invVal','totalRev','totalTx','todayRev','todayTx','monthRev'),
            'chartDays'   => $chartDays,
            'topProducts' => $topProducts,
            'recent'      => $recent,
            'alerts'      => $alerts,
        ]);
        break;

    // ── INVENTORY ────────────────────────────────────────────────────────────
    case 'get_inventory':
        $q       = '%' . ($data['search'] ?? '') . '%';
        $cat     = $data['category_id'] ?? 'all';
        $posOnly = !empty($data['pos_only']);

        $sql    = "SELECT i.*, c.name as cat FROM inventory i LEFT JOIN categories c ON c.id=i.category_id WHERE (i.name LIKE ? OR i.sku LIKE ? OR i.brand LIKE ? OR c.name LIKE ?)";
        $params = [$q, $q, $q, $q];

        if ($cat !== 'all') { $sql .= " AND i.category_id=?"; $params[] = $cat; }
        if ($posOnly)        { $sql .= " AND i.stock > 0"; }

        $sql .= " ORDER BY c.name, i.name";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        echo json_encode($stmt->fetchAll());
        break;

    case 'save_inventory':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }

        $id          = intval($data['id'] ?? 0);
        $sku         = trim($data['sku'] ?? '') ?: null;
        $name        = trim($data['name'] ?? '');
        $brand       = trim($data['brand'] ?? '') ?: null;
        $category_id = intval($data['category_id'] ?? 0) ?: null;
        $location    = trim($data['location'] ?? '') ?: null;
        $price       = (float)($data['price'] ?? 0);
        $cost        = (float)($data['cost'] ?? 0);
        $stock       = (float)($data['stock'] ?? 0);
        $min_stock   = (float)($data['min_stock'] ?? 5);
        $unit        = trim($data['unit'] ?? 'pcs');
        $description = trim($data['description'] ?? '') ?: null;

        if (!$name) { echo json_encode(['success'=>false,'msg'=>'Product name is required.']); break; }

        if ($id) {
            $pdo->prepare("UPDATE inventory SET sku=?,name=?,brand=?,category_id=?,location=?,price=?,cost=?,stock=?,min_stock=?,unit=?,description=?,updated_at=NOW() WHERE id=?")
                ->execute([$sku,$name,$brand,$category_id,$location,$price,$cost,$stock,$min_stock,$unit,$description,$id]);
        } else {
            $pdo->prepare("INSERT INTO inventory (sku,name,brand,category_id,location,price,cost,stock,min_stock,unit,description) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
                ->execute([$sku,$name,$brand,$category_id,$location,$price,$cost,$stock,$min_stock,$unit,$description]);
        }
        echo json_encode(['success' => true]);
        break;

    case 'delete_inventory':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }
        $pdo->prepare("DELETE FROM inventory WHERE id=?")->execute([intval($data['id'])]);
        echo json_encode(['success' => true]);
        break;

    // ── CATEGORIES ───────────────────────────────────────────────────────────
    case 'get_categories':
        $rows = $pdo->query("SELECT c.*, COUNT(i.id) as item_count FROM categories c LEFT JOIN inventory i ON i.category_id=c.id GROUP BY c.id ORDER BY c.name")->fetchAll();
        echo json_encode($rows);
        break;

    case 'save_category':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }
        $id   = intval($data['id'] ?? 0);
        $name = trim($data['name'] ?? '');
        $desc = trim($data['description'] ?? '') ?: null;
        if (!$name) { echo json_encode(['success'=>false,'msg'=>'Name required.']); break; }
        if ($id) {
            $pdo->prepare("UPDATE categories SET name=?,description=? WHERE id=?")->execute([$name,$desc,$id]);
        } else {
            $pdo->prepare("INSERT INTO categories (name,description) VALUES (?,?)")->execute([$name,$desc]);
        }
        echo json_encode(['success' => true]);
        break;

    case 'delete_category':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }
        $id = intval($data['id']);
        $count = $pdo->prepare("SELECT COUNT(*) FROM inventory WHERE category_id=?");
        $count->execute([$id]);
        if ($count->fetchColumn() > 0) { echo json_encode(['success'=>false,'msg'=>'Category still has items — reassign them first.']); break; }
        $pdo->prepare("DELETE FROM categories WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
        break;

    // ── CHECKOUT ─────────────────────────────────────────────────────────────
    case 'checkout':
        $items         = $data['items'] ?? [];
        $discountType  = $data['discount_type']  ?? 'none';
        $discountValue = (float)($data['discount_value'] ?? 0);

        if (empty($items)) { echo json_encode(['success'=>false,'msg'=>'Cart is empty.']); break; }

        $pdo->beginTransaction();
        try {
            $subtotal  = 0;
            $cartLines = [];

            foreach ($items as $item) {
                $inv = $pdo->prepare("SELECT * FROM inventory WHERE id=? FOR UPDATE");
                $inv->execute([intval($item['id'])]);
                $inv = $inv->fetch();

                if (!$inv || $inv['stock'] < $item['qty']) {
                    throw new Exception("Insufficient stock for: {$item['name']}");
                }

                $lineTotal   = round($inv['price'] * $item['qty'], 2);
                $subtotal   += $lineTotal;
                $cartLines[] = ['inv' => $inv, 'qty' => (float)$item['qty'], 'subtotal' => $lineTotal];
            }

            $discountAmount = match($discountType) {
                'percent' => $subtotal * ($discountValue / 100),
                'fixed'   => min($discountValue, $subtotal),
                default   => 0,
            };

            $total     = round($subtotal - $discountAmount, 2);
            $itemCount = array_sum(array_column($cartLines, 'qty'));

            $txNum = $pdo->query("SELECT COUNT(*) FROM transactions")->fetchColumn() + 1;
            $txId  = 'TXN-' . str_pad($txNum, 5, '0', STR_PAD_LEFT);

            $pdo->prepare("INSERT INTO transactions (tx_id,cashier_id,cashier_name,subtotal,discount_amount,discount_type,discount_value,total,item_count) VALUES (?,?,?,?,?,?,?,?,?)")
                ->execute([$txId, $user['id'], $user['full_name'], round($subtotal,2), round($discountAmount,2), $discountType, $discountValue, $total, $itemCount]);

            $txDbId = $pdo->lastInsertId();

            foreach ($cartLines as $line) {
                $pdo->prepare("INSERT INTO tx_items (transaction_id,inventory_id,sku,item_name,price,qty,unit,subtotal) VALUES (?,?,?,?,?,?,?,?)")
                    ->execute([$txDbId, $line['inv']['id'], $line['inv']['sku'], $line['inv']['name'], $line['inv']['price'], $line['qty'], $line['inv']['unit'], $line['subtotal']]);

                $pdo->prepare("UPDATE inventory SET stock=ROUND(stock-?,3), updated_at=NOW() WHERE id=?")
                    ->execute([$line['qty'], $line['inv']['id']]);
            }

            $pdo->commit();

            $tx    = $pdo->prepare("SELECT * FROM transactions WHERE id=?"); $tx->execute([$txDbId]); $tx = $tx->fetch();
            $txItm = $pdo->prepare("SELECT * FROM tx_items WHERE transaction_id=?"); $txItm->execute([$txDbId]);

            echo json_encode(['success'=>true,'transaction'=>$tx,'items'=>$txItm->fetchAll()]);

        } catch (Exception $e) {
            $pdo->rollBack();
            echo json_encode(['success'=>false,'msg'=>$e->getMessage()]);
        }
        break;

    // ── TRANSACTIONS ─────────────────────────────────────────────────────────
    case 'get_transactions':
        $q          = '%' . ($data['search'] ?? '') . '%';
        $isCashier  = ($user['role'] === 'cashier');
        $dateFrom   = $data['date_from'] ?? '';
        $dateTo     = $data['date_to']   ?? '';
        $cashierF   = $data['cashier']   ?? '';

        $sortCol = match($data['sort'] ?? 'created_at') {
            'tx_id'        => 't.tx_id',
            'cashier_name' => 't.cashier_name',
            'total'        => 't.total',
            'item_count'   => 't.item_count',
            default        => 't.created_at',
        };
        $sortDir = ($data['dir'] ?? 'desc') === 'asc' ? 'ASC' : 'DESC';

        $where  = "WHERE (t.tx_id LIKE ? OR t.cashier_name LIKE ?)";
        $params = [$q, $q];

        if ($isCashier)  { $where .= " AND t.cashier_id=?";           $params[] = $user['id']; }
        if ($dateFrom)   { $where .= " AND DATE(t.created_at) >= ?";  $params[] = $dateFrom; }
        if ($dateTo)     { $where .= " AND DATE(t.created_at) <= ?";  $params[] = $dateTo; }
        if ($cashierF)   { $where .= " AND t.cashier_name = ?";       $params[] = $cashierF; }

        $rows = $pdo->prepare("SELECT t.*, COUNT(ti.id) as sku_count FROM transactions t LEFT JOIN tx_items ti ON ti.transaction_id=t.id $where GROUP BY t.id ORDER BY $sortCol $sortDir LIMIT 500");
        $rows->execute($params);

        $statsWhere = $isCashier ? "WHERE cashier_id={$user['id']}" : '';
        $stats = $pdo->query("SELECT COUNT(*) as cnt, COALESCE(SUM(total),0) as rev, COALESCE(AVG(total),0) as avg, COALESCE(SUM(discount_amount),0) as disc FROM transactions $statsWhere")->fetch();

        // Return list of cashier names for the filter dropdown
        $cashiersQ = $isCashier
            ? $pdo->prepare("SELECT DISTINCT cashier_name FROM transactions WHERE cashier_id=? ORDER BY cashier_name")
            : $pdo->prepare("SELECT DISTINCT cashier_name FROM transactions ORDER BY cashier_name");
        $isCashier ? $cashiersQ->execute([$user['id']]) : $cashiersQ->execute();
        $cashiers = $cashiersQ->fetchAll(PDO::FETCH_COLUMN);

        echo json_encode(['rows' => $rows->fetchAll(), 'stats' => $stats, 'cashiers' => $cashiers]);
        break;

    case 'get_transaction_detail':
        $id    = intval($data['id']);
        $tx    = $pdo->prepare("SELECT * FROM transactions WHERE id=?"); $tx->execute([$id]); $tx = $tx->fetch();
        $items = $pdo->prepare("SELECT * FROM tx_items WHERE transaction_id=?"); $items->execute([$id]);
        echo json_encode(['transaction' => $tx, 'items' => $items->fetchAll()]);
        break;

    case 'delete_transaction':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }
        $id = intval($data['id']);
        if (!$id) { echo json_encode(['success'=>false,'msg'=>'Invalid ID']); break; }
        // tx_items cascade-deletes via FK
        $pdo->prepare("DELETE FROM transactions WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
        break;

    // ── DAILY REPORT ─────────────────────────────────────────────────────────
    case 'get_daily_report':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }

        $date = $data['date'] ?? date('Y-m-d');

        $transactions = $pdo->prepare(
            "SELECT t.*, COUNT(ti.id) as sku_count FROM transactions t
             LEFT JOIN tx_items ti ON ti.transaction_id=t.id
             WHERE DATE(t.created_at)=? GROUP BY t.id ORDER BY t.created_at ASC"
        );
        $transactions->execute([$date]);
        $txRows = $transactions->fetchAll();

        // Fetch items for each transaction (for full print)
        $txIds = array_column($txRows, 'id');
        $allItems = [];
        if ($txIds) {
            $in   = implode(',', array_fill(0, count($txIds), '?'));
            $stmt = $pdo->prepare("SELECT * FROM tx_items WHERE transaction_id IN ($in) ORDER BY transaction_id");
            $stmt->execute($txIds);
            foreach ($stmt->fetchAll() as $row) {
                $allItems[$row['transaction_id']][] = $row;
            }
        }

        $stats = $pdo->prepare(
            "SELECT COUNT(*) as count, COALESCE(SUM(total),0) as revenue,
                    COALESCE(SUM(subtotal),0) as subtotal,
                    COALESCE(SUM(discount_amount),0) as discounts,
                    COALESCE(AVG(total),0) as avg_tx,
                    COALESCE(SUM(item_count),0) as item_count
             FROM transactions WHERE DATE(created_at)=?"
        );
        $stats->execute([$date]);

        $topProducts = $pdo->prepare(
            "SELECT ti.item_name, SUM(ti.qty) as qty, SUM(ti.subtotal) as rev
             FROM tx_items ti JOIN transactions t ON t.id=ti.transaction_id
             WHERE DATE(t.created_at)=? GROUP BY ti.item_name ORDER BY rev DESC"
        );
        $topProducts->execute([$date]);

        $cashierBreakdown = $pdo->prepare(
            "SELECT cashier_name, COUNT(*) as tx_count, COALESCE(SUM(total),0) as revenue
             FROM transactions WHERE DATE(created_at)=? GROUP BY cashier_id, cashier_name"
        );
        $cashierBreakdown->execute([$date]);

        echo json_encode([
            'date'              => $date,
            'stats'             => $stats->fetch(),
            'transactions'      => $txRows,
            'tx_items'          => $allItems,
            'top_products'      => $topProducts->fetchAll(),
            'cashier_breakdown' => $cashierBreakdown->fetchAll(),
        ]);
        break;

    // ── ACCOUNTS ─────────────────────────────────────────────────────────────
    case 'get_accounts':
        if ($user['role'] !== 'admin') { echo json_encode([]); break; }
        $rows = $pdo->query("SELECT a.*, (SELECT COUNT(*) FROM transactions WHERE cashier_id=a.id) as tx_count FROM accounts a ORDER BY a.full_name")->fetchAll();
        echo json_encode($rows);
        break;

    case 'save_account':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }
        $id        = intval($data['id'] ?? 0);
        $full_name = trim($data['full_name'] ?? '');
        $username  = trim($data['username'] ?? '');
        $role      = in_array($data['role'] ?? '', ['admin','cashier']) ? $data['role'] : 'cashier';
        $password  = $data['password'] ?? '';

        if (!$full_name || !$username) { echo json_encode(['success'=>false,'msg'=>'Name and username are required.']); break; }

        if ($id) {
            if ($password) {
                $pdo->prepare("UPDATE accounts SET full_name=?,username=?,role=?,password_hash=? WHERE id=?")->execute([$full_name,$username,$role,password_hash($password,PASSWORD_DEFAULT),$id]);
            } else {
                $pdo->prepare("UPDATE accounts SET full_name=?,username=?,role=? WHERE id=?")->execute([$full_name,$username,$role,$id]);
            }
        } else {
            if (strlen($password) < 6) { echo json_encode(['success'=>false,'msg'=>'Password must be at least 6 characters.']); break; }
            $pdo->prepare("INSERT INTO accounts (full_name,username,password_hash,role,active) VALUES (?,?,?,?,1)")->execute([$full_name,$username,password_hash($password,PASSWORD_DEFAULT),$role]);
        }
        echo json_encode(['success' => true]);
        break;

    case 'toggle_account':
        if ($user['role'] !== 'admin') { echo json_encode(['success'=>false,'msg'=>'Forbidden']); break; }
        $id     = intval($data['id']);
        $active = intval($data['active']);
        if ($id === $user['id']) { echo json_encode(['success'=>false,'msg'=>'Cannot deactivate your own account.']); break; }
        $pdo->prepare("UPDATE accounts SET active=? WHERE id=?")->execute([$active,$id]);
        echo json_encode(['success' => true]);
        break;

    // ── PROFILE ──────────────────────────────────────────────────────────────
    case 'change_password':
        $current = $data['current'] ?? '';
        $newPass = $data['new'] ?? '';
        if (strlen($newPass) < 6) { echo json_encode(['success'=>false,'msg'=>'Password must be at least 6 characters.']); break; }

        $acc = $pdo->prepare("SELECT password_hash FROM accounts WHERE id=?"); $acc->execute([$user['id']]); $acc = $acc->fetch();
        if (!password_verify($current, $acc['password_hash'])) { echo json_encode(['success'=>false,'msg'=>'Current password is incorrect.']); break; }

        $pdo->prepare("UPDATE accounts SET password_hash=? WHERE id=?")->execute([password_hash($newPass,PASSWORD_DEFAULT),$user['id']]);
        echo json_encode(['success' => true]);
        break;

    default:
        http_response_code(400);
        echo json_encode(['error' => "Unknown action: $action"]);
}
?>