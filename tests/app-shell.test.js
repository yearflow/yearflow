const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('les ressources de la page restent relatives et existent pour GitHub Pages', () => {
  const html = read('index.html');
  const references = [
    ...Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g), match => match[1]),
    ...Array.from(html.matchAll(/<link\b[^>]*\bhref="([^"]+)"/g), match => match[1])
  ].filter(value => !/^(?:[a-z]+:|\/|#)/i.test(value));

  assert.ok(references.length >= 6);
  for (const reference of references) {
    const relativePath = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
    assert.ok(fs.existsSync(path.join(root, relativePath)), `${reference} doit exister`);
  }

  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(root, icon.src)), icon.src);
  assert.match(read('sw.js'), /yearprogress-v13/);
  assert.match(read('sw.js'), /\.\/data\/cities\.json/);
  const cityData = JSON.parse(read('data/cities.json'));
  assert.ok(cityData.cities.length > 10_000);
  assert.match(read('data/README.md'), /GeoNames/);
  const timeZones = new Set(cityData.cities.map(city => city[5]));
  for (const timeZone of timeZones) assert.doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone }));
});

test('les ressources hors connexion sont servies depuis le cache sans réseau', async () => {
  const handlers = {};
  const entries = new Map();
  const base = 'https://example.test/yearprogress/';
  const keyOf = value => new URL(typeof value === 'string' ? value : value.url, base).href;
  const cache = {
    addAll: async files => {
      for (const file of files) entries.set(keyOf(file), { file });
    },
    put: async (request, response) => entries.set(keyOf(request), response),
    match: async request => entries.get(keyOf(request)) || null
  };
  const caches = {
    open: async () => cache,
    keys: async () => ['yearprogress-v12'],
    delete: async () => true,
    match: async (request, options) => {
      const url = new URL(keyOf(request));
      if (options?.ignoreSearch) url.search = '';
      return entries.get(url.href) || null;
    }
  };
  const self = {
    location: { origin: 'https://example.test' },
    clients: { claim: async () => {} },
    addEventListener: (type, handler) => { handlers[type] = handler },
    skipWaiting: async () => {}
  };
  const source = read('sw.js');
  const scope = { self, caches, URL, fetch: async () => { throw new Error('offline') } };
  require('node:vm').runInNewContext(source, scope);

  let install;
  handlers.install({ waitUntil: promise => { install = promise } });
  await install;

  let response;
  handlers.fetch({
    request: { method: 'GET', mode: 'navigate', url: 'https://example.test/yearprogress/?from=offline' },
    respondWith: promise => { response = promise }
  });
  assert.equal((await response).file, './index.html');
});
