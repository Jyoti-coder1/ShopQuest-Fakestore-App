// Externalized JavaScript for ShopQuest
var API_BASE = 'https://fakestoreapi.com';

var state = {
    products: [],
    categories: [],
    page: 1,
    perPage: 8,
    totalPages: 1,
    query: '',
    category: '',
    sort: 'default',
    cart: loadCart(),
    token: localStorage.getItem('shopquest_token') || null
};

var devLogs = JSON.parse(localStorage.getItem('shopquest_devlogs') || '[]');

function saveDevLog(entry) {
    devLogs.unshift(entry);
    devLogs = devLogs.slice(0, 5);
    localStorage.setItem('shopquest_devlogs', JSON.stringify(devLogs));
    renderDevPanel();
}
function loadCart() {
    try {
        return JSON.parse(localStorage.getItem('shopquest_cart') || '{}');
    }
    catch (e) {
        return {};
    }
}
function saveCart() {
    localStorage.setItem('shopquest_cart', JSON.stringify(state.cart));
    renderCart();
}
function qSel(id) {
    return document.getElementById(id)
}

function apiFetch(url, opts) {
    opts = opts || {};
    var method = (opts.method || 'GET').toUpperCase();
    var start = Date.now();
    var headers = opts.headers || {};
    if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
    opts.headers = headers;
    var timeoutMs = opts.timeout || 8000;
    var timeoutPromise = new Promise(function (_, reject) {
        setTimeout(function () {
            reject(new Error('Timeout after ' + timeoutMs + 'ms'));
        }, timeoutMs);
    });
    var fetchPromise = fetch(url, opts).then(function (resp) {
        var duration = Date.now() - start;
        var status = resp.status;
        saveDevLog({ url: url, method: method, status: status, duration: duration, source: 'network' });
        if (!resp.ok) {
            var e = new Error('HTTP ' + status);
            e.response = resp; throw e;
        }
        return resp.json();
    });
    return Promise.race([timeoutPromise, fetchPromise]);
}

function retryFetch(fn, attempts, delay) {
    attempts = attempts || 3; delay = delay || 800;
    return new Promise(function (resolve, reject) {
        function attempt(n) {
            fn().then(resolve).catch(function (err) {
                if (n <= 1) return reject(err);
                console.warn('Retrying... attempts left', n - 1);
                setTimeout(function () {
                    attempt(n - 1);
                }, delay);
            });
        }
        attempt(attempts);
    });
}

function saveProductCache(key, data) {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data: data }));
}
function loadProductCache(key) {
    try {
        var p = JSON.parse(localStorage.getItem(key) || 'null');
        return p && p.data;
    }
    catch (e) {
        return null;
    }
}

function renderProducts() {
    var grid = qSel('productGrid'); grid.innerHTML = '';
    var start = (state.page - 1) * state.perPage;
    var pageItems = state.products.slice(start, start + state.perPage);
    if (pageItems.length === 0) {
        qSel('loading').style.display = 'none';
        qSel('error').style.display = 'block';
        qSel('error').textContent = 'No products found.';
        return;
    }
    qSel('error').style.display = 'none'; qSel('loading').style.display = 'none';
    pageItems.forEach(function (p) {
        var card = document.createElement('div');
        card.className = 'card';

        var img = document.createElement('img');
        img.src = p.image;
        img.alt = p.title;
        card.appendChild(img);

        var h4 = document.createElement('h4');
        h4.textContent = p.title;
        card.appendChild(h4);

        var price = document.createElement('div');
        price.className = 'price';
        price.textContent = '₹' + Math.round(p.price * 82);
        card.appendChild(price);

        var row = document.createElement('div');
        row.style.marginTop = '8px';
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';

        var view = document.createElement('button');
        view.className = 'btn secondary';
        view.textContent = 'View';
        view.onclick = function () {
            openProduct(p.id);
        };

        var add = document.createElement('button');
        add.className = 'btn';
        add.textContent = 'Add';
        add.onclick = function () {
            addToCart(p);
        };

        row.appendChild(view);
        row.appendChild(add);

        card.appendChild(row);
        grid.appendChild(card);
    });
    renderPager();
}

function renderPager() {
    var pager = qSel('pager');
    pager.innerHTML = '';
    var total = Math.ceil(state.products.length / state.perPage);
    state.totalPages = total || 1;
    for (var i = 1; i <= state.totalPages; i++) {
        (function (i) {
            var b = document.createElement('button');
            b.className = 'pill'; b.textContent = i;
            if (i === state.page) b.style.fontWeight = '700';
            b.onclick = function () {
                state.page = i;
                renderProducts();
            };
            pager.appendChild(b);
        })(i);
    }
}

