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
