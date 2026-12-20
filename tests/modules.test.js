const test = require('node:test');
const assert = require('node:assert/strict');
const locations = require('../js-v14/location.js');
const settings = require('../js-v14/settings.js');
const themes = require('../js-v14/themes.js');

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

test('les noms internationaux désignent les mêmes villes', () => {
  const rows = require('../data/cities-v14.json').cities;
  const cities = locations.fromRows(rows, require('../data/aliases.json'));
  const groups = [
    ['Londres', 'London'], ['Rome', 'Roma'], ['Munich', 'München'],
    ['Vienne', 'Vienna', 'Wien'], ['Lisbonne', 'Lisbon', 'Lisboa'],
    ['Bruxelles', 'Brussels', 'Brussel'], ['Genève', 'Geneva'],
    ['Montréal', 'Montreal'], ['New York', 'New York City'], ['Le Caire', 'Cairo'], ['Pékin', 'Beijing'],
    ['Moscou', 'Moscow'], ['Athènes', 'Athens'], ['Séville', 'Seville', 'Sevilla'],
    ['Florence', 'Firenze'], ['Copenhague', 'Copenhagen']
  ];
  for (const names of groups) {
    const ids = names.map(name => locations.search(cities, name, 'fr', 1)[0]?.geonameId);
    assert.ok(ids[0], names[0]);
    assert.ok(ids.every(id => id === ids[0]), `${names.join(' / ')} : ${ids.join(', ')}`);
  }
});

test('une position absente ou corrompue revient à Paris', () => {
  const paris = locations.fallbackCities[0];
  for (const value of [null, {}, { ...paris, lat: 91 }, { ...paris, lon: -181 }, { ...paris, tz: 'not/a-zone' }, { ...paris, name: '' }]) {
    const storage = { get: (key, fallback) => key === 'location' ? value : fallback };
    assert.equal(settings.readSettings(storage, paris).location, paris);
  }
});

test('un stockage refusé ou corrompu ne bloque pas les préférences', () => {
  const { createStorage } = require('../js-v14/storage.js');
  const storage = createStorage();
  const original = global.localStorage;
  try {
    global.localStorage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
    assert.equal(settings.readSettings(storage, locations.fallbackCities[0]).location.name, 'Paris, France');
    assert.doesNotThrow(() => { storage.set('theme', 'auto'); storage.remove('theme'); });
    global.localStorage = { getItem() { return '{corrupt'; } };
    assert.equal(storage.get('location', 'fallback'), 'fallback');
  } finally { global.localStorage = original; }
});
