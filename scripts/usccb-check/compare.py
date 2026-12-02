import json, re
us = json.load(open('usccb.json')); en = json.load(open('engine.json'))
eng = {(d['year'], d['month'], d['day']): d for d in en}
seen = {}
for u in us:
    seen[(u['year'], u['month'], u['day'])] = u   # later variant (Sunday Ascension) wins
COLORS = ['white','red','green','violet','rose','black']
def norm(t):
    t = t.lower().replace('saints', 'st.').replace('saint', 'st.').replace('sts.', 'st.')
    t = re.sub(r'solemnity of (the )?', '', t)
    t = re.sub(r'\(.*?\)', '', t)
    t = re.sub(r'[^a-z ]', ' ', t)
    stop = {'the','of','and','st','a','in','usa','doctor','church','priest','bishop','virgin','martyr','martyrs','religious','abbot','pope','day'}
    return {w for w in t.split() if w not in stop and len(w) > 2}
def sim(a, b):
    A, B = norm(a), norm(b)
    return len(A & B) / max(1, min(len(A), len(B)))
RANK = {'SOLEMNITY':'Solemnity','FEAST':'Feast','MEMORIAL':'Memorial'}
problems = []
for k, u in sorted(seen.items()):
    e = eng.get(k)
    title = u['title']; colors = u['colors']
    if not colors:
        m = re.search(r'((?:white|red|green|violet|rose|black)(?: or (?:white|red|green|violet|rose|black))+)', title)
        if m: colors = m.group(1).split(' or '); title = title.replace(m.group(1), '')
    title = re.sub(r'\s{2,}.*', '', title) if 'All Other' not in title else title
    issues = []
    generic = re.match(r'^(Advent |Christmas |Easter |Lenten )?Weekday$', title.strip()) or 'Weekday' in title and len(title) < 30
    if not generic and sim(title, e['title']) < 0.5: issues.append(f"title: USCCB '{title.strip()}' vs engine '{e['title']}'")
    if colors and colors[0] != e['color']: issues.append(f"color: {colors} vs {e['color']}")
    urank = u['rank']; erank = RANK.get(e['kind'])
    if e['kind'] == 'COMMEMORATION': erank = None
    if e['kind'] == 'SOLEMNITY' and (title.isupper()): urank = urank or 'Solemnity'
    if urank and urank != erank: issues.append(f"rank: {urank} vs {e['kind']}")
    uopts = len(u['options']); eopts = len(e['options'])
    if uopts != eopts: issues.append(f"options: {u['options']} vs {[o['title'] for o in e['options']]}")
    if issues: problems.append((k, issues))
for k, iss in problems:
    print(f"{k[0]}-{k[1]+1:02}-{k[2]:02}"); [print('   ', i) for i in iss]
print(len(seen), 'days compared,', len(problems), 'with differences')
