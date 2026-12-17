(function (App) {
  'use strict';

  App.initHome = function initHome(store) {
    const grid = document.getElementById('featured-grid');
    const state = store.getState();
    if (grid) {
      grid.innerHTML = App.ITEMS.slice(0, 3).map((item) => App.itemCard(item, state)).join('');
    }

    const preview = document.getElementById('journal-preview');
    if (preview && Array.isArray(App.POSTS) && App.POSTS.length > 0) {
      const [feature, ...rest] = App.POSTS.slice(0, 3);
      preview.innerHTML = `
        ${App.blogCard(feature, true)}
        <div class="journal-list">${rest.map((post) => App.blogCard(post)).join('')}</div>
      `;
    }
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
