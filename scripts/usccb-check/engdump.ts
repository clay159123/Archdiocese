import { liturgicalYear } from '../../src/engine/calendar/index';
import { writeFileSync } from 'fs';
const out = [...liturgicalYear(2026), ...liturgicalYear(2027)].filter((d) => d.year === 2027 || d.month > 10 || (d.month === 10 && d.day >= 29));
writeFileSync(process.argv[2], JSON.stringify(out));
