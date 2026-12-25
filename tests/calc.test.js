// Run with: node --test tests/calc.test.js
// Expected values below are worked out by hand, not copied from the program.
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');

const q20 = { unit: 'q', count: 20, bagKg: null };
const mandi = (o) => Object.assign({ usual: 0, low: null, priceUnit: 'q', transport: 0, hamali: 0, hamaliMode: 'total', tolai: 0, tolaiMode: 'total', other: 0 }, o);
const A = mandi({ usual: 1200, transport: 3000, hamali: 600, tolai: 200, other: 200 });
const B = mandi({ usual: 1350, transport: 7000, hamali: 700, tolai: 250, other: 250 });

/* --- money in hand --- */
test('README example, near mandi: 24,000 - 4,000 = 20,000', () => {
  const r = C.mandiResult(q20, A);
  assert.equal(r.gross, 24000); assert.equal(r.totalCost, 4000); assert.equal(r.net, 20000);
});
test('README example, far mandi: 27,000 - 8,200 = 18,800', () => assert.equal(C.mandiResult(q20, B).net, 18800));
test('near mandi wins by 1,200 even though its price is lower', () => {
  const c = C.compare(q20, [B, A]);
  assert.equal(c.best.index, 1); assert.equal(c.lead, 1200); assert.equal(c.tie, false);
});
test('far mandi must pay 1,410 to match (210 more than 1,200)', () => assert.equal(C.compare(q20, [A, B]).ranked[1].matchPrice, 1410));
test('at the match price the two are exactly equal', () => {
  const c = C.compare(q20, [A, Object.assign({}, B, { usual: 1410 })]);
  assert.equal(c.lead, 0); assert.equal(c.tie, true);
});
test('minimum price covers the trip: 4,000 / 20 = 200', () => assert.equal(C.mandiResult(q20, A).minPrice, 200));
test('minimum price rounds up, never down: 4,001 / 20 = 200.05 -> 201', () => assert.equal(C.mandiResult(q20, mandi({ usual: 1, transport: 4001 })).minPrice, 201));
test('40 bags of 50 kg is 20 quintals and gives the same sale value', () => {
  const r = C.mandiResult({ unit: 'bag', count: 40, bagKg: 50 }, A);
  assert.equal(r.quintals, 20); assert.equal(r.gross, 24000);
});
test('per-bag hamali uses the number of bags: 40 x 12 = 480', () =>
  assert.equal(C.mandiResult({ unit: 'bag', count: 40, bagKg: 50 }, mandi({ usual: 1000, hamali: 12, hamaliMode: 'per' })).costs.hamali, 480));
test('per-quintal tolai uses quintals: 20 x 3.5 = 70', () =>
  assert.equal(C.mandiResult(q20, mandi({ usual: 1000, tolai: 3.5, tolaiMode: 'per' })).costs.tolai, 70));
test('price per 10 kg: 120 -> 1,200 a quintal', () => assert.equal(C.mandiResult(q20, mandi({ usual: 120, priceUnit: 'ten' })).gross, 24000));
test('price per kg: 12.5 -> 1,250 a quintal', () => assert.equal(C.mandiResult(q20, mandi({ usual: 12.5, priceUnit: 'kg' })).gross, 25000));
test('low price uses the same unit and costs: 20 x 900 - 4,000 = 14,000', () =>
  assert.equal(C.mandiResult(q20, Object.assign({}, A, { low: 900 })).lowNet, 14000));
test('no low price given stays unknown, not zero', () => assert.equal(C.mandiResult(q20, A).lowNet, null));
test('a losing trip is negative: 12 q x 100 - 1,500 = -300', () => {
  const c = C.compare({ unit: 'q', count: 12 }, [mandi({ usual: 100, transport: 1500 })]);
  assert.equal(c.best.net, -300); assert.equal(c.allLose, true);
});
test('breaking even is not called a loss', () => assert.equal(C.compare({ unit: 'q', count: 10 }, [mandi({ usual: 100, transport: 1000 })]).allLose, false));
test('gap of 480 on 24,000 (exactly 2%) counts as about the same', () =>
  assert.equal(C.compare(q20, [mandi({ usual: 1200 }), mandi({ usual: 1200, transport: 480 })]).tie, true));
test('gap of 481 on 24,000 does not', () =>
  assert.equal(C.compare(q20, [mandi({ usual: 1200 }), mandi({ usual: 1200, transport: 481 })]).tie, false));
test('says so when another mandi is better at the low price', () => {
  const risky = mandi({ usual: 1600, low: 300 }), steady = mandi({ usual: 1400, low: 1200 });
  const c = C.compare(q20, [risky, steady]);
  assert.equal(c.best.index, 0); assert.equal(c.lowBest.index, 1);
});
test('no low-price claim unless every mandi has a low price', () =>
  assert.equal(C.compare(q20, [mandi({ usual: 1600, low: 300 }), mandi({ usual: 1400 })]).lowBest, null));
