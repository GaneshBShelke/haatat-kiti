/* Run by .github/workflows/rates.yml through the day. Writes data/onion.json only when a rate has changed.
   A push that changes this folder also runs it. */
import { readFile, writeFile } from 'node:fs/promises';
import { buildRates, fetchRetry, MAX_KM } from './rates-lib.mjs';

const SOURCE = 'https://raw.githubusercontent.com/vivekg7/mandi/data/states/maharashtra.json';
const FILE = new URL('../data/onion.json', import.meta.url);

const newestOf = (rates) => rates.reduce((m, r) => (r.on > m ? r.on : m), '');
let old = null;
try { old = JSON.parse(await readFile(FILE, 'utf8')); } catch { /* first run */ }
let newest = old ? newestOf(old.rates) : '';

const places = JSON.parse(await readFile(new URL('./markets.json', import.meta.url), 'utf8'));
let state = null;
try { state = await fetchRetry(SOURCE); } catch (e) { console.log(`Source not reachable just now (${e.message}). Keeping the saved rates; the next run will try again.`); }

if (state) {
  const { rates, mid, dropped, unknown } = buildRates(state, places);
  newest = newestOf(rates);
  console.log(`${rates.length} rates within ${MAX_KM} km, newest ${newest}, middle price ${mid}`);
  if (dropped.length) console.log('Dropped as impossible:', JSON.stringify(dropped));
  if (unknown.length) console.log('Placed by district, please add to markets.json:', unknown.join('; '));
  if (old && JSON.stringify(old.rates) === JSON.stringify(rates)) console.log('No change.');
  else {
    const head = JSON.stringify({ v: 1, updated: state.generated, from: places.start.name, maxKm: MAX_KM, source: 'Agmarknet, Directorate of Marketing and Inspection, Government of India (data.gov.in, GODL-India)' });
    await writeFile(FILE, head.slice(0, -1) + ',"rates":[\n' + rates.map((r) => JSON.stringify(r)).join(',\n') + '\n]}\n');
    console.log('Saved.');
  }
}
/* Fail, so GitHub emails the owner, only when rates have really gone stale. A short outage is not worth an email.
   The page keeps showing dated prices meanwhile. */
if (!newest || Date.now() - Date.parse(newest) > 4 * 864e5) { console.error(`No new rates since ${newest || 'the start'}.`); process.exitCode = 1; }
