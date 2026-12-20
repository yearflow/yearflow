const test = require('node:test');
const assert = require('node:assert/strict');
const locations = require('../js/location.js');
const settings = require('../js/settings.js');
const themes = require('../js/themes.js');

test('la recherche de villes ignore les accents et suit la langue', () => {
  const cities = locations.fromRows([
    ['Montréal', 'Montreal', 'CA', 45.5019, -73.5674, 'America/Toronto', 1780000, 6077243],
    ['Tokyo', 'Tokyo', 'JP', 35.6762, 139.6503, 'Asia/Tokyo', 13960000, 1850147]
  ]);

  assert.equal(locations.search(cities, 'montreal', 'fr')[0].name, 'Montréal');
  assert.equal(locations.cityName(cities[0], 'en'), 'Montreal, Canada');
  assert.equal(locations.cityName(cities[1], 'fr'), 'Tokyo, Japon');
});

test('les préférences invalides retombent sur des valeurs sûres', () => {
  const values = { language: 'de', themeMode: 'system', precision: 99, period: 'decade' };
  const storage = { get: (key, fallback) => values[key] ?? fallback };
  const defaults = settings.readSettings(storage, { name: 'Paris, France', lat: 48, lon: 2, tz: 'Europe/Paris' });

  assert.equal(defaults.language, 'fr');
  assert.equal(defaults.themeMode, 'auto');
  assert.equal(defaults.precision, 3);
  assert.equal(defaults.period, 'day');
  assert.equal(defaults.location.name, 'Paris, France');
});

test('le cycle de thème ne propose pas de mode système', () => {
  assert.equal(themes.normalize('auto'), 'auto');
  assert.equal(themes.normalize('system'), 'auto');
  assert.equal(themes.normalize('light'), 'light');
});
