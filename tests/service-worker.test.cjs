const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');

const base = 'https://soshuko.github.io/RePubReader/';
const resource = base + 'assets/reader/reader.js';
const source = readFileSync(path.join(__dirname, '../sw.js'), 'utf8');

function worker(entries, currentFetch) {
  const handlers = {};
  const lookup = (request, { ignoreSearch } = {}) => {
    const key = ignoreSearch ? request.url.split('?')[0] : request.url;
    return [...entries].find(([url]) => (ignoreSearch ? url.split('?')[0] : url) === key)?.[1];
  };
  vm.runInNewContext(source, {
    URL,
    self: {
      location: new URL(base),
      addEventListener(name, fn) { handlers[name] = fn; },
    },
    caches: {
      match: async (...args) => lookup(...args),
      open: async () => ({ put: (request, response) => entries.set(request.url, response) }),
    },
    fetch: currentFetch,
  });
  return url => new Promise(resolve => {
    handlers.fetch({ request: { url, method: 'GET' }, respondWith: resolve });
  });
}

test('new episode HTML never gets a stale reader script from a different version', async () => {
  const entries = new Map([[resource+'?v=old', 'old reader']]);
  const fresh = { ok: true, clone() { return this; } };
  const request = worker(entries, async () => fresh);
  assert.equal(await request(resource+'?v=new'), fresh);
});

test('downloaded episode can still use its exact script version offline', async () => {
  const entries = new Map([[resource+'?v=old', 'old reader'], [resource+'?v=new', 'new reader']]);
  const request = worker(entries, async () => { throw new Error('offline'); });
  assert.equal(await request(resource+'?v=new'), 'new reader');
  assert.equal(await request(resource+'?v=old'), 'old reader');
});