test('three mandis are ranked by money in hand: 21,000 then 20,000 then 18,800', () =>
  assert.deepEqual(C.compare(q20, [B, mandi({ usual: 1050 }), A]).ranked.map((r) => r.index), [1, 2, 0]));
test('one mandi alone has no lead and no tie', () => {
  const c = C.compare(q20, [A]);
  assert.equal(c.lead, null); assert.equal(c.tie, false);
});
test('lines on the slip always add up to the total', () => {
  for (let i = 1; i < 400; i++) {
    const r = C.mandiResult({ unit: 'bag', count: i, bagKg: 47.5 }, mandi({ usual: 13.37, priceUnit: 'kg', transport: 100.5 * i, hamali: 7.25, hamaliMode: 'per', tolai: 1.33, tolaiMode: 'per', other: 0.4 }));
    assert.equal(r.net, r.gross - r.costs.transport - r.costs.hamali - r.costs.tolai - r.costs.other);
    assert.ok(Number.isInteger(r.net));
  }
});
test('at the minimum price a trip never loses money; one rupee lower it does', () => {
  for (let c = 1; c < 3000; c += 7) {
    const load = { unit: 'q', count: 13 };
    const min = C.mandiResult(load, mandi({ usual: 1, transport: c })).minPrice;
    assert.ok(C.mandiResult(load, mandi({ usual: min, transport: c })).net >= 0);
    assert.ok(C.mandiResult(load, mandi({ usual: min - 1, transport: c })).net < 0);
  }
});

/* --- growing cost --- */
test('selling 20 of 80 quintals carries a quarter of 60,000 = 15,000', () => assert.equal(C.growShare(q20, { cost: 60000, crop: 80 }), 15000));
test('no crop size means this load is the whole crop', () => assert.equal(C.growShare(q20, { cost: 60000, crop: null }), 60000));
test('skipping the growing cost leaves profit unknown, not zero', () => {
  const r = C.compare(q20, [A], { cost: null, crop: null }).best;
  assert.equal(r.grow, null); assert.equal(r.profit, null); assert.equal(r.fullPrice, null); assert.equal(r.net, 20000);
});
test('a growing cost of 0 is an answer, so profit equals money in hand', () => assert.equal(C.compare(q20, [A], { cost: 0, crop: null }).best.profit, 20000));
test('profit: 20,000 in hand - 15,000 = 5,000', () => assert.equal(C.compare(q20, [A], { cost: 60000, crop: 80 }).best.profit, 5000));
test('loss at the low price: 14,000 - 15,000 = -1,000', () =>
  assert.equal(C.compare(q20, [Object.assign({}, A, { low: 900 })], { cost: 60000, crop: 80 }).best.lowProfit, -1000));
test('price that recovers everything: (4,000 + 15,000) / 20 = 950', () => assert.equal(C.compare(q20, [A], { cost: 60000, crop: 80 }).best.fullPrice, 950));
test('bags: 40 of 160 bags is also a quarter', () => assert.equal(C.growShare({ unit: 'bag', count: 40, bagKg: 50 }, { cost: 60000, crop: 160 }), 15000));
test('growing cost never changes which mandi is best or by how much', () => {
  const without = C.compare(q20, [B, A]);
  for (const cost of [0, 1, 15000, 90000, 500000]) {
    const c = C.compare(q20, [B, A], { cost, crop: null });
    assert.deepEqual(c.ranked.map((r) => r.index), without.ranked.map((r) => r.index));
    assert.equal(c.lead, without.lead); assert.equal(c.ranked[1].matchPrice, without.ranked[1].matchPrice);
  }
});
test('at the full-recovery price there is no loss; one rupee lower there is', () => {
  for (let cost = 100; cost < 90000; cost += 977) {
    const at = (usual) => C.compare({ unit: 'q', count: 13 }, [mandi({ usual, transport: 1500 })], { cost, crop: 40 }).best;
    const full = at(1).fullPrice;
    assert.ok(at(full).profit >= 0); assert.ok(at(full - 1).profit < 0);
  }
});

