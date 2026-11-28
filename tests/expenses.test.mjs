import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('the public dashboard retains settlement messaging and authenticated editing', async () => {
  const [html, api] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../api/expenses.js', import.meta.url), 'utf8'),
  ]);

  assert.match(html, /Household Settlement/);
  assert.match(html, /owes Kushal|owes Keshav/);
  assert.match(html, /Authorization:'Bearer '\+password/);
  assert.match(api, /timingSafeEqual/);
  assert.match(api, /HOUSEHOLD_PASSWORD/);
  assert.match(api, /@vercel\/blob/);
  assert.match(api, /const seed=\[\]/);
});
