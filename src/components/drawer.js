(function (App) {
  'use strict';

  const CLOSE_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  const BAG_ICON =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>';

  App.createDrawer = function createDrawer(root, store, notify) {
    root.className = 'drawer-backdrop';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    let wasOpen = false;
    let lastFocused = null;
    const trap = App.trapFocus(root);

    root.addEventListener('click', (event) => {
      if (event.target === root) store.setTrayOpen(false);
    });

    window.addEventListener('keydown', (event) => {
      if (!store.getState().trayOpen) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        store.setTrayOpen(false);
        return;
      }
      trap(event);
    });

    function browseCatalog() {
      store.setTrayOpen(false);
      const input = document.getElementById('catalog-search');
      if (input) {
        input.focus();
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.location.href = App.SITE.catalog.href;
      }
    }

    return function updateDrawer(state) {
      if (!state.trayOpen) {
        if (wasOpen) {
          wasOpen = false;
          root.classList.remove('is-open');
          root.setAttribute('aria-hidden', 'true');
          document.body.classList.remove('is-locked');
          if (lastFocused && lastFocused.isConnected) lastFocused.focus();
          lastFocused = null;
        }
        return;
      }

      const justOpened = !wasOpen;
      if (justOpened) {
        lastFocused = document.activeElement;
        wasOpen = true;
      }

      const catalog = App.SITE.catalog;
      const { entries, count, total } = store.getTraySummary();
      const totalBlock = catalog.showTrayTotal
        ? `<div class="tray-total"><span>Estimated total</span><strong>${App.formatPrice(total)}</strong></div>`
        : '';

      root.innerHTML = `
        <div class="tray-drawer" role="dialog" aria-modal="true" aria-labelledby="tray-title">
          <div class="tray-drawer__header">
            <div>
              <p class="tray-drawer__eyebrow">Your picks</p>
              <h2 class="tray-drawer__title" id="tray-title">${catalog.trayTitle}</h2>
              <p class="tray-drawer__sub">${count} ${count === 1 ? 'item' : 'items'}</p>
            </div>
            <button type="button" class="modal-close" data-close-tray aria-label="Close ${catalog.trayTitle}">${CLOSE_ICON}</button>
          </div>
          <div class="tray-drawer__body">
            ${
              entries.length === 0
                ? `<div class="tray-empty">
                    <span class="tray-empty__icon" aria-hidden="true">${BAG_ICON}</span>
                    <h3 class="tray-empty__title">${catalog.trayEmptyTitle}</h3>
                    <p class="tray-empty__desc">${catalog.trayEmptyCopy}</p>
                    <button type="button" class="btn btn--soft btn--sm" data-browse-catalog>${catalog.trayBrowseLabel}</button>
                  </div>`
                : entries
                    .map(
                      ({ item, qty }) => `
                  <div class="tray-item">
                    <img src="${item.image}" alt="${item.name}" class="tray-item__img" width="720" height="720" loading="lazy" decoding="async" style="--tint: ${item.tint}" />
                    <div>
                      <p class="tray-item__name">${item.name}</p>
                      <p class="tray-item__meta">${App.formatPrice(item.price)} ${item.unit}</p>
                    </div>
                    <div class="tray-qty">
                      <button type="button" class="tray-qty__btn" data-tray-dec="${item.id}"><span aria-hidden="true">-</span><span class="sr-only">Decrease ${item.name} quantity</span></button>
                      <span class="tray-qty__val"><span class="sr-only">Quantity </span>${qty}</span>
                      <button type="button" class="tray-qty__btn" data-tray-inc="${item.id}"><span aria-hidden="true">+</span><span class="sr-only">Increase ${item.name} quantity</span></button>
                    </div>
                  </div>`
                    )
                    .join('')
            }
          </div>
          <div class="tray-drawer__footer">
            ${totalBlock}
            <p class="tray-drawer__note">${catalog.trayNote}</p>
            <div class="tray-drawer__actions">
              <button type="button" class="btn btn--soft" data-clear-tray ${entries.length === 0 ? 'disabled' : ''}>Clear</button>
              <button type="button" class="btn btn--primary" data-complete-tray ${entries.length === 0 ? 'disabled' : ''}>${catalog.trayCta}</button>
            </div>
          </div>
        </div>
      `;

      root.classList.add('is-open');
      root.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');

      root.querySelector('[data-close-tray]').addEventListener('click', () => store.setTrayOpen(false));
      root.querySelector('[data-browse-catalog]')?.addEventListener('click', browseCatalog);
      root.querySelector('[data-clear-tray]')?.addEventListener('click', () => {
        store.clearTray();
        notify(catalog.trayClearedMessage);
        root.querySelector('[data-browse-catalog]')?.focus();
      });
      root.querySelector('[data-complete-tray]')?.addEventListener('click', () => {
        store.completeTray();
        notify(catalog.trayDoneMessage);
      });

      root.querySelectorAll('[data-tray-dec]').forEach((button) => {
        button.addEventListener('click', () => {
          const id = button.dataset.trayDec;
          store.addToTray(id, -1);
          const next =
            root.querySelector(`[data-tray-dec="${id}"]`) ||
            root.querySelector('[data-close-tray]');
          next?.focus();
        });
      });
      root.querySelectorAll('[data-tray-inc]').forEach((button) => {
        button.addEventListener('click', () => {
          const id = button.dataset.trayInc;
          store.addToTray(id, 1);
          root.querySelector(`[data-tray-inc="${id}"]`)?.focus();
        });
      });

      if (justOpened) root.querySelector('[data-close-tray]')?.focus();
    };
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
