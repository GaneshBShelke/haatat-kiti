// Run with: node --test tests/rates.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { buildRates, letters, roadKm, sane, median, fetchRetry } from '../scripts/rates-lib.mjs';
const C = createRequire(import.meta.url)('../js/calc.js');
const places = JSON.parse(await readFile(new URL('../scripts/markets.json', import.meta.url), 'utf8'));

const row = (district, market, p, o = {}) => [district, market, o.crop ?? 'Onion', o.variety ?? 'Red', 'Local', o.on ?? '2026-12-24', o.lo ?? 500, o.hi ?? Math.max(p, 3000), p, null, null];
const ten = Array.from({ length: 10 }, () => row('Pune', 'APMC Pune', 1500));
const build = (...rows) => buildRates({ v: 1, rows: [...ten, ...rows] }, places);
const extra = (...rows) => build(...rows).rates.filter((r) => r.n !== 'पुणे (गुलटेकडी)');

test('market names match with or without APMC and brackets', () => {
  assert.equal(letters('APMC Solapur'), 'solapur'); assert.equal(letters('Lasalgaon(Vinchur)'), 'lasalgaonvinchur'); assert.equal(letters('Solapur APMC'), 'solapur');
});
test('distances are close to real road distances', () => {
  const to = (k) => roadKm(places.start, { lat: places.markets[k][1], lon: places.markets[k][2] });
  // usual road distances from Pune: Solapur 250, Nashik 210, Ahilyanagar 120, Kolhapur 235
  for (const [k, km] of [['solapur', 250], ['nashik', 210], ['ahilyanagar', 120], ['kolhapur', 235]]) assert.ok(Math.abs(to(k) - km) <= km * 0.15, `${k} ${to(k)}`);
});
test('far districts are left out', () => assert.deepEqual(extra(row('Nagpur', 'APMC Nagpur', 1500), row('Dhule', 'APMC Shirpur', 1500)), []));
test('only onion, not spring onion', () => assert.deepEqual(extra(row('Solapur', 'APMC Solapur', 1500, { crop: 'Onion Green' })), []));
test('a new market in a known district is kept and reported', () => {
  const r = build(row('Satara', 'APMC Newplace', 1500));
  assert.equal(r.unknown.length, 1); assert.ok(r.rates.some((x) => x.n === 'Newplace' && x.d === 'सातारा'));
});
test('impossible rows are dropped', () => {
  assert.equal(sane(500, 3000, 1500), true);
  for (const bad of [[0, 3000, 1500], [2000, 3000, 1500], [500, 1000, 1500], [5, 30, 15], [500, 90000, 50000], [500, 3000, null]]) assert.equal(sane(...bad), false);
  assert.equal(build(row('Solapur', 'APMC Solapur', 1500, { lo: 1600 })).dropped.length, 1);
});
test('a price far from the rest is marked: 4,900 against 1,500', () => assert.equal(extra(row('Thane', 'APMC Kalyan', 4900, { hi: 5000 }))[0].odd, 1));
test('a strong but believable price is not: 2,500 against 1,500', () => assert.equal(extra(row('Satara', 'APMC Satara', 2500))[0].odd, undefined));
test('white onion is marked and does not count as odd', () => { const r = extra(row('Solapur', 'APMC Solapur', 4000, { variety: 'White', hi: 5000 }))[0]; assert.equal(r.white, 1); assert.equal(r.odd, undefined); });
test('too few rates, or a new layout, stops the update', () => {
  assert.throws(() => buildRates({ v: 1, rows: [row('Pune', 'APMC Pune', 1500)] }, places)); assert.throws(() => buildRates({ v: 2, rows: ten }, places));
});
test('median', () => { assert.equal(median([3, 1, 2]), 2); assert.equal(median([4, 1, 2, 3]), 2.5); });

test('a short outage is retried, a long one is reported', async () => {
  let n = 0;
  const flaky = async () => (++n < 3 ? { ok: false, status: 503 } : { ok: true, json: async () => 'rates' });
  assert.equal(await fetchRetry('x', { wait: 1, get: flaky }), 'rates'); assert.equal(n, 3);
  await assert.rejects(fetchRetry('x', { tries: 2, wait: 1, get: async () => ({ ok: false, status: 503 }) }), /503/);
});

/* --- ranking on the page --- */
const R = (n, km, p, o = {}) => ({ n, v: '', km, p, on: '2026-12-24', lo: 100, hi: 9000, ...o });
const order = (rates, o) => C.rankRates(rates, { today: '2026-12-25', quintals: null, perKm: null, sort: 'price', ...o }).map((r) => r.rate.n);
test('near mandi beats a dearer far one: 20 x 1,900 - 10 x 40 = 37,600 against 20 x 2,200 - 280 x 40 = 32,800', () => {
  const list = [R('far', 280, 2200), R('near', 10, 1900)];
  assert.deepEqual(order(list, { sort: 'price' }), ['far', 'near']);
  const r = C.rankRates(list, { quintals: 20, perKm: 40, sort: 'hand', today: '2026-12-25' });
  assert.deepEqual(r.map((x) => x.hand), [37600, 32800]); assert.equal(r[0].rate.n, 'near');
});
test('no estimate until both quantity and rate per km are given', () => {
  for (const o of [{ quintals: 20 }, { perKm: 40 }, {}]) assert.equal(C.rankRates([R('a', 10, 1000)], { quintals: null, perKm: null, sort: 'hand', today: '2026-12-25', ...o })[0].hand, null);
});
test('own vehicle at 0 a km still gives an estimate', () => assert.equal(C.rankRates([R('a', 10, 1000)], { quintals: 2, perKm: 0, sort: 'hand', today: '2026-12-25' })[0].hand, 2000));
test('odd and white prices are never on top', () => assert.deepEqual(order([R('odd', 10, 4900, { odd: 1 }), R('white', 10, 4000, { white: 1 }), R('normal', 10, 1500)]), ['normal', 'odd', 'white']));
test('rates more than 3 days old go last', () => assert.deepEqual(order([R('old', 10, 3000, { on: '2026-12-21' }), R('ok', 10, 1500, { on: '2026-12-22' })]), ['ok', 'old']));
test('day count across a month and year end', () => { assert.equal(C.dayGap('2026-12-31', '2027-01-01'), 1); assert.equal(C.dayGap('2026-12-25', '2026-12-25'), 0); });

test('the saved rate file is complete and usable', async () => {
  const d = JSON.parse(await readFile(new URL('../data/onion.json', import.meta.url), 'utf8'));
  assert.equal(d.v, 1); assert.ok(d.rates.length >= 10);
  for (const r of d.rates) { assert.ok(r.n && r.km >= 10 && r.km <= 350 && sane(r.lo, r.hi, r.p) && /^\d{4}-\d\d-\d\d$/.test(r.on), JSON.stringify(r)); }
});
