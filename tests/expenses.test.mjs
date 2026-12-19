import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('the public dashboard allows unauthenticated editing', async () => {
  const [html, api] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../api/expenses.js', import.meta.url), 'utf8'),
  ]);
  assert.match(html, /Household Settlement/);
  assert.match(html, /owes Kushal|owes Keshav/);
  assert.doesNotMatch(html, /Editing password|Authorization:'Bearer '|prompt\('Editing password'\)/);
  assert.doesNotMatch(api, /timingSafeEqual|HOUSEHOLD_PASSWORD|authorization/);
  assert.match(api, /@vercel\/blob/);
});

test('month archive and restore do not need a PIN and preserve private backups', async () => {
  const [html, api] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../api/settle-month.js', import.meta.url), 'utf8'),
  ]);
  assert.doesNotMatch(html, /settlement PIN|\bpin\s*[:,}]/i);
  assert.doesNotMatch(api, /SETTLEMENT_PIN|\bpin\b/i);
  assert.match(html, /JSON\.stringify\(\{month\}\)/);
  assert.match(html, /JSON\.stringify\(\{month:month\.trim\(\),action:'restore'\}\)/);

  // Inject in-memory Blob mocks: no credentials, network calls, or live data.
  const writes = [];
  const source = api.replace("import { get, list, put } from '@vercel/blob';", '')
    .replace('export default async function handler', 'return async function handler');
  const handler = new Function('get', 'list', 'put', source)(
    async () => { throw Error('Unexpected Blob read'); },
    async () => ({blobs: [], hasMore: false}),
    async (path, value, options) => { writes.push({path, value, options}); },
  );
  async function request(body) {
    const res = {
      statusCode: 200,
      setHeader() {},
      status(code) { this.statusCode = code; return this; },
      json(value) { this.body = value; return this; },
      end() { return this; },
    };
    await handler({method:'POST', body}, res);
    return res;
  }
  const settled = await request({month:'2083/08'});
  assert.equal(settled.statusCode, 200);
  assert.equal(settled.body.ok, true);
  assert.equal(writes.length, 2);
  assert.match(writes[0].path, /^archives\/csv\/2083\/08-/);
  assert.equal(writes[1].path, 'archives/meta/2083/08.json');
  assert.equal(writes[0].options.access, 'private');
  assert.equal(writes[1].options.access, 'private');

  const restored = await request({month:'2083/08', action:'restore'});
  assert.equal(restored.statusCode, 200);
  assert.equal(restored.body.restored, true);
  assert.equal(writes.length, 3);
  assert.equal(writes[2].path, 'archives/meta/2083/08.json');
  assert.equal(JSON.parse(writes[2].value).restored, true);
  assert.equal(writes[2].options.access, 'private');

  const invalid = await request({month:'all'});
  assert.equal(invalid.statusCode, 400);
  assert.equal(writes.length, 3);
});


test('dashboard syncs on demand without background Blob polling', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /\bsetInterval\s*\(/);
  assert.match(html, /renderChips\(\);updateReviewed\(\);load\(\);/);
  assert.match(html, /\$\('refresh'\)\.onclick=\(\)=>\{if\(!\$\('refresh'\)\.disabled\)load\(\)\}/);

  // Run the actual loader with fake elements and deferred responses, not Blob.
  const loader = html.slice(html.indexOf('async function load(){'), html.indexOf('function render(){'));
  const elements = new Map();
  const getElement = id => {
    if (!elements.has(id)) elements.set(id, {value:'', disabled:false, hidden:false, innerHTML:'', textContent:''});
    return elements.get(id);
  };
  getElement('month').value = 'all';
  const pending = [];
  let renders = 0;
  const api = () => new Promise((resolve, reject) => pending.push({resolve,reject}));
  const load = new Function('$','api','setStatus','esc','render',
    'let data=[], loaded=false, loadVersion=0; '+loader+'; return load;'
  )(getElement, api, () => {}, String, () => { renders++; });
  const first = load();
  assert.equal(pending.length, 1);
  assert.equal(getElement('refresh').disabled, true);
  pending[0].resolve([]);
  await first;
  assert.equal(getElement('refresh').disabled, false);
  assert.equal(renders, 1);

  // A post-change load must supersede any earlier response.
  const old = load(), latest = load();
  pending[1].resolve([]);
  await old;
  assert.equal(getElement('refresh').disabled, true);
  pending[2].resolve([]);
  await latest;
  assert.equal(getElement('refresh').disabled, false);
  assert.equal(renders, 2);

  const failed = load();
  pending[3].reject(Error('Offline'));
  await failed;
  assert.equal(getElement('refresh').disabled, false);
  assert.equal(getElement('loadError').hidden, false);
});
