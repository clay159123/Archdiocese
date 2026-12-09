# Checking the 1962 calendar against a Traditional Latin Mass Ordo

A published Ordo is copyrighted, so neither the PDF nor its text is stored here. To compare the engine
(`src/engine/calendar1962`) with a year's Ordo:

```bash
cd scripts/ordo-check
pdftotext -layout /path/to/Ordo.pdf ordo.txt
python3 parse.py ordo.txt ordo.json             # one row per day: Mass, class, color, options
npx esbuild engdump.ts --bundle --platform=node --outfile=engdump.cjs
node engdump.cjs ordo.json engine.json           # the engine for the same dates
python3 compare.py ordo.json engine.json        # lists every day that differs
```

The Ordo often lists a Requiem or a commemorated saint first on a IV class day; the comparison accepts
the engine's choice if it is any of the Masses the Ordo allows that day. Rite headings (the blessing of
ashes, of candles, of palms) are compared by date only.
