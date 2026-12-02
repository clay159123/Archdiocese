# Archdiocese

A turn-based management game. You are the Archbishop of a fictional Latin-rite Catholic
archdiocese in the present day, balancing Faith, money, and community engagement across your parishes.

## Play

- **Online:** deployed automatically to GitHub Pages on every push to `main`.
- **Locally:** install [Node.js](https://nodejs.org) 20+, then:

```bash
npm install
npm run dev
```

Run the tests with `npm test`.

Open the address it prints (usually http://localhost:5173).

## How to play (version 1)

- Each turn is one **week**, Sunday to Saturday, opening on that Sunday's liturgy. Make **one decision**
  per week, then press **Next Week**, or skip ahead (up to 4 weeks, or to the next major feast).
  Skips stop at any week with a solemnity, major feast, or holy day.
- Weekly collections come in and operating costs go out. Christmas, Easter, and holy days draw bigger crowds.
- Parish missions are once a year per parish; outreach programs once every 4 weeks; the Annual Appeal
  once a year. Gains get smaller as Faith and Engagement climb.
- Faith and Engagement slowly drift down unless you invest in them, and buildings decay.
- The **Liturgical Calendar** tab shows every day of the year: the General Roman Calendar, the US
  proper calendar, and the archdiocese's own feasts, with rank, color, optional memorials,
  holy days of obligation, and fast and abstinence days. Precedence and transfers follow the
  *Universal Norms on the Liturgical Year* (see `src/engine/calendar`, tested in `calendar.test.ts`).
- The **Vestments** tab shows a deacon, a priest, and you as Archbishop vested for any day, with
  each garment's rule, meaning, source, and traditional vesting prayer. Vest them step by step.
- Save, Load, and New Game use your browser's local storage.

## Code layout

```
src/
  types.ts                 All TypeScript types (Clergy and Vestment are placeholders)
  data/startingState.ts    Starting parishes and resources
  engine/                  Pure game logic, no React
    liturgicalCalendar.ts  Easter, Advent, seasons, liturgical colors, observances
    simulation.ts          Monthly finances, attendance, decay
    actions.ts             Player decisions and their rules
    reducer.ts             Combines engine functions into one state reducer
    rng.ts                 Seeded random numbers
    log.ts                 Event log and formatting helpers
  components/              React UI only
  storage.ts               Save/load to localStorage
```

## Roadmap

See [ROADMAP.md](ROADMAP.md) for the full plan. Summary:

1. ~~Core loop: resources, parishes, monthly turns, liturgical seasons~~
2. Clergy: priests and deacons, assignments, ordinations, recommending bishops (appointed by the Pope)
3. Crises and events: administrative and theological situations grounded in canon law
4. Seminary: founding, formation stages, ordination
5. Clerical dress by rank, with customization
6. Liturgical vestments, styles, and the liturgical calendar
7. Android packaging (Capacitor) for the Play Store
