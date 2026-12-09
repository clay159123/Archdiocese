import json, re, sys
ordo = json.load(open(sys.argv[1])); eng = {d['date']: d for d in json.load(open(sys.argv[2]))}
def norm(t):
    t = t.lower().replace('christmas', 'nativity').replace('raymund', 'raymond').replace('pennafort', 'penafort').replace('peñafort', 'penafort').replace('apollinarus', 'apollinaris')
    t = re.sub(r'\bday [ivx]+ (in|within) the octave( of the nativity)?', 'octave', t)
    for a, b in (('prudentiana', 'pudentiana'), ('mennas', 'menas'), ('pontianus', 'pontian'), ('tryphonis', 'tryphon')): t = t.replace(a, b)
    t = t.replace('ss.', 'st.').replace('saints', 'st.').replace('saint', 'st.').replace('bvm', 'blessed virgin mary')
    t = re.sub(r'\(w/.*?\)', '', t); t = t.replace('(usa)', ''); t = re.sub(r'[^a-z ]', ' ', t)
    stop = {'the','of','and','st','a','in','our','lord','day','octave','within','feria','mass','martyr','martyrs','confessor','bishop',
            'pope','virgin','doctor','church','abbot','widow','apostle','apostles','evangelist','sunday','usa','after','week','for','viii'}
    return {w for w in t.split() if w not in stop and len(w) > 2}
ORDS = {'first':1,'second':2,'third':3,'fourth':4,'fifth':5,'sixth':6,'seventh':7,'eighth':8,'ninth':9,'tenth':10,'eleventh':11,
        'twelfth':12,'thirteenth':13,'fourteenth':14,'fifteenth':15,'sixteenth':16,'seventeenth':17,'eighteenth':18,'nineteenth':19,
        'twentieth':20,'twenty first':21,'twenty second':22,'twenty third':23,'last':99}
def ordinal(t):
    t = t.lower().replace('-', ' ')
    m = re.search(r'\b(\d+)(st|nd|rd|th)\b', t)
    if m: return int(m.group(1))
    for w, v in sorted(ORDS.items(), key=lambda x: -len(x[0])):
        if re.search(r'\b' + w + r'\b', t): return v
    return None
def sim(a, b):
    if 'sunday' in a.lower() and 'sunday' in b.lower() and ordinal(a) and ordinal(b) and ordinal(a) != ordinal(b): return 0.0
    A, B = norm(a), norm(b)
    if not A or not B: return 1.0 if A == B else 0.0
    return len(A & B) / min(len(A), len(B))
def same_color(a, b):
    g = lambda c: 'white' if c == 'gold' else c
    return g(a) == g(b)
RITE = re.compile(r'Ritual|Blessing|Requiem: Daily')
problems = 0
for o in ordo:
    e = eng[o['date']]; issues = []
    choices = [o] + o['options']
    names = [c['title'] for c in choices]
    feria = lambda t: t.lower().startswith('feria') or 'feria' in t.lower()[:8]
    def matches(c):
        if feria(c['title']) or c['title'].lower().startswith('of our lady'):
            return (e['id'].startswith('feria') or e['id'].startswith('our-lady')) and (c['title'].lower().startswith('of our lady') == e['id'].startswith('our-lady') or feria(c['title']))
        return sim(c['title'], e['title']) >= 0.5
    rite = bool(RITE.search(o['title']))
    match = next((c for c in choices if matches(c)), None)
    if not match and not rite:
        # A plain feria in the Ordo against the engine's feria, with differing wording.
        if not (e['cls'] == 4 and any(feria(n) for n in names)):
            issues.append(f"title: Ordo {names} vs engine '{e['title']}'")
    ref = match or o
    if not rite and ref.get('cls') and ref['cls'] != e['cls'] and not (ref is not o and e['cls'] == 4):
        issues.append(f"class: Ordo {ref['cls']} vs engine {e['cls']}")
    if not rite and not same_color(ref['color'], e['color']) and not (e['color'] == 'violet' and ref['color'] == 'rose'):
        issues.append(f"color: Ordo {ref['color']} vs engine {e['color']}")
    if issues:
        problems += 1
        print(o['date'], o['title']); [print('   ', i) for i in issues]
print(len(ordo), 'days compared,', problems, 'with differences')

# Commemorations: the Ordo's last column, against the engine's.
PREFACES = {'Advent','Nativity','Common','BVM','Lent','Holy Cross','Easter','Apostles','Holy Trinity','Epiphany','Ascension',
            'Holy Spirit','St. Joseph','Sacred Heart','Christ the King','For the Dead','Y','Y Y','y'}
diff = 0
for o in ordo:
    e = eng[o['date']]
    if RITE.search(o['title']) or not o['tail']: continue
    parts = [p.strip() for p in re.split(r'\s{2,}', o['tail']) if p.strip()]
    tail = parts[-1] if parts and parts[-1] not in PREFACES else ''
    want = []
    for w in (re.split(r',\s*', tail) if tail else []):
        # A new name starts with a saint, a number of martyrs, or a privileged (uppercase) commemoration.
        if want and not re.match(r'^(St|Ss|Seven|Forty|Twelve|Holy|Our|7|[A-Z]{2})', w): want[-1] += ', ' + w
        else: want.append(re.sub(r'\s*\(w/.*?\)', '', w))
    want = [w for w in want if not re.match(r'^(PRO PAPA|PROPAGATION|\(w/)', w)]
    got = [c['title'] for c in e['commemorations']]
    # A IV class saint the Ordo celebrates is a commemoration in the engine's feria, and vice versa: skip those days.
    if e['cls'] == 4 or o['cls'] == 4: continue
    def found(w): return any(sim(w, g) >= 0.5 or (w.isupper() and (('FERIA' in w or 'LENT' in w or 'WEEK' in w) and ('Week' in g or 'Advent' in g or 'Lent' in g or 'Passion' in g)) or ('OCTAVE' in w and 'Octave' in g)) for g in got)
    missing = [w for w in want if not found(w)]
    extra = [g for g in got if not any(sim(w, g) >= 0.5 or (w.isupper()) for w in want)]
    # Uppercase in the Ordo is a privileged commemoration.
    for w in want:
        # n. 108a makes a Sunday's commemoration privileged; the Ordo sometimes prints it in mixed case.
        if 'sunday' in w.lower(): continue
        g = next((c for c in e['commemorations'] if sim(w, c['title']) >= 0.5), None)
        if g and w.isupper() != g['privileged']: missing.append(f"{w} (privileged? Ordo {w.isupper()}, engine {g['privileged']})")
    if missing or extra:
        diff += 1
        print('COMM', o['date'], e['title'][:40], '| Ordo:', want, '| engine:', got)
print('commemorations: ', diff, 'days differ')
