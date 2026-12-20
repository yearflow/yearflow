(function (root) {
  'use strict';

  const RESET_KEYS = [
    'language', 'themeMode', 'manualTheme', 'precision', 'remaining', 'immersive', 'wake'
  ];

  function readSettings(storage, fallbackCity) {
    const themeMode = storage.get('themeMode', storage.get('theme', 'auto'));
    const rawPrecision = Number(storage.get('precision', 3));
    const location = storage.get('location', fallbackCity);

    return {
      language: storage.get('language', 'fr') === 'en' ? 'en' : 'fr',
      location: validCity(location) ? location : fallbackCity,
      period: ['day', 'week', 'month', 'year'].includes(storage.get('period', 'day'))
        ? storage.get('period', 'day') : 'day',
      immersive: Boolean(storage.get('immersive', false)),
      wake: Boolean(storage.get('wake', false)),
      remaining: Boolean(storage.get('remaining', false)),
      themeMode: ['auto', 'dark', 'light'].includes(themeMode) ? themeMode : 'auto',
      manualTheme: storage.get('manualTheme', themeMode === 'light' ? 'light' : 'dark') === 'light'
        ? 'light' : 'dark',
      precision: Number.isFinite(rawPrecision) ? Math.max(0, Math.min(3, rawPrecision)) : 3
    };
  }

  function validCity(city) {
    if (!city || typeof city.name !== 'string' || !city.name.trim() ||
        !Number.isFinite(city.lat) || city.lat < -90 || city.lat > 90 ||
        !Number.isFinite(city.lon) || city.lon < -180 || city.lon > 180 ||
        typeof city.tz !== 'string' || !city.tz) return false;
    try { new Intl.DateTimeFormat('en', { timeZone: city.tz }); return true; }
    catch { return false; }
  }

  function resetSettings(storage) {
    storage.reset(RESET_KEYS);
  }

  const api = { readSettings, resetSettings, validCity };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressSettings = api;
})(typeof window === 'undefined' ? globalThis : window);