function renderCart() {
    qSel('cartCount').textContent = Object.values(state.cart).reduce(function (acc, it) {
        return acc + it.qty;
    }, 0);
    var itemsDiv = qSel('cartItems');
    itemsDiv.innerHTML = '';
    var total = 0;
    Object.keys(state.cart).forEach(function (id) {
        var it = state.cart[id];
        var row = document.createElement('div');
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        row.style.marginBottom = '8px';
        row.innerHTML = '<div><div style="font-weight:700">' + it.title + '</div><div class="muted small">Qty: ' + it.qty + '</div></div>';
        var actions = document.createElement('div');
        actions.style.display = 'flex';
        actions.style.gap = '6px';
        var rem = document.createElement('button');
        rem.className = 'btn secondary';
        rem.textContent = '-';
        rem.onclick = function () {
            updateCartItem(id, -1);
        };
        var add = document.createElement('button');
        add.className = 'btn'; add.textContent = '+';
        add.onclick = function () {
            updateCartItem(id, 1);
        };
        actions.appendChild(rem);
        actions.appendChild(add);
        row.appendChild(actions);
        itemsDiv.appendChild(row);
        total += it.qty * it.price;
    });
    qSel('cartTotal').textContent = '₹' + Math.round(total * 82);
}

function renderDevPanel() {
    var el = qSel('devList');
    el.innerHTML = '';
    devLogs.forEach(function (l) {
        var li = document.createElement('li');
        li.textContent = l.method + ' ' + l.url + ' — ' + l.status + ' (' + l.duration + 'ms) [' + l.source + ']';
        el.appendChild(li);
    });
    var h = qSel('historyList');
    h.innerHTML = '';
    var hist = JSON.parse(localStorage.getItem('shopquest_searches') || '[]');
    hist.forEach(function (s) {
        var li = document.createElement('li');
        li.textContent = s; h.appendChild(li);
    });
}

function addToCart(product) {
    var id = product.id;
    if (!state.cart[id]) state.cart[id] = {
        id: id, title: product.title, price: product.price, qty: 0
    };
    state.cart[id].qty += 1; saveCart();
}

function updateCartItem(id, delta) {
    if (!state.cart[id]) return;
    state.cart[id].qty += delta;
    if (state.cart[id].qty <= 0) delete state.cart[id];
    saveCart();
}

function openProduct(id) {
    qSel('modalContent').innerHTML = '<div class="muted small">Loading...</div>';
    qSel('modalBack').style.display = 'flex';
    retryFetch(function () {
        return apiFetch(API_BASE + '/products/' + id, { timeout: 5000 });
    }, 3, 500).then(function (prod) {
        qSel('modalContent').innerHTML = '<div style="display:flex;gap:12px;flex-wrap:wrap"><img src="' + prod.image + '" style="height:200px;object-fit:contain"/><div style="flex:1"><h3>' + prod.title + '</h3><div class="muted small">Category: ' + prod.category + '</div><p>' + prod.description + '</p><div class="price">₹' + Math.round(prod.price * 82) + '</div><div style="margin-top:8px"><button class="btn" id="modalAdd">Add to cart</button></div></div></div>';
        qSel('modalAdd').onclick = function () {
            addToCart(prod);
        };
    }).catch(function (err) {
        qSel('modalContent').innerHTML = '<div class="muted">Failed to load product: ' + (err.message || err) + '</div>';
    });
}

function doSearch(q) {
    state.query = q || '';
    state.page = 1;
    if (q && q.trim()) {
        var hist = JSON.parse(localStorage.getItem('shopquest_searches') || '[]');
        hist.unshift(q.trim());
        hist = hist.filter(function (v, i) {
            return hist.indexOf(v) === i;
        });
        hist = hist.slice(0, 5);
        localStorage.setItem('shopquest_searches', JSON.stringify(hist));
        renderDevPanel();
    }
    applyFilters();
}

function applyFilters() {
    qSel('loading').style.display = 'block';
    qSel('error').style.display = 'none';
    var all = state.productsAll || [];
    var filtered = all.filter(function (p) {
        if (state.category && p.category !== state.category) return false;
        if (state.query && state.query.trim()) {
            var q = state.query.toLowerCase();
            if (!(p.title.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q))) return false;
        }
        return true;
    });
    if (state.sort === 'price_asc') filtered.sort(function (a, b) {
        return a.price - b.price;
    });
    if (state.sort === 'price_desc') filtered.sort(function (a, b) {
        return b.price - a.price;
    });
    if (state.sort === 'rating_desc') filtered.sort(function (a, b) {
        return (b.rating?.rate || 0) - (a.rating?.rate || 0);
    });
    state.products = filtered;
    renderProducts();
}

function checkout() {
    if (Object.keys(state.cart).length === 0) {
        alert('Cart is empty');
        return;
    }
    if (!state.token) {
        qSel('loginBack').style.display = 'flex';
        return;
    }
    var products = Object.keys(state.cart).map(function (id) {
        return {
            productId: Number(id), quantity: state.cart[id].qty
        }
    });
    var payload = {
        userId: 1,
        date: new Date().toISOString().split('T')[0],
        products: products
    };
    qSel('checkoutBtn').textContent = 'Processing…';
    apiFetch(API_BASE + '/carts', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        timeout: 10000
    })
        .then(function (resp) {
            alert('Checkout successful! Cart id: ' + (resp.id || 'N/A'));
            state.cart = {};
            saveCart();
        })
        .catch(function (err) {
            alert('Checkout failed: ' + (err.message || err));
        })
        .finally(function () {
            qSel('checkoutBtn').textContent = 'Checkout';
        });
}

