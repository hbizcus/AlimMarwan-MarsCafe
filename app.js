/* ==========================================================================
   Mar's Cafe — Interactive Ordering Application Logic
   Works seamlessly via file:// or any HTTP server (no module CORS issues).
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    cart: 'mars_cafe_cart_v1',
    favorites: 'mars_cafe_favorites_v1',
    orders: 'mars_cafe_orders_v1',
    promo: 'mars_cafe_promo_v1'
  };

  const ORDER_STAGES = [
    { key: 'received', label: 'Order Received', pill: 'Received' },
    { key: 'crafting', label: 'Brewing & Baking', pill: 'Crafting' },
    { key: 'packing', label: 'Quality Check', pill: 'Packing' },
    { key: 'ready', label: 'Ready!', pill: 'Ready' }
  ];

  // App State
  const state = {
    category: 'all',
    filters: new Set(),
    search: '',
    sort: 'featured',
    mode: 'pickup', // 'pickup' | 'dine-in' | 'delivery'
    tipRate: 0.15,
    promoCode: loadJSON(STORAGE_KEYS.promo, null),
    cart: loadJSON(STORAGE_KEYS.cart, []),
    favorites: new Set(loadJSON(STORAGE_KEYS.favorites, [])),
    orders: loadJSON(STORAGE_KEYS.orders, []),
    modalItem: null,
    modalSelections: {},
    modalQty: 1,
    activeOrderTimer: null
  };

  // Helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function money(amount) {
    return '$' + Number(amount || 0).toFixed(2);
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getMenuItem(id) {
    return MARS_MENU.find((item) => item.id === id) || null;
  }

  function badgeClass(tag) {
    switch (tag) {
      case 'popular': return 'badge-popular';
      case 'signature': return 'badge-signature';
      case 'new': return 'badge-new';
      case 'iced': return 'badge-iced';
      case 'gluten-free': return 'badge-gf';
      default: return 'badge-popular';
    }
  }

  function badgeLabel(tag) {
    return tag === 'gluten-free' ? 'GF' : tag;
  }

  // Toast Notification
  function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-dot" aria-hidden="true"></span><span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('out');
      setTimeout(() => toast.remove(), 240);
    }, 2400);
  }

  // DOM References
  const dom = {
    header: document.getElementById('site-header'),
    pairingsGrid: document.getElementById('pairings-grid'),
    menuGrid: document.getElementById('menu-grid'),
    menuEmpty: document.getElementById('menu-empty'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-desc'),
    resultsMeta: document.getElementById('results-meta'),
    searchInput: document.getElementById('menu-search'),
    searchClear: document.getElementById('search-clear'),
    sortSelect: document.getElementById('menu-sort'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    countAll: document.getElementById('count-all'),
    countCoffee: document.getElementById('count-coffee'),
    countPastries: document.getElementById('count-pastries'),
    countSaved: document.getElementById('count-saved'),
    favBadge: document.getElementById('fav-badge'),
    ordersBadge: document.getElementById('orders-badge'),
    cartBtn: document.getElementById('open-cart-btn'),
    cartCount: document.getElementById('cart-count'),
    cartTotalPreview: document.getElementById('cart-total-preview'),
    mobileBagBar: document.getElementById('mobile-bag-bar'),
    mobileBagCount: document.getElementById('mobile-bag-count'),
    mobileBagTotal: document.getElementById('mobile-bag-total'),
    backdrop: document.getElementById('backdrop'),
    itemModal: document.getElementById('item-modal'),
    modalImg: document.getElementById('modal-item-image'),
    modalBadges: document.getElementById('modal-item-badges'),
    modalCategory: document.getElementById('modal-item-category'),
    modalName: document.getElementById('modal-item-name'),
    modalDesc: document.getElementById('modal-item-desc'),
    modalMeta: document.getElementById('modal-item-meta'),
    customizeOptions: document.getElementById('customize-options'),
    specialNotes: document.getElementById('special-notes'),
    modalQtyValue: document.getElementById('modal-qty-value'),
    modalAddBtn: document.getElementById('modal-add-btn'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartSubtitle: document.getElementById('cart-drawer-subtitle'),
    cartEmpty: document.getElementById('cart-empty'),
    cartItems: document.getElementById('cart-items'),
    cartUpsell: document.getElementById('cart-upsell'),
    upsellList: document.getElementById('upsell-list'),
    cartExtras: document.getElementById('cart-extras'),
    cartFooter: document.getElementById('cart-footer'),
    cartSummaryRows: document.getElementById('cart-summary-rows'),
    proceedCheckoutBtn: document.getElementById('proceed-checkout-btn'),
    promoInput: document.getElementById('promo-input'),
    promoFeedback: document.getElementById('promo-feedback'),
    tipDisplay: document.getElementById('tip-display'),
    checkoutModal: document.getElementById('checkout-modal'),
    checkoutForm: document.getElementById('checkout-form'),
    checkoutError: document.getElementById('checkout-error'),
    checkoutItemsPreview: document.getElementById('checkout-items-preview'),
    checkoutTotalDue: document.getElementById('checkout-total-due'),
    dineinField: document.getElementById('dinein-field'),
    deliveryField: document.getElementById('delivery-field'),
    ordersDrawer: document.getElementById('orders-drawer'),
    ordersBody: document.getElementById('orders-drawer-body')
  };

  // Overlay Management
  function closeAllOverlays() {
    dom.itemModal.hidden = true;
    dom.cartDrawer.hidden = true;
    dom.checkoutModal.hidden = true;
    dom.ordersDrawer.hidden = true;
    dom.backdrop.hidden = true;
    document.body.classList.remove('lock-scroll');
  }

  function showOverlay(el) {
    closeAllOverlays();
    dom.backdrop.hidden = false;
    el.hidden = false;
    document.body.classList.add('lock-scroll');
  }

  // Render Pairings
  function renderPairings() {
    dom.pairingsGrid.innerHTML = MARS_PAIRINGS.map((bundle) => {
      const items = bundle.items.map(getMenuItem).filter(Boolean);
      const originalTotal = items.reduce((sum, i) => sum + i.price, 0);
      const bundleTotal = Math.max(0, originalTotal - bundle.bundleDiscount);
      return `
        <article class="pairing-card">
          <div class="pairing-thumbs">
            ${items.map((i) => `<img src="${i.image}" alt="${escapeHTML(i.name)}" loading="lazy" />`).join('')}
            <span class="pairing-plus" aria-hidden="true">+</span>
            <span class="pairing-save-badge">Save ${money(bundle.bundleDiscount)}</span>
          </div>
          <div>
            <h3 class="pairing-title">${escapeHTML(bundle.name)}</h3>
            <p class="pairing-desc">${escapeHTML(bundle.description)}</p>
          </div>
          <div class="pairing-footer">
            <div class="pairing-price">
              <strong>${money(bundleTotal)}</strong>
              <s>${money(originalTotal)}</s>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-add-bundle="${bundle.id}">
              + Add Duo
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  // Filter & Sort Menu
  function getFilteredMenu() {
    const q = state.search.trim().toLowerCase();
    let list = MARS_MENU.filter((item) => {
      if (state.category === 'saved') {
        if (!state.favorites.has(item.id)) return false;
      } else if (state.category !== 'all' && item.category !== state.category) {
        return false;
      }

      for (const f of state.filters) {
        if (!item.tags.includes(f)) return false;
      }

      if (q) {
        const haystack = [
          item.name,
          item.description,
          item.category,
          ...item.notes,
          ...item.tags
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (state.sort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }

  function updateCounts() {
    const coffeeCount = MARS_MENU.filter((i) => i.category === 'coffee').length;
    const pastryCount = MARS_MENU.filter((i) => i.category === 'pastries').length;
    const favCount = state.favorites.size;

    dom.countAll.textContent = MARS_MENU.length;
    dom.countCoffee.textContent = coffeeCount;
    dom.countPastries.textContent = pastryCount;
    dom.countSaved.textContent = favCount;

    dom.favBadge.textContent = favCount;
    dom.favBadge.hidden = favCount === 0;

    const activeCount = state.orders.filter((o) => o.stage < ORDER_STAGES.length - 1).length;
    dom.ordersBadge.textContent = activeCount > 0 ? activeCount : state.orders.length;
    dom.ordersBadge.hidden = state.orders.length === 0;
  }

  function renderMenu() {
    updateCounts();
    const list = getFilteredMenu();
    const hasActiveFilters = state.filters.size > 0 || state.search.trim() !== '' || state.category === 'saved';
    dom.resetFiltersBtn.hidden = !hasActiveFilters && state.category === 'all';
    dom.searchClear.hidden = state.search.trim() === '';

    if (list.length === 0) {
      dom.menuGrid.innerHTML = '';
      dom.menuEmpty.hidden = false;
      dom.resultsMeta.textContent = '';
      if (state.category === 'saved' && state.favorites.size === 0) {
        dom.emptyTitle.textContent = 'No saved favorites yet';
        dom.emptyDesc.textContent = 'Tap the heart on any coffee or pastry to keep your go-to orders here.';
      } else {
        dom.emptyTitle.textContent = 'No menu items match your search';
        dom.emptyDesc.textContent = 'Try clearing your filters or searching for latte, matcha, croissant, or tart.';
      }
      return;
    }

    dom.menuEmpty.hidden = true;
    dom.resultsMeta.textContent = `Showing ${list.length} of ${MARS_MENU.length} handcrafted items`;

    dom.menuGrid.innerHTML = list.map((item) => {
      const isFav = state.favorites.has(item.id);
      const topBadges = item.tags.slice(0, 2);
      return `
        <article class="menu-card" data-id="${item.id}">
          <div class="card-media" data-open-item="${item.id}">
            <img src="${item.image}" alt="${escapeHTML(item.name)}" loading="lazy" />
            <div class="card-badges">
              ${topBadges.map((t) => `<span class="badge ${badgeClass(t)}">${escapeHTML(badgeLabel(t))}</span>`).join('')}
            </div>
            <button
              type="button"
              class="fav-btn ${isFav ? 'active' : ''}"
              data-toggle-fav="${item.id}"
              aria-label="${isFav ? 'Remove from' : 'Save to'} favorites"
              aria-pressed="${isFav}"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
          </div>
          <div class="card-body">
            <div class="card-top-row">
              <h3 class="card-title" data-open-item="${item.id}">${escapeHTML(item.name)}</h3>
              <span class="card-price">${money(item.price)}</span>
            </div>
            <p class="card-desc">${escapeHTML(item.description)}</p>
            <div class="card-notes">
              ${item.notes.map((n) => `<span class="note-pill">${escapeHTML(n)}</span>`).join('')}
            </div>
            <div class="card-actions">
              <button type="button" class="card-customize-btn" data-open-item="${item.id}">
                Customize
              </button>
              <button type="button" class="card-quick-add" data-quick-add="${item.id}">
                + Quick Add
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // Customization Modal
  function getDefaultSelections(item) {
    const schema = CUSTOMIZATION_SCHEMAS[item.customizable] || [];
    const selections = {};
    schema.forEach((group) => {
      const def = group.choices.find((c) => c.default) || group.choices[0];
      if (def) selections[group.key] = def.id;
    });
    return selections;
  }

  function calculateCustomizedPrice(item, selections) {
    const schema = CUSTOMIZATION_SCHEMAS[item.customizable] || [];
    let total = item.price;
    schema.forEach((group) => {
      const selected = group.choices.find((c) => c.id === selections[group.key]);
      if (selected) total += selected.price;
    });
    return Math.max(1, total);
  }

  function formatSelectionSummary(item, selections) {
    const schema = CUSTOMIZATION_SCHEMAS[item.customizable] || [];
    const parts = [];
    schema.forEach((group) => {
      const choice = group.choices.find((c) => c.id === selections[group.key]);
      if (choice && choice.name !== 'No Side' && choice.name !== 'No Utensils') {
        parts.push(choice.name);
      }
    });
    return parts.join(' · ');
  }

  function openItemModal(itemId) {
    const item = getMenuItem(itemId);
    if (!item) return;
    state.modalItem = item;
    state.modalSelections = getDefaultSelections(item);
    state.modalQty = 1;

    dom.modalImg.src = item.image;
    dom.modalImg.alt = item.name;
    dom.modalBadges.innerHTML = item.tags
      .slice(0, 2)
      .map((t) => `<span class="badge ${badgeClass(t)}">${escapeHTML(badgeLabel(t))}</span>`)
      .join('');
    dom.modalCategory.textContent = item.category === 'coffee' ? 'Coffee & Espresso' : 'Fresh Bakehouse';
    dom.modalName.textContent = item.name;
    dom.modalDesc.textContent = item.description;
    dom.modalMeta.innerHTML = `
      <span class="meta-pill">${item.calories} cal</span>
      <span class="meta-pill">Ready in ${escapeHTML(item.prep)}</span>
      <span class="meta-pill">Allergens: ${escapeHTML(item.allergens)}</span>
    `;
    dom.specialNotes.value = '';
    dom.modalQtyValue.textContent = '1';

    renderModalOptions();
    updateModalAddButton();
    showOverlay(dom.itemModal);
  }

  function renderModalOptions() {
    const item = state.modalItem;
    if (!item) return;
    const schema = CUSTOMIZATION_SCHEMAS[item.customizable] || [];
    dom.customizeOptions.innerHTML = schema.map((group) => `
      <div class="option-group">
        <div class="option-label">
          <span>${escapeHTML(group.label)}</span>
          <span class="opt-hint">${group.required ? 'Required' : 'Optional'}</span>
        </div>
        <div class="option-choices ${group.wide ? 'wide' : ''}">
          ${group.choices.map((c) => {
            const selected = state.modalSelections[group.key] === c.id;
            const delta = c.price === 0 ? 'Included' : (c.price > 0 ? `+${money(c.price)}` : `-${money(Math.abs(c.price))}`);
            return `
              <button
                type="button"
                class="opt-pill ${selected ? 'selected' : ''}"
                data-opt-group="${group.key}"
                data-opt-choice="${c.id}"
                aria-pressed="${selected}"
              >
                <span class="opt-name">${escapeHTML(c.name)}</span>
                <span class="opt-price">${delta}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');
  }

  function updateModalAddButton() {
    if (!state.modalItem) return;
    const unit = calculateCustomizedPrice(state.modalItem, state.modalSelections);
    const total = unit * state.modalQty;
    dom.modalAddBtn.textContent = `Add to Bag · ${money(total)}`;
  }

  // Cart Calculations & Rendering
  function addCartEntry(entry) {
    // Merge identical customized entries
    const key = entry.cartKey;
    const existing = state.cart.find((c) => c.cartKey === key);
    if (existing) {
      existing.qty += entry.qty;
    } else {
      state.cart.push(entry);
    }
    saveJSON(STORAGE_KEYS.cart, state.cart);
    renderCart();
    bumpCartBadge();
  }

  function quickAddItem(itemId) {
    const item = getMenuItem(itemId);
    if (!item) return;
    const defaults = getDefaultSelections(item);
    const unitPrice = calculateCustomizedPrice(item, defaults);
    const summary = formatSelectionSummary(item, defaults);
    addCartEntry({
      uid: 'ci_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      cartKey: `${item.id}|${summary}|`,
      itemId: item.id,
      name: item.name,
      image: item.image,
      category: item.category,
      unitPrice,
      summary,
      note: '',
      qty: 1
    });
    showToast(`Added ${item.name} to your bag`);
  }

  function addBundle(bundleId) {
    const bundle = MARS_PAIRINGS.find((b) => b.id === bundleId);
    if (!bundle) return;
    const items = bundle.items.map(getMenuItem).filter(Boolean);
    if (items.length !== 2) return;

    const perItemDiscount = bundle.bundleDiscount / items.length;
    items.forEach((item) => {
      const defaults = getDefaultSelections(item);
      const unitPrice = Math.max(1, calculateCustomizedPrice(item, defaults) - perItemDiscount);
      const summary = `${formatSelectionSummary(item, defaults)} · Bundle price`;
      addCartEntry({
        uid: 'ci_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        cartKey: `${item.id}|bundle:${bundle.id}`,
        itemId: item.id,
        name: item.name,
        image: item.image,
        category: item.category,
        unitPrice,
        summary,
        note: `Part of ${bundle.name}`,
        qty: 1
      });
    });
    showToast(`Added ${bundle.name} (saved ${money(bundle.bundleDiscount)})`);
  }

  function bumpCartBadge() {
    dom.cartBtn.classList.remove('bump');
    void dom.cartBtn.offsetWidth;
    dom.cartBtn.classList.add('bump');
  }

  function getTotals() {
    const subtotal = state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    let discount = 0;
    if (state.promoCode && PROMO_CODES[state.promoCode] && subtotal > 0) {
      const promo = PROMO_CODES[state.promoCode];
      discount = promo.type === 'percent' ? subtotal * promo.value : Math.min(subtotal, promo.value);
    }
    const discountedSubtotal = Math.max(0, subtotal - discount);
    const fee = subtotal > 0 && state.mode === 'delivery' ? DELIVERY_FEE : 0;
    const tax = discountedSubtotal * TAX_RATE;
    const tip = discountedSubtotal * state.tipRate;
    const total = discountedSubtotal + fee + tax + tip;
    return { subtotal, discount, fee, tax, tip, total };
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, i) => sum + i.qty, 0);
    const totals = getTotals();

    dom.cartCount.textContent = totalCount;
    dom.cartTotalPreview.textContent = money(totals.total);
    dom.cartSubtitle.textContent = `${totalCount} ${totalCount === 1 ? 'item' : 'items'}`;

    // Mobile sticky bag bar
    dom.mobileBagCount.textContent = totalCount;
    dom.mobileBagTotal.textContent = money(totals.total);
    if (totalCount > 0) {
      dom.mobileBagBar.hidden = false;
      dom.mobileBagBar.classList.add('show');
    } else {
      dom.mobileBagBar.hidden = true;
      dom.mobileBagBar.classList.remove('show');
    }

    // Toggle empty vs populated
    const isEmpty = state.cart.length === 0;
    dom.cartEmpty.hidden = !isEmpty;
    dom.cartItems.hidden = isEmpty;
    dom.cartExtras.hidden = isEmpty;
    dom.cartFooter.hidden = isEmpty;
    dom.cartUpsell.hidden = isEmpty;

    if (isEmpty) return;

    dom.cartItems.innerHTML = state.cart.map((entry) => `
      <div class="cart-item" data-uid="${entry.uid}">
        <img src="${entry.image}" alt="${escapeHTML(entry.name)}" class="cart-item-img" />
        <div class="cart-item-info">
          <div class="cart-item-top">
            <span class="cart-item-name">${escapeHTML(entry.name)}</span>
            <span class="cart-item-price">${money(entry.unitPrice * entry.qty)}</span>
          </div>
          ${entry.summary ? `<div class="cart-item-mods">${escapeHTML(entry.summary)}</div>` : ''}
          ${entry.note ? `<div class="cart-item-note">"${escapeHTML(entry.note)}"</div>` : ''}
          <div class="cart-item-bottom">
            <div class="qty-stepper sm">
              <button type="button" class="qty-btn" data-cart-dec="${entry.uid}" aria-label="Decrease quantity">&minus;</button>
              <span class="qty-value">${entry.qty}</span>
              <button type="button" class="qty-btn" data-cart-inc="${entry.uid}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="remove-item-btn" data-cart-remove="${entry.uid}">Remove</button>
          </div>
        </div>
      </div>
    `).join('');

    // Smart upsell: suggest opposite category items not yet in cart
    const hasCoffee = state.cart.some((c) => c.category === 'coffee');
    const hasPastry = state.cart.some((c) => c.category === 'pastries');
    const cartIds = new Set(state.cart.map((c) => c.itemId));
    let suggestions = [];
    if (hasCoffee && !hasPastry) {
      suggestions = MARS_MENU.filter((i) => i.category === 'pastries' && !cartIds.has(i.id));
    } else if (hasPastry && !hasCoffee) {
      suggestions = MARS_MENU.filter((i) => i.category === 'coffee' && !cartIds.has(i.id));
    } else {
      suggestions = MARS_MENU.filter((i) => !cartIds.has(i.id));
    }
    suggestions = suggestions.slice(0, 2);

    if (suggestions.length > 0) {
      dom.cartUpsell.hidden = false;
      dom.upsellList.innerHTML = suggestions.map((s) => `
        <div class="upsell-card">
          <img src="${s.image}" alt="${escapeHTML(s.name)}" />
          <div class="upsell-info">
            <div class="upsell-name">${escapeHTML(s.name)}</div>
            <div class="upsell-price">${money(s.price)}</div>
          </div>
          <button type="button" class="upsell-add" data-quick-add="${s.id}">+ Add</button>
        </div>
      `).join('');
    } else {
      dom.cartUpsell.hidden = true;
    }

    // Promo status
    if (state.promoCode && PROMO_CODES[state.promoCode]) {
      dom.promoInput.value = state.promoCode;
      dom.promoFeedback.textContent = `Applied ${state.promoCode} — ${PROMO_CODES[state.promoCode].label}`;
      dom.promoFeedback.className = 'promo-feedback ok';
    } else {
      dom.promoFeedback.textContent = '';
      dom.promoFeedback.className = 'promo-feedback';
    }

    dom.tipDisplay.textContent = money(totals.tip);

    // Summary rows
    const rows = [
      `<div class="summary-row"><span>Subtotal</span><span>${money(totals.subtotal)}</span></div>`
    ];
    if (totals.discount > 0) {
      rows.push(`<div class="summary-row discount"><span>Promo (${escapeHTML(state.promoCode)})</span><span>-${money(totals.discount)}</span></div>`);
    }
    if (totals.fee > 0) {
      rows.push(`<div class="summary-row"><span>Local Delivery</span><span>${money(totals.fee)}</span></div>`);
    }
    rows.push(`<div class="summary-row"><span>Tax (8.25%)</span><span>${money(totals.tax)}</span></div>`);
    if (totals.tip > 0) {
      rows.push(`<div class="summary-row"><span>Barista Tip (${Math.round(state.tipRate * 100)}%)</span><span>${money(totals.tip)}</span></div>`);
    }
    rows.push(`<div class="summary-row total"><span>Total</span><span>${money(totals.total)}</span></div>`);

    dom.cartSummaryRows.innerHTML = rows.join('');
    dom.proceedCheckoutBtn.textContent = `Checkout · ${money(totals.total)}`;
  }

  // Checkout Flow
  function openCheckout() {
    if (state.cart.length === 0) return;
    const totals = getTotals();
    dom.dineinField.hidden = state.mode !== 'dine-in';
    dom.deliveryField.hidden = state.mode !== 'delivery';
    dom.checkoutError.hidden = true;

    dom.checkoutItemsPreview.innerHTML = state.cart.map((i) => `
      <div class="preview-line">
        <span>${i.qty}&times; ${escapeHTML(i.name)}</span>
        <span>${money(i.unitPrice * i.qty)}</span>
      </div>
    `).join('');
    dom.checkoutTotalDue.textContent = money(totals.total);
    document.getElementById('place-order-btn').textContent = `Place Order · ${money(totals.total)}`;

    showOverlay(dom.checkoutModal);
  }

  function handlePlaceOrder(e) {
    e.preventDefault();
    const name = document.getElementById('cust-name').value.trim();
    const phone = document.getElementById('cust-phone').value.trim();
    const tableNum = document.getElementById('table-number').value.trim();
    const address = document.getElementById('delivery-address').value.trim();
    const when = document.getElementById('pickup-time').value;
    const payment = (document.querySelector('input[name="payment"]:checked') || {}).value || 'Apple Pay';

    if (!name || !phone) {
      dom.checkoutError.textContent = 'Please enter your name and phone number or email to receive your order update.';
      dom.checkoutError.hidden = false;
      return;
    }
    if (state.mode === 'dine-in' && !tableNum) {
      dom.checkoutError.textContent = 'Please enter your table number for dine-in service.';
      dom.checkoutError.hidden = false;
      return;
    }
    if (state.mode === 'delivery' && !address) {
      dom.checkoutError.textContent = 'Please enter your delivery address.';
      dom.checkoutError.hidden = false;
      return;
    }

    const totals = getTotals();
    const orderNumber = 'MC-' + Math.floor(1000 + Math.random() * 9000);
    const newOrder = {
      id: orderNumber,
      createdAt: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
      customerName: name,
      contact: phone,
      mode: state.mode,
      locationDetail: state.mode === 'dine-in' ? tableNum : (state.mode === 'delivery' ? address : 'Counter Pickup'),
      when,
      payment,
      items: state.cart.map((i) => ({ ...i })),
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
      stage: 0
    };

    state.orders.unshift(newOrder);
    saveJSON(STORAGE_KEYS.orders, state.orders);

    // Clear cart & promo
    state.cart = [];
    state.promoCode = null;
    saveJSON(STORAGE_KEYS.cart, state.cart);
    saveJSON(STORAGE_KEYS.promo, null);
    dom.promoInput.value = '';
    renderCart();
    updateCounts();

    startAutoProgress(newOrder.id);
    openOrdersDrawer();
    showToast(`Order #${orderNumber} confirmed!`);
  }

  function startAutoProgress(orderId) {
    if (state.activeOrderTimer) clearInterval(state.activeOrderTimer);
    state.activeOrderTimer = setInterval(() => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.stage >= ORDER_STAGES.length - 1) {
        clearInterval(state.activeOrderTimer);
        state.activeOrderTimer = null;
        return;
      }
      order.stage += 1;
      saveJSON(STORAGE_KEYS.orders, state.orders);
      updateCounts();
      if (!dom.ordersDrawer.hidden) renderOrders();
      if (order.stage === ORDER_STAGES.length - 1) {
        showToast(`Order #${order.id} is ready!`);
      }
    }, 8000);
  }

  // Orders Drawer
  function openOrdersDrawer() {
    renderOrders();
    showOverlay(dom.ordersDrawer);
  }

  function renderOrders() {
    if (state.orders.length === 0) {
      dom.ordersBody.innerHTML = `
        <div class="orders-empty">
          <div class="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 8h1a4 4 0 1 1 0 8h-1"/>
              <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/>
            </svg>
          </div>
          <h3>No orders placed yet</h3>
          <p>When you place an order at Mar's Cafe, track it live and reorder your favorites right here.</p>
          <button type="button" class="btn btn-primary" id="orders-browse-btn">Explore Menu</button>
        </div>
      `;
      const btn = document.getElementById('orders-browse-btn');
      if (btn) {
        btn.addEventListener('click', () => {
          closeAllOverlays();
          document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
        });
      }
      return;
    }

    dom.ordersBody.innerHTML = state.orders.map((order, idx) => {
      const stageInfo = ORDER_STAGES[Math.min(order.stage, ORDER_STAGES.length - 1)];
      const isReady = order.stage >= ORDER_STAGES.length - 1;
      const modeLabel = order.mode === 'dine-in' ? 'Dine-In' : (order.mode === 'delivery' ? 'Delivery' : 'Pickup');
      return `
        <article class="order-card ${idx === 0 && !isReady ? 'active-order' : ''}">
          <div class="order-card-head">
            <div>
              <div class="order-id">Order #${escapeHTML(order.id)}</div>
              <div class="order-date">${escapeHTML(order.createdAt)} &bull; ${escapeHTML(order.customerName)}</div>
            </div>
            <span class="order-status-pill ${isReady ? 'ready' : ''}">${escapeHTML(stageInfo.pill)}</span>
          </div>

          <div class="order-meta-bar">
            <span>${modeLabel}: ${escapeHTML(order.locationDetail)}</span>
            <span>&bull;</span>
            <span>${escapeHTML(order.when)}</span>
            <span>&bull;</span>
            <span>${escapeHTML(order.payment)}</span>
          </div>

          <div class="tracker-steps" aria-label="Order progress">
            ${ORDER_STAGES.map((st, sIdx) => {
              const cls = sIdx < order.stage ? 'done' : (sIdx === order.stage ? (isReady ? 'done' : 'current') : '');
              const symbol = sIdx < order.stage || (isReady && sIdx === order.stage) ? '&#10003;' : (sIdx + 1);
              return `
                <div class="tracker-step ${cls}">
                  <span class="step-dot">${symbol}</span>
                  <span class="step-label">${escapeHTML(st.label)}</span>
                </div>
              `;
            }).join('')}
          </div>

          <div class="order-line-list">
            ${order.items.map((item) => `
              <div class="order-line">
                <div>
                  <div><strong>${item.qty}&times;</strong> ${escapeHTML(item.name)}</div>
                  ${item.summary ? `<div class="order-line-sub">${escapeHTML(item.summary)}</div>` : ''}
                </div>
                <span>${money(item.unitPrice * item.qty)}</span>
              </div>
            `).join('')}
          </div>

          <div class="order-card-foot">
            <span class="order-total">Total ${money(order.total)}</span>
            <div class="order-card-btns">
              ${!isReady ? `<button type="button" class="btn btn-secondary btn-sm" data-advance-order="${order.id}">Next Stage</button>` : ''}
              <button type="button" class="btn btn-primary btn-sm" data-reorder="${order.id}">Reorder</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function reorderPastOrder(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    order.items.forEach((item) => {
      addCartEntry({
        ...item,
        uid: 'ci_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)
      });
    });
    showOverlay(dom.cartDrawer);
    showToast(`Added items from #${order.id} to your bag`);
  }

  function resetAllFilters() {
    state.category = 'all';
    state.filters.clear();
    state.search = '';
    state.sort = 'featured';
    dom.searchInput.value = '';
    dom.sortSelect.value = 'featured';
    syncFilterUI();
    renderMenu();
  }

  function syncFilterUI() {
    document.querySelectorAll('.cat-tab').forEach((tab) => {
      const active = tab.dataset.category === state.category;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.chip[data-filter]').forEach((chip) => {
      chip.classList.toggle('active', state.filters.has(chip.dataset.filter));
    });
  }

  // Event Wiring
  function bindEvents() {
    // Scroll shadow
    window.addEventListener('scroll', () => {
      dom.header.classList.toggle('scrolled', window.scrollY > 12);
    }, { passive: true });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllOverlays();
    });

    dom.backdrop.addEventListener('click', closeAllOverlays);

    // Header actions
    document.getElementById('open-cart-btn').addEventListener('click', () => showOverlay(dom.cartDrawer));
    document.getElementById('mobile-bag-bar').addEventListener('click', () => showOverlay(dom.cartDrawer));
    document.getElementById('open-orders-btn').addEventListener('click', openOrdersDrawer);
    document.getElementById('footer-orders-btn').addEventListener('click', openOrdersDrawer);
    document.getElementById('header-favorites-btn').addEventListener('click', () => {
      state.category = 'saved';
      syncFilterUI();
      renderMenu();
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
    });

  // Hero buttons
    document.getElementById('hero-quick-order').addEventListener('click', () => openItemModal('cappuccino'));
    document.getElementById('hero-card-add').addEventListener('click', () => openItemModal('cappuccino'));

    // Close buttons
    document.getElementById('close-item-modal').addEventListener('click', closeAllOverlays);
    document.getElementById('close-cart-btn').addEventListener('click', closeAllOverlays);
    document.getElementById('close-checkout-modal').addEventListener('click', closeAllOverlays);
    document.getElementById('close-orders-btn').addEventListener('click', closeAllOverlays);
    document.getElementById('browse-menu-from-cart').addEventListener('click', () => {
      closeAllOverlays();
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
    });

    // Category tabs
    document.querySelectorAll('.cat-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.category = tab.dataset.category;
        syncFilterUI();
        renderMenu();
      });
    });

    // Filter chips
    document.querySelectorAll('.chip[data-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.dataset.filter;
        if (state.filters.has(key)) state.filters.delete(key);
        else state.filters.add(key);
        syncFilterUI();
        renderMenu();
      });
    });

    dom.resetFiltersBtn.addEventListener('click', resetAllFilters);
    document.getElementById('empty-reset-btn').addEventListener('click', resetAllFilters);

    // Search & sort
    dom.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderMenu();
    });
    dom.searchClear.addEventListener('click', () => {
      state.search = '';
      dom.searchInput.value = '';
      renderMenu();
      dom.searchInput.focus();
    });
    dom.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderMenu();
    });

    // Pairings click delegation
    dom.pairingsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-add-bundle]');
      if (btn) addBundle(btn.dataset.addBundle);
    });

    // Menu grid click delegation
    dom.menuGrid.addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-toggle-fav]');
      if (favBtn) {
        const id = favBtn.dataset.toggleFav;
        if (state.favorites.has(id)) {
          state.favorites.delete(id);
          showToast('Removed from saved favorites');
        } else {
          state.favorites.add(id);
          showToast('Saved to favorites');
        }
        saveJSON(STORAGE_KEYS.favorites, [...state.favorites]);
        renderMenu();
        return;
      }

      const quickBtn = e.target.closest('[data-quick-add]');
      if (quickBtn) {
        quickAddItem(quickBtn.dataset.quickAdd);
        return;
      }

      const openTarget = e.target.closest('[data-open-item]');
      if (openTarget) {
        openItemModal(openTarget.dataset.openItem);
      }
    });

    // Customization modal interactions
    dom.customizeOptions.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-opt-group]');
      if (!opt) return;
      state.modalSelections[opt.dataset.optGroup] = opt.dataset.optChoice;
      renderModalOptions();
      updateModalAddButton();
    });

    document.getElementById('modal-qty-minus').addEventListener('click', () => {
      state.modalQty = Math.max(1, state.modalQty - 1);
      dom.modalQtyValue.textContent = String(state.modalQty);
      updateModalAddButton();
    });

    document.getElementById('modal-qty-plus').addEventListener('click', () => {
      state.modalQty = Math.min(20, state.modalQty + 1);
      dom.modalQtyValue.textContent = String(state.modalQty);
      updateModalAddButton();
    });

    document.getElementById('customize-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.modalItem) return;
      const item = state.modalItem;
      const unitPrice = calculateCustomizedPrice(item, state.modalSelections);
      const summary = formatSelectionSummary(item, state.modalSelections);
      const note = dom.specialNotes.value.trim();

      addCartEntry({
        uid: 'ci_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        cartKey: `${item.id}|${summary}|${note}`,
        itemId: item.id,
        name: item.name,
        image: item.image,
        category: item.category,
        unitPrice,
        summary,
        note,
        qty: state.modalQty
      });
      closeAllOverlays();
      showToast(`Added ${state.modalQty}× ${item.name} to your bag`);
    });

    // Fulfillment mode toggle
    document.querySelectorAll('.fulfill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.mode;
        document.querySelectorAll('.fulfill-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderCart();
      });
    });

    // Cart item actions & upsell
    dom.cartDrawer.addEventListener('click', (e) => {
      const inc = e.target.closest('[data-cart-inc]');
      if (inc) {
        const entry = state.cart.find((c) => c.uid === inc.dataset.cartInc);
        if (entry) {
          entry.qty = Math.min(20, entry.qty + 1);
          saveJSON(STORAGE_KEYS.cart, state.cart);
          renderCart();
        }
        return;
      }
      const dec = e.target.closest('[data-cart-dec]');
      if (dec) {
        const idx = state.cart.findIndex((c) => c.uid === dec.dataset.cartDec);
        if (idx !== -1) {
          if (state.cart[idx].qty > 1) state.cart[idx].qty -= 1;
          else state.cart.splice(idx, 1);
          saveJSON(STORAGE_KEYS.cart, state.cart);
          renderCart();
        }
        return;
      }
      const rem = e.target.closest('[data-cart-remove]');
      if (rem) {
        state.cart = state.cart.filter((c) => c.uid !== rem.dataset.cartRemove);
        saveJSON(STORAGE_KEYS.cart, state.cart);
        renderCart();
        return;
      }
      const upsell = e.target.closest('[data-quick-add]');
      if (upsell) {
        quickAddItem(upsell.dataset.quickAdd);
      }
    });

    // Promo code
    document.getElementById('apply-promo-btn').addEventListener('click', () => {
      const code = dom.promoInput.value.trim().toUpperCase();
      if (!code) {
        state.promoCode = null;
        saveJSON(STORAGE_KEYS.promo, null);
        renderCart();
        return;
      }
      if (PROMO_CODES[code]) {
        state.promoCode = code;
        saveJSON(STORAGE_KEYS.promo, code);
        renderCart();
        showToast(`Promo code ${code} applied!`);
      } else {
        dom.promoFeedback.textContent = 'Invalid code. Try MARS10, WELCOME, or MORNING.';
        dom.promoFeedback.className = 'promo-feedback err';
      }
    });

    // Tip buttons
    document.querySelectorAll('.tip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tipRate = parseFloat(btn.dataset.tip);
        document.querySelectorAll('.tip-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderCart();
      });
    });

    // Clear bag
    document.getElementById('clear-bag-btn').addEventListener('click', () => {
      state.cart = [];
      state.promoCode = null;
      saveJSON(STORAGE_KEYS.cart, state.cart);
      saveJSON(STORAGE_KEYS.promo, null);
      renderCart();
      showToast('Order bag cleared');
    });

    // Checkout transitions
    dom.proceedCheckoutBtn.addEventListener('click', openCheckout);
    document.getElementById('back-to-cart-btn').addEventListener('click', () => showOverlay(dom.cartDrawer));
    dom.checkoutForm.addEventListener('submit', handlePlaceOrder);

    document.querySelectorAll('.payment-option input[name="payment"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        document.querySelectorAll('.payment-option').forEach((opt) => {
          opt.classList.toggle('selected', opt.querySelector('input').checked);
        });
      });
    });

    // Orders drawer delegation
    dom.ordersBody.addEventListener('click', (e) => {
      const adv = e.target.closest('[data-advance-order]');
      if (adv) {
        const order = state.orders.find((o) => o.id === adv.dataset.advanceOrder);
        if (order && order.stage < ORDER_STAGES.length - 1) {
          order.stage += 1;
          saveJSON(STORAGE_KEYS.orders, state.orders);
          updateCounts();
          renderOrders();
          if (order.stage === ORDER_STAGES.length - 1) showToast(`Order #${order.id} is ready!`);
        }
        return;
      }
      const re = e.target.closest('[data-reorder]');
      if (re) reorderPastOrder(re.dataset.reorder);
    });
  }

  // Initialize
  renderPairings();
  renderMenu();
  renderCart();
  bindEvents();
})();
