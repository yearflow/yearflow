(function (root) {
  'use strict';

  function createStorage(prefix = 'yp-') {
    function get(key, fallback) {
      try {
        return JSON.parse(root.localStorage.getItem(prefix + key)) ?? fallback;
      } catch {
        return fallback;
      }
    }

    function set(key, value) {
      try {
        root.localStorage.setItem(prefix + key, JSON.stringify(value));
      } catch {
        // The app remains usable when storage is disabled or full.
      }
    }

    function remove(key) {
      try {
        root.localStorage.removeItem(prefix + key);
      } catch {
        // Storage can be unavailable in private browsing contexts.
      }
    }

    function reset(keys) {
      keys.forEach(remove);
    }

    return { get, remove, reset, set };
  }

  const api = { createStorage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressStorage = api;
})(typeof window === 'undefined' ? globalThis : window);