function doLogin(username, password) {
    qSel('doLogin').disabled = true;
    qSel('loginError').textContent = '';
    apiFetch(API_BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username, password: password }), timeout: 8000 }).then(function (data) {
        if (data && data.token) {
            state.token = data.token;
            localStorage.setItem('shopquest_token', data.token);
            qSel('loginBack').style.display = 'none';
            renderAuth();
        }
        else throw new Error('No token received');
    }).catch(function (err) {
        qSel('loginError').textContent = 'Login failed: ' + (err.message || err);
    }).finally(function () {
        qSel('doLogin').disabled = false;
    });
}

function signOut() {
    state.token = null;
    localStorage.removeItem('shopquest_token');
    renderAuth();
}

function renderAuth() {
    if (state.token) {
        qSel('loginBtn').textContent = 'Sign out';
        qSel('loginBtn').onclick = signOut;
    }
    else {
        qSel('loginBtn').textContent = 'Sign in';
        qSel('loginBtn').onclick = function () {
            qSel('loginBack').style.display = 'flex';
        };
    }
}

function init() {
    qSel('searchInput').addEventListener('input', function (e) {
        var v = e.target.value;
        document.getElementById('searchHistory').textContent = '';
    });
    qSel('searchInput').addEventListener('keyup', function (e) {
        if (e.key === 'Enter') {
            doSearch(e.target.value);
        }
    });
    qSel('categorySelect').addEventListener('change', function (e) {
        state.category = e.target.value;
        applyFilters();
    });
    qSel('sortSelect').addEventListener('change', function (e) {
        state.sort = e.target.value; applyFilters();
    });
    qSel('cartBtn').addEventListener('click', function () {
        qSel('cartDrawer').style.display = 'block';
        renderCart();
    });
    qSel('closeCart').addEventListener('click', function () {
        qSel('cartDrawer').style.display = 'none';
    });
    qSel('checkoutBtn').addEventListener('click', checkout);
    qSel('closeModal').addEventListener('click', function () {
        qSel('modalBack').style.display = 'none';
    });
    qSel('loginClose').addEventListener('click', function () {
        qSel('loginBack').style.display = 'none';
    });
    qSel('doLogin').addEventListener('click', function () {
        doLogin(qSel('username').value, qSel('password').value);
    });
    qSel('devToggle').addEventListener('click', function () {
        var s = qSel('devPanel');
        s.style.display = s.style.display === 'none' ? 'block' : 'none';
        renderDevPanel();
    });
    function updateStatus() {
        qSel('statusLabel').textContent = navigator.onLine ? 'Online' : 'Offline';
    }
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    updateStatus();
    renderAuth();
    renderCart();
    renderDevPanel();
    var catPromise = apiFetch(API_BASE + '/products/categories', { timeout: 5000 }).then(function (cats) {
        state.categories = cats;
    }).catch(function (err) {
        console.warn('Could not load categories', err);
    });
    var productsCached = loadProductCache('shopquest_products');
    var productsPromise = retryFetch(function () {
        return apiFetch(API_BASE + '/products', { timeout: 8000 });
    }, 3, 600).then(function (products) {
        state.productsAll = products;
        saveProductCache('shopquest_products', products);
        return products;
    }).catch(function (err) {
        if (productsCached) {
            state.productsAll = productsCached;
            saveDevLog({ url: API_BASE + '/products', method: 'GET', status: 'cached', duration: 0, source: 'cache' });
            return productsCached;
        }
        else throw err;
    });
    Promise.all([catPromise, productsPromise]).then(function () {
        populateCategorySelect();
        applyFilters();
        qSel('loading').style.display = 'none';
    }).catch(function (err) {
        qSel('loading').style.display = 'none';
        qSel('error').style.display = 'block';
        qSel('error').textContent = 'Failed to load products: ' + (err.message || err);
        console.error(err);
    });
}

function populateCategorySelect() {
    var sel = qSel('categorySelect');
    sel.innerHTML = '<option value="">All categories</option>' + state.categories.map(function (c) {
        return '<option value="' + c + '">' + c + '</option>';
    }).join('');
}

function renderCategories() {
    populateCategorySelect();
}

qSel('searchInput') && qSel('searchInput').addEventListener && qSel('searchInput').addEventListener('focus', function () {
    var hist = JSON.parse(localStorage.getItem('shopquest_searches') || '[]');
    if (hist.length) {
        qSel('searchHistory').textContent = 'Recent: ' + hist.join(' • ');
    }
});

init();