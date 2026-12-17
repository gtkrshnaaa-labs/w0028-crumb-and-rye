(function (App) {
  'use strict';

  const HEART_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"></path></svg>';

  App.itemCard = function itemCard(item, state) {
    const catalog = App.SITE.catalog;
    const href = `pages/${catalog.id}/${item.id}.html`;
    const favorite = Boolean(state && state.favorites && state.favorites.has(item.id));
    return `
      <article class="item-card" data-item-id="${item.id}">
        <a href="${href}" class="item-card__media media-tile" style="--tint: ${item.tint}">
          <img src="${item.image}" alt="${item.name}" width="720" height="720" loading="lazy" decoding="async" />
          <span class="badge">${item.badge}</span>
        </a>
        <div class="item-card__body">
          <div class="item-card__top">
            <span class="chip">${item.category}</span>
            <span class="price">${App.formatPrice(item.price)}</span>
          </div>
          <h3 class="item-card__title"><a href="${href}">${item.name}</a></h3>
          <p class="item-card__sub">${item.short}</p>
          <p class="item-card__notes">${item.notes}</p>
          <div class="item-card__actions">
            <button type="button" class="btn-pill" data-quick-view="${item.id}" aria-haspopup="dialog">${catalog.quickViewLabel}</button>
            <button type="button" class="btn-pill${favorite ? ' is-active' : ''}" data-favorite="${item.id}" aria-pressed="${favorite ? 'true' : 'false'}">
              ${HEART_ICON}<span>${favorite ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </article>
    `;
  };

  App.blogCard = function blogCard(post, feature = false) {
    const item = App.ITEMS.find((entry) => entry.id === post.related) || App.ITEMS[0];
    const image = item ? item.image : 'assets/favicon.svg';
    const tint = item ? item.tint : 'var(--bg-soft)';
    const href = `pages/journal/${post.slug}.html`;
    return `
      <article class="journal-card${feature ? ' journal-card--feature' : ''}">
        <a href="${href}" class="media-tile" style="--tint: ${tint}">
          <img src="${image}" alt="${item ? item.name : ''}" width="720" height="720" loading="lazy" decoding="async" />
          <span class="sr-only">${post.title}</span>
        </a>
        <div>
          <div class="journal-card__meta">
            <span>${post.category}</span>
            <span>${post.date}</span>
            <span>${post.readTime}</span>
          </div>
          <h3><a href="${href}">${post.title}</a></h3>
          <p>${post.excerpt}</p>
          <a class="text-link journal-card__link" href="${href}">Read note</a>
        </div>
      </article>
    `;
  };

  App.HEART_ICON = HEART_ICON;
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
