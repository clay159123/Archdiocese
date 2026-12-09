# Accuracy Standard

This game aims to be faithful to Catholic doctrine, dogma, liturgical law, canon law, and
practice. These rules apply to every feature.

## 1. Every rule has a source

Game data that encodes a Church rule (a liturgical color, a rank of celebration, what a deacon may
wear, a minimum age for ordination) carries a citation in the code, for example:

```ts
{ id: 'rose', name: 'Rose', source: 'GIRM 346f' }
```

If a rule can't be sourced, it is marked `// VERIFY` and listed in the open items below, and the
game treats it as a custom rather than a law.

## 2. Sources, in order of authority

1. Scripture, the Ecumenical Councils, and papal teaching
2. *Catechism of the Catholic Church* (CCC)
3. *Code of Canon Law* (1983) (c.)
4. Liturgical books:
   - *Roman Missal* (3rd typical edition) and the *General Instruction of the Roman Missal* (GIRM)
   - *Universal Norms on the Liturgical Year and the Calendar* (UNLYC) and the *Table of Liturgical Days*
   - *Ceremonial of Bishops* (*Caeremoniale Episcoporum*, CE)
   - *Rite of Dedication of a Church and an Altar*
   - *Book of Blessings*
5. Dicastery documents:
   - *Ut sive sollicite* (1969): dress of cardinals, bishops, and prelates
   - *Ratio Fundamentalis Institutionis Sacerdotalis* (2016): priestly formation
   - *Domus Ecclesiae* (1989): minor basilicas
   - DDF *Norms for Discerning Alleged Supernatural Phenomena* (2024)
6. United States Conference of Catholic Bishops (USCCB):
   - US proper calendar
   - Holy days of obligation
   - US adaptations to the GIRM
   - *Program of Priestly Formation* (6th ed.)
   - *Built of Living Stones* (2000): church architecture
7. For the Traditional Latin Mass option: the 1962 *Missale Romanum*, 1960 *Code of Rubrics*,
   *Ritus servandus*, and *Traditionis custodes* (2021)

## 3. Law versus custom versus regional practice

The game distinguishes three things and says which one applies:

- **Law**: binding (e.g. a priest celebrating Mass wears a chasuble, GIRM 337)
- **Custom**: traditional but not required (e.g. 33 buttons on a cassock, vesting prayers in the
  current Missal)
- **Regional**: varies by country or province (e.g. the Ascension is moved to Sunday in most US
  provinces, but not all)

## 4. What the player can and cannot do

The player is a metropolitan archbishop and has only the powers that office really has:

