import { readFileSync, writeFileSync } from 'fs';
import { day1962 } from '../../src/engine/calendar1962/index';
// Engine output for every date in the parsed Ordo.
const ordo: { date: string }[] = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = ordo.map(({ date }) => {
  const [y, m, d] = date.split('-').map(Number);
  return { date, ...day1962(y, m - 1, d) };
});
writeFileSync(process.argv[3], JSON.stringify(out));
