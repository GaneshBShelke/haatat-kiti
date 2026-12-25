/* Turns the published Agmarknet rows into the small file the page reads. No network code here, so it can be tested. */

export const MAX_KM = 350;
/* Roads are longer than a straight line. 1.2 is an average for this region; every distance is shown as approximate. */
export const ROAD = 1.2;

export const letters = (s) => String(s).toLowerCase().replace(/\bapmc\b/g, '').replace(/[^a-z]/g, '');

export function straightKm(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const roadKm = (a, b) => Math.max(10, Math.round(straightKm(a, b) * ROAD / 10) * 10);

export function median(list) {
  const s = [...list].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/* A row is dropped if its numbers cannot be right. */
export function sane(min, max, modal) {
  return [min, max, modal].every((n) => Number.isFinite(n) && n > 0) && min <= modal && modal <= max && modal >= 50 && modal <= 20000;
}

/*
 * Upstream row: [district, market, commodity, variety, grade, date, min, max, modal, previousDate, previousModal]
 * Out: { n: name, d: district, km, v: variety, on: date, lo, hi, p: usual price, pOn, pp: previous price, odd, white }
 */
export function buildRates(state, places) {
  if (state?.v !== 1 || !Array.isArray(state.rows)) throw new Error('The published file has a layout this script does not know.');
  const dropped = [], unknown = [], rates = [];
  for (const row of state.rows) {
    if (row[2] !== 'Onion') continue;
    const [district, market, , variety, , on, lo, hi, p, pOn, pp] = row;
    if (!/^\d{4}-\d\d-\d\d$/.test(on) || !sane(lo, hi, p)) { dropped.push(row); continue; }
    const area = places.districts[letters(district)];
    let place = places.markets[letters(market)];
    if (!place) {
      if (!area) continue; /* a district that is too far away */
      unknown.push(`${market} (${district})`);
      place = [String(market).replace(/\bAPMC\b/g, '').trim().slice(0, 40), area[1], area[2]];
    }
    const km = roadKm(places.start, { lat: place[1], lon: place[2] });
    if (km > MAX_KM) continue;
    const key = letters(variety), v = key in places.varieties ? places.varieties[key] : String(variety).slice(0, 20);
    const out = { n: place[0], d: area ? area[0] : '', km, v, on, lo, hi, p };
    if (pOn && Number.isFinite(pp) && pp > 0) { out.pOn = pOn; out.pp = pp; }
    if (key === 'white') out.white = 1;
    rates.push(out);
  }
  if (rates.length < 10) throw new Error(`Only ${rates.length} usable onion rates. Keeping the old file.`);
  /* A price far from the rest is often a tiny premium lot or a typing slip, so the page asks the farmer to phone first. */
  const mid = median(rates.filter((r) => !r.white).map((r) => r.p));
  for (const r of rates) if (!r.white && (r.p > mid * 1.8 || r.p < mid * 0.5)) r.odd = 1;
  rates.sort((a, b) => a.km - b.km || a.n.localeCompare(b.n) || a.v.localeCompare(b.v));
  return { rates, mid, dropped, unknown };
}

/* Reads JSON, trying again after a short outage. */
export async function fetchRetry(url, { tries = 4, wait = 5000, get = fetch } = {}) {
  for (let i = 1; ; i++) {
    try {
      const res = await get(url, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((done) => setTimeout(done, wait * i));
    }
  }
}
