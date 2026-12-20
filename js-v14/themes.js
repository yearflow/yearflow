(function (root) {
  'use strict';

  function normalize(mode) {
    return ['auto', 'dark', 'light'].includes(mode) ? mode : 'auto';
  }

  function createThemeController({ document, storage, getSolarDay, initialMode, initialManualTheme, onChange }) {
    let mode = normalize(initialMode);
    let manualTheme = initialManualTheme === 'light' ? 'light' : 'dark';
    let lastSolarDay;

    function apply(day = getSolarDay()) {
      const solarDay = Boolean(day);
      const light = mode === 'light' || (mode === 'auto' && solarDay);
      if (mode === 'auto') lastSolarDay = solarDay;
      document.body.dataset.theme = mode;
      document.body.classList.toggle('light', light);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = light ? '#f4f3ef' : '#080808';
      return light;
    }

    function set(nextMode) {
      mode = normalize(nextMode);
      if (mode !== 'auto') {
        manualTheme = mode;
        storage.set('manualTheme', manualTheme);
      }
      storage.set('themeMode', mode);
      const isLight = apply();
      if (onChange) onChange(mode, isLight);
      return mode;
    }

    function toggleManual() {
      return set(document.body.classList.contains('light') ? 'dark' : 'light');
    }

    function updateForSolarDay(day) {
      if (mode !== 'auto') return false;
      if (lastSolarDay === Boolean(day) && document.body.dataset.theme === mode) {
        return document.body.classList.contains('light');
      }
      const light = apply(day);
      if (onChange) onChange(mode, light);
      return light;
    }

    function setAuto() {
      return set('auto');
    }

    return {
      apply,
      get mode() { return mode; },
      get manualTheme() { return manualTheme; },
      set,
      setAuto,
      toggleManual,
      updateForSolarDay
    };
  }

  function bindAutoGesture(element, onAuto, onSingle) {
    let clickTimer;
    let lastTouch = 0;
    let suppressClicksUntil = 0;

    element.addEventListener('click', () => {
      if (Date.now() < suppressClicksUntil) return;
      if (clickTimer) {
        clearTimeout(clickTimer);
        clickTimer = null;
        onAuto();
        return;
      }
      clickTimer = setTimeout(() => {
        clickTimer = null;
        if (onSingle) onSingle();
      }, 280);
    });

    element.addEventListener('touchend', event => {
      const now = Date.now();
      if (now - lastTouch <= 420) {
        event.preventDefault();
        clearTimeout(clickTimer);
        clickTimer = null;
        suppressClicksUntil = now + 500;
        lastTouch = 0;
        onAuto();
      } else {
        lastTouch = now;
      }
    }, { passive: false });

    return () => {
      clearTimeout(clickTimer);
    };
  }

  const api = { bindAutoGesture, createThemeController, normalize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressThemes = api;
})(typeof window === 'undefined' ? globalThis : window);
