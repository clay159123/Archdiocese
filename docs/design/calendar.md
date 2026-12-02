# Design: Liturgical Calendar

The calendar drives vestment colors, events, Mass attendance, and holy days of obligation, so it
is built first and built completely. The game moves to **day-level** liturgical data (turns can
stay monthly; each month shows its full calendar).

## Ordinary Form (Roman Missal of Paul VI)

**Structure**
- Seasons: Advent, Christmas, Lent, Paschal Triduum, Easter, Ordinary Time
  (Ordinary Time in two parts, with correct Sunday numbering after Pentecost)
- Easter computed (Gregorian); everything movable follows from Easter and the First Sunday of Advent
- Sunday Lectionary cycle (A, B, C) and weekday cycle (I, II)

**Ranks and precedence**
- Solemnity, Feast, Memorial (obligatory), Optional Memorial, plus weekdays
- Precedence and coincidences resolved by the *Table of Liturgical Days* (UNLYC 59–61)
- Transfers when solemnities collide (e.g. the Annunciation moved out of Holy Week and the Octave
  of Easter; St. Joseph moved when it falls in Holy Week or on a Sunday of Lent)
- Memorials during Lent and on privileged weekdays become commemorations
- Octaves of Christmas and Easter

**Universal calendar**
- The full *General Roman Calendar*, including later additions, for example:
  - Mary, Mother of the Church (Monday after Pentecost, 2018)
  - Sts. Martha, Mary, and Lazarus (July 29, 2021)
  - Optional memorials such as St. Faustina, St. John XXIII, St. John Paul II, St. Paul VI,
    and Our Lady of Loreto
- Each celebration stored with: date or rule, rank, color, title, and source

**United States proper calendar** (USCCB)
- US celebrations, for example:
  - St. Elizabeth Ann Seton (Jan 4)
  - St. John Neumann (Jan 5)
  - Day of Prayer for the Legal Protection of Unborn Children (Jan 22)
  - St. Katharine Drexel (Mar 3)
  - St. Kateri Tekakwitha (July 14)
  - St. Frances Xavier Cabrini (Nov 13)
  - Our Lady of Guadalupe (Dec 12, Feast)
- Epiphany moved to the Sunday between Jan 2 and 8; Corpus Christi on Sunday
- Ascension: Thursday or the following Sunday depending on the ecclesiastical province
  (a setting for your archdiocese)
- Holy days of obligation, including the rule that the obligation is lifted for some of them when
  they fall on a Saturday or Monday, and the special handling of the Immaculate Conception

**Proper (local) calendar of your archdiocese**
- Principal patron of the archdiocese (Feast in the archdiocese)
- Title of the cathedral (Solemnity in the cathedral)
- Anniversary of the dedication of the cathedral (Solemnity in the cathedral, Feast in the rest of
  the archdiocese)
- Each parish's title and dedication anniversary (Solemnity in that parish)
- The player chooses these when founding the cathedral and parishes; the game ranks them correctly

**Penitential discipline** (shown in the calendar)
- Fast and abstinence on Ash Wednesday and Good Friday; abstinence on Fridays of Lent
- Friday penance throughout the year (c. 1250–1253, with US norms)

## Extraordinary Form (1962 Missal), if the Latin Mass option is enabled

A separate calendar, not a variation of the modern one:

- Classes I–IV, Septuagesima, Ember Days, Rogation Days, Vigils
- Octaves of Christmas, Easter, and Pentecost
- The 1962 sanctoral calendar (e.g. different dates for some saints)
- Its own color rules (e.g. black on Good Friday)

Parishes authorized for the Latin Mass follow this calendar for those Masses.

## Validation

- Unit tests check the computed calendar against published *Ordo* calendars for several years,
  including tricky years (early and late Easter, Christmas on a Sunday, the Immaculate Conception on
  a Sunday of Advent)
