(function (App) {
  'use strict';

  const CLOSE_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  App.createModal = function createModal(root, store, notify) {
    root.className = 'modal-backdrop';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    let activeId = null;
    let triggerEl = null;
    const trap = App.trapFocus(root);

    root.addEventListener('click', (event) => {
      if (event.target === root) store.closeModal();
    });

    window.addEventListener('keydown', (event) => {
      if (!store.getState().selectedItemId) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        store.closeModal();
        return;
      }
      trap(event);
    });

    function restoreFocus() {
      const target = triggerEl;
      triggerEl = null;
      requestAnimationFrame(() => {
        if (target && target.isConnected) {
          target.focus();
          return;
        }
        const fallback = document.querySelector('[data-quick-view]');
        if (fallback) fallback.focus();
      });
    }

    return function updateModal(state) {
      const item = state.selectedItemId ? store.getItem(state.selectedItemId) : null;
      if (!item) {
        if (activeId) {
          activeId = null;
          root.classList.remove('is-open');
          root.setAttribute('aria-hidden', 'true');
          root.innerHTML = '';
          document.body.classList.remove('is-locked');
          restoreFocus();
        }
        return;
      }

      const catalog = App.SITE.catalog;
      const qty = Number(state.tray[item.id]) || 0;
      if (activeId === item.id) {
        const addButton = root.querySelector('[data-modal-add]');
        if (addButton) {
          addButton.textContent = `${catalog.addLabel}${qty > 0 ? ` (${qty})` : ''}`;
        }
        return;
      }

      if (!activeId) triggerEl = state.modalTrigger;
      activeId = item.id;
      const href = `pages/${catalog.id}/${item.id}.html`;
      root.innerHTML = `
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-item-title">
          <button type="button" class="modal-close" data-close-modal aria-label="Close quick look">${CLOSE_ICON}</button>
          <div class="modal-grid">
            <div class="modal-media media-tile" style="--tint: ${item.tint}">
              <img src="${item.image}" alt="${item.name}" width="720" height="720" decoding="async" />
            </div>
            <div class="modal-info">
              <p class="modal-info__kicker">${item.category} &middot; ${item.badge}</p>
              <h2 id="modal-item-title">${item.name}</h2>
              <span class="modal-info__price">${App.formatPrice(item.price)} <span class="tray-item__meta">${item.unit}</span></span>
              <p class="modal-info__desc">${item.description}</p>
              <p class="modal-info__notes">${item.notes}</p>
              <p class="modal-preview__note">A quick look. Full details, facts, and notes live on the dedicated page.</p>
              <div class="modal-actions">
                <a class="btn btn--primary" href="${href}">View full details</a>
                <button type="button" class="btn btn--ghost" data-modal-add>${catalog.addLabel}${qty > 0 ? ` (${qty})` : ''}</button>
              </div>
            </div>
          </div>
        </div>
      `;

      root.classList.add('is-open');
      root.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');

      root.querySelector('[data-close-modal]').addEventListener('click', () => store.closeModal());
      root.querySelector('[data-modal-add]').addEventListener('click', () => {
        store.addToTray(item.id, 1);
        notify(catalog.addedMessage.replace('{name}', item.name));
      });
      root.querySelector('[data-close-modal]').focus();
    };
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
