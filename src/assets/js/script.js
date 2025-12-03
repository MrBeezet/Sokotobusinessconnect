/* ...existing code... */
(() => {
  // Default SBC WhatsApp number — update to your number (in international format, no plus or spaces)
  const SBC_WHATSAPP_NUMBER = '2348012345678';

  /**
   * debounce(fn, wait)
   * Returns a debounced version of fn to reduce frequent calls (e.g. on input).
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
   * Show/hide product cards based on query string matching data-name or data-desc attributes.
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
   * Construct a wa.me URL with an encoded message.
   */
  function buildWhatsAppLink(number, productName) {
    const base = `https://wa.me/${encodeURIComponent(number)}`;
    const msg = `Hello, I would like to order "${productName}". Please help me with price and delivery details.`;
    return `${base}?text=${encodeURIComponent(msg)}`;
  }

  /**
   * initWhatsAppButtons()
   * Finds all .order-button anchors and sets href to wa.me link.
   * Uses data-phone on the card if present, otherwise SBC_WHATSAPP_NUMBER.
   */
  function initWhatsAppButtons() {
    const buttons = document.querySelectorAll('.order-button');
    buttons.forEach(btn => {
      // product name and phone may be stored on closest .product-card element
      const card = btn.closest('.product-card');
      const productName = (card && (card.dataset.name || card.querySelector('.product-title')?.textContent)) || 'Product';
      const phone = (card && card.dataset.phone) || btn.dataset.phone || SBC_WHATSAPP_NUMBER;
      const url = buildWhatsAppLink(phone, productName);

      // Set attributes for safe new tab opening
      btn.setAttribute('href', url);
      btn.setAttribute('target', '_blank');
      btn.setAttribute('rel', 'noopener noreferrer');
      // ensure accessible label
      btn.setAttribute('aria-label', `Order ${productName} via WhatsApp`);
    });
  }

  /**
   * wireSearch()
   * Hook up input events for the .search-bar input.
   */
  function wireSearch() {
    const input = document.querySelector('.search-bar input');
    if (!input) return;

    const onInput = debounce((e) => {
      filterProducts(e.target.value);
    }, 180);

    input.addEventListener('input', onInput);
    // initialize with current value
    filterProducts(input.value || '');
  }

  /**
   * initNavCurrent()
   * Adds .is-current to the nav-button matching current pathname (simple client-side heuristic).
   */
  function initNavCurrent() {
    const path = window.location.pathname.split('/').pop();
    document.querySelectorAll('.main-nav .nav-button').forEach(a => {
      const href = a.getAttribute('href') || '';
      a.classList.toggle('is-current', href === path || (href === 'index.html' && path === ''));
    });
  }

  /**
   * init()
   * Run all initializers when DOM is ready.
   */
  function init() {
    initNavCurrent();
    wireSearch();
    initWhatsAppButtons();

    // Re-run whatsapp init if DOM changes dynamically (optional)
    const observer = new MutationObserver(() => initWhatsAppButtons());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();