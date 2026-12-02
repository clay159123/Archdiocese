import re, json
lines = open('cal.txt').read().split('\n')
MONTHS = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER']
day_re = re.compile(r'^\s*(\d{1,2})\s+(SUN|Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s+(.*?)(?:\s{2,}([a-z]+(?:/[a-z]+)*))?\s*$')
color_tail = re.compile(r'\s{2,}((?:white|red|green|violet|rose|black)(?:/[a-z]+)*)\s*$')
rank_re = re.compile(r'^(Solemnity|Feast|Memorial|Optional Memorial)\b')
year, month = 2026, 10
entries = []; cur = None; prev_day = 0; in_bracket = False; started = False
for i, ln in enumerate(lines):
    if i < 300: continue
    if 'AÑO' in ln or 'ENERO' in ln: break
    m = re.match(r'^\s*([A-Z]+)(?:-([A-Z]+))? (\d{4})\s*$', ln)
    if m and m.group(1) in MONTHS:
        year = int(m.group(3)); month = MONTHS.index(m.group(1)); prev_day = 0; continue
    m = day_re.match(ln)
    if m:
        d = int(m.group(1))
        if d < prev_day: month += 1
        if month > 11: month = 0; year += 1
        prev_day = d
        cur = dict(year=year, month=month, day=d, title=m.group(3).strip(), colors=m.group(4).split('/') if m.group(4) else [], rank=None, options='')
        entries.append(cur); in_bracket = False; continue
    if cur is None: continue
    t = color_tail.search(ln)
    if t and not cur['colors']:
        cur['colors'] = t.group(1).split('/'); ln = ln[:t.start()]
    s = ln.strip()
    if in_bracket:
        cur['options'] += ' ' + s
        if ']' in s: in_bracket = False
        continue
    if s.startswith('['):
        cur['options'] += s
        in_bracket = ']' not in s
        continue
    r = rank_re.match(s)
    if r and cur['rank'] is None: cur['rank'] = r.group(1); continue
    if s and cur['rank'] is None and not re.search(r'\(\d+[A-Z]?\)|Pss|/', s) and not s[0].isdigit():
        cur['title'] += ' ' + s  # wrapped title
for e in entries:
    e['options'] = [o.strip() for o in re.sub(r'\d+$', '', e['options'].strip('[] ')).replace(']', '').split(';') if o.strip()] if e['options'] else []
json.dump(entries, open('usccb.json', 'w'), indent=0)
print(len(entries), entries[0]['month'], entries[0]['day'], entries[-1]['year'], entries[-1]['month'], entries[-1]['day'])
