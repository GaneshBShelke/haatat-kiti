/*
 * All the arithmetic for "हातात किती?". No page code here, so it can be tested on its own.
 * Every amount is rounded to a whole rupee first and then added up, so the slip on
 * screen can be checked line by line by hand.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Calc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- reading numbers ---------- */

  var WORDS = {
    'शून्य': 0, 'एक': 1, 'दोन': 2, 'तीन': 3, 'चार': 4, 'पाच': 5, 'सहा': 6, 'सात': 7, 'आठ': 8, 'नऊ': 9,
    'दहा': 10, 'अकरा': 11, 'बारा': 12, 'तेरा': 13, 'चौदा': 14, 'पंधरा': 15, 'सोळा': 16, 'सतरा': 17, 'अठरा': 18, 'एकोणीस': 19,
    'वीस': 20, 'एकवीस': 21, 'बावीस': 22, 'तेवीस': 23, 'चोवीस': 24, 'पंचवीस': 25, 'सव्वीस': 26, 'सत्तावीस': 27, 'अठ्ठावीस': 28, 'एकोणतीस': 29,
    'तीस': 30, 'एकतीस': 31, 'बत्तीस': 32, 'तेहतीस': 33, 'तेहेतीस': 33, 'चौतीस': 34, 'पस्तीस': 35, 'छत्तीस': 36, 'सदतीस': 37, 'अडतीस': 38, 'एकोणचाळीस': 39,
    'चाळीस': 40, 'एकेचाळीस': 41, 'बेचाळीस': 42, 'त्रेचाळीस': 43, 'चव्वेचाळीस': 44, 'पंचेचाळीस': 45, 'सेहेचाळीस': 46, 'शेहेचाळीस': 46, 'सत्तेचाळीस': 47, 'अठ्ठेचाळीस': 48, 'एकोणपन्नास': 49,
    'पन्नास': 50, 'एक्कावन्न': 51, 'बावन्न': 52, 'त्रेपन्न': 53, 'चोपन्न': 54, 'पंचावन्न': 55, 'छप्पन्न': 56, 'सत्तावन्न': 57, 'अठ्ठावन्न': 58, 'एकोणसाठ': 59,
    'साठ': 60, 'एकसष्ट': 61, 'बासष्ट': 62, 'त्रेसष्ट': 63, 'चौसष्ट': 64, 'पासष्ट': 65, 'सहासष्ट': 66, 'सदुसष्ट': 67, 'अडुसष्ट': 68, 'एकोणसत्तर': 69,
    'सत्तर': 70, 'एकाहत्तर': 71, 'बाहत्तर': 72, 'त्र्याहत्तर': 73, 'चौऱ्याहत्तर': 74, 'पंच्याहत्तर': 75, 'शहात्तर': 76, 'सत्याहत्तर': 77, 'अठ्ठ्याहत्तर': 78, 'एकोणऐंशी': 79,
    'ऐंशी': 80, 'एक्याऐंशी': 81, 'ब्याऐंशी': 82, 'त्र्याऐंशी': 83, 'चौऱ्याऐंशी': 84, 'पंच्याऐंशी': 85, 'शहाऐंशी': 86, 'सत्त्याऐंशी': 87, 'अठ्ठ्याऐंशी': 88, 'एकोणनव्वद': 89,
    'नव्वद': 90, 'एक्याण्णव': 91, 'ब्याण्णव': 92, 'त्र्याण्णव': 93, 'चौऱ्याण्णव': 94, 'पंच्याण्णव': 95, 'शहाण्णव': 96, 'सत्त्याण्णव': 97, 'अठ्ठ्याण्णव': 98, 'नव्व्याण्णव': 99
  };
  var PART = { 'सव्वा': 0.25, 'साडे': 0.5, 'पावणे': -0.25 };
  var WHOLE_PART = { 'दीड': 1.5, 'अडीच': 2.5 };
  var UNIT_WORDS = /(रुपये|रुपया|रुपयांना|रुपयाने|रु\.?|क्विंटल|किलो|गोण्या|गोणी)/g;

  function latinDigits(s) {
    return s.replace(/[०-९]/g, function (d) { return String(d.charCodeAt(0) - 0x0966); });
  }

  function words(s) {
    var tokens = [];
    s.split(/\s+/).filter(Boolean).forEach(function (t) {
      Object.keys(PART).forEach(function (p) {
        if (t.indexOf(p) === 0 && t.length > p.length) { tokens.push(p); t = t.slice(p.length); }
      });
      var tail = null;
      var m = t.match(/^(.*?)(शे|शें|हजार|लाख)$/);
      if (m && m[1]) { t = m[1]; tail = m[2]; }
      tokens.push(t);
      if (tail) tokens.push(tail);
    });
    if (!tokens.length) return null;

    var total = 0, group = null, part = null, lastScale = Infinity, hundredsUsed = false, unitSet = false;

    function put(v) {
      if (unitSet) return false;
      if (part !== null) { v += part; part = null; }
      group = (group || 0) + v;
      unitSet = true;
      return true;
    }

    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (t in PART) {
        if (part !== null || unitSet) return null;
        part = PART[t];
      } else if (t in WHOLE_PART) {
        if (part !== null || !put(WHOLE_PART[t])) return null;
      } else if (t === 'शंभर') {
        if (part !== null || unitSet || hundredsUsed) return null;
        group = (group || 0) + 100; hundredsUsed = true;
      } else if (t === 'शे' || t === 'शें') {
        if (hundredsUsed) return null;
        if (!unitSet) { if (part === null) return null; if (!put(1)) return null; }
        group = group * 100; hundredsUsed = true; unitSet = false;
      } else if (t === 'हजार' || t === 'लाख') {
        var scale = t === 'हजार' ? 1000 : 100000;
        if (scale >= lastScale) return null;
        if (group === null) { group = 1 + (part || 0); part = null; }
        if (part !== null) return null;
        total += group * scale;
        lastScale = scale; group = null; unitSet = false; hundredsUsed = false;
      } else if (/^\d+(\.\d+)?$/.test(t)) {
        if (!put(Number(t))) return null;
      } else if (Object.prototype.hasOwnProperty.call(WORDS, t)) {
        if (!put(WORDS[t])) return null;
      } else {
        return null; /* unknown word: say nothing rather than guess a number */
      }
    }
    if (part !== null) return null;
    return total + (group || 0);
  }

  /* Typed or spoken text -> number, or null when it cannot be read with confidence. */
  function parseNumber(text) {
    if (typeof text === 'number') return isFinite(text) && text >= 0 ? text : null;
    if (text === undefined || text === null) return null;
    var s = latinDigits(String(text).normalize('NFC')).replace(/₹/g, ' ').replace(UNIT_WORDS, ' ').trim();
    if (!s) return null;
    s = s.replace(/(\d),(?=\d)/g, '$1');
    if (/^(\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
    return words(s);
  }

  /* ---------- units ---------- */

  function quintals(unit, count, bagKg) {
    return unit === 'bag' ? count * bagKg / 100 : count;
  }

  /* Traders quote per quintal, per 10 kg or per kg. Everything is worked out per quintal. */
  function perQuintal(value, unit) {
    if (unit === 'kg') return value * 100;
    if (unit === 'ten') return value * 10;
    return value;
  }

  function rupees(n) {
    /* the tiny addition stops 1.005-style storage errors from rounding the wrong way */
    return Math.round(n + 1e-7);
  }

  function upTo(n) { return Math.ceil(n - 1e-7); }

  function money(n) {
    var v = Math.abs(Math.round(n));
    var s = String(v);
    var last = s.slice(-3), rest = s.slice(0, -3);
    if (rest) last = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last;
    return (Math.round(n) < 0 ? '−₹' : '₹') + last;
  }

  /* ---------- A. where should I sell ---------- */

  /*
   * load:  { unit: 'q' | 'bag', count, bagKg }
   * mandi: { usual, low|null, priceUnit, transport, hamali, hamaliMode, tolai, tolaiMode, other }
   * A "mode" is 'total' or 'per' (per bag when the load is in bags, otherwise per quintal).
   */
  function mandiResult(load, m) {
    var q = quintals(load.unit, load.count, load.bagKg);
    function charge(v, mode) { return rupees((v || 0) * (mode === 'per' ? load.count : 1)); }
    var costs = {
      transport: rupees(m.transport || 0),
      hamali: charge(m.hamali, m.hamaliMode),
      tolai: charge(m.tolai, m.tolaiMode),
      other: rupees(m.other || 0)
    };
    var totalCost = costs.transport + costs.hamali + costs.tolai + costs.other;
    var price = perQuintal(m.usual, m.priceUnit);
    var gross = rupees(q * price);
    var hasLow = m.low !== null && m.low !== undefined;
    var lowPrice = hasLow ? perQuintal(m.low, m.priceUnit) : null;
    var lowGross = hasLow ? rupees(q * lowPrice) : null;
    return {
      quintals: q,
      price: price,
      gross: gross,
      costs: costs,
      totalCost: totalCost,
      net: gross - totalCost,
      lowPrice: lowPrice,
      lowNet: hasLow ? lowGross - totalCost : null,
      minPrice: upTo(totalCost / q)
    };
  }

  /*
   * The part of the crop's growing cost that belongs to this load.
   * grow: { cost, crop } where crop is the whole saleable crop in the same unit as load.count.
   * No crop size means this load is the whole crop. No cost means unknown, not zero.
   */
  function growShare(load, grow) {
    if (!grow || grow.cost === null || grow.cost === undefined) return null;
    var crop = grow.crop || load.count;
    return rupees(grow.cost * Math.min(1, load.count / crop));
  }

  /* Two results closer than this share of the sale value are called "about the same". */
  var TIE = 0.02;

  function compare(load, mandis, grow) {
    var share = growShare(load, grow);
    var all = mandis.map(function (m, i) {
      var r = mandiResult(load, m);
      r.index = i;
      r.grow = share;
      r.profit = share === null ? null : r.net - share;
      r.lowProfit = share === null || r.lowNet === null ? null : r.lowNet - share;
      r.fullPrice = share === null ? null : upTo((r.totalCost + share) / r.quintals);
      return r;
    });
    var ranked = all.slice().sort(function (a, b) { return b.net - a.net || a.index - b.index; });
    var best = ranked[0], second = ranked[1] || null;
    ranked.forEach(function (r) {
      /* price at which this mandi would leave as much money as the best one */
      r.matchPrice = r === best ? null : upTo((best.net + r.totalCost) / r.quintals);
    });
    var everyLow = ranked.every(function (r) { return r.lowNet !== null; });
    var lowBest = everyLow ? ranked.slice().sort(function (a, b) { return b.lowNet - a.lowNet || (a === best ? -1 : b === best ? 1 : 0); })[0] : null;
    return {
      ranked: ranked,
      best: best,
      lead: second ? best.net - second.net : null,
      tie: !!second && (best.net - second.net) <= TIE * Math.max(best.gross, second.gross),
      allLose: best.net < 0,
      lowBest: lowBest && lowBest !== best && lowBest.lowNet > best.lowNet ? lowBest : null
    };
  }

  /* ---------- daily mandi rates ---------- */

  /* Whole days between two yyyy-mm-dd dates. */
  function dayGap(on, today) { return Math.round((Date.parse(today) - Date.parse(on)) / 864e5); }

  var OLD = 3; /* a rate older than this many days is listed last and marked */

  /*
   * rates: rows of data/onion.json. o: { quintals|null, perKm|null, sort: 'hand'|'price'|'near', today }
   * hand = sale value minus transport only. It is null until both quantity and rate per km are known.
   * Old rates always go last. Odd and white-onion rates go after the normal ones, so an unusual price is never the top answer.
   */
  function rankRates(rates, o) {
    var known = o.quintals > 0 && o.perKm !== null && o.perKm !== undefined;
    var list = rates.map(function (x) {
      var age = Math.max(0, dayGap(x.on, o.today));
      return { rate: x, age: age, old: age > OLD, fare: known ? rupees(x.km * o.perKm) : null,
        hand: known ? rupees(o.quintals * x.p) - rupees(x.km * o.perKm) : null };
    });
    function group(r) { return r.old ? 2 : o.sort !== 'near' && (r.rate.odd || r.rate.white) ? 1 : 0; }
    return list.sort(function (a, b) {
      return group(a) - group(b) ||
        (o.sort === 'hand' && known ? b.hand - a.hand : o.sort === 'near' ? a.rate.km - b.rate.km : b.rate.p - a.rate.p) ||
        a.rate.km - b.rate.km || b.rate.p - a.rate.p;
    });
  }

  /* ---------- B. check my receipt ---------- */

  /*
   * r: { lots: [{ weight, weightUnit: 'q'|'kg', rate, rateUnit }], printedGross|null,
   *      ded: { transport, hamali, tolai, commission, quality, sacks, other }, paid }
   */
  function checkReceipt(r) {
    var lots = r.lots.map(function (l) {
      var q = l.weightUnit === 'kg' ? l.weight / 100 : l.weight;
      return { quintals: q, price: perQuintal(l.rate, l.rateUnit), amount: rupees(q * perQuintal(l.rate, l.rateUnit)) };
    });
    var gross = lots.reduce(function (s, l) { return s + l.amount; }, 0);
    var ded = {}, dedTotal = 0;
    ['transport', 'hamali', 'tolai', 'commission', 'quality', 'sacks', 'other'].forEach(function (k) {
      ded[k] = rupees((r.ded && r.ded[k]) || 0);
      dedTotal += ded[k];
    });
    var hasPrinted = r.printedGross !== null && r.printedGross !== undefined;
    var base = hasPrinted ? rupees(r.printedGross) : gross;
    var paid = rupees(r.paid);
    var slack = Math.max(2, lots.length); /* ignore ordinary rounding of paise */
    var grossDiff = hasPrinted ? base - gross : 0;
    var netDiff = paid - (base - dedTotal);
    var totalDiff = paid - (gross - dedTotal);
    if (Math.abs(grossDiff) <= slack) grossDiff = 0;
    if (Math.abs(netDiff) <= slack) netDiff = 0;
    if (grossDiff === 0 && netDiff === 0) totalDiff = 0;
    return {
      lots: lots,
      gross: gross,
      printedGross: hasPrinted ? base : null,
      ded: ded,
      dedTotal: dedTotal,
      expected: gross - dedTotal,
      expectedFromPrinted: base - dedTotal,
      paid: paid,
      grossDiff: grossDiff,  /* receipt's sale value minus weight x rate */
      netDiff: netDiff,      /* paid minus (receipt's sale value - deductions) */
      totalDiff: totalDiff,  /* paid minus what the farmer should have got */
      askTotal: ded.commission + ded.quality + ded.other,
      arithmeticOk: grossDiff === 0 && netDiff === 0
    };
  }

  return {
    parseNumber: parseNumber, quintals: quintals, perQuintal: perQuintal, money: money,
    mandiResult: mandiResult, growShare: growShare, compare: compare, dayGap: dayGap, rankRates: rankRates, checkReceipt: checkReceipt, WORDS: WORDS
  };
});
