(function () {
  'use strict';
  var C = window.Calc, app = document.getElementById('app');
  var MAX_MANDIS = 3, MAX_LOTS = 5, KEY = 'haatat-kiti-3', FIRST_ROWS = 8;
  var LAW = 'https://www.indiacode.nic.in/bitstream/123456789/15835/1/apmc_2026_updated.pdf';
  var ORDER = ['पहिला', 'दुसरा', 'तिसरा'];

  /* ---------- what the farmer has typed (kept only in this browser tab) ---------- */
  function newMandi() { return { name: '', usual: '', low: '', priceUnit: 'q', transport: '', hamali: '', hamaliMode: 'total', tolai: '', tolaiMode: 'total', other: '' }; }
  function newLot() { return { weight: '', weightUnit: 'kg', rate: '', rateUnit: 'q' }; }
  function newSale() { return { unit: 'q', count: '', bagKg: '50', growCost: '', growCrop: '', live: false, mandis: [newMandi()] }; }
  function newSlip() { return { lots: [newLot()], gross: '', transport: '', hamali: '', tolai: '', commission: '', quality: '', sacks: '', other: '', paid: '' }; }
  var S = { a: newSale(), r: newSlip(), l: { perKm: '', sort: 'price', pick: [], all: false } };
  try {
    var kept = JSON.parse(sessionStorage.getItem(KEY));
    if (kept && kept.a && kept.a.mandis.length && kept.r && kept.r.lots.length && kept.l) S = kept;
  } catch (e) { /* storage may be blocked: the page still works */ }
  function keep() { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* same */ } }

  function at(path) { return path.split('.').reduce(function (o, k) { return o[k]; }, S); }
  function put(path, v) {
    var ks = path.split('.'), last = ks.pop();
    ks.reduce(function (o, k) { return o[k]; }, S)[last] = v;
    keep();
  }
  function num(path) { return C.parseNumber(at(path)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function rs(n) { return '<span class="money">' + C.money(n) + '</span>'; }
  function plainNumber(n) { return String(Math.round(n * 100) / 100); }
  function mandiName(i) { return S.a.mandis[i].name.trim() || ORDER[i] + ' बाजार'; }

  /* ---------- daily rates ---------- */
  var RATES = null, ratesFailed = false;
  var MONTHS = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
  function today() { return new Date(Date.now() + 198e5).toISOString().slice(0, 10); } /* the date in India */
  function dayMonth(on) { return Number(on.slice(8)) + ' ' + MONTHS[Number(on.slice(5, 7)) - 1]; }
  function whenText(on) { var g = C.dayGap(on, today()); return g <= 0 ? 'आजचा भाव' : g === 1 ? 'कालचा भाव' : dayMonth(on) + 'चा भाव'; }
  function rateId(x) { return x.n + '|' + x.v; }
  function loadRates() {
    ratesFailed = false;
    fetch('data/onion.json', { cache: 'no-cache' }).then(function (res) { if (!res.ok) throw 0; return res.json(); }).then(function (d) {
      if (d.v !== 1 || !d.rates.length) throw 0;
      RATES = d;
      S.l.pick = S.l.pick.filter(function (id) { return d.rates.some(function (x) { return rateId(x) === id; }); });
    }).catch(function () { ratesFailed = !RATES; }).then(function () { if (here() === 'rates') draw(); });
  }

  /* ---------- pieces of a screen ---------- */
  var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  var Speech = window.SpeechRecognition || window.webkitSpeechRecognition;

  var BACK = '<button type="button" class="back" data-act="back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>मागे</button>';

  function field(path, label, o) {
    o = o || {};
    var id = 'f-' + path.replace(/\./g, '-');
    return '<div class="field" data-field="' + path + '">' +
      '<label for="' + id + '">' + label + '</label>' +
      (o.hint ? '<p class="hint" id="' + id + '-h">' + o.hint + '</p>' : '') +
      '<div class="box">' + (o.rupee ? '<span class="unit" aria-hidden="true">₹</span>' : '') +
      '<input id="' + id + '" data-path="' + path + '" autocomplete="off" enterkeyhint="next" ' +
      (o.text ? 'class="text" type="text" maxlength="30"' : 'type="text" inputmode="decimal" maxlength="14"') +
      ' value="' + esc(at(path)) + '"' + (o.placeholder ? ' placeholder="' + o.placeholder + '"' : '') +
      ' aria-describedby="' + (o.hint ? id + '-h ' : '') + id + '-n ' + id + '-e">' +
      (o.after ? '<span class="unit after">' + o.after + '</span>' : '') +
      (Speech && !o.noMic ? '<button type="button" class="mic" data-mic="' + path + '" aria-pressed="false" aria-label="' + label + ': बोलून भरा">' + MIC + '</button>' : '') +
      '</div><p class="note" id="' + id + '-n" aria-live="polite"></p><p class="error" id="' + id + '-e" role="alert"></p></div>';
  }
  function pick(path, label, options, slim) {
    return '<div class="pick' + (slim ? ' slim' : '') + '" role="group" aria-label="' + label + '">' + options.map(function (o) {
      return '<button type="button" data-pick="' + path + '" data-value="' + o[0] + '" aria-pressed="' + (at(path) === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function step(o) {
    return '<header><div class="top">' + BACK +
      '<span class="where">' + (o.where || '') + '</span></div>' +
      '<div class="bar" aria-hidden="true"><svg viewBox="0 0 100 6" preserveAspectRatio="none"><rect width="' + Math.round(o.done * 100) + '" height="6"/></svg></div></header>' +
      '<section class="ask"><h1 tabindex="-1">' + o.title + '</h1>' + (o.hint ? '<p class="hint">' + o.hint + '</p>' : '') + o.body + '</section>' +
      '<div class="go">' + (o.buttons || '<button type="button" class="main" data-act="next">' + (o.next || 'पुढे') + '</button>') + '</div>';
  }

  /* ---------- screens ---------- */
  function onion() {
    /* peel off each cost and what is left in the middle is the farmer's money */
    var rings = [[172, '#fff', 'गाडीभाडे', '#4a0828'], [134, '#f3bfd3', 'हमाली', '#4a0828'], [96, '#fff', 'तोलाई', '#4a0828'], [58, '#17693a', 'हातात', '#fff']];
    return '<svg viewBox="0 0 360 178" role="img" aria-label="कांद्याच्या पाकळ्यांसारखे गाडीभाडे, हमाली आणि तोलाई काढल्यावर मधे उरते ते तुमच्या हातात">' +
      rings.map(function (r, i) {
        return '<circle cx="180" cy="178" r="' + r[0] + '" fill="' + r[1] + '"/><text x="180" y="' + (i === 3 ? 162 : 178 - r[0] + 25) + '" fill="' + r[3] + '">' + r[2] + '</text>';
      }).join('') + '</svg>';
  }

  function home() {
    return '<header class="hero"><h1 tabindex="-1">हातात किती?</h1><p>कांदा विकताना सगळा खर्च वजा जाता तुमच्या हातात किती पैसे येतात ते पाहा.</p>' + onion() + '</header>' +
      '<section class="home">' +
      '<button type="button" class="choice" data-act="rates"><b>ताजे बाजारभाव</b>पुण्याजवळच्या बाजारांचे भाव, अंतर आणि भाडे जाऊन किती उरते ते पाहा.</button>' +
      '<button type="button" class="choice second" data-act="start-a"><b>कुठे विकू?</b>तुम्हाला मिळालेला भाव भरून बाजारांची तुलना करा.</button>' +
      '<button type="button" class="choice second" data-act="start-r"><b>पट्टी तपासा</b>मिळालेल्या पट्टीचा हिशोब आणि कपाती तपासा.</button>' +
      '<p class="small">मोफत आहे. नाव किंवा फोन नंबर लागत नाही. तुम्ही टाइप केलेली माहिती याच फोनमध्ये राहते.' +
      (Speech ? ' बोलून आकडा भरल्यास आवाज तुमच्या ब्राउझरच्या सेवेकडे (उदा. Google) जाऊ शकतो.' : '') + '</p><p class="small">आवृत्ती 2</p></section>';
  }

  function rateRow(r) {
    var x = r.rate, on = S.l.pick.indexOf(rateId(x)) >= 0, move = x.pp ? x.p - x.pp : 0;
    return '<li><button type="button" class="rate" data-rate="' + esc(rateId(x)) + '" aria-pressed="' + on + '">' +
      '<span class="r-name">' + esc(x.n) + '</span><span class="r-price money">' + C.money(x.p) + '</span>' +
      '<span class="r-sub">' + (x.v ? esc(x.v) + ' कांदा, ' : '') + 'सुमारे ' + x.km + ' किमी</span><span class="r-range money">' + C.money(x.lo) + ' ते ' + C.money(x.hi) + '</span>' +
      '<span class="r-sub">' + whenText(x.on) + (move ? ', आधीपेक्षा ' + rs(Math.abs(move)) + (move > 0 ? ' जास्त' : ' कमी') : '') + '</span>' +
      (r.hand === null ? '' : '<span class="r-hand' + (r.hand < 0 ? ' minus' : '') + '">भाडे जाऊन सुमारे ' + rs(r.hand) + '</span>') +
      (r.old ? '<span class="r-warn">हा भाव जुना आहे.</span>' : x.odd ? '<span class="r-warn">हा भाव बाकी बाजारांपेक्षा खूप वेगळा आहे. फोन करून खात्री करा.</span>' : '') +
      '<span class="r-pick"></span></button></li>';
  }
  function rateList() {
    var q = num('a.count') === null ? null : C.quintals(S.a.unit, num('a.count'), num('a.bagKg') || 50), perKm = C.parseNumber(S.l.perKm), known = q > 0 && perKm !== null;
    var sort = !known && S.l.sort === 'hand' ? 'price' : S.l.sort;
    var ranked = C.rankRates(RATES.rates, { quintals: q, perKm: perKm, sort: sort, today: today() });
    var show = S.l.all ? ranked : ranked.slice(0, FIRST_ROWS);
    var sorts = (known ? [['hand', 'जास्त उरते']] : []).concat([['price', 'जास्त भाव'], ['near', 'जवळचे']]);
    return '<div class="pick" role="group" aria-label="क्रम">' + sorts.map(function (o) {
      return '<button type="button" data-sort="' + o[0] + '" aria-pressed="' + (o[0] === sort) + '">' + o[1] + '</button>';
    }).join('') + '</div>' +
      '<p class="hint">' + (known ? 'फक्त गाडीभाडे वजा केले आहे. हमाली, तोलाई पुढे भरता येतील.' : 'लांबच्या बाजारात भाव जास्त असला तरी भाड्यात पैसे जातात. वरचे दोन आकडे भरले की भाडे जाऊन किती उरते ते दिसेल.') + '</p>' +
      '<ul class="rates">' + show.map(rateRow).join('') + '</ul>' +
      (ranked.length > show.length ? '<button type="button" class="other" data-act="all-rates">सगळे ' + ranked.length + ' भाव पाहा</button>' : '');
  }
  function pickBar(full) {
    var n = S.l.pick.length;
    return (full ? '<p class="error">एका वेळी जास्तीत जास्त ' + MAX_MANDIS + ' बाजार निवडता येतात.</p>' : '') +
      '<button type="button" class="main" data-act="compare-rates">' + (n === 1 ? 'या बाजाराचा पूर्ण हिशोब पाहा' : 'या ' + n + ' बाजारांची तुलना करा') + '</button>';
  }
  function rates() {
    var head = '<header><div class="top">' + BACK + '</div></header><section class="ask"><h1 tabindex="-1">कांद्याचे बाजारभाव</h1>';
    if (!RATES) return head + (ratesFailed
      ? '<p>भाव उघडले नाहीत. इंटरनेट सुरू आहे का ते पाहा.</p><button type="button" class="main" data-act="retry-rates">पुन्हा प्रयत्न करा</button><button type="button" class="other" data-act="start-a">स्वतः भाव भरून तुलना करा</button>'
      : '<p>भाव आणत आहे…</p>') + '</section>';
    var newest = RATES.rates.reduce(function (m, x) { return x.on > m ? x.on : m; }, ''), bag = S.a.unit === 'bag';
    return head + '<p class="hint">पुण्यापासून सुमारे ' + RATES.maxKm + ' किमीपर्यंतचे बाजार. भाव प्रति क्विंटल.</p>' +
      (C.dayGap(newest, today()) > 3 ? '<p class="error">' + dayMonth(newest) + ' नंतर नवीन भाव आलेले नाहीत. फोन करून आजचा भाव विचारा.</p>' : '') +
      '<div class="pair">' + field('a.count', bag ? 'किती गोण्या?' : 'किती क्विंटल?', { noMic: true, placeholder: bag ? 'उदा. 40' : 'उदा. 20' }) +
      field('l.perKm', 'भाडे प्रति किमी', { rupee: true, noMic: true }) + '</div>' +
      '<div id="rates">' + rateList() + '</div>' +
      '<p class="small">स्रोत: <a href="https://agmarknet.gov.in/home" target="_blank" rel="noopener">Agmarknet</a>, भारत सरकार (data.gov.in). बाजार समित्या साधारण दिवसातून एकदा भाव कळवतात, त्यामुळे हा चालू लिलावाचा भाव नाही. अंतर अंदाजे आहे.</p><p class="small">बाजारात किती माल येतो हे या माहितीत नाही. निघण्याआधी फोन करून आजचा भाव आणि तुमचा सगळा माल तिथे विकला जाईल का ते विचारा.</p></section>' +
      '<div class="go" id="pickbar"' + (S.l.pick.length ? '' : ' hidden') + '>' + pickBar() + '</div>';
  }

  /* --- after picking mandis from the rate list --- */
  function fares() {
    return step({
      title: 'गाडीभाडे किती?', done: .4, hint: 'भाव Agmarknet वरून भरले आहेत. फोनवर वेगळा भाव कळला तर बदला.',
      body: S.a.mandis.map(function (m, i) {
        var p = 'a.mandis.' + i + '.';
        return '<div class="lot"><div class="lot-head big-name"><span>' + esc(m.name) + '</span></div>' +
          field(p + 'transport', 'एकूण गाडीभाडे', { rupee: true, hint: 'सुमारे ' + m.km + ' किमी.' + (m.guess ? ' प्रति किमी दरावरून अंदाज भरला आहे.' : '') }) +
          field(p + 'usual', 'भाव प्रति क्विंटल', { rupee: true, hint: whenText(m.on) + ', त्या दिवशी ' + C.money(m.lo) + ' ते ' + C.money(m.hi) }) + '</div>';
      }).join('')
    });
  }
  function shared() {
    var p = 'a.mandis.0.', per = S.a.unit === 'bag' ? 'प्रति गोणी' : 'प्रति क्विंटल', modes = [['total', 'एकूण'], ['per', per]];
    return step({
      title: 'बाजारातला बाकी खर्च', done: .75, next: 'हातात किती ते पाहा',
      hint: (S.a.mandis.length > 1 ? 'सगळ्या बाजारांत सारखाच धरला जाईल. ' : '') + 'जो खर्च नसेल तो रिकामा ठेवा.',
      body: '<div>' + field(p + 'hamali', 'हमाली (चढवणे, उतरवणे)', { rupee: true }) + pick(p + 'hamaliMode', 'हमाली कशी सांगितली', modes, true) + '</div>' +
        '<div>' + field(p + 'tolai', 'तोलाई (वजन करणे)', { rupee: true }) + pick(p + 'tolaiMode', 'तोलाई कशी सांगितली', modes, true) + '</div>' +
        field(p + 'other', 'इतर खर्च', { rupee: true, hint: 'जेवण, पार्किंग, गोण्या वगैरे. एकूण रक्कम.' })
    });
  }

  function progressA(i, part) { return (1 + i * 3 + part) / (1 + S.a.mandis.length * 3 + 1); }

  function qty() {
    var bag = S.a.unit === 'bag';
    return step({
      title: 'किती कांदा विकायचा आहे?', done: .06,
      body: pick('a.unit', 'मोजमाप', [['q', 'क्विंटल'], ['bag', 'गोण्या']]) +
        field('a.count', bag ? 'किती गोण्या?' : 'किती क्विंटल?', { placeholder: bag ? 'उदा. 40' : 'उदा. 20', after: bag ? 'गोण्या' : 'क्विंटल' }) +
        (bag ? field('a.bagKg', 'एका गोणीचे वजन', { after: 'किलो', hint: 'साधारण 50 किलो धरले आहे. वेगळे असेल तर बदला.' }) : '') +
        '<div class="extra">' + field('a.growCost', 'पिकवण्याचा एकूण खर्च (हवा असेल तर)', { rupee: true, hint: 'बियाणे, मशागत, लागवड, खते, निंदणी, फवारणी, पाणी, काढणी असे सगळे मिळून. नको असेल तर रिकामे ठेवा.' }) +
        '<div class="then"' + (S.a.growCost.trim() ? '' : ' hidden') + '>' + field('a.growCrop', 'त्या खर्चातून विकण्याजोगा एकूण किती कांदा निघाला?', { after: bag ? 'गोण्या' : 'क्विंटल', hint: 'हा सगळाच आत्ता विकत असाल तर रिकामे ठेवा.' }) + '</div></div>'
    });
  }
  function price(i) {
    var p = 'a.mandis.' + i + '.';
    return step({
      title: ORDER[i] + ' बाजार आणि तिथला भाव', where: '', done: progressA(i, 0),
      hint: 'भाव रोज बदलतो. आजचा भाव व्यापाऱ्याला किंवा सरकारी हेल्पलाइनला (<a href="tel:155261">155261</a>) विचारून भरा.',
      body: field(p + 'name', 'बाजाराचे नाव', { text: true, placeholder: 'उदा. सोलापूर' }) +
        '<div><span class="group">भाव कशाचा सांगितला आहे?</span>' + pick(p + 'priceUnit', 'भाव कशाचा', [['q', 'क्विंटल'], ['ten', '10 किलो'], ['kg', '1 किलो']]) + '</div>' +
        field(p + 'usual', 'तुमच्या मालाला मिळेल असा भाव', { rupee: true }) +
        field(p + 'low', 'कमीत कमी किती मिळू शकतो?', { rupee: true, hint: 'प्रत कमी ठरली किंवा भाव पडला तर. माहीत नसेल तर रिकामे ठेवा.' })
    });
  }
  function transport(i) {
    return step({
      title: 'गाडीभाडे किती?', where: esc(mandiName(i)), done: progressA(i, 1),
      hint: 'या खेपेसाठी तुम्हाला द्यावे लागणारे एकूण भाडे.',
      body: field('a.mandis.' + i + '.transport', 'एकूण गाडीभाडे', { rupee: true })
    });
  }
  function costs(i) {
    var p = 'a.mandis.' + i + '.', per = S.a.unit === 'bag' ? 'प्रति गोणी' : 'प्रति क्विंटल';
    var modes = [['total', 'एकूण'], ['per', per]];
    return step({
      title: 'बाजारातला बाकी खर्च', where: esc(mandiName(i)), done: progressA(i, 2),
      hint: i > 0 && S.a.mandis[i].copied ? 'पहिल्या बाजाराचे आकडे भरून ठेवले आहेत. इथे वेगळे असतील तर बदला.' : 'जो खर्च नसेल तो रिकामा ठेवा.',
      body: '<div>' + field(p + 'hamali', 'हमाली (चढवणे, उतरवणे)', { rupee: true }) + pick(p + 'hamaliMode', 'हमाली कशी सांगितली', modes, true) + '</div>' +
        '<div>' + field(p + 'tolai', 'तोलाई (वजन करणे)', { rupee: true }) + pick(p + 'tolaiMode', 'तोलाई कशी सांगितली', modes, true) + '</div>' +
        field(p + 'other', 'इतर खर्च', { rupee: true, hint: 'जेवण, पार्किंग, गोण्या वगैरे. एकूण रक्कम.' })
    });
  }
  function more() {
    var n = S.a.mandis.length;
    return step({
      title: n === 1 ? 'दुसऱ्या बाजाराशी तुलना करायची?' : 'अजून एक बाजार जोडायचा?', done: .95,
      hint: n === 1 ? 'दोन बाजार भरल्यास कुठे जास्त पैसे उरतात ते कळेल.' : '',
      body: '<ul class="points">' + S.a.mandis.map(function (m, i) {
        return '<li><b>' + esc(mandiName(i)) + '</b><button type="button" class="plain" data-act="edit" data-i="' + i + '">बदला</button>' +
          (n > 1 ? ' &nbsp; <button type="button" class="plain" data-act="drop" data-i="' + i + '" aria-label="' + esc(mandiName(i)) + ' काढा">काढा</button>' : '') + '</li>';
      }).join('') + '</ul>',
      buttons: (n < MAX_MANDIS ? '<button type="button" class="' + (n === 1 ? 'main' : 'other') + '" data-act="add">' + (n === 1 ? 'दुसरा' : 'तिसरा') + ' बाजार जोडा</button>' : '') +
        '<button type="button" class="' + (n === 1 ? 'other' : 'main') + '" data-act="next">हातात किती ते पाहा</button>'
    });
  }

  function saleInput() {
    var load = { unit: S.a.unit, count: num('a.count'), bagKg: num('a.bagKg') };
    return { load: load, grow: { cost: num('a.growCost'), crop: num('a.growCrop') }, mandis: S.a.mandis.map(function (m) {
      var usual = C.parseNumber(m.usual), low = C.parseNumber(m.low), c = S.a.live ? S.a.mandis[0] : m; /* mandis picked from the rate list share one set of market costs */
      return {
        usual: usual, low: S.a.live && low !== null ? Math.min(low, usual) : low, priceUnit: m.priceUnit, transport: C.parseNumber(m.transport) || 0,
        hamali: C.parseNumber(c.hamali) || 0, hamaliMode: c.hamaliMode, tolai: C.parseNumber(c.tolai) || 0, tolaiMode: c.tolaiMode, other: C.parseNumber(c.other) || 0
      };
    }) };
  }
  function row(label, amount, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + label + '</dt><dd' + (cls && amount < 0 ? ' class="minus"' : '') + '>' + rs(amount) + '</dd></div>'; }
  function saleSlip(r, first) {
    var c = r.costs;
    return '<div class="slip' + (first ? ' first' : '') + '"><h2>' + esc(mandiName(r.index)) + '</h2><dl>' +
      row('विक्री<small>' + plainNumber(r.quintals) + ' क्विंटल × ' + C.money(r.price) + '</small>', r.gross) +
      row('गाडीभाडे', -c.transport) + (c.hamali ? row('हमाली', -c.hamali) : '') + (c.tolai ? row('तोलाई', -c.tolai) : '') + (c.other ? row('इतर खर्च', -c.other) : '') +
      row('हातात', r.net, 'sum') +
      (r.grow === null ? '' : row('पिकवण्याचा खर्च' + (num('a.growCrop') > num('a.count') ? '<small>' + C.money(num('a.growCost')) + ' पैकी या मालाचा वाटा</small>' : num('a.growCrop') === null ? '<small>पूर्ण खर्च याच मालावर धरला</small>' : ''), -r.grow) +
        '<div class="end"><dt>' + (r.profit < 0 ? 'तोटा' : 'नफा') + '</dt><dd' + (r.profit < 0 ? ' class="minus"' : '') + '>' + rs(Math.abs(r.profit)) + '</dd></div>') + '</dl></div>';
  }
  function blanks(i) {
    var m = S.a.live ? { transport: S.a.mandis[i].transport, hamali: S.a.mandis[0].hamali, tolai: S.a.mandis[0].tolai } : S.a.mandis[i];
    return [['transport', 'गाडीभाडे'], ['hamali', 'हमाली'], ['tolai', 'तोलाई']].filter(function (x) { return !m[x[0]].trim(); }).map(function (x) { return x[1]; });
  }
  function point(cls, head, text) { return '<li class="' + cls + '"><b>' + head + '</b>' + text + '</li>'; }

  function resultA() {
    var d = saleInput(), c = C.compare(d.load, d.mandis, d.grow), b = c.best, name = esc(mandiName(b.index)), list = '';
    var head;
    if (c.allLose) head = c.ranked.length > 1 ? 'या भावात एकाही बाजारात खर्च निघत नाही. सर्वात कमी तोटा: ' + name : name + ': या भावात खेपेचा खर्च निघत नाही';
    else if (c.tie) head = 'पैसे जवळपास सारखेच उरतात. थोडे जास्त: ' + name;
    else head = c.ranked.length > 1 ? 'सर्वात जास्त पैसे हातात: ' + name : name + ': तुमच्या हातात';

    if (b.lowNet !== null) list += b.lowNet < 0
      ? point('warn', 'भाव ' + C.money(b.lowPrice) + ' मिळाला तर तोटा', 'तेव्हा खेपेचा खर्च भागवायला ' + rs(-b.lowNet) + ' खिशातून जातील.')
      : point('', 'भाव ' + C.money(b.lowPrice) + ' मिळाला तर हातात ' + C.money(b.lowNet), b.lowProfit === null ? 'कमी भाव लागला तरी एवढे उरतील.' : 'पिकवण्याचा खर्च धरला तर ' + rs(Math.abs(b.lowProfit)) + (b.lowProfit < 0 ? ' तोटा.' : ' नफा.'));
    if (c.lowBest) list += point('warn', 'कमी भाव लागला तर ' + esc(mandiName(c.lowBest.index)) + ' बरा', 'तिथे कमी भावातही ' + rs(c.lowBest.lowNet) + ' उरतात, इथे ' + rs(b.lowNet) + '.');
    if (b.grow) list += point('', 'पिकवण्याचा खर्चही निघण्यासाठी किमान भाव: ' + C.money(b.fullPrice) + ' प्रति क्विंटल', 'फक्त या खेपेचा खर्च निघायला ' + rs(b.minPrice) + ' भाव पुरतो.');
    else if (b.totalCost > 0) list += point('', 'खर्च निघण्यासाठी किमान भाव: ' + C.money(b.minPrice) + ' प्रति क्विंटल', 'यापेक्षा कमी भाव मिळाला तर खेप तोट्यात जाते.');
    var gaps = c.ranked.map(function (r) { var x = blanks(r.index); return x.length ? esc(mandiName(r.index)) + ': ' + x.join(', ') : ''; }).filter(Boolean);
    if (gaps.length) list += point('warn', 'हे भरलेले नाही, म्हणून ₹0 धरले', gaps.join('<br>') + '<br>खर्च असेल तर हातातले पैसे कमी होतील.');

    var others = c.ranked.slice(1).map(function (r) {
      return '<details><summary><span class="name">' + esc(mandiName(r.index)) + '</span><span class="money' + (r.net < 0 ? ' minus' : '') + '">' + C.money(r.net) + '</span><span class="more">हिशोब पाहा</span></summary>' +
        saleSlip(r) + (r.lowNet !== null ? '<p class="why">भाव ' + C.money(r.lowPrice) + ' मिळाला तर हातात ' + rs(r.lowNet) + '.</p>' : '') + '</details>' ;
    }).join('');
    var match = c.ranked.slice(1).filter(function (r) { return r.net < b.net; }).map(function (r) {
      return '<p class="note">' + esc(mandiName(r.index)) + ' इथे प्रति क्विंटल ' + rs(r.matchPrice) + ' भाव मिळाला तर दोन्हीकडे सारखेच पैसे उरतील. तुम्ही भरलेला भाव ' + rs(r.price) + ' आहे.</p>';
    }).join('');

    return '<div class="verdict' + (b.net < 0 ? ' loss' : b.profit !== null && b.profit < 0 ? ' check' : '') + '">' + BACK + '<h1 tabindex="-1">' + head + '</h1><p class="big money">' + C.money(b.net) + '</p>' +
      (c.lead && !c.tie ? '<p>' + esc(mandiName(c.ranked[1].index)) + ' पेक्षा ' + rs(c.lead) + (c.allLose ? ' कमी तोटा' : ' जास्त') + '</p>' : '') +
      (b.profit === null ? '' : '<p class="profit">पिकवण्याचा खर्च वजा जाता ' + rs(Math.abs(b.profit)) + (b.profit < 0 ? ' तोटा' : ' नफा') + '</p>') + '</div>' +
      '<section class="answer">' + saleSlip(b, true) + (list ? '<ul class="points">' + list + '</ul>' : '') +
      (others ? '<div><h2 class="head">इतर बाजार</h2>' + others + match + '</div>' : '') +
      '<p class="small">हा अंदाज आहे. ' + (b.grow === null ? 'कांदा पिकवण्याचा खर्च यात धरलेला नाही.' : c.ranked.length < 2 ? '' : 'पिकवण्याचा खर्च सगळ्या बाजारांसाठी सारखाच असतो, म्हणून त्यामुळे चांगला बाजार बदलत नाही.') + ' निघण्याआधी भाव पुन्हा विचारा.' + (S.a.live ? '<br>भाव: ' + S.a.mandis.map(function (m) {
        return esc(m.name) + ', ' + (C.parseNumber(m.usual) === m.official ? whenText(m.on) + ' (Agmarknet)' : 'तुम्ही बदललेला भाव');
      }).join('; ') + '.' : '') + '</p>' +
      '<div class="acts"><button type="button" class="main" data-act="share">हा हिशोब पाठवा</button>' +
      '<p class="said" aria-live="polite"></p>' +
      '<button type="button" class="other" data-act="change-a">आकडे बदला</button>' +
      (S.a.live ? '<button type="button" class="other" data-act="rates">दुसरे बाजार निवडा</button>' : '') +
      '<button type="button" class="other" data-act="new-a">नवीन हिशोब</button><button type="button" class="plain" data-act="home">पहिल्या पानावर जा</button></div></section>';
  }
  function shareText() {
    var d = saleInput(), c = C.compare(d.load, d.mandis, d.grow);
    return 'हातात किती? (अंदाज)\n' + plainNumber(c.best.quintals) + ' क्विंटल कांदा, खर्च वजा जाऊन:\n' + c.ranked.map(function (r) {
      return mandiName(r.index) + ': ' + C.money(r.net) + ' (भाव ' + C.money(r.price) + '/क्विंटल)';
    }).join('\n') + '\n' + location.href.split('#')[0];
  }

  /* --- receipt --- */
  function lots() {
    return step({
      title: 'पट्टीवरचे वजन आणि भाव', done: .2, hint: 'पट्टी समोर ठेवा आणि त्यावर आहे तसेच भरा.',
      body: S.r.lots.map(function (l, i) {
        var p = 'r.lots.' + i + '.';
        return '<div class="lot">' + (S.r.lots.length > 1 ? '<div class="lot-head"><span>माल ' + (i + 1) + '</span><button type="button" class="plain" data-act="drop-lot" data-i="' + i + '" aria-label="माल ' + (i + 1) + ' काढा">काढा</button></div>' : '') +
          '<div>' + field(p + 'weight', 'वजन') + pick(p + 'weightUnit', 'वजनाचे मोजमाप', [['kg', 'किलो'], ['q', 'क्विंटल']], true) + '</div>' +
          '<div>' + field(p + 'rate', 'भाव', { rupee: true }) + pick(p + 'rateUnit', 'भाव कशाचा', [['q', 'क्विंटल'], ['ten', '10 किलो'], ['kg', '1 किलो']], true) + '</div></div>';
      }).join('') +
        (S.r.lots.length < MAX_LOTS ? '<button type="button" class="plain" data-act="add-lot">वेगळ्या भावाचा माल जोडा</button>' : '') +
        field('r.gross', 'पट्टीवर लिहिलेली विक्रीची रक्कम', { rupee: true, hint: 'कपाती वजा करण्याआधीची. लिहिलेली नसेल तर रिकामे ठेवा.' })
    });
  }
  var CUTS = [['transport', 'गाडीभाडे', 'तुम्ही वेगळे दिले असेल तर इथे भरू नका.'], ['hamali', 'हमाली'], ['tolai', 'तोलाई'], ['commission', 'आडत किंवा कमिशन'], ['quality', 'वजन किंवा प्रतीसाठी कट'], ['sacks', 'गोण्या किंवा बारदान'], ['other', 'इतर कपात']];
  function cuts() {
    return step({
      title: 'पट्टीतून काय काय कापले?', done: .55, hint: 'जी कपात पट्टीवर नाही ती रिकामी ठेवा.',
      body: CUTS.map(function (c) { return field('r.' + c[0], c[1], { rupee: true, hint: c[2] }); }).join('')
    });
  }
  function paid() {
    return step({ title: 'शेवटी किती पैसे मिळाले?', done: .85, hint: 'सगळ्या कपातींनंतर मिळालेली रक्कम. काहीच मिळाले नसेल तर 0 भरा.', next: 'पट्टी तपासा', body: field('r.paid', 'मिळालेली रक्कम', { rupee: true }) });
  }
  function resultR() {
    var n = function (k) { return C.parseNumber(S.r[k]); }, ded = {};
    CUTS.forEach(function (c) { ded[c[0]] = n(c[0]) || 0; });
    var r = C.checkReceipt({
      lots: S.r.lots.map(function (l) { return { weight: C.parseNumber(l.weight), weightUnit: l.weightUnit, rate: C.parseNumber(l.rate), rateUnit: l.rateUnit }; }),
      printedGross: n('gross'), ded: ded, paid: n('paid')
    });
    var head, big = '', cls = 'check', list = '';
    if (!r.arithmeticOk && r.totalDiff < 0) { head = 'हिशोबापेक्षा कमी पैसे मिळाले'; big = C.money(-r.totalDiff) + ' कमी'; cls = 'loss'; }
    else if (!r.arithmeticOk) { head = 'पट्टीचा हिशोब जुळत नाही'; if (r.totalDiff > 0) big = C.money(r.totalDiff) + ' जास्त'; }
    else if (r.askTotal > 0) { head = 'बेरीज-वजाबाकी बरोबर आहे. पण या रकमेबद्दल विचारा:'; big = C.money(r.askTotal); }
    else { head = 'पट्टीचा हिशोब जुळतो'; big = C.money(r.paid); cls = ''; }

    if (r.grossDiff) list += point('warn', 'विक्रीची रक्कम जुळत नाही', 'वजन × भाव = ' + rs(r.gross) + '. पट्टीवर ' + rs(r.printedGross) + ' लिहिले आहे.');
    if (r.netDiff < 0) list += point('warn', 'मिळालेली रक्कम ' + C.money(-r.netDiff) + ' ने कमी', 'पट्टीवरच्या विक्रीतून कपाती वजा केल्यावर ' + rs(r.expectedFromPrinted) + ' यायला हवे होते.');
    if (r.netDiff > 0) list += point('warn', 'मिळालेली रक्कम ' + C.money(r.netDiff) + ' ने जास्त', 'एखादी कपात दोनदा भरली आहे का, किंवा वजन-भाव बरोबर आहे का ते पुन्हा पाहा.');
    if (r.ded.commission) list += point('warn', 'आडत किंवा कमिशन: ' + C.money(r.ded.commission), 'राज्याच्या बाजार समिती कायद्यात (कलम 31) आडत खरेदीदाराकडून घ्यायची असे लिहिले आहे. विचारा: “ही रक्कम माझ्याकडून का कापली?”');
    if (r.ded.quality) list += point('warn', 'वजन किंवा प्रतीसाठी कट: ' + C.money(r.ded.quality), 'कायद्याच्या कलम 39 मध्ये वजन किंवा प्रतीसाठी भावातून कपात करू नये असे लिहिले आहे. विचारा: “ही कपात कशासाठी?”');
    if (r.ded.other) list += point('warn', 'इतर कपात: ' + C.money(r.ded.other), 'ही कशासाठी आहे ते पट्टीवर लिहून मागा.');
    if (r.ded.hamali || r.ded.tolai) list += point('', 'हमाली आणि तोलाई', 'बाजार समितीने ठरवलेला दर विचारा आणि पट्टीवरच्या रकमेशी जुळवून पाहा.');

    var slip = '<div class="slip first"><h2>पट्टीचा हिशोब</h2><dl>' + r.lots.map(function (l) {
      return row('विक्री<small>' + plainNumber(l.quintals) + ' क्विंटल × ' + C.money(l.price) + '</small>', l.amount);
    }).join('') + CUTS.filter(function (c) { return r.ded[c[0]]; }).map(function (c) { return row(c[1], -r.ded[c[0]]); }).join('') +
      row('या कपातींनंतर', r.expected, 'sum') + '<div><dt>मिळाले</dt><dd>' + rs(r.paid) + '</dd></div></dl></div>';
    var legal = r.askTotal || !r.arithmeticOk;
    return '<div class="verdict ' + cls + '">' + BACK + '<h1 tabindex="-1">' + head + '</h1>' + (big ? '<p class="big money">' + big + '</p>' : '') + '</div>' +
      '<section class="answer">' + slip + (list ? '<div><h2 class="head">' + (legal ? 'याबद्दल विचारा' : 'हे लक्षात ठेवा') + '</h2><ul class="points">' + list + '</ul></div>' : '') +
      (legal ? '<p>आधी व्यापाऱ्याला किंवा आडत्याला विचारा. उत्तर पटले नाही तर पट्टी घेऊन बाजार समितीच्या कार्यालयात जा.</p>' : '') +
      '<p class="small">हा तुम्ही भरलेल्या आकड्यांचा हिशोब आहे, कायदेशीर सल्ला नाही.' + (r.ded.commission || r.ded.quality ? ' कायद्याचा मजकूर 25 डिसेंबर 2026 रोजी पाहिला आहे: <a href="' + LAW + '" target="_blank" rel="noopener">मूळ कायदा (इंग्रजी PDF)</a>' : '') + '</p>' +
      '<div class="acts"><button type="button" class="main" data-act="change-r">आकडे बदला</button><button type="button" class="other" data-act="new-r">दुसरी पट्टी तपासा</button><button type="button" class="plain" data-act="home">पहिल्या पानावर जा</button></div></section>';
  }

  /* ---------- checks before moving on ---------- */
  function need(path, o) {
    o = o || {};
    var raw = String(at(path)).trim(), v = C.parseNumber(raw);
    if (!raw) return o.optional ? null : (o.empty || 'हा आकडा भरा.');
    if (v === null) return 'आकडा समजला नाही. फक्त आकडा भरा, उदा. 1200.';
    if (o.positive && v === 0) return 'शून्यापेक्षा मोठा आकडा भरा.';
    if (v > (o.max || 10000000)) return 'हा आकडा खूप मोठा वाटतो. पुन्हा पाहा.';
    return null;
  }
  function checksFor(hash) {
    var m = hash.match(/^a\/(\d)\/(\w+)$/), list = [];
    function add(path, o) { var e = need(path, o); if (e) list.push([path, e]); }
    if (hash === 'a/qty') { add('a.count', { positive: true, max: 100000 }); if (S.a.unit === 'bag') add('a.bagKg', { positive: true, max: 200 });
      add('a.growCost', { optional: true });
      if (S.a.growCost.trim()) {
        add('a.growCrop', { optional: true, positive: true, max: 1000000 });
        if (!list.length && num('a.growCrop') !== null && num('a.growCrop') < num('a.count')) list.push(['a.growCrop', 'आत्ता विकायच्या कांद्यापेक्षा हा आकडा कमी आहे. पुन्हा पाहा.']);
      }
    }
    else if (hash === 'a/fares') S.a.mandis.forEach(function (m, i) {
      add('a.mandis.' + i + '.transport', { empty: 'गाडीभाडे भरा. स्वतःची गाडी असेल तर डिझेलचा खर्च भरा.' });
      add('a.mandis.' + i + '.usual', { positive: true, empty: 'भाव भरल्याशिवाय हिशोब होत नाही.' });
    });
    else if (hash === 'a/shared') ['hamali', 'tolai', 'other'].forEach(function (k) { add('a.mandis.0.' + k, { optional: true }); });
    else if (m) {
      var p = 'a.mandis.' + m[1] + '.';
      if (m[2] === 'price') {
        add(p + 'usual', { positive: true, empty: 'भाव भरल्याशिवाय हिशोब होत नाही.' }); add(p + 'low', { optional: true });
        if (!list.length && num(p + 'low') !== null && num(p + 'low') > num(p + 'usual')) list.push([p + 'low', 'कमीत कमी भाव वरच्या भावापेक्षा जास्त आहे. पुन्हा पाहा.']);
      } else if (m[2] === 'transport') add(p + 'transport', { optional: true });
      else ['hamali', 'tolai', 'other'].forEach(function (k) { add(p + k, { optional: true }); });
    } else if (hash === 'r/lots') {
      S.r.lots.forEach(function (l, i) { add('r.lots.' + i + '.weight', { positive: true }); add('r.lots.' + i + '.rate', { positive: true }); });
      add('r.gross', { optional: true });
    } else if (hash === 'r/cuts') CUTS.forEach(function (c) { add('r.' + c[0], { optional: true }); });
    else if (hash === 'r/paid') add('r.paid', { empty: 'मिळालेली रक्कम भरा. काहीच मिळाले नसेल तर 0 भरा.' });
    return list;
  }
  function stepsA() {
    if (S.a.live) return ['a/qty', 'a/fares', 'a/shared', 'a/result'];
    var s = ['a/qty'];
    S.a.mandis.forEach(function (m, i) { s.push('a/' + i + '/price', 'a/' + i + '/transport', 'a/' + i + '/costs'); });
    return s.concat('a/more', 'a/result');
  }
  var STEPS_R = ['r/lots', 'r/cuts', 'r/paid', 'r/result'];
  function stepsOf(hash) { return hash[0] === 'a' ? stepsA() : STEPS_R; }

  /* ---------- small live notes under a box ---------- */
  function live(path) {
    var el = document.querySelector('[data-field="' + path + '"]');
    if (!el) return;
    var note = el.querySelector('.note'), text = '', warn = false, m;
    if (path === 'a.growCrop') {
      var share = num('a.count') && num('a.growCrop') >= num('a.count') ? C.growShare({ count: num('a.count') }, { cost: num('a.growCost'), crop: num('a.growCrop') }) : null;
      if (share !== null) text = 'आत्ता विकायच्या कांद्याचा वाटा: ' + C.money(share);
    } else if (path === 'a.count' || path === 'a.bagKg') {
      if (S.a.unit === 'bag' && path === 'a.bagKg' && num('a.count') && num('a.bagKg')) text = 'एकूण ' + plainNumber(C.quintals('bag', num('a.count'), num('a.bagKg'))) + ' क्विंटल';
    } else if ((m = path.match(/^(a\.mandis\.\d|r\.lots\.\d)\.(usual|low|rate)$/))) {
      var unit = at(m[1] + (m[2] === 'rate' ? '.rateUnit' : '.priceUnit')), v = num(path);
      if (v) {
        var p = C.perQuintal(v, unit);
        if (unit !== 'q') text = 'म्हणजे ' + C.money(p) + ' प्रति क्विंटल';
        if (m[2] !== 'low' && (p < 50 || p > 12000)) { warn = true; text = C.money(p) + ' प्रति क्विंटल? “भाव कशाचा” ते बरोबर निवडले आहे का पाहा.'; }
      }
    }
    note.textContent = text;
    note.classList.toggle('warn', warn);
  }
  function allLive() {
    var then = document.querySelector('.then');
    if (then) then.hidden = !S.a.growCost.trim(); document.querySelectorAll('[data-field]').forEach(function (f) { live(f.dataset.field); }); }
  function showError(path, text) {
    var el = document.querySelector('[data-field="' + path + '"]');
    if (!el) return;
    el.classList.toggle('bad', !!text);
    el.querySelector('.error').textContent = text || '';
    el.querySelector('input').setAttribute('aria-invalid', text ? 'true' : 'false');
  }

  /* ---------- moving between screens (the phone's back button works too) ---------- */
  function here() { return location.hash.replace(/^#\/?/, ''); }
  var trail = [];
  function goBack(hash) { if (trail.length > 1 && trail[trail.length - 2] === hash) history.back(); else goTo(hash); }
  function goTo(hash) { if (here() === hash) draw(); else location.hash = '/' + hash; }
  function draw() {
    stopListening();
    var h = here(), m = h.match(/^a\/(\d)\/(price|transport|costs)$/), html;
    if (/^[ar]\//.test(h)) {
      /* someone opened a later screen directly: take them to the first unanswered one */
      var steps = stepsOf(h), pos = steps.indexOf(h);
      if (pos < 0) { location.replace('#/' + steps[0]); return; }
      for (var i = 0; i < pos; i++) if (checksFor(steps[i]).length) { location.replace('#/' + steps[i]); return; }
    }
    if (h === 'a/qty') html = qty();
    else if (m) html = { price: price, transport: transport, costs: costs }[m[2]](Number(m[1]));
    else if (h === 'rates') html = rates();
    else if (h === 'a/fares') html = fares();
    else if (h === 'a/shared') html = shared();
    else if (h === 'a/more') html = more();
    else if (h === 'a/result') html = resultA();
    else if (h === 'r/lots') html = lots();
    else if (h === 'r/cuts') html = cuts();
    else if (h === 'r/paid') html = paid();
    else if (h === 'r/result') html = resultR();
    else html = home();
    app.innerHTML = html;
    allLive();
  }
  function arrive() {
    if (trail[trail.length - 2] === here()) trail.pop(); else if (trail[trail.length - 1] !== here()) trail.push(here());
    draw(); window.scrollTo(0, 0); var t = app.querySelector('h1'); if (t) t.focus({ preventScroll: true }); }

  function next() {
    var h = here(), bad = checksFor(h);
    document.querySelectorAll('[data-field]').forEach(function (f) { showError(f.dataset.field, ''); });
    if (bad.length) {
      bad.forEach(function (b) { showError(b[0], b[1]); });
      var input = document.querySelector('[data-path="' + bad[0][0] + '"]');
      input.focus({ preventScroll: true }); input.scrollIntoView({ block: 'center' });
      return;
    }
    var s = stepsOf(h), i = s.indexOf(h);
    goTo(s[i + 1]);
  }

  var ACTS = {
    next: next,
    back: function () {
      var from = trail[trail.length - 2];
      if (here() === 'rates') { goBack(from === 'a/result' && S.a.live && !stepsA().some(function (x) { return checksFor(x).length; }) ? from : ''); return; }
      if (S.a.live && from === 'rates' && here()[0] === 'a') { history.back(); return; }
      if (S.a.live && here() === 'a/qty') { goBack('rates'); return; }
      var s = stepsOf(here()), i = s.indexOf(here()); goBack(i > 0 ? s[i - 1] : ''); },
    home: function () { goTo(''); },
    rates: function () { goTo('rates'); },
    'retry-rates': function () { loadRates(); draw(); },
    'all-rates': function () { S.l.all = true; keep(); document.getElementById('rates').innerHTML = rateList(); },
    'compare-rates': function () {
      var perKm = C.parseNumber(S.l.perKm), old = S.a.live ? S.a.mandis[0] : newMandi();
      var chosen = S.l.pick.map(function (id) { return RATES.rates.filter(function (x) { return rateId(x) === id; })[0]; }).filter(Boolean);
      if (!chosen.length) return;
      S.a.mandis = chosen.map(function (x) {
        var m = newMandi(), twin = chosen.filter(function (y) { return y.n === x.n; }).length > 1;
        m.name = x.n + (twin && x.v ? ', ' + x.v : ''); m.usual = String(x.p); m.low = String(x.lo);
        m.km = x.km; m.on = x.on; m.lo = x.lo; m.hi = x.hi; m.official = x.p;
        if (perKm !== null) { m.transport = String(Math.round(x.km * perKm)); m.guess = true; }
        return m;
      });
      ['hamali', 'hamaliMode', 'tolai', 'tolaiMode', 'other'].forEach(function (k) { S.a.mandis[0][k] = old[k]; });
      S.a.live = true; keep();
      goTo(checksFor('a/qty').length ? 'a/qty' : 'a/fares');
    },
    'start-a': function () { if (S.a.live) { S.a.live = false; S.a.mandis = [newMandi()]; keep(); } goTo('a/qty'); },
    'start-r': function () { goTo('r/lots'); },
    'change-a': function () { goTo('a/qty'); },
    'change-r': function () { goTo('r/lots'); },
    'new-a': function () { var live = S.a.live; S.a = newSale(); S.l.pick = []; keep(); goTo(live ? 'rates' : 'a/qty'); },
    'new-r': function () { S.r = newSlip(); keep(); goTo('r/lots'); },
    add: function () {
      var m = newMandi(), one = S.a.mandis[0];
      ['priceUnit', 'hamali', 'hamaliMode', 'tolai', 'tolaiMode', 'other'].forEach(function (k) { m[k] = one[k]; });
      m.copied = !!(one.hamali || one.tolai || one.other);
      S.a.mandis.push(m); keep(); goTo('a/' + (S.a.mandis.length - 1) + '/price');
    },
    edit: function (b) { goTo('a/' + b.dataset.i + '/price'); },
    drop: function (b) { S.a.mandis.splice(Number(b.dataset.i), 1); keep(); draw(); },
    'add-lot': function () { var l = newLot(), one = S.r.lots[0]; l.weightUnit = one.weightUnit; l.rateUnit = one.rateUnit; S.r.lots.push(l); keep(); draw(); var x = document.querySelector('[data-path="r.lots.' + (S.r.lots.length - 1) + '.weight"]'); x.focus(); },
    'drop-lot': function (b) { S.r.lots.splice(Number(b.dataset.i), 1); keep(); draw(); },
    share: function () {
      var text = shareText(), said = document.querySelector('.said');
      if (navigator.share) { navigator.share({ text: text }).catch(function () { /* closed by the person */ }); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
        said.textContent = 'हिशोब कॉपी झाला. आता WhatsApp मध्ये पेस्ट करा.';
      }, function () { location.href = 'https://wa.me/?text=' + encodeURIComponent(text); });
    }
  };

  /* ---------- speaking instead of typing ---------- */
  var ear = null;
  function stopListening() { if (ear) { var e = ear; ear = null; try { e.abort(); } catch (x) { /* already stopped */ } } }
  function listen(btn) {
    var path = btn.dataset.mic, wasOn = btn.getAttribute('aria-pressed') === 'true';
    stopListening();
    document.querySelectorAll('.mic').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    if (wasOn) { live(path); return; }
    var box = btn.closest('[data-field]'), note = box.querySelector('.note'), isText = /\.name$/.test(path), me = new Speech(), got = false;
    ear = me; me.lang = 'mr-IN'; me.interimResults = false; me.maxAlternatives = 5;
    showError(path, ''); btn.setAttribute('aria-pressed', 'true');
    note.classList.remove('warn'); note.textContent = isText ? 'बाजाराचे नाव बोला…' : 'आकडा बोला…';
    function finish(err) {
      if (ear !== me) return;
      ear = null; btn.setAttribute('aria-pressed', 'false'); live(path);
      if (err) showError(path, err);
    }
    me.onresult = function (e) {
      got = true;
      var alts = Array.prototype.map.call(e.results[0], function (a) { return a.transcript.trim(); }), value = null;
      if (isText) value = alts[0].slice(0, 30);
      else for (var i = 0; i < alts.length && value === null; i++) { var n = C.parseNumber(alts[i]); if (n !== null) value = String(n); }
      if (value === null) { finish('“' + alts[0] + '” ऐकू आले, पण आकडा समजला नाही. पुन्हा बोला किंवा टाइप करा.'); return; }
      put(path, value); document.querySelector('[data-path="' + path + '"]').value = value; finish(); allLive();
    };
    me.onerror = function (e) {
      got = true;
      finish(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'माइक वापरण्याची परवानगी नाही. आकडा टाइप करा.'
        : e.error === 'network' ? 'इंटरनेट नसल्यामुळे आवाज चालत नाही. आकडा टाइप करा.' : 'ऐकू आले नाही. पुन्हा बोला किंवा टाइप करा.');
    };
    me.onend = function () { finish(got ? '' : 'ऐकू आले नाही. पुन्हा बोला किंवा टाइप करा.'); };
    try { me.start(); } catch (x) { finish('माइक सुरू झाला नाही. टाइप करा.'); }
  }

  /* ---------- wiring ---------- */
  app.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.rate) {
      var at0 = S.l.pick.indexOf(b.dataset.rate), full = at0 < 0 && S.l.pick.length >= MAX_MANDIS, bar = document.getElementById('pickbar');
      if (at0 >= 0) S.l.pick.splice(at0, 1); else if (!full) S.l.pick.push(b.dataset.rate);
      keep(); b.setAttribute('aria-pressed', String(S.l.pick.indexOf(b.dataset.rate) >= 0));
      bar.hidden = !S.l.pick.length; bar.innerHTML = pickBar(full);
    } else if (b.dataset.sort) { S.l.sort = b.dataset.sort; S.l.all = false; keep(); document.getElementById('rates').innerHTML = rateList(); }
    else if (b.dataset.act) ACTS[b.dataset.act](b);
    else if (b.dataset.mic) listen(b);
    else if (b.dataset.pick) {
      put(b.dataset.pick, b.dataset.value);
      if (b.dataset.pick === 'a.unit') { draw(); app.querySelector('[data-pick="a.unit"][aria-pressed="true"]').focus(); return; }
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      allLive();
    }
  });
  app.addEventListener('input', function (e) {
    if (!e.target.dataset.path) return;
    put(e.target.dataset.path, e.target.value);
    showError(e.target.dataset.path, '');
    if (here() === 'rates' && RATES) {
      if (e.target.dataset.path === 'l.perKm') S.l.sort = C.parseNumber(S.l.perKm) !== null ? 'hand' : 'price';
      keep(); document.getElementById('rates').innerHTML = rateList();
    }
    allLive();
  });
  app.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target.dataset.path) return;
    e.preventDefault();
    var boxes = Array.prototype.slice.call(app.querySelectorAll('input')).filter(function (x) { return x.offsetParent; }), i = boxes.indexOf(e.target);
    if (i < boxes.length - 1) boxes[i + 1].focus(); else if (here() === 'rates') e.target.blur(); else next();
  });
  window.addEventListener('hashchange', arrive);
  trail.push(here());
  draw();
  loadRates();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(function () { /* works online without it */ });
})();
