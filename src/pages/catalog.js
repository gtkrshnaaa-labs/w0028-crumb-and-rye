(function (App) {
  'use strict';

  App.initCatalog = function initCatalog(store) {
    const root = document.getElementById('catalog-root');
    if (!root) return;
    const catalog = App.SITE.catalog;
    const items = App.ITEMS;
    const filters = store.getFilters();

    root.innerHTML = `
      <section class="page-hero">
        <p class="eyebrow">${catalog.eyebrow}</p>
        <h1>${catalog.heading}</h1>
        <p class="lede">${catalog.lede}</p>
      </section>
      <section class="section catalog-section" aria-labelledby="catalog-results-title">
        <h2 class="sr-only" id="catalog-results-title">${catalog.eyebrow}</h2>
        <div class="catalog-toolbar">
          <div class="field">
            <label class="sr-only" for="catalog-search">${catalog.searchPlaceholder}</label>
            <input id="catalog-search" type="search" placeholder="${catalog.searchPlaceholder}" autocomplete="off" />
          </div>
          <div class="filter-row" role="group" aria-label="Filter by ${catalog.filterLabel}">
            <span class="filter-label">${catalog.filterLabel}</span>
            ${filters
              .map(
                (filter) =>
                  `<button type="button" class="filter-btn" data-filter="${filter}" aria-pressed="${filter === 'All' ? 'true' : 'false'}">${filter}</button>`
              )
              .join('')}
          </div>
          <p class="result-count" data-result-count aria-live="polite"></p>
        </div>
        <div id="catalog-results" class="item-grid"></div>
      </section>
    `;

    const input = root.querySelector('#catalog-search');
    const results = root.querySelector('#catalog-results');
    const countNode = root.querySelector('[data-result-count]');
    let lastKey = null;

    input.addEventListener('input', () => store.setSearch(input.value));

    root.addEventListener('click', (event) => {
      const filterButton = event.target.closest('[data-filter]');
      if (filterButton) {
        store.setFilter(filterButton.dataset.filter);
        return;
      }
      if (event.target.closest('[data-reset-filters]')) {
        store.resetFilters();
        input.focus();
      }
    });

    function renderResults(state) {
      const filtered = store.getFilteredItems();
      countNode.textContent = `Showing ${filtered.length} of ${items.length} items`;
      if (!filtered.length) {
        results.innerHTML = `
          <div class="empty-state">
            <h2>${catalog.emptyTitle}</h2>
            <p>${catalog.emptyCopy}</p>
            <button type="button" class="btn btn--primary" data-reset-filters>${catalog.resetLabel}</button>
          </div>
        `;
        return;
      }
      results.innerHTML = filtered.map((item) => App.itemCard(item, state)).join('');
    }

    store.subscribe((state) => {
      if (input.value !== state.search) input.value = state.search;
      const key = `${state.search}|${state.filter}`;
      if (key === lastKey) return;
      lastKey = key;
      root.querySelectorAll('[data-filter]').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.filter === state.filter));
      });
      renderResults(state);
    });

    const initial = store.getState();
    input.value = initial.search;
    lastKey = `${initial.search}|${initial.filter}`;
    root.querySelectorAll('[data-filter]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === initial.filter));
    });
    renderResults(initial);
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
