/**
 * IronPoint POS — script.js
 * All UI rendering and API calls live here.
 */

// ═══════════════════════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════════════════════
const App = {
    cart:        [],
    currentView: '',
    posCategory: 'all',
    posSearch:   '',
    disc:        { type: 'none', value: 0 },
};

// ═══════════════════════════════════════════════════════════════════════════
//  UTILITIES
// ═══════════════════════════════════════════════════════════════════════════
const peso = n => '₱' + parseFloat(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc  = s => String(s ?? '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

async function api(action, data = {}) {
    try {
        const res = await fetch(`api/api.php?action=${action}`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(data),
        });
        if (res.status === 401) { window.location.reload(); return null; }
        return await res.json();
    } catch (e) {
        console.error('API Error:', e);
        return { success: false, msg: 'Network error — check your connection.' };
    }
}

function setContent(html)  { document.getElementById('main-content').innerHTML = html; }
function setActions(html)  { document.getElementById('tb-actions').innerHTML = html; }
function setTitle(t, s)    { document.getElementById('pg-title').textContent = t; document.getElementById('pg-sub').textContent = s; }

// ═══════════════════════════════════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════════════════════════════════
function showModal(html, size = '') {
    document.getElementById('modal-root').innerHTML = `
        <div class="overlay" onclick="if(event.target===this)closeModal()">
            <div class="modal ${size}">${html}</div>
        </div>`;
}
function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

// ═══════════════════════════════════════════════════════════════════════════
//  SIDEBAR / MOBILE
// ═══════════════════════════════════════════════════════════════════════════
const NAVS = {
    admin:   ['dashboard','inventory','pos','transactions','daily-report','accounts','categories'],
    cashier: ['pos','transactions'],
};
const NAV_LABELS = {
    dashboard:    'Dashboard',
    inventory:    'Inventory',
    pos:          'Point of Sale',
    transactions: 'Transactions',
    'daily-report': 'Daily Report',
    accounts:     'Accounts',
    categories:   'Categories',
    profile:      'My Profile',
};
const NAV_ICONS = {
    dashboard:    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>`,
    inventory:    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>`,
    pos:          `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-4 0v2"/></svg>`,
    transactions: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
    'daily-report':`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    accounts:     `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    categories:   `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
    profile:      `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
};

function buildSidebar() {
    if (!SESSION.loggedIn) return;
    const role  = SESSION.user.role;
    const items = NAVS[role] || NAVS.cashier;
    const nav   = document.getElementById('sb-nav');
    if (!nav) return;

    const sections = {
        dashboard:      'Overview',
        inventory:      'Operations',
        pos:            role === 'cashier' ? 'Operations' : null,
        transactions:   null,
        'daily-report': 'Reports',
        accounts:       'Admin',
        categories:     null,
    };

    let html = '';
    let lastSection = '';
    items.forEach(id => {
        const sec = sections[id];
        if (sec && sec !== lastSection) {
            html += `<div class="nav-sec">${sec}</div>`;
            lastSection = sec;
        }
        html += `<button class="ni${App.currentView === id ? ' active' : ''}" onclick="navigate('${id}')">
            ${NAV_ICONS[id] || ''} ${NAV_LABELS[id]}
        </button>`;
    });

    // Profile & Logout always at bottom
    html += `<div class="nav-sec">Account</div>`;
    html += `<button class="ni${App.currentView === 'profile' ? ' active' : ''}" onclick="navigate('profile')">${NAV_ICONS.profile} My Profile</button>`;
    html += `<button class="ni" onclick="doLogout()">${logoutIcon()} Sign Out</button>`;

    nav.innerHTML = html;
}

function logoutIcon() {
    return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`;
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sb-overlay').classList.toggle('show');
}
function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sb-overlay').classList.remove('show');
}

// ═══════════════════════════════════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════════════════════════════════
async function doLogin() {
    const u    = document.getElementById('li-u').value.trim();
    const p    = document.getElementById('li-p').value;
    const err  = document.getElementById('login-err');
    const btn  = document.getElementById('login-btn');

    err.style.display = 'none';
    if (!u || !p) { showLoginErr('Please fill in all fields.'); return; }

    btn.disabled = true;
    btn.textContent = 'Signing in…';

    const res = await api('login', { username: u, password: p });

    if (res?.success) {
        window.location.reload();
    } else {
        showLoginErr(res?.msg || 'Invalid credentials.');
        btn.disabled = false;
        btn.textContent = 'Sign In';
    }
}

function showLoginErr(msg) {
    const el = document.getElementById('login-err');
    el.textContent  = msg;
    el.style.display = 'block';
}

async function doLogout() {
    await api('logout');
    window.location.reload();
}

// ═══════════════════════════════════════════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════════════════════════════════════════
const PAGE_META = {
    dashboard:      ['Dashboard',       'Store overview & performance'],
    inventory:      ['Inventory',        'Products, stock levels & pricing'],
    pos:            ['Point of Sale',    'Process hardware sales'],
    transactions:   ['Transactions',     'Sales history & receipts'],
    'daily-report': ['Daily Report',     'Transaction summary for a specific day'],
    accounts:       ['Accounts',         'User accounts & access control'],
    categories:     ['Categories',       'Product category management'],
    profile:        ['My Profile',       'Account settings'],
};

function navigate(view) {
    App.currentView = view;
    closeSidebar();
    buildSidebar();
    setActions('');

    const [title, sub] = PAGE_META[view] || [view, ''];
    setTitle(title, sub);

    const pages = {
        dashboard:      pgDashboard,
        inventory:      pgInventory,
        pos:            pgPOS,
        transactions:   pgTransactions,
        'daily-report': pgDailyReport,
        accounts:       pgAccounts,
        categories:     pgCategories,
        profile:        pgProfile,
    };

    pages[view]?.();
}

// ═══════════════════════════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════
async function pgDashboard() {
    setContent(`<div class="loading">Loading dashboard…</div>`);
    const d = await api('get_dashboard');
    if (!d) return;

    const { stats: s, chartDays, topProducts, recent, alerts } = d;
    const maxRev = Math.max(...chartDays.map(d => d.rev), 1);

    setContent(`
    <div class="sg stats-5">
        ${statCard('Total SKUs',       s.totalSKU,              'steel', s.totalSKU - s.outStock + ' available')}
        ${statCard('Inventory Value',  peso(s.invVal),          'gold',  'at selling price', true)}
        ${statCard('Total Revenue',    peso(s.totalRev),        'green', s.totalTx + ' transactions', true)}
        ${statCard('This Month',       peso(s.monthRev),        'amber', 'Today: ' + peso(s.todayRev) + ' (' + s.todayTx + ' tx)', true)}
        ${statCard('Stock Alerts',     parseInt(s.lowStock)+parseInt(s.outStock), 'red', s.outStock + ' out · ' + s.lowStock + ' low')}
    </div>

    <div class="dash-grid">
        <div class="sc">
            <div class="sc-lbl">Revenue — Last 14 Days</div>
            <div class="chart-bars">
                ${chartDays.map(d => `
                    <div class="chart-col">
                        <div class="cb" style="height:${Math.max(3, (d.rev / maxRev) * 60)}px" title="${peso(d.rev)}"></div>
                        <div class="cb-l">${d.label}</div>
                    </div>`).join('')}
            </div>
        </div>
        <div class="sc">
            <div class="sc-lbl">Top Products by Revenue</div>
            <div style="margin-top:8px">
                ${topProducts.length === 0 ? '<div class="empty-inline">No data yet</div>' :
                    topProducts.map((r, i) => `
                    <div class="top-row">
                        <span class="top-name">${i + 1}. ${esc(r.item_name)}</span>
                        <span class="mono" style="color:var(--gold-text);flex-shrink:0">${peso(r.rev)}</span>
                    </div>`).join('')}
            </div>
        </div>
        <div class="sc">
            <div class="sc-lbl" style="display:flex;justify-content:space-between">
                Stock Alerts <span style="color:var(--red-text)">${parseInt(s.lowStock)+parseInt(s.outStock)} items</span>
            </div>
            ${alerts.length === 0
                ? '<div style="color:var(--green-text);font-size:12px;margin-top:8px">✓ All fully stocked</div>'
                : alerts.map(i => `
                    <div class="top-row">
                        <span class="top-name">${esc(i.name)}</span>
                        <span class="bdg ${i.stock <= 0 ? 'red' : 'yellow'}" style="flex-shrink:0">${i.stock <= 0 ? 'OUT' : i.stock + ' ' + i.unit}</span>
                    </div>`).join('')}
        </div>
    </div>

    <div class="sec-hdr">Recent Transactions</div>
    <div class="tw">
        ${recent.length === 0 ? '<div class="empty-st">No transactions yet</div>' : `
        <div class="table-wrap">
        <table>
            <thead><tr><th>Receipt</th><th>Date & Time</th><th>Cashier</th><th>Items</th><th>Discount</th><th>Total</th><th></th></tr></thead>
            <tbody>
            ${recent.map(t => `<tr>
                <td class="mono" style="font-size:11px">${esc(t.tx_id)}</td>
                <td style="font-size:11.5px;color:var(--text2)">${t.created_at}</td>
                <td>${esc(t.cashier_name)}</td>
                <td style="font-size:12px">${t.item_count} pcs · ${t.sku_count} SKU</td>
                <td>${t.discount_amount > 0 ? `<span class="bdg gold">${t.discount_type === 'percent' ? t.discount_value + '%' : peso(t.discount_amount)}</span>` : '<span style="color:var(--text3)">—</span>'}</td>
                <td class="mono" style="color:var(--green-text);font-weight:600">${peso(t.total)}</td>
                <td><button class="btn sm" onclick="openReceiptById(${t.id})">Receipt</button></td>
            </tr>`).join('')}
            </tbody>
        </table>
        </div>`}
    </div>`);
}

function statCard(label, value, color, sub, small = false) {
    return `<div class="sc">
        <div class="sc-accent" style="background:var(--${color})"></div>
        <div class="sc-lbl">${label}</div>
        <div class="sc-val c-${color}" ${small ? 'style="font-size:17px"' : ''}>${value}</div>
        <div class="sc-sub">${sub}</div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════════════════════
//  INVENTORY
// ═══════════════════════════════════════════════════════════════════════════
async function pgInventory() {
    const search = App.inv_search || '';
    const isAdmin = SESSION.user.role === 'admin';

    setContent(`<div class="loading">Loading inventory…</div>`);

    const [items, cats] = await Promise.all([
        api('get_inventory', { search }),
        api('get_categories'),
    ]);

    if (!items || !cats) return;

    const total = items.length;
    const val   = items.reduce((s, i) => s + i.price * i.stock, 0);
    const low   = items.filter(i => i.stock > 0 && i.stock <= i.min_stock).length;
    const out   = items.filter(i => i.stock <= 0).length;

    setActions(`
        <div class="srch">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input placeholder="SKU, name, brand, category…" value="${esc(search)}" oninput="App.inv_search=this.value;pgInventory()">
        </div>
        ${isAdmin ? `<button class="btn gold" onclick="openInvModal(null, ${JSON.stringify(cats).replace(/"/g,'&quot;')})">+ Add Item</button>` : ''}`);

    setContent(`
    <div class="sg stats-4">
        ${statCard('Total SKUs',      total,       'steel', '')}
        ${statCard('Inventory Value', peso(val),   'gold',  'at selling price', true)}
        ${statCard('Low Stock',       low,         'amber', 'needs reorder')}
        ${statCard('Out of Stock',    out,         'red',   'unavailable')}
    </div>
    <div class="tw">
    <div class="table-wrap">
    <table>
        <thead><tr>
            <th>SKU</th><th>Product</th><th>Brand</th><th>Category</th>
            <th>Location</th><th>Price</th><th>Cost</th><th>Margin</th>
            <th>Stock</th><th>Unit</th><th>Status</th>
            ${isAdmin ? '<th>Actions</th>' : ''}
        </tr></thead>
        <tbody>
        ${items.length === 0 ? `<tr><td colspan="12"><div class="empty-st">No items found</div></td></tr>` :
            items.map(r => {
                const m  = r.cost > 0 ? Math.round((r.price - r.cost) / r.price * 100) : null;
                const mc = m >= 30 ? 'green' : m >= 15 ? 'yellow' : 'red';
                const sc = r.stock <= 0 ? 'red' : r.stock <= r.min_stock ? 'yellow' : 'green';
                return `<tr>
                    <td class="mono" style="font-size:11px;color:var(--text3)">${esc(r.sku || '—')}</td>
                    <td style="font-weight:500">${esc(r.name)}</td>
                    <td style="color:var(--text2);font-size:12px">${esc(r.brand || '—')}</td>
                    <td><span class="bdg steel" style="font-size:10px">${esc(r.cat || '—')}</span></td>
                    <td style="color:var(--text3);font-size:11.5px">${esc(r.location || '—')}</td>
                    <td class="mono">${peso(r.price)}</td>
                    <td class="mono" style="color:var(--text2)">${peso(r.cost)}</td>
                    <td>${m !== null ? `<span class="bdg ${mc}">${m}%</span>` : '<span style="color:var(--text3)">—</span>'}</td>
                    <td class="mono" style="font-weight:600">${r.stock}</td>
                    <td style="color:var(--text3);font-size:11.5px">${esc(r.unit)}</td>
                    <td><span class="bdg ${sc}">${r.stock <= 0 ? 'OUT' : r.stock <= r.min_stock ? 'LOW' : 'OK'}</span></td>
                    ${isAdmin ? `<td>
                        <div style="display:flex;gap:5px">
                            <button class="btn sm" onclick='openInvModal(${JSON.stringify(r)}, ${JSON.stringify(cats)})'>Edit</button>
                            <button class="btn sm danger" onclick="deleteInvItem(${r.id}, '${esc(r.name)}')">Del</button>
                        </div>
                    </td>` : ''}
                </tr>`;
            }).join('')}
        </tbody>
    </table>
    </div>
    </div>`);
}

