(function (App) {
  'use strict';

  App.createFooter = function createFooter(root) {
    const site = App.SITE;
    const links = site.nav.map((item) => `<a href="${item.href}">${item.label}</a>`).join('');
    root.innerHTML = `
      <div class="site-footer__inner">
        <div>
          <a href="index.html" class="site-footer__brand">${site.brandFull}</a>
          <p class="site-footer__tagline">${site.footerNote}</p>
          <nav class="footer-nav" aria-label="Footer">${links}</nav>
          <p class="site-footer__credit">Site by <a href="https://github.com/gtkrshnaaa" target="_blank" rel="noopener noreferrer">gtkrshnaaa</a></p>
        </div>
        <a href="#main-content" class="site-footer__top">Back to content</a>
      </div>
      <div class="site-footer__base">
        <p>&copy; 2026 ${site.brandFull}</p>
        <p>${site.concept}</p>
      </div>
    `;
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
