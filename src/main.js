(function (App) {
  'use strict';

  function installImageFallback() {
    document.addEventListener(
      'error',
      (event) => {
        const image = event.target;
        if (!(image instanceof HTMLImageElement)) return;
        if (image.dataset.fallbackApplied) return;
        image.dataset.fallbackApplied = 'true';
        image.src = 'assets/favicon.svg';
      },
      true
    );
  }

  function initApp() {
    installImageFallback();
    const page = document.body.dataset.page || 'home';
    const navId = document.body.dataset.nav || page;
    const store = App.createStore();
    const toast = document.getElementById('live-toast');
    let toastTimer = null;

    function notify(message) {
      if (!toast || !message) return;
      toast.textContent = message;
      toast.classList.add('is-visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2600);
    }

    const headerRoot = document.getElementById('site-header');
    const footerRoot = document.getElementById('site-footer');
    const modalRoot = document.getElementById('item-modal');
    const drawerRoot = document.getElementById('tray-drawer');

    const updateHeader = headerRoot ? App.createHeader(headerRoot, store, { navId }) : () => {};
    if (footerRoot) App.createFooter(footerRoot);
    const updateModal = App.createModal(modalRoot, store, notify);
    const updateDrawer = App.createDrawer(drawerRoot, store, notify);

    if (page === 'home') App.initHome(store);
    else if (page === 'catalog') App.initCatalog(store);
    else if (page === 'detail') App.initDetail(store, notify);
    else if (page === 'journal') App.initJournalIndex();
    else if (page === 'post') App.initJournalPost(store);
    else App.initInfoPage();

    function syncFavoriteButtons(state) {
      document.querySelectorAll('[data-favorite]').forEach((button) => {
        const active = state.favorites.has(button.dataset.favorite);
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
        const label = button.querySelector('span');
        if (label) label.textContent = active ? 'Saved' : 'Save';
      });
    }

    function renderChrome(state) {
      const overlayOpen = Boolean(state.selectedItemId || state.trayOpen);
      ['site-header', 'main-content', 'site-footer'].forEach((id) => {
        const element = document.getElementById(id);
        if (element) element.inert = overlayOpen;
      });
      updateHeader(state);
      updateModal(state);
      updateDrawer(state);
      syncFavoriteButtons(state);
    }

    store.subscribe(renderChrome);
    renderChrome(store.getState());

    document.addEventListener('click', (event) => {
      const quick = event.target.closest('[data-quick-view]');
      if (quick) {
        store.openModal(quick.dataset.quickView, quick);
        return;
      }
      const favorite = event.target.closest('[data-favorite]');
      if (favorite) {
        const id = favorite.dataset.favorite;
        store.toggleFavorite(id);
        const item = store.getItem(id);
        const active = store.getState().favorites.has(id);
        notify(active ? `Saved ${item ? item.name : 'item'}` : `Removed ${item ? item.name : 'item'}`);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
