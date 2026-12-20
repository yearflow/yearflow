const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function startWithStorage(mode) {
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
    addEventListener(type, handler) { this.listeners[type] = handler; }
    click() { if (this.listeners.click) this.listeners.click({ target: this }); }
    replaceChildren(...children) { this.children = children; }
    querySelector() { return new Element(); }
    querySelectorAll() { return []; }
    showModal() { this.open = true; }
  }
  const get = selector => {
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
    getItem() { if (mode === 'denied') throw new Error('denied'); return mode === 'corrupt' ? '{broken' : null; },
    setItem() { if (mode === 'denied') throw new Error('denied'); }, removeItem() {}
  };
  const timers = [];
  const window = { document, localStorage, location: { protocol: 'http:', hostname: 'localhost' }, isSecureContext: false, addEventListener() {}, fetch: async () => ({ ok: false }) };
  let geoRequests = 0;
  const navigator = { geolocation: { getCurrentPosition(success, failure) { geoRequests++; failure({ code: 1 }); } } };
  const context = vm.createContext({ window, document, navigator, console, Intl, Date, Math, Map, WeakMap, Number, String, Array, Boolean, JSON,
    setTimeout(callback, delay) { timers.push({ callback, delay }); return timers.length; }, clearTimeout() {} });
  for (const file of ['lib/astronomy.browser.min.js', 'js-v14/astronomy.js', 'js-v14/location.js', 'js-v14/core.js', 'js-v14/storage.js', 'js-v14/settings.js', 'js-v14/themes.js', 'js-v14/immersive.js', 'js-v14/rendering.js', 'js-v14/app-controller.js', 'app-v14.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  }
  const modal = timers.find(timer => timer.delay === 500);
  if (modal) modal.callback();
  return { get, getGeoRequests: () => geoRequests };
}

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
