/* Run by .github/workflows/rates.yml a few times a day. Writes data/onion.json only when a rate has changed.
   A push that changes this folder also runs it. */
import { readFile, writeFile } from 'node:fs/promises';
import { buildRates, MAX_KM } from './rates-lib.mjs';

const SOURCE = 'https://raw.githubusercontent.com/vivekg7/mandi/data/states/maharashtra.json';
const FILE = new URL('../data/onion.json', import.meta.url);

const places = JSON.parse(await readFile(new URL('./markets.json', import.meta.url), 'utf8'));
const res = await fetch(SOURCE, { signal: AbortSignal.timeout(60000) });
if (!res.ok) throw new Error(`Could not read the published rates: HTTP ${res.status}`);
const state = await res.json();
const { rates, mid, dropped, unknown } = buildRates(state, places);

const newest = rates.reduce((m, r) => (r.on > m ? r.on : m), '');
console.log(`${rates.length} rates within ${MAX_KM} km, newest ${newest}, middle price ${mid}`);
if (dropped.length) console.log('Dropped as impossible:', JSON.stringify(dropped));
if (unknown.length) console.log('Placed by district, please add to markets.json:', unknown.join('; '));

let old = null;
try { old = JSON.parse(await readFile(FILE, 'utf8')); } catch { /* first run */ }
if (old && JSON.stringify(old.rates) === JSON.stringify(rates)) console.log('No change.');
else {
  const head = JSON.stringify({ v: 1, updated: state.generated, from: places.start.name, maxKm: MAX_KM, source: 'Agmarknet, Directorate of Marketing and Inspection, Government of India (data.gov.in, GODL-India)' });
  await writeFile(FILE, head.slice(0, -1) + ',"rates":[\n' + rates.map((r) => JSON.stringify(r)).join(',\n') + '\n]}\n');
  console.log('Saved.');
}
/* Fail loudly, so GitHub emails the owner, if the source has gone quiet. The page keeps showing dated prices meanwhile. */
if (Date.now() - Date.parse(newest) > 4 * 864e5) { console.error(`No new rates since ${newest}.`); process.exit(1); }
