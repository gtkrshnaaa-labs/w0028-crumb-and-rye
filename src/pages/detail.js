(function (App) {
  'use strict';

  App.initDetail = function initDetail(store, notify) {
    const root = document.getElementById('item-detail');
    if (!root) return;
    const catalog = App.SITE.catalog;
    const item = store.getItem(document.body.dataset.item);
    if (!item) {
      root.innerHTML = `
        <section class="page-hero">
          <p class="eyebrow">Not found</p>
          <h1>This page is no longer on the shelf.</h1>
          <p class="lede"><a class="text-link" href="${catalog.href}">${catalog.backLabel}</a></p>
        </section>
      `;
      return;
    }

    const related = App.ITEMS.filter((entry) => entry.id !== item.id)
      .sort((a, b) => Number(b.category === item.category) - Number(a.category === item.category))
      .slice(0, 3);
    const state = store.getState();
    const favorite = state.favorites.has(item.id);

    root.innerHTML = `
      <section class="detail-hero">
        <div class="detail-hero__inner">
          <div class="detail-media media-tile" style="--tint: ${item.tint}">
            <img src="${item.image}" alt="${item.name}" width="720" height="720" decoding="async" />
            <span class="badge">${item.badge}</span>
          </div>
          <div class="detail-copy">
            <p class="breadcrumb"><a href="${catalog.href}">${catalog.backLabel}</a></p>
            <p class="eyebrow">${item.category}</p>
            <h1>${item.name}</h1>
            <p class="detail-price">${App.formatPrice(item.price)} <span>${item.unit}</span></p>
            <p class="lede">${item.description}</p>
            <p class="detail-notes">${item.notes}</p>
            <div class="detail-actions">
              <button type="button" class="btn btn--primary" data-detail-add="${item.id}">${catalog.addLabel}</button>
              <button type="button" class="btn btn--ghost${favorite ? ' is-active' : ''}" data-favorite="${item.id}" aria-pressed="${favorite ? 'true' : 'false'}">
                ${App.HEART_ICON}<span>${favorite ? 'Saved' : 'Save'}</span>
              </button>
            </div>
            <dl class="fact-grid">
              ${item.facts.map((fact) => `<div><dt>${fact[0]}</dt><dd>${fact[1]}</dd></div>`).join('')}
            </dl>
          </div>
        </div>
      </section>

      <section class="section detail-sections" aria-labelledby="detail-about-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Details</p>
            <h2 id="detail-about-title">Notes on ${item.name}</h2>
          </div>
        </div>
        <div class="prose-grid">
          ${item.sections
            .map(
              (section) => `
              <article class="prose-card">
                <h3>${section.title}</h3>
                <p>${section.body}</p>
              </article>`
            )
            .join('')}
        </div>
      </section>

      <section class="section related-section" aria-labelledby="related-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Keep looking</p>
            <h2 id="related-title">${catalog.relatedTitle}</h2>
          </div>
        </div>
        <div class="item-grid item-grid--three">
          ${related.map((entry) => App.itemCard(entry, state)).join('')}
        </div>
      </section>
    `;

    root.addEventListener('click', (event) => {
      const addButton = event.target.closest('[data-detail-add]');
      if (!addButton) return;
      store.addToTray(addButton.dataset.detailAdd, 1);
      notify(catalog.addedMessage.replace('{name}', item.name));
    });

    store.subscribe((nextState) => {
      const qty = Number(nextState.tray[item.id]) || 0;
      const button = root.querySelector('[data-detail-add]');
      if (button) button.textContent = `${catalog.addLabel}${qty > 0 ? ` (${qty})` : ''}`;
    });
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
