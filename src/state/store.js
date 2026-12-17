(function (App) {
  'use strict';

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* storage unavailable, state still works for this session */
    }
  }

  App.formatPrice = function (value) {
    if (!Number.isFinite(value)) return '';
    return '$' + (Number.isInteger(value) ? String(value) : value.toFixed(2));
  };

  App.createStore = function createStore() {
    const items = Array.isArray(App.ITEMS) ? App.ITEMS : [];
    const byId = new Map(items.map((entry) => [entry.id, entry]));
    const prefix = App.SITE.storage;
    const storedFavorites = readStorage(prefix + '-favorites', []);
    const storedTray = readStorage(prefix + '-tray', {});
    const state = {
      search: '',
      filter: 'All',
      favorites: new Set(Array.isArray(storedFavorites) ? storedFavorites : []),
      tray: storedTray && typeof storedTray === 'object' ? storedTray : {},
      trayOpen: false,
      selectedItemId: null,
      modalTrigger: null,
    };
    const listeners = new Set();

    function persist() {
      writeStorage(prefix + '-favorites', Array.from(state.favorites));
      writeStorage(prefix + '-tray', state.tray);
    }

    function notify() {
      listeners.forEach((listener) => listener(state));
    }

    function subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }

    function getItem(id) {
      return byId.get(id) || null;
    }

    function getFilters() {
      const values = [];
      items.forEach((entry) => {
        if (!values.includes(entry.category)) values.push(entry.category);
      });
      return ['All'].concat(values);
    }

    function getFilteredItems() {
      const query = state.search.trim().toLowerCase();
      return items.filter((entry) => {
        if (state.filter !== 'All' && entry.category !== state.filter) return false;
        if (!query) return true;
        return entry.searchText.includes(query);
      });
    }

    function getTraySummary() {
      const entries = Object.keys(state.tray)
        .map((id) => ({ item: getItem(id), qty: Number(state.tray[id]) || 0 }))
        .filter((entry) => entry.item && entry.qty > 0);
      const count = entries.reduce((sum, entry) => sum + entry.qty, 0);
      const total = entries.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);
      return { entries, count, total };
    }

    return {
      subscribe,
      getState: () => state,
      getItem,
      getFilters,
      getFilteredItems,
      getTraySummary,
      setSearch(value) {
        state.search = String(value || '');
        notify();
      },
      setFilter(value) {
        state.filter = value || 'All';
        notify();
      },
      resetFilters() {
        state.search = '';
        state.filter = 'All';
        notify();
      },
      toggleFavorite(id) {
        if (!byId.has(id)) return;
        if (state.favorites.has(id)) state.favorites.delete(id);
        else state.favorites.add(id);
        persist();
        notify();
      },
      addToTray(id, delta = 1) {
        if (!byId.has(id)) return;
        const next = Math.max(0, (Number(state.tray[id]) || 0) + delta);
        if (next === 0) delete state.tray[id];
        else state.tray[id] = next;
        persist();
        notify();
      },
      clearTray() {
        state.tray = {};
        persist();
        notify();
      },
      completeTray() {
        state.tray = {};
        state.trayOpen = false;
        persist();
        notify();
      },
      setTrayOpen(open) {
        state.trayOpen = Boolean(open);
        if (state.trayOpen) state.selectedItemId = null;
        notify();
      },
      openModal(id, trigger) {
        if (!byId.has(id)) return;
        state.modalTrigger = trigger || document.activeElement;
        state.selectedItemId = id;
        state.trayOpen = false;
        notify();
      },
      closeModal() {
        state.selectedItemId = null;
        notify();
      },
    };
  };
})(window.CrumbRyeApp = window.CrumbRyeApp || {});