/* --- receipt --- */
const lot = (weight, rate, weightUnit = 'q', rateUnit = 'q') => ({ weight, rate, weightUnit, rateUnit });
test('correct receipt: 10 q x 1,500 - 1,300 = 13,700', () => {
  const r = C.checkReceipt({ lots: [lot(10, 1500)], printedGross: 15000, ded: { transport: 1000, hamali: 200, tolai: 100 }, paid: 13700 });
  assert.equal(r.arithmeticOk, true); assert.equal(r.askTotal, 0);
});
test('underpaid by 200', () => {
  const r = C.checkReceipt({ lots: [lot(10, 1500)], printedGross: null, ded: { transport: 1000 }, paid: 13800 });
  assert.equal(r.netDiff, -200); assert.equal(r.totalDiff, -200);
});
test('wrong sale value on the receipt is one error, not two', () => {
  const r = C.checkReceipt({ lots: [lot(10, 1500)], printedGross: 14000, ded: { transport: 1000 }, paid: 13000 });
  assert.equal(r.grossDiff, -1000); assert.equal(r.netDiff, 0); assert.equal(r.totalDiff, -1000);
});
test('both errors together: 14,000 printed and 500 more missing = 1,500 short', () => {
  const r = C.checkReceipt({ lots: [lot(10, 1500)], printedGross: 14000, ded: { transport: 1000 }, paid: 12500 });
  assert.equal(r.netDiff, -500); assert.equal(r.totalDiff, -1500);
});
test('paid more than the sum is reported as more', () =>
  assert.equal(C.checkReceipt({ lots: [lot(10, 1500)], printedGross: null, ded: { transport: 1000 }, paid: 14500 }).netDiff, 500));
test('several grades: 512 kg at 1 + 300 kg at 8 = 512 + 2,400', () =>
  assert.equal(C.checkReceipt({ lots: [lot(512, 1, 'kg', 'kg'), lot(300, 8, 'kg', 'kg')], printedGross: null, ded: {}, paid: 2912 }).arithmeticOk, true));
test('kg weight with quintal rate: 1,262 kg x 100 = 1,262', () =>
  assert.equal(C.checkReceipt({ lots: [lot(1262, 100, 'kg')], printedGross: null, ded: {}, paid: 1262 }).gross, 1262));
test('rounding of 2 rupees is ignored, 3 is not', () => {
  const at = (paid) => C.checkReceipt({ lots: [lot(10, 1500)], printedGross: null, ded: {}, paid }).arithmeticOk;
  assert.equal(at(14998), true); assert.equal(at(14997), false);
});
test('only commission, quality cuts and unexplained charges are "ask" items', () => {
  const r = C.checkReceipt({ lots: [lot(10, 1500)], printedGross: null, ded: { transport: 1000, hamali: 200, tolai: 100, commission: 600, quality: 300, sacks: 50, other: 75 }, paid: 12675 });
  assert.equal(r.askTotal, 975); assert.equal(r.arithmeticOk, true);
});
test('receipt where the farmer ends up owing money', () =>
  assert.equal(C.checkReceipt({ lots: [lot(1000, 100, 'kg')], printedGross: null, ded: { transport: 1001 }, paid: 0 }).expected, -1));

/* --- reading numbers --- */
const reads = [
  ['1200', 1200], ['1,200', 1200], ['1,20,000', 120000], ['₹ 1200', 1200], ['१२००', 1200], ['१,२५०.५', 1250.5], ['1200 रुपये', 1200], ['.5', 0.5],
  ['बाराशे', 1200], ['एक हजार दोनशे', 1200], ['दीड हजार', 1500], ['दीडशे', 150], ['अडीच हजार', 2500], ['साडेतीन हजार', 3500], ['साडे तीन हजार', 3500],
  ['साडेबाराशे', 1250], ['सव्वाशे', 125], ['सव्वा हजार', 1250], ['सव्वा दोन हजार', 2250], ['पावणे दोन हजार', 1750], ['पावणेदोनशे', 175],
  ['शंभर', 100], ['हजार', 1000], ['तीन हजार पाचशे पन्नास', 3550], ['एक लाख वीस हजार', 120000], ['सव्वीस', 26], ['शेहेचाळीस', 46], ['पंच्याहत्तर रुपये', 75], ['12 हजार', 12000], ['वीस क्विंटल', 20]
];
for (const [said, n] of reads) test(`reads "${said}" as ${n}`, () => assert.equal(C.parseNumber(said), n));
for (const bad of ['', '   ', 'abc', '-5', '1.2.3', 'दोन तीन', 'बारा कांदे', 'साडे', 'हजार लाख', null, undefined, NaN, Infinity])
  test(`does not guess a number from ${JSON.stringify(bad) ?? String(bad)}`, () => assert.equal(C.parseNumber(bad), null));
test('every whole number from 1 to 99 has a Marathi word', () => {
  const have = new Set(Object.values(C.WORDS));
  for (let i = 0; i <= 99; i++) assert.ok(have.has(i), String(i));
});

/* --- showing money --- */
for (const [n, s] of [[0, '₹0'], [999, '₹999'], [1000, '₹1,000'], [20000, '₹20,000'], [123456, '₹1,23,456'], [12345678, '₹1,23,45,678'], [-300, '−₹300']])
  test(`shows ${n} as ${s}`, () => assert.equal(C.money(n), s));
