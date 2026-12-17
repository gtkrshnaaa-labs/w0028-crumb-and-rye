(function (App) {
  'use strict';

  App.initInfoPage = function initInfoPage() {
    document.querySelectorAll('[data-checklist]').forEach((root) => {
      const key = `${App.SITE.storage}-${root.dataset.checklist}`;
      const boxes = Array.from(root.querySelectorAll('input[data-check-id]'));
      let saved = [];
      try {
        const parsed = JSON.parse(window.localStorage.getItem(key) || '[]');
        if (Array.isArray(parsed)) saved = parsed;
      } catch (error) {
        saved = [];
      }

      function update() {
        const status = root.querySelector('[data-check-status]');
        if (status) {
          status.textContent = `${saved.length} / ${boxes.length} ${root.dataset.statusLabel}`;
        }
      }

      function persist() {
        saved = boxes.filter((box) => box.checked).map((box) => box.dataset.checkId);
        try {
          window.localStorage.setItem(key, JSON.stringify(saved));
        } catch (error) {
          /* keep in-memory state when storage is unavailable */
        }
        update();
      }

      boxes.forEach((box) => {
        box.checked = saved.includes(box.dataset.checkId);
        box.addEventListener('change', persist);
      });

      root.querySelector('[data-check-reset]')?.addEventListener('click', () => {
        boxes.forEach((box) => {
          box.checked = false;
        });
        saved = [];
        try {
          window.localStorage.setItem(key, '[]');
        } catch (error) {
          /* ignore storage failure */
        }
        update();
      });

      update();
    });
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
