const test = require('node:test');
const assert = require('node:assert/strict');
const locations = require('../js-v17/location.js');
const settings = require('../js-v17/settings.js');
const themes = require('../js-v17/themes.js');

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
  const rows = require('../data/cities-v16.json').cities;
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
  const { createStorage } = require('../js-v17/storage.js');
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


test('les résultats géographiques précèdent les surnoms secondaires', () => {
  const cities = locations.fromRows(require('../data/cities-v16.json').cities, require('../data/aliases.json'));
  const results = locations.search(cities, 'New York', 'fr');
  assert.equal(locations.cityName(results[0], 'fr'), 'New York, États-Unis');
  assert.ok(results.findIndex(city => city.name === 'Jakarta') === -1);
});


test('les abréviations courantes conduisent aux villes attendues', () => {
 const cities = locations.fromRows(require('../data/cities-v16.json').cities, require('../data/aliases.json'));
 for (const [query,id] of [['NYC',5128581],['LA',5368361],['Roma',3169070]]) {
  assert.equal(locations.search(cities,query,'fr')[0].geonameId,id,query);
 }
});

test('les recherches internationales donnent la ville attendue dans les deux langues', () => {
  const cities = locations.fromRows(require('../data/cities-v16.json').cities, require('../data/aliases.json'));
  const expected = [
    ['NYC', 5128581], ['New York', 5128581], ['New York City', 5128581], ['LA', 5368361],
    ['London', 2643743], ['Londres', 2643743], ['Roma', 3169070], ['Rome', 3169070],
    ['München', 2867714], ['Beijing', 1816670], ['Tokyo', 1850147], ['Paris', 2988507],
    ['Montreal', 6077243], ['Sao Paulo', 3448439], ['Bruxelles', 2800866], ['Brussels', 2800866]
  ];
  for (const language of ['fr', 'en']) {
    for (const [query, id] of expected) {
      assert.equal(locations.search(cities, query, language)[0]?.geonameId, id, `${query} (${language})`);
    }
  }
});

test('un double appui tactile active le mode automatique une seule fois', () => {
  const handlers = {};
  const element = { addEventListener(type, fn) { handlers[type] = fn; } };
  let calls = 0;
  let prevented = false;
  const dispose = themes.bindAutoGesture(element, () => { calls++; });
  handlers.touchend({ preventDefault() { prevented = true; } });
  handlers.touchend({ preventDefault() { prevented = true; } });
  handlers.click();
  assert.equal(calls, 1);
  assert.equal(prevented, true);
  dispose();
});

test('la base conserve les villes et les noms alternatifs sans identifiants dupliqués', () => {
  const rows = require('../data/cities-v16.json').cities;
  const aliases = require('../data/aliases.json');
  assert.equal(rows.length, 34298);
  assert.equal(new Set(rows.map(row => row[7])).size, rows.length);
  assert.equal(Object.values(aliases).flatMap(Object.values).flat().length, 37273);
});
