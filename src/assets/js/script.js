(() => {
  const SBC_WHATSAPP_NUMBER = '2348148475745';

  /**
   * debounce(fn, wait)
   * Returns a debounced version of fn to reduce frequent calls.
   */
  function debounce(fn, wait = 220) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /**
   * filterProducts(query)
   * Show/hide product cards based on search query.
   */
  function filterProducts(query) {
    const q = (query || '').trim().toLowerCase();
    const cards = document.querySelectorAll('.product-card');
    let visible = 0;

    cards.forEach(card => {
      const name = (card.dataset.name || '').toLowerCase();
      const desc = (card.dataset.desc || '').toLowerCase();
      const match = !q || name.includes(q) || desc.includes(q);
      card.classList.toggle('hide', !match);
      if (match) visible++;
    });

    const countEl = document.querySelector('.search-count');
    if (countEl) countEl.textContent = `${visible} shown`;
  }

  /**
   * buildWhatsAppLink(number, productName)
   * Construct a wa.me URL with encoded message.
   */
  function buildWhatsAppLink(number, productName) {
    const base = `https://wa.me/${encodeURIComponent(number)}`;
    const msg = `Hello, I would like to order "${productName}". Please help me with price and delivery details.`;
    return `${base}?text=${encodeURIComponent(msg)}`;
  }

  /**
   * initWhatsAppButtons()
   * Wire up all order buttons with WhatsApp links.
   */
  function initWhatsAppButtons() {
    const buttons = document.querySelectorAll('.order-button');
    buttons.forEach(btn => {
      const card = btn.closest('.product-card');
      const productName = (card && (card.dataset.name || card.querySelector('.product-title')?.textContent)) || 'Product';
      const phone = (card && card.dataset.phone) || btn.dataset.phone || SBC_WHATSAPP_NUMBER;
      const url = buildWhatsAppLink(phone, productName);

      btn.setAttribute('href', url);
      btn.setAttribute('target', '_blank');
      btn.setAttribute('rel', 'noopener noreferrer');
      btn.setAttribute('aria-label', `Order ${productName} via WhatsApp`);
    });
  }

  /**
   * wireSearch()
   * Hook up search input with filter function.
   */
  function wireSearch() {
    const input = document.querySelector('.search-bar input');
    if (!input) return;

    const onInput = debounce((e) => {
      filterProducts(e.target.value);
    }, 180);

    input.addEventListener('input', onInput);
    filterProducts(input.value || '');
  }

  /**
   * initNavCurrent()
   * Mark current page nav button as active.
   */
  function initNavCurrent() {
    const path = window.location.pathname.split('/').pop();
    document.querySelectorAll('.main-nav .nav-button').forEach(a => {
      const href = a.getAttribute('href') || '';
      a.classList.toggle('is-current', href === path || (href === 'index.html' && path === ''));
    });
  }

  // --- Popular product tracking (localStorage) ---
  const STATS_KEY = 'sbc_product_stats_v1';

  /**
   * loadStats()
   * Load product click stats from localStorage.
   */
  function loadStats() {
    try { return JSON.parse(localStorage.getItem(STATS_KEY) || '{}'); }
    catch (e) { return {}; }
  }

  /**
   * saveStats(stats)
   * Save product click stats to localStorage.
   */
  function saveStats(stats) {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }

  /**
   * recordProductClick(id, meta)
   * Increment click count for a product.
   */
  function recordProductClick(id, meta = {}) {
    if (!id) return;
    const stats = loadStats();
    if (!stats[id]) stats[id] = { count: 0, meta };
    stats[id].meta = Object.assign({}, meta, stats[id].meta || {});
    stats[id].count = (stats[id].count || 0) + 1;
    saveStats(stats);
  }

  /**
   * getTopProducts(limit)
   * Get most-clicked products sorted by popularity.
   */
  function getTopProducts(limit = 3) {
    const stats = loadStats();
    return Object.entries(stats)
      .map(([id, data]) => ({ id, count: data.count || 0, meta: data.meta || {} }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * escapeHtml(str)
   * Escape HTML special characters to prevent injection.
   */
  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * buildCardHtml(p)
   * Generate HTML for a product card.
   */
  function buildCardHtml(p) {
    const m = p.meta || {};
    return `
      <article class="product-card" data-id="${escapeHtml(p.id)}" data-name="${escapeHtml(m.name||p.id)}" data-desc="${escapeHtml(m.desc||'')}" data-phone="${escapeHtml(m.phone||'')}">
        <div class="product-thumb"><img src="${escapeHtml(m.image||'assets/images/Alexander.png')}" alt="${escapeHtml(m.name||p.id)}"></div>
        <div class="product-meta">
          <h3 class="product-title">${escapeHtml(m.name||p.id)}</h3>
          <p class="product-desc">${escapeHtml(m.desc||'')}</p>
          <div class="product-bottom">
            <div class="product-price">${escapeHtml(m.price||'₦0')}</div>
            <a class="order-button" href="#">Order via WhatsApp</a>
          </div>
        </div>
      </article>
    `;
  }

  /**
   * renderTopOnHome()
   * Render top-clicked products on home page featured section.
   */
  function renderTopOnHome() {
    const container = document.querySelector('.featured-products');
    if (!container) return;
    let grid = container.querySelector('.products-grid');
    if (!grid) {
      grid = document.createElement('div');
      grid.className = 'products-grid';
      container.appendChild(grid);
    }
    const tops = getTopProducts(3);
    if (tops.length === 0) {
      grid.innerHTML = '<p style="grid-column:1/-1; text-align:center; color:#6b7280; padding:20px;">No popular products yet. Click Order on any product to make it appear here.</p>';
      return;
    }
    grid.innerHTML = tops.map(buildCardHtml).join('');
    initWhatsAppButtons();
  }

  /**
   * addSocialShare()
   * Add social media share buttons below featured products.
   */
  function addSocialShare() {
    const section = document.querySelector('.featured-products');
    if (!section) return;

    let shareContainer = section.querySelector('.social-share');
    if (shareContainer) return; // already added

    const url = window.location.href;
    const text = 'Check out Sokoto Business Connect - Your local marketplace! 🛍️';

    shareContainer = document.createElement('div');
    shareContainer.className = 'social-share';
    shareContainer.innerHTML = `
      <a href="https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}" target="_blank" rel="noopener noreferrer" class="social-btn whatsapp" title="Share on WhatsApp" aria-label="Share on WhatsApp">📱</a>
      <a href="https://www.instagram.com/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" class="social-btn instagram" title="Share on Instagram" aria-label="Share on Instagram">📸</a>
      <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" class="social-btn facebook" title="Share on Facebook" aria-label="Share on Facebook">f</a>
      <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" class="social-btn twitter" title="Share on Twitter" aria-label="Share on Twitter">𝕏</a>
    `;

    section.appendChild(shareContainer);
  }

  /**
   * trackOrderClicks()
   * Add click listeners to order buttons to track product popularity.
   */
  function trackOrderClicks() {
    document.querySelectorAll('.order-button').forEach(btn => {
      if (btn.dataset.sbcTracked === '1') return;
      btn.dataset.sbcTracked = '1';
      btn.addEventListener('click', (e) => {
        const card = btn.closest('.product-card');
        const id = (card && (card.dataset.id || card.dataset.name)) || 'unknown';
        const meta = {
          name: (card && (card.dataset.name || card.querySelector('.product-title')?.textContent)) || 'Product',
          desc: (card && (card.dataset.desc || card.querySelector('.product-desc')?.textContent)) || '',
          price: (card && card.querySelector('.product-price')?.textContent) || '',
          image: (card && card.querySelector('img')?.getAttribute('src')) || '',
          phone: (card && card.dataset.phone) || btn.dataset.phone || SBC_WHATSAPP_NUMBER
        };
        try { recordProductClick(id, meta); } catch (err) {}
      }, { passive: true });
    });
  }

  /**
   * initHomeFeatures()
   * Initialize home page features (popular products + social share).
   */
  function initHomeFeatures() {
    const path = window.location.pathname.split('/').pop();
    if (path === '' || path === 'index.html') {
      renderTopOnHome();
      addSocialShare();
    }
  }

  /**
   * init()
   * Run all initializers when DOM is ready.
   */
  function init() {
    initNavCurrent();
    wireSearch();
    initWhatsAppButtons();
    trackOrderClicks();
    initHomeFeatures();

    // Re-run on DOM mutations
    const observer = new MutationObserver(() => {
      initWhatsAppButtons();
      trackOrderClicks();
      initHomeFeatures();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();