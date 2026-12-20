(function (root) {
  'use strict';

  function createImmersiveController({ document, button, checkbox, storage, translate, delay = 2500 }) {
    let active = false;
    let idleTimer;

    function activity() {
      document.body.classList.remove('idle');
      clearTimeout(idleTimer);
      if (!active || document.querySelector('dialog[open]')) return;
      idleTimer = setTimeout(() => document.body.classList.add('idle'), delay);
    }

    function set(value) {
      active = Boolean(value);
      storage.set('immersive', active);
      document.body.classList.toggle('immersive', active);
      document.body.classList.remove('idle');
      checkbox.checked = active;
      button.setAttribute('aria-pressed', String(active));
      const label = active
        ? translate('Quitter le mode immersif', 'Exit immersive mode')
        : translate('Activer le mode immersif', 'Enable immersive mode');
      button.setAttribute('aria-label', label);
      button.title = label;
      activity();
      return active;
    }

    function toggle() {
      return set(!active);
    }

    document.querySelectorAll('dialog').forEach(dialog => {
      dialog.addEventListener('close', activity);
      dialog.addEventListener('cancel', activity);
    });

    return {
      activity,
      get active() { return active; },
      set,
      toggle
    };
  }

  const api = { createImmersiveController };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressImmersive = api;
})(typeof window === 'undefined' ? globalThis : window);
