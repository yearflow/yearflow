const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('la page, les aperçus de partage et l’application installée affichent YearFlow', () => {
  const html = read('index.html');
  const url = 'https://yearflow.github.io/';
  assert.ok(html.includes('rel="canonical" href="' + url + '"'));
  assert.ok(html.includes('property="og:url" content="' + url + '"'));
  const brand = html.match(/<a class="brand"[^>]*>(.*?)<\/a>/s)[1];
  assert.equal(brand.replace(/<[^>]+>/g, ''), 'YearFlow');
  assert.match(html, /<title>YearFlow — /);
  assert.match(html, /property="og:site_name" content="YearFlow"/);
  assert.match(html, /property="og:title" content="YearFlow — /);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.name, 'YearFlow');
  assert.equal(manifest.short_name, 'YearFlow');
});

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
  assert.match(read('sw.js'), /yearflow-v18/);
  assert.match(read('sw.js'), /\.\/data\/cities-v16\.json/);
  const cityData = JSON.parse(read('data/cities-v16.json'));
  assert.ok(cityData.cities.length > 10_000);
  assert.match(read('data/README.md'), /GeoNames/);
  const timeZones = new Set(cityData.cities.map(city => city[5]));
  for (const timeZone of timeZones) assert.doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone }));
});

test('les ressources hors connexion sont servies depuis le cache sans réseau', async () => {
  const handlers = {};
  const entries = new Map();
  const deleted = [];
  const base = 'https://example.test/';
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
    keys: async () => ['yearflow-v12', 'yearflow-v13', 'yearflow-v14', 'yearflow-v15', 'yearflow-v16', 'yearflow-v17', 'yearflow-v18', 'other-app'],
    delete: async key => { deleted.push(key); return true; },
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

  const html = read('index.html');
  const assets = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
    .map(match => match[1]).filter(value => !/^(?:[a-z]+:|\/|#)/i.test(value));
  for (const asset of assets) assert.ok(entries.has(keyOf(asset)), `${asset} doit être précaché`);

  let activation;
  handlers.activate({ waitUntil: promise => { activation = promise } });
  await activation;
  assert.deepEqual(deleted.sort(), ['yearflow-v12', 'yearflow-v13', 'yearflow-v14', 'yearflow-v15', 'yearflow-v16', 'yearflow-v17']);

  let response;
  handlers.fetch({
    request: { method: 'GET', mode: 'navigate', url: new URL('?from=offline', base).href },
    respondWith: promise => { response = promise }
  });
  assert.equal((await response).file, './index.html');

  for (const file of ['./data/cities-v16.json', './data/aliases.json', './js-v17/app-controller.js', './styles-v17.css']) {
    handlers.fetch({
      request: { method: 'GET', mode: 'cors', url: new URL(file, base).href },
      respondWith: promise => { response = promise }
    });
    assert.equal((await response).file, file, `${file} doit être disponible hors connexion`);
  }
});
