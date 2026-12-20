const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function startWithStorage(mode, values = new Map()) {
  const nodes = new Map();
  class Element {
    constructor() {
      this.style = {}; this.dataset = {}; this.attributes = {}; this.textContent = '';
      this.value = ''; this.offsetWidth = 100; this.offsetLeft = 4;
      this.lastChild = { textContent: '' }; this.childNodes = [{}, { textContent: '' }, {}];
      this.listeners = {};
      this.classList = { toggle() {}, add() {}, remove() {}, contains() { return false; } };
      this.parentElement = { setAttribute() {} };
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    addEventListener(type, handler) { this.listeners[type] = handler; }
    click() { if (this.listeners.click) this.listeners.click({ target: this }); }
    replaceChildren(...children) { this.children = children; }
    querySelector() { return new Element(); }
    querySelectorAll() { return []; }
    showModal() { this.open = true; }
    close() { this.open = false; if (this.listeners.close) this.listeners.close(); }
    scrollIntoView() {}
    focus() { this.focused = true; }
  }
  const get = selector => {
    if (selector.startsWith('#city-result-')) return (nodes.get('#city-results')?.children || []).find(element => '#' + element.id === selector);
    if (!nodes.has(selector)) nodes.set(selector, new Element());
    return nodes.get(selector);
  };
  const tabs = ['day', 'week', 'month', 'year'].map(name => {
    const el = get(`[data-tab="${name}"]`); el.dataset.tab = name; return el;
  });
  const rows = Array.from({ length: 6 }, () => new Element());
  const options = Array.from({ length: 3 }, () => new Element());
  const document = {
    body: new Element(), documentElement: new Element(), title: '', hidden: false,
    querySelector: get,
    querySelectorAll(selector) {
      if (selector === '[data-tab]') return tabs;
      if (selector === '#settings-dialog .setting-row') return rows;
      if (selector === '#theme-setting option') return options;
      return [];
    },
    createElement() { return new Element(); }, createTextNode(value) { return { textContent: value }; },
    addEventListener() {}
  };
  const localStorage = {
    getItem(key) { if (mode === 'denied') throw new Error('denied'); return mode === 'corrupt' ? '{broken' : values.get(key) ?? null; },
    setItem(key, value) { if (mode === 'denied') throw new Error('denied'); values.set(key, value); }, removeItem(key) { values.delete(key); }
  };
  const timers = [];
  let finishDatabase;
  const database = new Promise(resolve => { finishDatabase = resolve; });
  const window = { document, localStorage, location: { protocol: 'http:', hostname: 'localhost' }, isSecureContext: false, addEventListener() {}, fetch: async url => mode === 'delayed' && url.includes('cities-') ? database : mode === 'delayed' && url.includes('aliases') ? ({ ok: true, json: async () => ({ '2643743': { fr: ['Londres'], en: ['London'], other: [] } }) }) : ({ ok: false }) };
  let geoRequests = 0;
  const geoCallbacks = [];
  const navigator = { geolocation: { getCurrentPosition(success, failure) { geoRequests++; geoCallbacks.push({ success, failure }); if (mode !== 'controlled') failure({ code: 1 }); } } };
  const context = vm.createContext({ window, document, navigator, console, Intl, Date, Math, Map, WeakMap, Number, String, Array, Boolean, JSON,
    setTimeout(callback, delay) { timers.push({ callback, delay }); return timers.length; }, clearTimeout() {} });
  for (const file of ['lib/astronomy.browser.min.js', 'js-v17/astronomy.js', 'js-v17/location.js', 'js-v17/core.js', 'js-v17/storage.js', 'js-v17/settings.js', 'js-v17/themes.js', 'js-v17/immersive.js', 'js-v17/rendering.js', 'js-v17/app-controller.js', 'app-v17.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  }
  const modal = timers.find(timer => timer.delay === 500);
  if (modal) modal.callback();
  return { document, get, geoCallbacks, finishDatabase, getGeoRequests: () => geoRequests };
}

test('le titre et le lien d’accueil conservent YearFlow au changement de langue', () => {
  const { document, get } = startWithStorage('empty');
  assert.equal(document.title, 'YearFlow — Le temps qui passe, en temps réel');
  assert.equal(get('.brand').attributes['aria-label'], 'YearFlow, accueil');
  const language = get('#language-setting');
  language.value = 'en';
  language.listeners.change({ target: language });
  assert.equal(document.title, 'YearFlow — Time passing, in real time');
  assert.equal(get('.brand').attributes['aria-label'], 'YearFlow, home');
  assert.equal(get('meta[property="og:title"]').content, document.title);
});

test('la géolocalisation est demandée uniquement au clic et son refus laisse Paris actif', () => {
  const { get, getGeoRequests } = startWithStorage('empty');
  assert.equal(getGeoRequests(), 0);
  get('#geo-button').click();
  assert.equal(getGeoRequests(), 1);
  assert.match(get('#location-message').textContent, /Position indisponible/);
  assert.equal(get('#location-name').textContent, 'Paris, France');
});

for (const mode of ['empty', 'corrupt', 'denied']) {
  test(`démarrage complet avec stockage ${mode}`, () => {
    const { get } = startWithStorage(mode);
    assert.match(get('#clock').textContent, /\d/);
    assert.match(get('#period-label').textContent, /\d/);
    assert.equal(get('#location-name').textContent, 'Paris, France');
    assert.ok(get('#details').innerHTML);
    assert.equal(get('#location-dialog').open, true);
  });
}


test('une réponse tardive ne remplace pas une ville sélectionnée', () => {
  const { get, geoCallbacks } = startWithStorage('controlled');
  get('#geo-button').click();
  get('#city-results').children[1].click();
  geoCallbacks[0].success({ coords: { latitude: 0, longitude: 0 } });
  assert.equal(get('#location-name').textContent, 'Lyon, France');
});

test('fermer la fenêtre ignore la réponse tardive et conserve la ville', () => {
  const { get, geoCallbacks } = startWithStorage('controlled');
  get('#geo-button').click();
  get('#location-dialog').close();
  geoCallbacks[0].success({ coords: { latitude: 0, longitude: 0 } });
  assert.equal(get('#location-name').textContent, 'Paris, France');
});

test('seule la demande de géolocalisation la plus récente compte', () => {
  const { get, geoCallbacks } = startWithStorage('controlled');
  get('#geo-button').click(); get('#geo-button').click();
  geoCallbacks[0].failure({ code: 1 });
  assert.match(get('#location-message').textContent, /Recherche/);
  geoCallbacks[1].failure({ code: 1 });
  assert.match(get('#location-message').textContent, /ville actuelle est conservée/);
});

test('Entrée sélectionne un résultat et la réouverture efface la recherche', () => {
  const { get } = startWithStorage('controlled');
  const input = get('#city-search'); input.value = 'Lyon';
  input.listeners.input({ target: input });
  input.listeners.keydown({ key: 'Enter', preventDefault() {} });
  assert.equal(get('#location-name').textContent, 'Lyon, France');
  get('#location-button').click();
  assert.equal(input.value, '');
});

test('aucun résultat ne change la ville avec Entrée', () => {
  const { get } = startWithStorage('controlled');
  const input = get('#city-search'); input.value = 'ville introuvable xyz';
  input.listeners.input({ target: input });
  input.listeners.keydown({ key: 'Enter', preventDefault() {} });
  assert.equal(get('#location-name').textContent, 'Paris, France');
  assert.equal(get('#location-dialog').open, true);
});

test('un refus après une sélection conserve le nom de ville actif', () => {
  const { get, geoCallbacks } = startWithStorage('controlled');
  get('#city-results').children[1].click();
  get('#location-button').click();
  get('#geo-button').click();
  geoCallbacks[0].failure({ code: 1 });
  assert.equal(get('#location-name').textContent, 'Lyon, France');
  assert.match(get('#location-message').textContent, /ville actuelle est conservée/);
});


test('la saisie courante est conservée au chargement différé des villes', async () => {
  const { get, finishDatabase } = startWithStorage('delayed');
  const input = get('#city-search'); input.value = 'Zanzibar';
  input.listeners.input({ target: input });
  finishDatabase({ ok: true, json: async () => ({ cities: [['Zanzibar', 'Zanzibar', 'TZ', -6.16, 39.19, 'Africa/Dar_es_Salaam', 200000, 149]] }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(input.value, 'Zanzibar');
  assert.match(get('#city-results').children[0].textContent, /Zanzibar/);
});


test('les flèches permettent de sélectionner un autre résultat', () => {
  const { get } = startWithStorage('controlled');
  const input = get('#city-search');
  input.listeners.keydown({ key: 'ArrowDown', preventDefault() {} });
  input.listeners.keydown({ key: 'ArrowDown', preventDefault() {} });
  input.listeners.keydown({ key: 'Enter', preventDefault() {} });
  assert.equal(get('#location-name').textContent, 'Lyon, France');
});


test('la sélection reste sur Lyon pendant le chargement différé', async () => {
  const { get, finishDatabase } = startWithStorage('delayed');
  const input = get('#city-search'); input.value = 'Lyon'; input.listeners.input({ target: input });
  input.listeners.keydown({ key: 'ArrowDown', preventDefault() {} });
  finishDatabase({ ok: true, json: async () => ({ cities: [['Lyon','Lyon','FR',45.764,4.8357,'Europe/Paris',500000,2996944]] }) });
  await new Promise(resolve => setImmediate(resolve));
  input.listeners.keydown({ key: 'Enter', preventDefault() {} });
  assert.match(get('#location-name').textContent, /Lyon/);
});

test('une sélection disparue ne valide pas une autre ville', async () => {
  const { get, finishDatabase } = startWithStorage('delayed');
  const input = get('#city-search'); input.value = 'Lyon'; input.listeners.input({ target: input });
  input.listeners.keydown({ key: 'ArrowDown', preventDefault() {} });
  finishDatabase({ ok: true, json: async () => ({ cities: [['Lyonville','Lyonville','FR',46,5,'Europe/Paris',500000,3]] }) });
  await new Promise(resolve => setImmediate(resolve));
  input.listeners.keydown({ key: 'Enter', preventDefault() {} });
  assert.equal(get('#location-name').textContent, 'Paris, France');
});

test('Échap ferme le dialogue et invalide la géolocalisation', () => {
  const { get, geoCallbacks } = startWithStorage('controlled');
  get('#geo-button').click(); const input = get('#city-search'); input.value='Paris';
  input.listeners.keydown({ key:'Escape', preventDefault() {} });
  geoCallbacks[0].success({ coords:{latitude:0,longitude:0} });
  assert.equal(get('#location-dialog').open, false);
  assert.equal(get('#location-name').textContent, 'Paris, France');
  assert.equal(get('#location-button').focused, true);
});


test('la sélection suit la ville lorsque les résultats changent de classement', async () => {
  const { get, finishDatabase } = startWithStorage('delayed');
  const input = get('#city-search'); input.value = 'ly'; input.listeners.input({ target: input });
  input.listeners.keydown({ key: 'ArrowDown', preventDefault() {} });
  finishDatabase({ ok: true, json: async () => ({ cities: [
    ['Lyonville','Lyonville','FR',46,5,'Europe/Paris',5000000,3],
    ['Lyon','Lyon','FR',45.764,4.8357,'Europe/Paris',500000,2996944]
  ] }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(input.attributes['aria-activedescendant'], 'city-result-1');
  input.listeners.keydown({ key: 'Enter', preventDefault() {} });
  assert.equal(get('#location-name').textContent, 'Lyon, France');
});


test('la sélection de Londres correspond à London après chargement', async () => {
  const { get, finishDatabase } = startWithStorage('delayed');
  const input = get('#city-search'); input.value = 'Londres'; input.listeners.input({ target: input });
  input.listeners.keydown({ key: 'ArrowDown', preventDefault() {} });
  finishDatabase({ ok: true, json: async () => ({ cities: [['London','London','GB',51.5072,-0.1276,'Europe/London',9000000,2643743]] }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(input.attributes['aria-activedescendant'], 'city-result-0');
  input.listeners.keydown({ key: 'Enter', preventDefault() {} });
  assert.equal(get('#location-name').textContent, 'Londres, Royaume-Uni');
});

test('Échap ne perturbe pas une composition de caractères', () => {
  const { get } = startWithStorage('controlled');
  let prevented = false;
  get('#city-search').listeners.keydown({ key: 'Escape', isComposing: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, false);
  assert.equal(get('#location-dialog').open, true);
});


test('la ville sélectionnée reste enregistrée après un redémarrage', () => {
  const values = new Map();
  const first = startWithStorage('controlled', values);
  first.get('#city-results').children[1].click();
  const second = startWithStorage('controlled', values);
  assert.equal(second.get('#location-name').textContent, 'Lyon, France');
});

test('la réouverture pendant le chargement conserve la saisie courante', async () => {
  const { get, finishDatabase } = startWithStorage('delayed');
  get('#location-dialog').close();
  get('#location-button').click();
  const input = get('#city-search'); input.value = 'Zanzibar'; input.listeners.input({ target: input });
  finishDatabase({ ok: true, json: async () => ({ cities: [['Zanzibar','Zanzibar','TZ',-6.16,39.19,'Africa/Dar_es_Salaam',200000,149]] }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(input.value, 'Zanzibar');
  assert.match(get('#city-results').children[0].textContent, /Zanzibar/);
});

for (const query of ['', 'Paris', 'ville inexistante']) {
  test(`Échap ferme le sélecteur pour la recherche ${JSON.stringify(query)}`, () => {
    const { get } = startWithStorage('controlled');
    const input = get('#city-search'); input.value = query; input.listeners.input({ target: input });
    input.listeners.keydown({ key: 'Escape', preventDefault() {} });
    assert.equal(get('#location-dialog').open, false);
    assert.equal(get('#location-name').textContent, 'Paris, France');
    assert.equal(get('#location-button').focused, true);
  });
}

test('les préférences existantes sont conservées au passage à YearFlow', () => {
  const initial = new Map(Object.entries({
    'yp-language': JSON.stringify('en'),
    'yp-themeMode': JSON.stringify('light'),
    'yp-precision': JSON.stringify(1),
    'yp-location': JSON.stringify({ name: 'Lyon, France', lat: 45.764, lon: 4.8357, tz: 'Europe/Paris' })
  }));
  const { get } = startWithStorage('controlled', initial);
  assert.equal(get('#location-name').textContent, 'Lyon, France');
  assert.equal(get('#language-setting').value, 'en');
  assert.equal(get('#theme-setting').value, 'light');
  assert.equal(get('#precision-setting').value, '1');
});

test('un balayage tactile change de période et revient en arrière', () => {
  const { get } = startWithStorage('controlled');
  const main = get('#main');
  main.listeners.touchstart({ changedTouches: [{ clientX: 200 }] });
  main.listeners.touchend({ changedTouches: [{ clientX: 100 }] });
  assert.equal(get('[data-tab="week"]').attributes['aria-selected'], 'true');
  main.listeners.touchstart({ changedTouches: [{ clientX: 100 }] });
  main.listeners.touchend({ changedTouches: [{ clientX: 200 }] });
  assert.equal(get('[data-tab="day"]').attributes['aria-selected'], 'true');
});

test('un court déplacement tactile ne change pas de période', () => {
  const { get } = startWithStorage('controlled');
  const main = get('#main');
  main.listeners.touchstart({ changedTouches: [{ clientX: 200 }] });
  main.listeners.touchend({ changedTouches: [{ clientX: 160 }] });
  assert.equal(get('[data-tab="day"]').attributes['aria-selected'], 'true');
});