- **Can**: assign pastors, ordain, authorize the Latin Mass under *Traditionis custodes*, dedicate
  churches, merge parishes after consulting the Presbyteral Council, rule on alleged apparitions
  (with the DDF's approval), etc.
- **Cannot**: appoint bishops, change doctrine, define dogma, alter the universal calendar, grant
  annulments personally outside the tribunal process, or dispense from divine law
- The game never presents doctrine as negotiable. Events may involve people who dissent; the game
  presents the Church's teaching accurately and does not reward heterodoxy.

## 5. Honest limits

Where practice is disputed among faithful Catholics, or where a rule has changed over time, the
game says so instead of picking a side silently. Corrections are welcome: report anything wrong
and it will be fixed and cited.

## Verification done

- **USCCB Liturgical Calendar 2027** (emendation of February 2026): every day from Nov 29, 2026 to
  Dec 31, 2027 compared with the engine (see `scripts/usccb-check`). Fixes made: added
  St. John Henry Newman (Oct 9); Easter Sunday ranked as a Solemnity; Holy Saturday shown in the
  Easter Vigil's color; Thanksgiving and Independence Day Masses offered as options.
- The US proper calendar matches the USCCB's list (St. Teresa of Calcutta is not on it).
- **Immaculate Conception moved off a Sunday:** the obligation transfers with it (Dicastery for
  Legislative Texts, 2024; applied on December 9, 2024).
- **Mary, Mother of the Church** prevails over a coinciding memorial, which is omitted
  (CDW Notification, March 24, 2018). The Immaculate Heart is different: when it meets another
  obligatory memorial both become optional (CDW Notification, December 8, 1998).

- **Folded chasubles in the 1962 form:** abolished. Code of Rubrics (1960) n. 137: *Planetae plicatae et stola
  latior amplius non adhibentur* (AAS 52, 1960, p. 621). The Missal of 1962 follows it, so the deacon wears the
  dalmatic on violet days and the game shows no folded chasuble.
- **Pontificals:** buskins, sandals, gloves, and the bishop's tunicle remain in the 1962 form. *Pontificalis ritus*
  (1968) made them optional in the current form. None of them is used at a Pontifical Requiem.
- **Cappa magna:** kept, without ermine, for use within his own diocese on the most solemn feasts (*Ut sive
  sollicite*, 1969).

- **Calendar of 1962** (Dec 2026): every day from Nov 30, 2025 to Nov 28, 2026 compared with a Traditional Latin
  Mass Ordo for 2025-26 (see `scripts/ordo-check`; the Ordo is not stored). Mass, class, color, and commemorations all
  agree. Commemorations follow the Code of Rubrics nn. 108 (privileged: a Sunday, a I class day, days in the Christmas
  octave, September Ember days, ferias of Advent, Lent and Passiontide, the Greater Litanies) and 111 (how many).
  Where the Ordo prints a Sunday's commemoration in mixed case (All Saints, 2026), the game follows n. 108a.

## Open items to verify

- Exact paragraph references in the *Caeremoniale Episcoporum* (1886) for the pontifical vesting order
- Prelate of Honour: biretta tuft color and choir dress details
- Transfer rules for St. Joseph (Mar 19) and the Annunciation (Mar 25) in every collision case
- Exact paragraph numbers for the bishop's insignia in the *Ceremonial of Bishops*
- Good Friday: whether the bishop uses the crosier and which mitre (the game shows the simple mitre
  and crosier)
- The exact occasions on which the Metropolitan wears the pallium (the game uses Sundays, solemnities,
  and feasts, adjustable with the "Solemn" setting)
- Paragraph numbers to confirm: Ceremonial of Bishops 192 (bishop at Vespers in cope, mitre, crosier), General
  Instruction of the Liturgy of the Hours 255 (stole and cope for the presider), *Holy Communion and Worship of the
  Eucharist outside Mass* 92 (white cope and humeral veil for Benediction)
- Whether the bishop removes the zucchetto before the Blessed Sacrament exposed (the game removes it)
- Altar candles in the game: six on Sundays and holy days, four on feasts, two otherwise, seven when the archbishop
  celebrates; GIRM 117 sets only the minimum (two) and the options (four, six, seven)
- Permanent deacons' dress: the game follows c. 288 (exempt from clerical dress) and common US practice (clerical
  dress only with the bishop's permission); confirm the paragraph in the USCCB *National Directory for the Formation,
  Ministry, and Life of Permanent Deacons*
- The cincture is drawn over the stole, as when the stole is tucked under it; the vesting order (cincture, then stole)
  is unchanged
- Cathedral titles: the list follows c. 1218 and the *Rite of Dedication of a Church*, ch. 2, n. 4; confirm that every
  Marian and Christological title offered is "already accepted in the liturgy"
- Pro-cathedral: whether the archdiocese keeps celebrating the dedication anniversary of the old church as the
  cathedral's (the calendar still lists "Dedication of the Cathedral of the Immaculate Conception")
- Cathedral project (4d), game simplifications to check:
  - Building a cathedral is treated as an act of extraordinary administration needing the consent of the Finance
    Council and the College of Consultors (c. 1277); confirm against the USCCB complementary norm defining such acts.
  - Borrowing above $10 million is sent to the Holy See (c. 1292 §2 via c. 1295). The USCCB's actual maximum for
    alienation differs and has changed over time; the $10 million figure is the game's.
  - Campaign yields are deliberately generous (about $5,000 a family at average Faith and Engagement); real diocesan
    capital campaigns often raise less. Pledges paid over five years, about 7% unfulfilled, about 5% campaign costs.
  - Groundbreaking at 30% in hand or pledged is a common rule of thumb, not law.
- Clergy (5e), to check: a bishop's choir cassock is violet (CE 1199) but is drawn black for now; the choir dress
  of a Prelate of Honor is simplified to that of a Chaplain of His Holiness with red piping; biretta tufts by rank;
  candidates for bishop "not past 70" and Monsignors "twenty-five years a priest" are game rules, not law; the
  chance a listed priest is named a bishop (8% a year) is the game's.
- Formation (7a-7b): the four dimensions and stages after the Program of Priestly Formation (6th ed., 2022) and the
  Ratio Fundamentalis (2016); the declaration of freedom (c. 1028), petition (c. 1036), scrutinies and banns (c. 1051),
  the bishop's moral certainty (c. 1052). Seminaries' emphases, growth rates, the rector's thresholds, vocation rates,
  and program effects are the game's; the share of seminarians ordained (about 60%) is in the range US data suggest.
- Abuse allegations (6d): procedures from the USCCB Charter and Essential Norms (2002, rev. 2018), c. 1717, the
  reservation of delicta graviora to the DDF, and Vos estis lux mundi (2019; definitive 2023), including the
  metropolitan's role for reports about bishops of the province. Rates, the share of allegations found credible,
  unsubstantiated, or false, settlement sizes, insurance shares, and the Chapter 11 terms are the game's, kept modest
  and rare on purpose.
- Doctrine and liturgy (6c): canons as cited in the roadmap; the "We baptize" ruling (CDF responsum, 6 August 2020)
  and its aftermath (Detroit 2020, where a priest had to be baptized and ordained again; Phoenix 2022); the 2024 DDF
  Norms on alleged supernatural phenomena (six determinations: nihil obstat, prae oculis habeatur, curatur, sub mandato,
  prohibetur et obstruatur, declaratio de non supernaturalitate; the Dicastery approves). Concerts in Churches
  (Congregation for Divine Worship, 1987). Every chance and effect is the game's; the order of steps in correcting a
  priest is simplified.
- Administrative crises (6b): the canons are as cited (c. 515 §2, 1222 §2, 1292 §1, 1732-1739); every amount and
  chance is the game's: roof and rebuilding costs, insurance shares, how much embezzlement a fidelity bond repays, how
  often recourse against a merger (about 6-15%) or a relegation (about 35%) succeeds, sale prices, the odds at trial.
  The national limit for alienation is the game's $10 million (see 4d). The councils vote on these since 9a (c. 1277, 1292; majority by c. 119).
- The Archbishop's year (6a): the Chrism Mass on Holy Thursday morning or moved to another day near Easter (Roman
  Missal, rubric for the Chrism Mass); the Rite of Election on the First Sunday of Lent (OCIA); the bishop the ordinary
  minister of Confirmation, the faculty given to priests (c. 882, 884 §1), the US age between the age of discretion and
  about sixteen (USCCB complementary norm), the "restored order" as practiced in several US dioceses; the pallium
  placed by the Pope himself in Rome on June 29, as Leo XIV did in 2025 (from 2015 to 2024 it was blessed in Rome and
  imposed at home); the quinquennial report and ad limina visit every five years (c. 399-400; the year for this
  province is the game's); visitation each year so all is visited in five (c. 396 §1). The Red Mass is a US custom.
  Numbers of catechumens and confirmands, and every effect, are the game's.
- The Archbishop in play (5g-3): every effect size is the game's. Religious bishops' dress: that a religious bishop
  keeps his habit as everyday dress, with the zucchetto of his rank, pectoral cross, and ring, is well attested (e.g.
  a Capuchin cardinal in his habit); *Ut sive sollicite* (1969) gives religious bishops the same cassocks as others,
  and many have since simply worn the habit in choir; the older usage was the habit with a mozzetta and no rochet,
  taking off the mozzetta and putting on a surplice for sacred functions. The full text of the instruction could not
  be read here; the habit-in-choir option is marked custom. Habits, as seen from the front: Franciscan brown with
  the white cord and the hood on a short shoulder cape; Capuchin brown with the cord and the hood alone (its long point
  hangs at the back, not drawn since there is no back view), and a beard by custom; Dominican white with scapular and
  caped hood, and in choir the black cappa with its own black capuce (traditionally All Saints to Easter; shown in
  choir by default, his choice); Benedictine black with scapular; Carmelite brown with scapular and caped hood, and in
  choir the white cloak beneath the brown capuce (his choice); Redemptorist black with the rosary at the belt; Jesuits
  wear the cassock. Cloaks come off to vest; under the vestments nothing of the habit shows. Patron images on shop items are simple emblems (Clare's monstrance,
  Patrick's crozier, Anthony's lily, Boniface's book, Serra's cross).
- The sees (5g-2): fictional, except San Antonio. Its principal patron, St. Anthony of Padua (June 13), is from the
  archdiocese's own site; San Fernando is its cathedral (treated in the game as the pro-cathedral until you build anew);
  the November 11 dedication anniversary is from one listing and unverified; its arms are simplified to a cross Or on
  gules (the real arms bear a great cross with St. Anthony's Tau). Its parishes and clergy are the game's own. Giving
  per family and running costs by see are game figures.
- The Archbishop (5g-1): c. 378 §1 (35 or older, five years a priest, a licentiate or doctorate in Scripture, theology,
  or canon law, or truly expert) is enforced; "truly expert" is the game's test (preaching and governance at least 13).
  Ordination at 27 (29 for a religious) and the years each background spent as a bishop are typical, not law. Diplomats
  of the Holy See are usually titular archbishops already. Feast days follow the General Roman Calendar (St. Damien:
  US proper calendar); St. Joseph's moves when March 19 falls in Holy Week, which the name day ignores for now. Habit
  colors by order are approximate and checked in 5g-3. Mottos with a scriptural source cite the Vulgate verse.
- Clergy (5f), game figures to check: salaries of $620-760 a week for priests ($32,000-40,000 a year, plus room and
  board) and $380 for a transitional deacon; pensions of $440-620 a week; contributions of $90-260 a week per active
  diocesan priest; the fund earns 4.5% a year and starts at about 70% funded (many US diocesan plans are underfunded);
  the fund's liability is a rough present value, not an actuarial one. The chances of illness, burnout, death, and
  recall, the six-month wait for a rescript (real ones often take longer), the 70% chance a home bishop extends an
  agreement, and the $15,000 gift to his diocese are the game's. Funerals of priests are paid by the archdiocese;
  a deacon's family usually arranges his. "Calvary Cemetery" is fictional for this archdiocese.
- Cathedral life (4f), game figures to check: upkeep at 0.4% / 1% / 1.6% of construction cost a year; visitors
  about 1,500 + 1.2 per seat a week before multipliers (large US cathedrals report a few hundred thousand a year);
  visitor offerings $1.50 each; endowment spending at 4% a year; shop margins of $0.10-0.40 per visitor per item.
  Blessed objects are sold unblessed and blessed free on request (selling a blessing would be simony).
- Cathedral cost estimates are calibrated to Our Lady of the Angels, Los Angeles (2002) and Christ the Light, Oakland
  (2008), each about $190 million including land and furnishings

