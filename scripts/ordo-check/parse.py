import re, json, sys
lines = open(sys.argv[1]).read().split('\n')
DAYS = ('Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')
rows = []; cur = None
COL = r'(Violet|White|Red|Green|Rose|Black|Gold)'
pat = re.compile(r'^\s*(?:(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\s+)?(.*?)\s{2,}(\d)\s+' + COL + r'\s*(.*)$')
for ln in lines:
    m_date = re.match(r'^\s+(\d\d)/(\d\d)/(\d\d)\s*(.*)$', ln)
    m = pat.match(ln)
    if m_date:
        mo, d, y = map(int, m_date.groups()[:3])
        if cur: cur['date'] = f'20{y:02}-{mo:02}-{d:02}'
        rest = m_date.group(4)
        if rest.strip().startswith('or') and cur:
            mm = pat.match('  ' + rest.strip()[2:].strip())
            if mm: cur['options'].append({'title': mm.group(2).strip(), 'cls': int(mm.group(3)), 'color': mm.group(4).lower()})
        continue
    if m and m.group(1):
        tail = m.group(5)
        parts = re.split(r'\s{2,}', tail.strip())
        comm = ''
        # commemorations are the last column, after the preface
        for p in parts:
            if re.match(r'^(Y|Y Y)$', p): continue
        cur = {'weekday': m.group(1), 'title': m.group(2).strip(), 'cls': int(m.group(3)), 'color': m.group(4).lower(), 'tail': tail.strip(), 'options': []}
        rows.append(cur)
    elif m and cur and ln.strip().startswith('or'):
        cur['options'].append({'title': m.group(2).strip()[2:].strip(), 'cls': int(m.group(3)), 'color': m.group(4).lower()})
json.dump(rows, open(sys.argv[2], 'w'), indent=0)
print(len(rows), 'rows;', sum(1 for r in rows if 'date' not in r), 'without date')
