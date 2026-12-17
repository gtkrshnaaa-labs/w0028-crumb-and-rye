(function (App) {
  'use strict';

  const TRAY_ICON =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>';

  App.createHeader = function createHeader(root, store, { navId }) {
    const site = App.SITE;
    const links = site.nav
      .map((item) => {
        const active = item.id === navId;
        return `<a href="${item.href}" class="site-nav__link${active ? ' is-active' : ''}"${active ? ' aria-current="page"' : ''}>${item.label}</a>`;
      })
      .join('');

    root.innerHTML = `
      <div class="site-header__inner">
        <a href="index.html" class="brand">
          <span class="brand__mark" aria-hidden="true">${site.initials}</span>
          <span class="brand__text">
            <span class="brand__name">${site.brand}</span>
            <span class="brand__tag">${site.tagline}</span>
          </span>
        </a>
        <button type="button" class="nav-toggle" data-nav-toggle aria-controls="site-nav" aria-expanded="false" aria-label="Open navigation">
          <span></span><span></span><span></span>
        </button>
        <nav class="site-nav" id="site-nav" aria-label="Primary">${links}</nav>
        <div class="header-actions">
          <button type="button" class="tray-button" data-open-tray aria-haspopup="dialog" aria-controls="tray-drawer" aria-expanded="false">
            ${TRAY_ICON}
            <span class="tray-button__label">${site.catalog.trayShort}</span>
            <span class="tray-button__count" data-tray-count aria-hidden="true">0</span>
            <span class="sr-only">Open ${site.catalog.trayTitle}</span>
          </button>
        </div>
      </div>
    `;

    const toggle = root.querySelector('[data-nav-toggle]');
    toggle.addEventListener('click', () => {
      const open = !root.classList.contains('is-nav-open');
      root.classList.toggle('is-nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });

    const trayButton = root.querySelector('[data-open-tray]');
    trayButton.addEventListener('click', () => store.setTrayOpen(true));

    return function updateHeader(state) {
      const summary = store.getTraySummary();
      const count = root.querySelector('[data-tray-count]');
      if (count) count.textContent = String(summary.count);
      trayButton.setAttribute('aria-expanded', String(Boolean(state.trayOpen)));
    };
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