function openInvModal(item, cats) {
    const isEdit = !!item;
    showModal(`
    <div class="mtitle">${isEdit ? 'Edit Product' : 'Add New Product'}</div>
    <div class="fr">
        <div class="fg"><label class="fl">SKU</label><input class="fi" id="f-sku" value="${esc(item?.sku || '')}" placeholder="e.g. HW-001"></div>
        <div class="fg"><label class="fl">Unit</label>
            <select class="fi" id="f-unit">
                ${['pcs','m','ft','kg','L','box','set','pair','roll','bag'].map(u => `<option ${(item?.unit||'pcs')===u?'selected':''}>${u}</option>`).join('')}
            </select>
        </div>
    </div>
    <div class="fg"><label class="fl">Product Name *</label><input class="fi" id="f-name" value="${esc(item?.name || '')}" placeholder="e.g. 10mm Concrete Drill Bit"></div>
    <div class="fr">
        <div class="fg"><label class="fl">Brand</label><input class="fi" id="f-brand" value="${esc(item?.brand || '')}" placeholder="e.g. Bosch"></div>
        <div class="fg"><label class="fl">Category</label>
            <select class="fi" id="f-cat">
                <option value="">— None —</option>
                ${cats.map(c => `<option value="${c.id}" ${item?.category_id == c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
        </div>
    </div>
    <div class="fg"><label class="fl">Location</label><input class="fi" id="f-loc" value="${esc(item?.location || '')}" placeholder="e.g. Aisle 3, Shelf B"></div>
    <div class="fr3">
        <div class="fg"><label class="fl">Selling Price *</label><input class="fi" id="f-price" type="number" step="0.01" min="0" value="${item?.price || ''}"></div>
        <div class="fg"><label class="fl">Cost Price</label><input class="fi" id="f-cost" type="number" step="0.01" min="0" value="${item?.cost || ''}"></div>
        <div class="fg"><label class="fl">Stock *</label><input class="fi" id="f-stock" type="number" step="0.001" min="0" value="${item?.stock || ''}"></div>
    </div>
    <div class="fr">
        <div class="fg"><label class="fl">Min Stock (Reorder)</label><input class="fi" id="f-min" type="number" step="0.001" min="0" value="${item?.min_stock || 5}"></div>
        <div></div>
    </div>
    <div id="inv-err" class="err-msg" style="display:none"></div>
    <div class="mact">
        <button class="btn" onclick="closeModal()">Cancel</button>
        <button class="btn gold" onclick="saveInvItem(${item?.id || 'null'})">${isEdit ? 'Save Changes' : 'Add Product'}</button>
    </div>`, 'lg');
}

async function saveInvItem(id) {
    const name = document.getElementById('f-name').value.trim();
    if (!name) { document.getElementById('inv-err').textContent = 'Product name is required.'; document.getElementById('inv-err').style.display = 'block'; return; }

    const payload = {
        id:          id || 0,
        sku:         document.getElementById('f-sku').value.trim(),
        name,
        brand:       document.getElementById('f-brand').value.trim(),
        category_id: document.getElementById('f-cat').value,
        location:    document.getElementById('f-loc').value.trim(),
        price:       parseFloat(document.getElementById('f-price').value) || 0,
        cost:        parseFloat(document.getElementById('f-cost').value) || 0,
        stock:       parseFloat(document.getElementById('f-stock').value) || 0,
        min_stock:   parseFloat(document.getElementById('f-min').value) || 5,
        unit:        document.getElementById('f-unit').value,
    };

    const res = await api('save_inventory', payload);
    if (res?.success) { closeModal(); pgInventory(); }
    else { document.getElementById('inv-err').textContent = res?.msg || 'Save failed.'; document.getElementById('inv-err').style.display = 'block'; }
}

async function deleteInvItem(id, name) {
    showModal(`
    <div class="mtitle">Delete Product</div>
    <p class="confirm-txt">Delete <strong>${esc(name)}</strong>? This cannot be undone.</p>
    <div class="mact">
        <button class="btn" onclick="closeModal()">Cancel</button>
        <button class="btn danger" onclick="confirmDeleteInv(${id})">Delete</button>
    </div>`, 'sm');
}

async function confirmDeleteInv(id) {
    const res = await api('delete_inventory', { id });
    if (res?.success) { closeModal(); pgInventory(); }
    else alert(res?.msg || 'Delete failed.');
}

// ═══════════════════════════════════════════════════════════════════════════
//  POS
// ═══════════════════════════════════════════════════════════════════════════
async function pgPOS() {
    const cats = await api('get_categories');
    renderPOS(cats);
    loadPOSProducts(cats);
}

function renderPOS(cats) {
    document.getElementById('main-content').innerHTML = `
    <div class="pos-wrap">
        <div class="pos-left">
            <div class="pos-top-bar">
                <div class="cat-strip" id="cat-strip">
                    <button class="ct${App.posCategory === 'all' ? ' on' : ''}" data-cat="all">All</button>
                    ${(cats || []).map(c => `<button class="ct${App.posCategory == c.id ? ' on' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`).join('')}
                </div>
                <div class="srch pos-srch">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                    <input placeholder="Search products…" id="pos-search" value="${esc(App.posSearch)}" oninput="App.posSearch=this.value;loadPOSProducts()">
                </div>
            </div>
            <div class="prod-grid" id="pos-grid">
                <div class="loading">Loading products…</div>
            </div>
        </div>

        <div class="pos-right">
            <div class="cart-hdr">
                <div class="cart-title">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                    Cart <span id="cart-count" class="bdg steel" style="margin-left:4px">0</span>
                </div>
                <button class="btn sm danger" onclick="clearCart()" style="font-size:11px">Clear</button>
            </div>

            <div class="cart-body" id="cart-body"></div>

            <div class="cart-ftr">
                <div class="tr-row"><span class="tr-lbl">Subtotal</span><span class="tr-val" id="cart-subtotal">₱0.00</span></div>
                <div class="disc-row">
                    <span class="disc-label">Discount</span>
                    <select class="disc-type" id="disc-type" onchange="recalcDiscount()">
                        <option value="none">None</option>
                        <option value="percent">%</option>
                        <option value="fixed">₱ Fixed</option>
                    </select>
                    <input class="disc-input" id="disc-val" type="number" min="0" value="0" disabled oninput="recalcDiscount()">
                    <span class="mono" id="disc-amt" style="font-size:12px;color:var(--red-text);min-width:60px;text-align:right"></span>
                </div>
                <div class="tr-row grand">
                    <span class="tr-lbl">Total</span>
                    <span class="tr-val c-gold" id="cart-total">₱0.00</span>
                </div>
                <button class="btn gold checkout-btn" id="checkout-btn" onclick="doCheckout()" disabled>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                    Checkout
                </button>
            </div>
        </div>
    </div>`;

    // Attach category button click events after DOM is built
    document.querySelectorAll('.cat-strip .ct').forEach(btn => {
        btn.addEventListener('click', function () {
            App.posCategory = this.dataset.cat;
            document.querySelectorAll('.cat-strip .ct').forEach(b => b.classList.remove('on'));
            this.classList.add('on');
            loadPOSProducts();
        });
    });

    renderCart();
}

async function loadPOSProducts() {
    const grid = document.getElementById('pos-grid');
    if (!grid) return;

    const products = await api('get_inventory', {
        search:      App.posSearch,
        category_id: App.posCategory,
        pos_only:    false,
    });

    if (!products) return;

    if (products.length === 0) {
        grid.innerHTML = `<div class="empty-st" style="grid-column:1/-1">No products found</div>`;
        return;
    }

    grid.innerHTML = products.map(p => `
    <div class="pc${p.stock <= 0 ? ' oos' : ''}" onclick='addToCart(${JSON.stringify({id:p.id,name:p.name,price:+p.price,stock:+p.stock,unit:p.unit,sku:p.sku,cat:p.cat})})'>
        ${p.stock > 0 && p.stock <= p.min_stock ? '<div class="pc-low"></div>' : ''}
        <div class="pc-cat">${esc(p.cat || 'Hardware')}</div>
        <div class="pc-name">${esc(p.name)}</div>
        <div class="pc-price">${peso(p.price)}</div>
        <div class="pc-stock">${p.stock > 0 ? p.stock + ' ' + p.unit + ' in stock' : 'Out of stock'}</div>
    </div>`).join('');
}

function setPosCategory(cat) {
    App.posCategory = cat;
    document.querySelectorAll('.cat-strip .ct').forEach(btn => btn.classList.remove('on'));
    document.querySelector(`.cat-strip .ct[data-cat="${cat}"]`)?.classList.add('on');
    loadPOSProducts();
}

function addToCart(item) {
    const ex = App.cart.find(c => c.id === item.id);
    if (ex) {
        if (ex.qty >= item.stock) return;
        ex.qty = Math.round((ex.qty + 1) * 100) / 100;
    } else {
        App.cart.push({ ...item, qty: 1 });
    }
    renderCart();
}

function changeQty(id, delta) {
    const ci = App.cart.find(c => c.id === id);
    if (!ci) return;
    ci.qty = Math.round((ci.qty + delta) * 100) / 100;
    if (ci.qty <= 0) App.cart = App.cart.filter(c => c.id !== id);
    renderCart();
}

function clearCart() {
    App.cart = [];
    App.disc = { type: 'none', value: 0 };
    renderCart();
}

function renderCart() {
    const body      = document.getElementById('cart-body');
    const countEl   = document.getElementById('cart-count');
    const subtotalEl= document.getElementById('cart-subtotal');
    const totalEl   = document.getElementById('cart-total');
    const btn       = document.getElementById('checkout-btn');
    const discAmtEl = document.getElementById('disc-amt');

    if (!body) return;

    if (App.cart.length === 0) {
        body.innerHTML = `<div class="cart-empty"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color:var(--text3)"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>Cart is empty</div>`;
        countEl.textContent = '0';
        subtotalEl.textContent = '₱0.00';
        totalEl.textContent   = '₱0.00';
        discAmtEl.textContent  = '';
        if (btn) btn.disabled = true;
        return;
    }

    const subtotal = App.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const disc     = App.disc;
    const discAmt  = disc.type === 'percent' ? subtotal * (disc.value / 100)
                   : disc.type === 'fixed'   ? Math.min(disc.value, subtotal)
                   : 0;
    const total    = subtotal - discAmt;

    body.innerHTML = App.cart.map(ci => `
    <div class="ci">
        <div class="ci-info">
            <div class="ci-name">${esc(ci.name)}</div>
            <div class="ci-up">${peso(ci.price)} / ${ci.unit}</div>
        </div>
        <div class="qc">
            <button class="qb" onclick="changeQty(${ci.id}, -1)">−</button>
            <span class="qn">${ci.qty}</span>
            <button class="qb" onclick="changeQty(${ci.id}, 1)">+</button>
        </div>
        <div class="ci-sub">${peso(ci.price * ci.qty)}</div>
    </div>`).join('');

    const totalCount = App.cart.reduce((s, i) => s + i.qty, 0);
    countEl.textContent   = totalCount;
    subtotalEl.textContent = peso(subtotal);
    discAmtEl.textContent  = discAmt > 0 ? '−' + peso(discAmt) : '';
    totalEl.textContent    = peso(total);
    if (btn) { btn.disabled = false; btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Checkout · ${peso(total)}`; }
}

function recalcDiscount() {
    const type = document.getElementById('disc-type').value;
    const val  = parseFloat(document.getElementById('disc-val').value) || 0;
    document.getElementById('disc-val').disabled = (type === 'none');
    App.disc = { type, value: val };
    renderCart();
}

async function doCheckout() {
    if (App.cart.length === 0) return;

    const btn = document.getElementById('checkout-btn');
    btn.disabled    = true;
    btn.textContent = 'Processing…';

    const payload = {
        items:          App.cart.map(i => ({ id: i.id, name: i.name, qty: i.qty })),
        discount_type:  App.disc.type,
        discount_value: App.disc.value,
    };

    const res = await api('checkout', payload);

    if (res?.success) {
        App.cart = [];
        App.disc = { type: 'none', value: 0 };
        showReceiptModal(res.transaction, res.items);
        loadPOSProducts();
        renderCart();
    } else {
        alert(res?.msg || 'Checkout failed. Please try again.');
        btn.disabled    = false;
        btn.textContent = 'Checkout';
    }
}

// ═══════════════════════════════════════════════════════════════════════════
//  RECEIPT
// ═══════════════════════════════════════════════════════════════════════════
function showReceiptModal(tx, items) {
    showModal(`
    <div class="mtitle" style="display:flex;justify-content:space-between;align-items:center">
        <span>Transaction Complete</span>
        <span class="bdg green" style="font-size:12px">${esc(tx.tx_id)}</span>
    </div>
    ${buildReceiptHTML(tx, items)}
    <div class="mact">
        <button class="btn" onclick="closeModal()">Close</button>
        <button class="btn gold" onclick="printReceipt()">🖨 Print Receipt</button>
    </div>`, 'receipt');
}

async function openReceiptById(id) {
    const res = await api('get_transaction_detail', { id });
    if (!res?.transaction) return;
    showReceiptModal(res.transaction, res.items);
}

function buildReceiptHTML(tx, items) {
    return `<div class="rp" id="receipt-content">
        <div class="rp-h">
            <div class="rp-store">Jamzia Enterprises</div>
            <div class="rp-addr">Your Trusted Hardware Partner</div>
            <div class="rp-addr">Tel: (032) 000-0000</div>
        </div>
        <hr class="rp-div">
        <div class="rp-meta">
            <span>${tx.tx_id}</span>
            <span>${tx.created_at}</span>
        </div>
        <div class="rp-meta"><span>Cashier:</span><span>${esc(tx.cashier_name)}</span></div>
        <hr class="rp-div">
        <div style="margin-bottom:8px">
            ${items.map(i => `
            <div class="rp-line">
                <span class="rp-n">${esc(i.item_name)}</span>
                <span class="rp-q">${i.qty} ${i.unit}</span>
                <span class="rp-p">${peso(i.subtotal)}</span>
            </div>`).join('')}
        </div>
        <hr class="rp-div">
        <div class="rp-line"><span class="rp-n">Subtotal</span><span></span><span class="rp-p">${peso(tx.subtotal)}</span></div>
        ${tx.discount_amount > 0 ? `<div class="rp-line"><span class="rp-n">Discount (${tx.discount_type === 'percent' ? tx.discount_value + '%' : 'Fixed'})</span><span></span><span class="rp-p" style="color:#c0392b">−${peso(tx.discount_amount)}</span></div>` : ''}
        <hr class="rp-div">
        <div class="rp-line" style="font-weight:700;font-size:14px"><span class="rp-n">TOTAL</span><span></span><span class="rp-p">${peso(tx.total)}</span></div>
        <hr class="rp-div">
        <div style="text-align:center;font-size:10px;color:#888;margin-top:8px">Thank you for your purchase!<br>Please keep this receipt.</div>
    </div>`;
}

function printReceipt() {
    const content = document.getElementById('receipt-content');
    if (!content) return;
    const win = window.open('', '_blank', 'width=400,height=600');
    win.document.write(`<!DOCTYPE html><html><head><title>Receipt</title>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&display=swap" rel="stylesheet">
    <style>
        body{font-family:'IBM Plex Mono',monospace;font-size:12px;width:300px;margin:0 auto;padding:12px;background:#f4f1e8;color:#1a1614}
        .rp-store{font-size:14px;font-weight:700;text-align:center;letter-spacing:.06em}
        .rp-addr{text-align:center;font-size:10px;color:#666}
        .rp-div{border:none;border-top:1px dashed #b0a898;margin:8px 0}
        .rp-meta{display:flex;justify-content:space-between;font-size:10px;color:#666;margin:2px 0}
        .rp-line{display:flex;margin:2px 0}
        .rp-n{flex:1}.rp-q{width:50px;text-align:right;margin-right:8px}.rp-p{width:70px;text-align:right}
        @media print{body{margin:0}}
    </style></head><body>${content.outerHTML}<script>window.onload=()=>window.print()<\/script></body></html>`);
    win.document.close();
}

// ═══════════════════════════════════════════════════════════════════════════
//  TRANSACTIONS
// ═══════════════════════════════════════════════════════════════════════════
// Transactions state
// ── Transactions state ──────────────────────────────────────────────────────
App.tx_search    = App.tx_search    || '';
App.tx_sort      = App.tx_sort      || 'created_at';
App.tx_dir       = App.tx_dir       || 'desc';
App.tx_date_from = App.tx_date_from || '';
App.tx_date_to   = App.tx_date_to   || '';
App.tx_cashier   = App.tx_cashier   || '';
App.tx_selected  = App.tx_selected  || new Set();

async function pgTransactions() {
    setContent(`<div class="loading">Loading transactions…</div>`);
    App.tx_selected = new Set();

    const res = await api('get_transactions', {
        search:    App.tx_search,
        sort:      App.tx_sort,
        dir:       App.tx_dir,
        date_from: App.tx_date_from,
        date_to:   App.tx_date_to,
        cashier:   App.tx_cashier,
    });
    if (!res) return;

    const { rows, stats, cashiers } = res;
    const isAdmin = SESSION.user.role === 'admin';

    setActions(`
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <div class="srch">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input placeholder="Receipt no. or cashier…" value="${esc(App.tx_search)}" oninput="App.tx_search=this.value;pgTransactions()">
        </div>
        ${isAdmin ? `<button class="btn danger" id="bulk-delete-btn" onclick="bulkDeleteTx()" style="display:none">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
            Delete Selected (<span id="sel-count">0</span>)
        </button>` : ''}
    </div>`);

    const sortTh = (label, col) => {
        const active  = App.tx_sort === col;
        const nextDir = active && App.tx_dir === 'asc' ? 'desc' : 'asc';
        const arrow   = active ? (App.tx_dir === 'asc' ? ' ▲' : ' ▼') : '';
        return `<th class="sortable${active ? ' sort-active' : ''}" onclick="txSort('${col}','${nextDir}')">${label}${arrow}</th>`;
    };

    setContent(`
    <div class="sg stats-4">
        ${statCard('Transactions',    stats.cnt || 0,        'steel', '')}
        ${statCard('Total Revenue',   peso(stats.rev || 0),  'green', '', true)}
        ${statCard('Avg Transaction', peso(stats.avg || 0),  'steel', '', true)}
        ${statCard('Discounts Given', peso(stats.disc || 0), 'amber', '', true)}
    </div>

    <div class="tx-filters">
        <div class="filter-row">
            <div class="filter-group">
                <label class="fl">From</label>
                <input type="date" class="fi" style="width:148px" value="${esc(App.tx_date_from)}"
                    onchange="App.tx_date_from=this.value;pgTransactions()">
            </div>
            <div class="filter-group">
                <label class="fl">To</label>
                <input type="date" class="fi" style="width:148px" value="${esc(App.tx_date_to)}"
                    onchange="App.tx_date_to=this.value;pgTransactions()">
            </div>
            <div class="filter-group">
                <label class="fl">Cashier</label>
                <select class="fi" style="width:160px" onchange="App.tx_cashier=this.value;pgTransactions()">
                    <option value="">All Cashiers</option>
                    ${(cashiers||[]).map(c => `<option value="${esc(c)}" ${App.tx_cashier===c?'selected':''}>${esc(c)}</option>`).join('')}
                </select>
            </div>
            <button class="btn" onclick="clearTxFilters()" style="align-self:flex-end">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                Clear
            </button>
        </div>
        ${(App.tx_date_from || App.tx_date_to || App.tx_cashier)
            ? `<div style="font-size:11.5px;color:var(--blue-text);margin-top:6px">Showing ${rows.length} filtered result(s)</div>`
            : ''}
    </div>

    <div class="tw">
    <div class="table-wrap">
    <table>
        <thead><tr>
            ${isAdmin ? `<th style="width:36px"><input type="checkbox" id="chk-all" onclick="toggleSelectAll(this)" title="Select all"></th>` : ''}
            ${sortTh('Receipt No.', 'tx_id')}
            ${sortTh('Date & Time', 'created_at')}
            ${sortTh('Cashier',     'cashier_name')}
            ${sortTh('Items',       'item_count')}
            <th>Subtotal</th>
            <th>Discount</th>
            ${sortTh('Total', 'total')}
            <th style="width:${isAdmin ? '130px' : '80px'}"></th>
        </tr></thead>
        <tbody>
        ${rows.length === 0
            ? `<tr><td colspan="${isAdmin ? 9 : 8}"><div class="empty-st">No transactions found</div></td></tr>`
            : rows.map(t => `<tr id="tx-row-${t.id}">
                ${isAdmin ? `<td><input type="checkbox" class="tx-chk" value="${t.id}" onclick="toggleTxSelect(${t.id}, this)"></td>` : ''}
                <td class="mono" style="font-size:11.5px">${esc(t.tx_id)}</td>
                <td style="font-size:11.5px;color:var(--text2)">${t.created_at}</td>
                <td>${esc(t.cashier_name)}</td>
                <td style="font-size:12px">${t.item_count} pcs · ${t.sku_count} SKU</td>
                <td class="mono">${peso(t.subtotal)}</td>
                <td>${t.discount_amount > 0
                    ? `<span class="bdg gold">${t.discount_type === 'percent' ? t.discount_value + '%' : peso(t.discount_amount)}</span>`
                    : '<span style="color:var(--text3)">—</span>'}</td>
                <td class="mono" style="color:var(--green-text);font-weight:600">${peso(t.total)}</td>
                <td>
                    <div style="display:flex;gap:5px;align-items:center">
                        <button class="btn sm" onclick="openReceiptById(${t.id})">Receipt</button>
                        ${isAdmin
                            ? `<button class="btn sm danger" data-id="${t.id}" data-txid="${esc(t.tx_id)}" onclick="deleteTx(this)">Delete</button>`
                            : `<span class="btn sm" style="opacity:.35;cursor:not-allowed" title="Only admins can delete">Delete</span>`}
                    </div>
                </td>
            </tr>`).join('')}
        </tbody>
    </table>
    </div>
    </div>`);
}

function clearTxFilters() {
    App.tx_date_from = '';
    App.tx_date_to   = '';
    App.tx_cashier   = '';
    App.tx_search    = '';
    pgTransactions();
}

function txSort(col, dir) {
    App.tx_sort = col;
    App.tx_dir  = dir;
    pgTransactions();
}

function toggleTxSelect(id, chk) {
    if (chk.checked) { App.tx_selected.add(id); }
    else {
        App.tx_selected.delete(id);
        const allChk = document.getElementById('chk-all');
        if (allChk) allChk.checked = false;
    }
    updateBulkDeleteBtn();
}

function toggleSelectAll(allChk) {
    document.querySelectorAll('.tx-chk').forEach(chk => {
        chk.checked = allChk.checked;
        const id = parseInt(chk.value);
        if (allChk.checked) App.tx_selected.add(id);
        else App.tx_selected.delete(id);
    });
    updateBulkDeleteBtn();
}

function updateBulkDeleteBtn() {
    const btn     = document.getElementById('bulk-delete-btn');
    const countEl = document.getElementById('sel-count');
    if (!btn) return;
    const count = App.tx_selected.size;
    btn.style.display = count > 0 ? 'inline-flex' : 'none';
    if (countEl) countEl.textContent = count;
}

function bulkDeleteTx() {
    const count = App.tx_selected.size;
    if (!count) return;
    showModal(`
    <div class="mtitle">Delete ${count} Transaction${count > 1 ? 's' : ''}</div>
    <p class="confirm-txt">Permanently delete <strong>${count} selected transaction${count > 1 ? 's' : ''}</strong>?<br>
    <span style="color:var(--text3);font-size:12px">Stock will NOT be restored. This cannot be undone.</span></p>
    <div class="mact">
        <button class="btn" onclick="closeModal()">Cancel</button>
        <button class="btn danger" onclick="confirmBulkDelete()">Delete ${count} Record${count > 1 ? 's' : ''}</button>
    </div>`, 'sm');
}

async function confirmBulkDelete() {
    const ids = [...App.tx_selected];
    let failed = 0;
    for (const id of ids) {
        const res = await api('delete_transaction', { id });
        if (!res?.success) failed++;
    }
    closeModal();
    App.tx_selected = new Set();
    pgTransactions();
    if (failed > 0) alert(`${failed} deletion(s) failed.`);
}

function deleteTx(btn) {
    const id   = parseInt(btn.dataset.id);
    const txId = btn.dataset.txid;
    showModal(`
    <div class="mtitle">Delete Transaction</div>
    <p class="confirm-txt">Permanently delete <strong>${esc(txId)}</strong>?<br>
    <span style="color:var(--text3);font-size:12px">Stock will NOT be restored. This cannot be undone.</span></p>
    <div class="mact">
        <button class="btn" onclick="closeModal()">Cancel</button>
        <button class="btn danger" onclick="confirmDeleteTx(${id})">Delete</button>
    </div>`, 'sm');
}

async function confirmDeleteTx(id) {
    const res = await api('delete_transaction', { id });
    if (res?.success) { closeModal(); pgTransactions(); }
    else alert(res?.msg || 'Delete failed.');
}

// ═══════════════════════════════════════════════════════════════════════════
//  DAILY REPORT
// ═══════════════════════════════════════════════════════════════════════════
async function pgDailyReport() {
    const today = new Date().toISOString().slice(0, 10);
    App.reportDate = App.reportDate || today;

    // Store data for print
    window.__reportData = null;

    setActions(`
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <label class="fl" style="margin:0;white-space:nowrap">Date:</label>
        <input type="date" class="fi" id="report-date" value="${App.reportDate}" style="width:160px" onchange="App.reportDate=this.value;pgDailyReport()">
        <button class="btn" onclick="printDailyReport()" id="print-btn" disabled>🖨 Print Report</button>
    </div>`);

    setContent(`<div class="loading">Loading report…</div>`);

    const d = await api('get_daily_report', { date: App.reportDate });
    if (!d) return;

    window.__reportData = d;
    const printBtn = document.getElementById('print-btn');
    if (printBtn) printBtn.disabled = false;

    const { stats: s, transactions, top_products, cashier_breakdown, tx_items } = d;

    setContent(`
    <div class="sg stats-4" style="margin-bottom:20px">
        ${statCard('Transactions',    s.count || 0,         'steel', '')}
        ${statCard('Gross Revenue',   peso(s.revenue || 0), 'green', 'Before discounts: ' + peso(s.subtotal), true)}
        ${statCard('Discounts Given', peso(s.discounts||0), 'amber', '', true)}
        ${statCard('Avg Sale',        peso(s.avg_tx || 0),  'steel', s.item_count + ' items sold', true)}
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px">
        <div class="sc">
            <div class="sc-lbl">Top Products — ${App.reportDate}</div>
            <div style="margin-top:8px">
                ${top_products.length === 0
                    ? '<div class="empty-inline">No sales on this day</div>'
                    : top_products.map((p, i) => `
                        <div class="top-row">
                            <span class="top-name">${i+1}. ${esc(p.item_name)} <span style="color:var(--text3)">×${p.qty}</span></span>
                            <span class="mono" style="color:var(--gold-text);flex-shrink:0">${peso(p.rev)}</span>
                        </div>`).join('')}
            </div>
        </div>
        <div class="sc">
            <div class="sc-lbl">Cashier Breakdown</div>
            <div style="margin-top:8px">
                ${cashier_breakdown.length === 0
                    ? '<div class="empty-inline">No data</div>'
                    : cashier_breakdown.map(c => `
                        <div class="top-row">
                            <span class="top-name">${esc(c.cashier_name)} <span class="bdg steel" style="font-size:10px">${c.tx_count} tx</span></span>
                            <span class="mono" style="color:var(--green-text);flex-shrink:0">${peso(c.revenue)}</span>
                        </div>`).join('')}
            </div>
        </div>
    </div>

    <div class="sec-hdr" style="display:flex;justify-content:space-between;align-items:center">
        <span>All Transactions — ${App.reportDate}</span>
        <span style="font-size:11px;color:var(--text3)">${transactions.length} transaction(s)</span>
    </div>
    <div class="tw">
    <div class="table-wrap">
    <table>
        <thead><tr>
            <th>Receipt</th><th>Time</th><th>Cashier</th>
            <th>Items</th><th>Subtotal</th><th>Discount</th><th>Total</th><th></th>
        </tr></thead>
        <tbody>
        ${transactions.length === 0
            ? `<tr><td colspan="8"><div class="empty-st">No transactions on this date</div></td></tr>`
            : transactions.map(t => `<tr>
                <td class="mono" style="font-size:11px">${esc(t.tx_id)}</td>
                <td style="font-size:11.5px;color:var(--text2)">${t.created_at.slice(11,16)}</td>
                <td>${esc(t.cashier_name)}</td>
                <td style="font-size:12px">${t.item_count} pcs · ${t.sku_count} SKU</td>
                <td class="mono">${peso(t.subtotal)}</td>
                <td>${t.discount_amount > 0
                    ? `<span class="bdg gold">${t.discount_type === 'percent' ? t.discount_value+'%' : peso(t.discount_amount)}</span>`
                    : '<span style="color:var(--text3)">—</span>'}</td>
                <td class="mono" style="color:var(--green-text);font-weight:600">${peso(t.total)}</td>
                <td><button class="btn sm" onclick="openReceiptById(${t.id})">Receipt</button></td>
            </tr>`).join('')}
        </tbody>
    </table>
    </div>
    </div>`);
}

function printDailyReport() {
    const d = window.__reportData;
    if (!d) return;

    const { stats: s, transactions, top_products, cashier_breakdown, tx_items } = d;
    const date = App.reportDate;

    const txRows = transactions.map(t => {
        const items = (tx_items[t.id] || []);
        const itemLines = items.map(i =>
            `<tr class="item-row">
                <td colspan="2" style="padding-left:20px;color:#555;font-size:10px">${i.item_name}</td>
                <td style="text-align:right;color:#555;font-size:10px">${i.qty} ${i.unit}</td>
                <td style="text-align:right;color:#555;font-size:10px">${peso(i.price)}</td>
                <td style="text-align:right;color:#555;font-size:10px">${peso(i.subtotal)}</td>
            </tr>`
        ).join('');

        const disc = parseFloat(t.discount_amount) > 0
            ? `(${t.discount_type === 'percent' ? t.discount_value+'% off' : peso(t.discount_amount)+' off'})`
            : '';

        return `<tr class="tx-row">
            <td><strong>${t.tx_id}</strong></td>
            <td>${t.created_at.slice(11,16)}</td>
            <td>${t.cashier_name}</td>
            <td style="text-align:right">${t.item_count} pcs</td>
            <td style="text-align:right">${peso(t.subtotal)}</td>
            <td style="text-align:right;font-weight:700">${peso(t.total)} ${disc}</td>
        </tr>${itemLines}`;
    }).join('');

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Daily Report — ${date}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'IBM Plex Sans', sans-serif; font-size: 11px; color: #1a1614; padding: 24px; background: #fff; }
  .header { text-align: center; border-bottom: 2px solid #1a1614; padding-bottom: 12px; margin-bottom: 16px; }
  .store { font-size: 18px; font-weight: 700; letter-spacing: .04em; }
  .report-label { font-size: 12px; color: #555; margin-top: 2px; }
  .date-label { font-size: 13px; font-weight: 600; margin-top: 2px; }
  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 16px; }
  .stat-box { border: 1px solid #ccc; border-radius: 4px; padding: 8px 10px; text-align: center; }
  .stat-lbl { font-size: 9px; text-transform: uppercase; letter-spacing: .06em; color: #777; margin-bottom: 3px; }
  .stat-val { font-size: 14px; font-weight: 700; font-family: 'IBM Plex Mono', monospace; }
  .section { margin-bottom: 16px; }
  .section-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: #555; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin-bottom: 8px; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .mini-row { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dotted #eee; font-size: 11px; }
  .mini-row:last-child { border-bottom: none; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; padding: 5px 7px; background: #f0ece4; font-size: 9.5px; text-transform: uppercase; letter-spacing: .06em; border-bottom: 1px solid #ccc; }
  td { padding: 5px 7px; border-bottom: 1px solid #eee; vertical-align: top; }
  .tx-row td { background: #faf9f7; font-size: 11px; }
  .item-row td { border-bottom: 1px dashed #f0ede8; }
  .total-row td { font-weight: 700; border-top: 2px solid #1a1614; font-size: 12px; }
  .mono { font-family: 'IBM Plex Mono', monospace; }
  .footer { text-align: center; margin-top: 20px; padding-top: 10px; border-top: 1px solid #ddd; font-size: 10px; color: #999; }
  @media print {
    body { padding: 10px; }
    @page { margin: 12mm; }
  }
</style>
</head>
<body>

<div class="header">
    <div class="store">Jamzia Enterprises</div>
    <div class="report-label">Daily Transaction Report</div>
    <div class="date-label">${date}</div>
    <div style="font-size:10px;color:#999;margin-top:2px">Printed: ${new Date().toLocaleString()}</div>
</div>

<div class="stats-grid">
    <div class="stat-box"><div class="stat-lbl">Transactions</div><div class="stat-val">${s.count}</div></div>
    <div class="stat-box"><div class="stat-lbl">Gross Revenue</div><div class="stat-val mono">${peso(s.revenue)}</div></div>
    <div class="stat-box"><div class="stat-lbl">Discounts</div><div class="stat-val mono">${peso(s.discounts)}</div></div>
    <div class="stat-box"><div class="stat-lbl">Avg Sale</div><div class="stat-val mono">${peso(s.avg_tx)}</div></div>
</div>

<div class="two-col" style="margin-bottom:16px">
    <div class="section">
        <div class="section-title">Top Products</div>
        ${top_products.length === 0
            ? '<div style="color:#999;font-size:11px">No sales</div>'
            : top_products.map((p,i) => `
                <div class="mini-row">
                    <span>${i+1}. ${p.item_name} <span style="color:#999">×${p.qty}</span></span>
                    <span class="mono" style="font-weight:600">${peso(p.rev)}</span>
                </div>`).join('')}
    </div>
    <div class="section">
        <div class="section-title">Cashier Breakdown</div>
        ${cashier_breakdown.length === 0
            ? '<div style="color:#999;font-size:11px">No data</div>'
            : cashier_breakdown.map(c => `
                <div class="mini-row">
                    <span>${c.cashier_name} <span style="color:#999">(${c.tx_count} tx)</span></span>
                    <span class="mono" style="font-weight:600">${peso(c.revenue)}</span>
                </div>`).join('')}
    </div>
</div>

<div class="section">
    <div class="section-title">All Transactions</div>
    <table>
        <thead>
            <tr>
                <th>Receipt</th><th>Time</th><th>Cashier</th>
                <th style="text-align:right">Items</th>
                <th style="text-align:right">Subtotal</th>
                <th style="text-align:right">Total</th>
            </tr>
        </thead>
        <tbody>
            ${txRows || '<tr><td colspan="6" style="text-align:center;color:#999;padding:16px">No transactions</td></tr>'}
            <tr class="total-row">
                <td colspan="4">TOTAL — ${s.count} transaction(s)</td>
                <td style="text-align:right" class="mono">${peso(s.subtotal)}</td>
                <td style="text-align:right" class="mono">${peso(s.revenue)}</td>
            </tr>
        </tbody>
    </table>
</div>

<div class="footer">Jamzia Enterprises &nbsp;·&nbsp; Generated automatically</div>

<script>window.onload = () => window.print();<\/script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=900,height=700');
    win.document.write(html);
    win.document.close();
}

// ═══════════════════════════════════════════════════════════════════════════
//  ACCOUNTS
// ═══════════════════════════════════════════════════════════════════════════
async function pgAccounts() {
    setContent(`<div class="loading">Loading accounts…</div>`);
    const accounts = await api('get_accounts');
    if (!accounts) return;

    setActions(`<button class="btn gold" onclick="openAccountModal()">+ Add Account</button>`);

    setContent(`
    <div class="tw">
    <div class="table-wrap">
    <table>
        <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Transactions</th><th>Last Login</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
        ${accounts.length === 0 ? `<tr><td colspan="7"><div class="empty-st">No accounts</div></td></tr>` :
            accounts.map(a => `<tr>
                <td style="font-weight:500">${esc(a.full_name)}</td>
                <td class="mono" style="font-size:12px">${esc(a.username)}</td>
                <td><span class="bdg ${a.role === 'admin' ? 'gold' : 'green'}">${a.role}</span></td>
                <td class="mono">${a.tx_count}</td>
                <td style="font-size:11.5px;color:var(--text2)">${a.last_login || '—'}</td>
                <td><span class="bdg ${a.active ? 'green' : 'red'}">${a.active ? 'Active' : 'Inactive'}</span></td>
                <td>
                    <div style="display:flex;gap:5px">
                        <button class="btn sm" onclick='openAccountModal(${JSON.stringify(a)})'>Edit</button>
                        ${a.id !== SESSION.user.id ? `<button class="btn sm ${a.active ? 'danger' : ''}" onclick="toggleAccount(${a.id},${a.active ? 0 : 1})">${a.active ? 'Deactivate' : 'Activate'}</button>` : ''}
                    </div>
                </td>
            </tr>`).join('')}
        </tbody>
    </table>
    </div>
    </div>`);
}

function openAccountModal(acc) {
    const isEdit = !!acc;
    showModal(`
    <div class="mtitle">${isEdit ? 'Edit Account' : 'Add Account'}</div>
    <div class="fg"><label class="fl">Full Name *</label><input class="fi" id="f-fn" value="${esc(acc?.full_name || '')}" placeholder="e.g. Juan Dela Cruz"></div>
    <div class="fg"><label class="fl">Username *</label><input class="fi" id="f-un" value="${esc(acc?.username || '')}" placeholder="e.g. jdelacruz"></div>
    <div class="fg"><label class="fl">Role</label>
        <select class="fi" id="f-role">
            <option value="cashier" ${acc?.role === 'cashier' ? 'selected' : ''}>Cashier</option>
            <option value="admin"   ${acc?.role === 'admin'   ? 'selected' : ''}>Admin</option>
        </select>
    </div>
    <div class="fg"><label class="fl">${isEdit ? 'New Password (leave blank to keep)' : 'Password *'}</label>
        <input class="fi" id="f-pw" type="password" placeholder="${isEdit ? 'Leave blank to keep current' : 'Min 6 characters'}">
    </div>
    <div id="acc-err" class="err-msg" style="display:none"></div>
    <div class="mact">
        <button class="btn" onclick="closeModal()">Cancel</button>
        <button class="btn gold" onclick="saveAccount(${acc?.id || 'null'})">${isEdit ? 'Save' : 'Create'}</button>
    </div>`, 'sm');
}

async function saveAccount(id) {
    const payload = {
        id:        id || 0,
        full_name: document.getElementById('f-fn').value.trim(),
        username:  document.getElementById('f-un').value.trim(),
        role:      document.getElementById('f-role').value,
        password:  document.getElementById('f-pw').value,
    };
    const res = await api('save_account', payload);
    if (res?.success) { closeModal(); pgAccounts(); }
    else { const el = document.getElementById('acc-err'); el.textContent = res?.msg || 'Save failed.'; el.style.display = 'block'; }
}

async function toggleAccount(id, active) {
    const res = await api('toggle_account', { id, active });
    if (res?.success) pgAccounts();
    else alert(res?.msg || 'Failed to update account.');
}

// ═══════════════════════════════════════════════════════════════════════════
//  CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════
async function pgCategories() {
    setContent(`<div class="loading">Loading categories…</div>`);
    const cats = await api('get_categories');
    if (!cats) return;

    setActions(`<button class="btn gold" onclick="openCatModal()">+ Add Category</button>`);

    setContent(`
    <div class="tw">
    <div class="table-wrap">
    <table>
        <thead><tr><th>#</th><th>Category Name</th><th>Description</th><th>Items</th><th>Actions</th></tr></thead>
        <tbody>
        ${cats.length === 0 ? `<tr><td colspan="5"><div class="empty-st">No categories yet</div></td></tr>` :
            cats.map((c, i) => `<tr>
                <td class="mono" style="font-size:11px;color:var(--text3)">${i + 1}</td>
                <td style="font-weight:500">${esc(c.name)}</td>
                <td style="color:var(--text2);font-size:12.5px">${esc(c.description || '—')}</td>
                <td><span class="bdg steel">${c.item_count} items</span></td>
                <td>
                    <div style="display:flex;gap:5px">
                        <button class="btn sm" onclick='openCatModal(${JSON.stringify(c)})'>Edit</button>
                        ${c.item_count == 0 ? `<button class="btn sm danger" onclick="deleteCat(${c.id}, '${esc(c.name)}')">Del</button>` : ''}
                    </div>
                </td>
            </tr>`).join('')}
        </tbody>
    </table>
    </div>
    </div>`);
}

function openCatModal(cat) {
    showModal(`
    <div class="mtitle">${cat ? 'Edit Category' : 'Add Category'}</div>
    <div class="fg"><label class="fl">Name *</label><input class="fi" id="f-cn" value="${esc(cat?.name || '')}" placeholder="e.g. Power Tools"></div>
    <div class="fg"><label class="fl">Description</label><input class="fi" id="f-cd" value="${esc(cat?.description || '')}" placeholder="Optional description"></div>
    <div id="cat-err" class="err-msg" style="display:none"></div>
    <div class="mact">
        <button class="btn" onclick="closeModal()">Cancel</button>
        <button class="btn gold" onclick="saveCat(${cat?.id || 'null'})">${cat ? 'Save' : 'Add'}</button>
    </div>`, 'sm');
}

async function saveCat(id) {
    const payload = { id: id || 0, name: document.getElementById('f-cn').value.trim(), description: document.getElementById('f-cd').value.trim() };
    if (!payload.name) { const el = document.getElementById('cat-err'); el.textContent = 'Name is required.'; el.style.display = 'block'; return; }
    const res = await api('save_category', payload);
    if (res?.success) { closeModal(); pgCategories(); }
    else { const el = document.getElementById('cat-err'); el.textContent = res?.msg || 'Save failed.'; el.style.display = 'block'; }
}

async function deleteCat(id, name) {
    showModal(`
    <div class="mtitle">Delete Category</div>
    <p class="confirm-txt">Delete <strong>${esc(name)}</strong>?</p>
    <div class="mact">
        <button class="btn" onclick="closeModal()">Cancel</button>
        <button class="btn danger" onclick="confirmDeleteCat(${id})">Delete</button>
    </div>`, 'sm');
}

async function confirmDeleteCat(id) {
    const res = await api('delete_category', { id });
    if (res?.success) { closeModal(); pgCategories(); }
    else alert(res?.msg || 'Delete failed.');
}

// ═══════════════════════════════════════════════════════════════════════════
//  PROFILE
// ═══════════════════════════════════════════════════════════════════════════
function pgProfile() {
    setActions('');
    const u = SESSION.user;
    setContent(`
    <div class="profile-wrap">
        <div class="sc" style="display:flex;align-items:center;gap:16px;margin-bottom:16px">
            <div class="u-av ${u.role}" style="width:52px;height:52px;font-size:17px;flex-shrink:0">
                ${u.full_name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()}
            </div>
            <div>
                <div style="font-size:17px;font-weight:600">${esc(u.full_name)}</div>
                <div style="font-size:12px;color:var(--text3);margin-top:3px">@${esc(u.username)} · <span class="bdg ${u.role === 'admin' ? 'gold' : 'green'}" style="font-size:10px">${u.role}</span></div>
            </div>
        </div>

        <div class="sc">
            <div class="sc-lbl" style="margin-bottom:14px">Change Password</div>
            <div class="fg"><label class="fl">Current Password</label><input class="fi" id="p-cur" type="password" placeholder="Current password"></div>
            <div class="fg"><label class="fl">New Password</label><input class="fi" id="p-new" type="password" placeholder="Min 6 characters"></div>
            <div class="fg"><label class="fl">Confirm New Password</label><input class="fi" id="p-con" type="password" placeholder="Repeat new password"></div>
            <div id="pw-msg" style="font-size:12.5px;margin-bottom:10px;display:none"></div>
            <button class="btn gold" onclick="changePassword()">Update Password</button>
        </div>
    </div>`);
}

async function changePassword() {
    const cur = document.getElementById('p-cur').value;
    const nw  = document.getElementById('p-new').value;
    const con = document.getElementById('p-con').value;
    const msg = document.getElementById('pw-msg');

    const show = (text, color) => { msg.style.display = 'block'; msg.style.color = color; msg.textContent = text; };

    if (!cur || !nw || !con)  { show('Fill in all fields.', 'var(--red-text)'); return; }
    if (nw !== con)           { show('New passwords do not match.', 'var(--red-text)'); return; }
    if (nw.length < 6)        { show('Password must be at least 6 characters.', 'var(--red-text)'); return; }

    const res = await api('change_password', { current: cur, new: nw });
    if (res?.success) {
        show('Password updated successfully!', 'var(--green-text)');
        ['p-cur','p-new','p-con'].forEach(id => document.getElementById(id).value = '');
    } else {
        show(res?.msg || 'Update failed.', 'var(--red-text)');
    }
}

// ═══════════════════════════════════════════════════════════════════════════
//  THEME TOGGLE
// ═══════════════════════════════════════════════════════════════════════════
function initTheme() {
    const saved = localStorage.getItem('ip_theme') || 'dark';
    if (saved === 'light') document.body.classList.add('light');
}

function toggleTheme() {
    const isLight = document.body.classList.toggle('light');
    localStorage.setItem('ip_theme', isLight ? 'light' : 'dark');
}

// ═══════════════════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════════════════
window.addEventListener('DOMContentLoaded', () => {
    initTheme();

    if (!SESSION.loggedIn) {
        // Login page: allow Enter key
        document.getElementById('li-p')?.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
        document.getElementById('li-u')?.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
        return;
    }

    buildSidebar();
    const startPage = SESSION.user.role === 'cashier' ? 'pos' : 'dashboard';
    navigate(startPage);
});