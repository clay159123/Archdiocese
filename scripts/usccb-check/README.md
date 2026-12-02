# Checking the calendar against the USCCB calendar

The USCCB publishes the *Liturgical Calendar for the Dioceses of the United States of America* each
year (copyrighted, so not stored here). To compare the engine against a year's PDF:

```bash
cd scripts/usccb-check
pdftotext -layout /path/to/2027cal.pdf cal.txt
python3 parse.py                      # writes usccb.json
npx esbuild engdump.ts --bundle --platform=node --outfile=engdump.js
node engdump.js engine.json           # engine output for the same dates
python3 compare.py                    # lists every day that differs
```

`engdump.ts` and `parse.py` are written for the 2027 calendar (Nov 29, 2026 to Dec 31, 2027);
change the date range and starting year for other years. Expected differences: generic weekday
wording, and the archdiocese's own proper feasts (St. Clare on Aug 11, the cathedral dedication on
Sept 24).

**Result for 2027:** all 398 days match apart from those expected differences.
