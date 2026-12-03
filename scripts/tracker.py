"""Tracker summary. Sessions run this instead of reading applications/tracker.md.

python scripts/tracker.py            counts, limits, deadlines, errors
python scripts/tracker.py queue [n|all]  the one work queue, in rule order (default top 15)
python scripts/tracker.py known [--compact]  id | company | role | link for every row
                                     (--compact: company | short title, the /find dedup list)
python scripts/tracker.py stats      replies by source, role-type tier and old chair verdict (search tuning)
python scripts/tracker.py check "<company>" "<role>" [link] [location]
                                     is this job already a row? exit 1 if it looks like a duplicate
python scripts/tracker.py next-id    the next free inbox id (highest id in the inbox + 1)
Exit code 1 when it finds consistency errors.
"""
import collections, datetime as dt, difflib, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACKER = os.path.join(ROOT, 'applications', 'tracker.md')
ARCHIVE = os.path.join(ROOT, 'applications', 'tracker-archive.md')
JOBS = os.path.join(ROOT, 'applications', 'jobs')
STATUSES = {'found', 'scouted', 'drafted', 'ready', 'waiting', 'applied', 'interview',
            'skipped', 'closed', 'rejected'}
ARCHIVED = {'skipped', 'closed', 'rejected'}
SUBMITTED = {'applied', 'interview', 'rejected'}
WIP_LIMIT, FIND_CEILING, NOTES_MAX = 5, 30, 200
A_BAND = 75  # only A-band (75+) is drafted; under 75 is skipped (rule 11)
GUARD = os.path.join(ROOT, '.claude', 'hooks', 'submit-guard.next.js')
GUARD_TEST = os.path.join(ROOT, '.claude', 'hooks', 'test', 'submit-guard.next.test.js')
GUARD_FIX = ('const JOB_PAGE =', 'const filterApply =', '(?<!\\b(?:to|into|towards?|reach\\w*)')  # markers of the current submit guard
INBOX = os.path.join(ROOT, 'inbox', 'waiting-on-user.md')
UNSCORED_DAYS, DUP_RATIO = 7, 0.8
RULES_LINES, RULES_KB = 60, 100  # CLAUDE.md rule 21
TODAY = dt.date.today()
COLS = ['id', 'company', 'role', 'track', 'location', 'source', 'link', 'deadline', 'fit',
        'status', 'cv', 'answers', 'reply', 'notes']
REPLY = re.compile(r'^(—|none|(assessment|interview|rejected) (\d{4}-\d\d-\d\d|\?)(; (assessment|interview|rejected) (\d{4}-\d\d-\d\d|\?))*)$')
ENGINEERING = {'engineering'}  # TODO: the track IDs from config/criteria.md that the queue works on
# TODO: role-type tiers for `stats` (title regex, label), best first; mirror config/criteria.md › Role-type tiers.
TIERS = [(r'design engineer|hardware engineer', '1 core'), (r'test|validation|application', '2 adjacent')]


def rows(path):
    out = []
    if not os.path.exists(path):
        return out
    for line in open(path, encoding='utf-8'):
        if line.startswith('| ') and not line.startswith(('| ID', '|---')):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            out.append(dict(zip(COLS, cells), ncols=len(cells)))
    return out


def fit(r):
    m = re.match(r'\d+', r['fit'])
    return int(m.group()) if m else None


def deadline(r):
    m = re.match(r'\d{4}-\d\d-\d\d', r['deadline'])
    return dt.date.fromisoformat(m.group()) if m else None


def has(r, name):
    return os.path.exists(os.path.join(JOBS, r['id'], name))


def first_seen():
    """id -> date its row first appeared in the tracker, from git history (empty if git is unavailable)."""
    try:
        out = subprocess.run(['git', 'log', '--reverse', '--format=COMMIT %ad', '--date=short', '-p', '--unified=0', '--',
                              'applications/tracker.md', 'applications/tracker-archive.md'],
                             cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=30).stdout
    except Exception:
        return {}
    seen, day = {}, None
    for line in out.splitlines():
        if line.startswith('COMMIT '):
            day = dt.date.fromisoformat(line[7:17])
        elif line.startswith('+| ') and day:
            seen.setdefault(line[3:].split('|')[0].strip(), day)
    return seen


def norm_company(c):
    c = re.sub(r'\(.*?\)', ' ', c.lower())
    c = re.sub(r'\b(ltd|limited|llp|plc|inc|uk|group|the|and)\b', ' ', c)
    return re.findall(r'[a-z0-9]+', c)


def same_company(a, b):
    """One name's words start the other's: 'Acme Global' is 'Acme'; 'Arm' is not 'Armature'."""
    a, b = norm_company(a), norm_company(b)
    n = min(len(a), len(b))
    return n > 0 and a[:n] == b[:n]


def job_ids(r):
    """LinkedIn job ids in the link and Source columns."""
    return set(re.findall(r'(?:/jobs/view/(?:[^\s/?]*-)?|currentJobId=|LinkedIn )(\d{8,})', f"{r['link']} {r.get('source', '')}"))


def role_words(t):
    t = re.sub(r'\bprinted circuit boards?\b', 'pcb', t.lower())
    t = re.sub(r'\b20\d\d(/\d\d)?\b', ' ', t)
    return set(re.findall(r'[a-z0-9]+', t)) - {'uk', 'start', 'intake', 'programme', 'program', 'scheme',
                                               'autumn', 'september', 'sept', 'and', 'the', 'a', 'in', 'of'}


def bare_role(t):
    """The title without its qualifier: '(Edinburgh / Newcastle)', ' - New Grad (2027)'."""
    return re.split(r'\s+[-–—]\s+', re.sub(r'\(.*?\)', ' ', t).strip())[0]


def same_job(a, b, loose=False):
    """Likely the same posting: same link or LinkedIn id, or same company and near-identical role words.
    loose (check only): a short new title (a) also matches a tracked one (b) that only adds a qualifier."""
    la, lb = a['link'].rstrip('/'), b['link'].rstrip('/')
    if la.startswith('http') and la == lb:
        return True
    if job_ids(a) & job_ids(b):
        return True
    if not same_company(a['company'], b['company']):
        return False
    wa, wb = role_words(a['role']), role_words(b['role'])
    if loose:
        ba, bb = role_words(bare_role(a['role'])), role_words(bare_role(b['role']))
        if ba and wa == ba == bb:
            return True
    return bool(wa | wb) and len(wa & wb) / len(wa | wb) >= DUP_RATIO


# words that do not identify a company or a town
COMMON = set('limited group company engineering systems technology technologies solutions recruitment recruiter '
             'consulting consultants electronics university global power energy international services design '
             'intelligence communications'.split())
PLACES = set('united kingdom england scotland wales remote various multiple hybrid site unknown unverified nationwide '
             'days near also office greater north south east west'.split())
BOARD = re.compile(r'targetjobs|gradcracker|bright network|milkround|prospects|ratemyplacement|totaljobs|\breed\b', re.I)


def name_words(s, drop):
    return set(re.findall(r'[a-z0-9]{4,}', s.lower())) - drop


def maybe_same(a, b):
    """check only, to read before adding: same bare title, and a shared company-name word that is not the place
    (brackets included: 'XYZ Ltd (A Acme Company)'), or a job board as the poster ('targetjobs UK') in the same town."""
    role = role_words(bare_role(a['role']))
    if not role or role != role_words(bare_role(b['role'])):
        return False
    la, lb = name_words(a['location'], PLACES), name_words(b['location'], PLACES)
    name = name_words(a['company'], COMMON) & name_words(b['company'], COMMON) - la - lb
    return bool(name or BOARD.search(a['company']) and la & lb)


def other_town(a, b):
    """Both towns are known and differ, and no shared link or LinkedIn id: maybe a second opening."""
    la, lb = name_words(a['location'], PLACES), name_words(b['location'], PLACES)
    link = a['link'].startswith('http') and a['link'].rstrip('/') == b['link'].rstrip('/')
    return bool(la and lb) and not la & lb and not link and not job_ids(a) & job_ids(b)


def queue(active, limit):
    """The one work queue (rule 11): queued tracks only (ENGINEERING), closest deadlines (within 14 days) first, then highest fit.
    Unscored and expired rows are left out; under-A found rows are 'backup' (Notes say backup) or 'to skip'."""
    todo = [r for r in active if r['status'] in ('found', 'scouted', 'drafted', 'ready') and fit(r) is not None
            and not (deadline(r) and deadline(r) < TODAY) and r['track'] in ENGINEERING]
    below = [r for r in todo if r['status'] == 'found' and fit(r) < A_BAND]
    todo = [r for r in todo if r not in below]
    backup = sorted((r for r in below if 'backup' in r['notes'].lower()), key=lambda r: -fit(r))
    below = [r for r in below if r not in backup]
    soon = lambda r: deadline(r) and deadline(r) <= TODAY + dt.timedelta(days=14)
    def key(r):
        if soon(r):
            return (0, deadline(r).toordinal(), -fit(r))
        return (1, -fit(r), (deadline(r) or dt.date.max).toordinal())
    todo.sort(key=key)
    step = {'found': 'draft', 'scouted': 'generate answers', 'drafted': 'optimise, PDF, fill', 'ready': 'their review, then the submit question'}
    names = {0: 'Closing within 14 days', 1: 'By fit'}
    last = None
    for n, r in enumerate(todo[:limit], 1):
        if key(r)[0] != last:
            last = key(r)[0]
            print(names[last] + ':')
        print(f"  {n}. {r['id']} | {r['company'][:30]} | {r['status']} | fit {r['fit']} | {r['deadline']} | next: {step[r['status']]}")
    if backup:
        print('Backup (rule 11: draft only when nothing above waits):' if todo else 'Backup (rule 11; no A-band work waits, so draft these):')
        for r in backup[:limit]:
            print(f"  - {r['id']} | {r['company'][:30]} | fit {r['fit']} | {r['deadline']}")
    waiting = sum(r['status'] == 'waiting' for r in active)
    unscored = [r['id'] for r in active if r['status'] == 'found' and fit(r) is None]
    print(f"Queue: showing {min(limit, len(todo))} of {len(todo)} · not listed: {waiting} waiting on you (see the inbox), "
          f"{len(unscored)} found with no score (one evaluator fit launch: {' '.join(unscored[:12])}{' ...' if len(unscored) > 12 else ''}), "
          f"{len(below)} found below A-band (skip them, rule 11)")
    other = sum(r['status'] in ('found', 'scouted', 'drafted', 'ready') and r['track'] not in ENGINEERING for r in active)
    if other:
        print(f"{other} active rows outside the queued tracks (ENGINEERING): skip them or add their track")


def tier(r):
    """Role-type tier from the role title (config/criteria.md), for stats only."""
    t = r['role'].lower()
    for pat, label in TIERS:
        if re.search(pat, t):
            return label
    return 'other titles'


def source_group(r):
    s = r['source'].lower()
    for key, name in (('linkedin', 'LinkedIn'), ('gradcracker', 'Gradcracker'), ('bright', 'Bright Network'),
                      ('easy apply', 'the user'), ('careers', 'Careers page'), ('greenhouse', 'Careers page'),
                      ('workday', 'Careers page'), ('employer', 'Careers page'), ('watchlist', 'Careers page')):
        if key in s:
            return name
    return 'Other'


def stats(every):
    """Search tuning without an agent: replies per submission by source, role-type tier and (older reviews that
    had one) chair verdict."""
    sub = [r for r in every if r['status'] in SUBMITTED]
    def table(title, keyf):
        print(f'{title} (found · submitted · assessment · interview · rejected · reply rate):')
        groups = collections.defaultdict(list)
        for r in every:
            groups[keyf(r)].append(r)
        for k, rs in sorted(groups.items(), key=lambda kv: -len(kv[1])):
            s = [r for r in rs if r in sub]
            n = lambda w: sum(w in r['reply'] for r in s)
            got = sum(any(w in r['reply'] for w in ('assessment', 'interview')) for r in s)
            print(f"  {k}: {len(rs)} · {len(s)} · {n('assessment')} · {n('interview')} · {n('rejected')} · "
                  + (f"{100 * got // len(s)}%" if s else '-'))
    table('By source', source_group)
    table('By role type (queued tracks)', lambda r: tier(r) if r['track'] in ENGINEERING else f"track: {r['track']}")
    def verdict(r):
        p = os.path.join(JOBS, r['id'], 'review.md')
        if not os.path.exists(p):
            return 'no chair review'
        m = re.search(r'Verdict:\s*(\w+)', open(p, encoding='utf-8').read())
        return f"chair {m.group(1).lower()}" if m else 'chair, no verdict'
    table('By old chair verdict (submitted rows, older reviews)', lambda r: verdict(r) if r in sub else 'not submitted')


def guard_check(errors):
    """The current submit guard must be installed with its tests, on every machine."""
    if not os.path.exists(GUARD) or not os.path.exists(GUARD_TEST):
        errors.append('submit guard or its test file is missing: no browser agents until it is back')
        return
    src = open(GUARD, encoding='utf-8').read()
    missing = [m for m in GUARD_FIX if m not in src]
    if missing:
        errors.append('submit guard is the old version (Next/Apply/filter false blocks): pull the latest '
                      'version; no browser agents until fixed')
    elif "'fix: now passes: '" not in open(GUARD_TEST, encoding='utf-8').read():
        errors.append('submit guard test file lacks the current cases: pull before any browser agent')


def outcomes(sub):
    """Does fit predict replies? Submitted rows by fit band against the Reply column."""
    band = lambda r: 'unscored' if fit(r) is None else 'A (75+)' if fit(r) >= 75 else 'B (60-74)' if fit(r) >= 60 else 'under 60'
    print('Replies by fit band (submitted · assessment · interview · rejected · no reply):')
    for b in ('A (75+)', 'B (60-74)', 'under 60', 'unscored'):
        rs = [r for r in sub if band(r) == b]
        if rs:
            n = lambda w: sum(w in r['reply'] for r in rs)
            print(f"  {b}: {len(rs)} · {n('assessment')} · {n('interview')} · {n('rejected')} · {n('none')}")


def rules_size(errors):
    """CLAUDE.md rule 21: the rules may not grow past these limits; /upgrade quotes this line."""
    lines = sum(1 for _ in open(os.path.join(ROOT, 'CLAUDE.md'), encoding='utf-8'))
    kb = 0
    for sub in ('skills', 'agents'):
        for d, _, files in os.walk(os.path.join(ROOT, '.claude', sub)):
            kb += sum(os.path.getsize(os.path.join(d, f)) for f in files if f.endswith(('.md', '.txt')))
    kb = round(kb / 1024)
    print(f'Rules size: CLAUDE.md {lines} lines (limit {RULES_LINES}) · skills and agents {kb} KB (limit {RULES_KB})')
    if lines >= RULES_LINES:
        errors.append(f'CLAUDE.md has {lines} lines (limit {RULES_LINES}): remove something')
    if kb >= RULES_KB:
        errors.append(f'skills and agents are {kb} KB (limit {RULES_KB}): remove something')


def xlsx_count():
    try:
        import openpyxl
    except ImportError:
        return None
    wb = openpyxl.load_workbook(os.path.join(ROOT, 'applications', 'applied.xlsx'), read_only=True)
    return sum(1 for ws in wb for r in ws.iter_rows(min_row=2, values_only=True) if any(r))


def inbox_ids():
    """Every item id in the inbox, all sections (Open, Answered)."""
    if not os.path.exists(INBOX):
        return []
    return heads_ids(open(INBOX, encoding='utf-8').read())


def heads_ids(text):
    """Ids at the start of each item line, including multi-id lines like '- #118 #19 #122 ·'."""
    return [int(n) for h in re.findall(r'^- ((?:#\d+[ ,]*)+)', text, re.M) for n in re.findall(r'\d+', h)]


def used_ids():
    """Every id ever handed out: the inbox plus ids cited in the trackers and _history (Answered items get pruned)."""
    seen = set(inbox_ids())
    for p in (TRACKER, ARCHIVE, os.path.join(ROOT, 'inbox', 'upgrade-inbox.md')):
        if os.path.exists(p):
            seen |= {int(n) for n in re.findall(r'(?:#|inbox #)(\d{1,4})\b', open(p, encoding='utf-8').read())}
    return seen


def inbox(errors):
    p = INBOX
    if not os.path.exists(p):
        return
    full = open(p, encoding='utf-8').read()
    t = full[full.find('## Open'):full.find('## Answered')]
    items = re.findall(r'^- (#\d+).*?added (\d{4}-\d\d-\d\d).*$', t, re.M)
    lines = [l for l in t.splitlines() if l.startswith('- #')]
    age = {n: (TODAY - dt.date.fromisoformat(d)).days for n, d in items}
    parsec = sum('[parsec]' in l for l in lines)
    old = [n for n, a in age.items() if a > 7]
    print(f"Waiting on you: {len(lines)} open ({parsec} parsec), oldest {max(age.values(), default=0)} days"
          + (f"; over 7 days (do it or drop it): {' '.join(old)}" if old else ''))
    groups = collections.defaultdict(list)
    for l in lines:
        f = [x.strip() for x in l.split(' · ')]
        need = (re.search(r'need: (\w+)', l) or [None, 'other'])[1]
        who = re.split(r' — | \(', f[2])[0] if len(f) > 2 else ''
        groups['paused' if '[PAUSED' in l else need].append(f"{f[0].split()[1]} {who}")
    labels = [('login', 'Sign in'), ('captcha', 'CAPTCHA'), ('review', 'Review'), ('submit', 'Submit question'),
              ('fact', 'Answer a question'), ('outreach', 'Outreach yes/no'), ('other', 'Other'), ('paused', 'Paused by you')]
    for key, label in labels + [(k, k) for k in groups if k not in dict(labels)]:
        if groups.get(key):
            print(f"  {label} ({len(groups[key])}): " + ', '.join(groups.pop(key)))
    done = full[full.find('## Answered'):]
    stale = [n for n, d in re.findall(r'^- (#\d+)\D.*? · (\d{4}-\d\d-\d\d) ·', done, re.M)
             if (TODAY - dt.date.fromisoformat(d)).days > 14]
    if stale:
        print(f"Answered over 14 days (delete at the /run Summary): {' '.join(stale)}")
    open_ids = set(re.findall(r'^- (#\d+)', t, re.M))
    errors += [f"{r['id']} points at {m.group()}, not an open inbox item" for r in rows(TRACKER)
               if r['status'] == 'waiting' and (m := re.search(r'#\d+', r['notes'])) and m.group() not in open_ids]
    errors += [f"inbox item without url: {l[2:6]}" for l in lines if 'url:' not in l]
    if min(full.find('## Open'), full.find('## Answered')) < 0:
        errors.append('inbox is missing a ## Open or ## Answered heading')
    live = set(heads_ids(full[full.find('## Open'):full.find('## Answered')]))
    errors += [f"inbox id #{n} is used twice (renumber the newer one; new ids come from 'tracker.py next-id')"
               for n, c in collections.Counter(inbox_ids()).items() if c > 1 and n in live]
    errors += [f"inbox item over 7 days not asked: {n}" for n in old
               if not re.search(re.escape(n) + r' .*(asked-drop|kept by user)', t)]


def main():
    active, archived = rows(TRACKER), rows(ARCHIVE)
    every = active + archived
    if sys.argv[1:2] == ['known']:
        if sys.argv[2:] == ['--compact']:
            seen = set()
            for r in every:
                company = re.sub(r'\s*\(.*?\)', '', r['company'])[:28]
                line = f"{company} | {bare_role(r['role'])[:45]}"
                if line.lower() not in seen:
                    seen.add(line.lower())
                    print(line)
        else:
            for r in every:
                print(f"{r['id']} | {r['company']} | {r['role'][:60]} | {r['link']}")
        return 0
    if sys.argv[1:] == ['stats']:
        stats(every)
        return 0
    if sys.argv[1:2] == ['queue']:
        arg = sys.argv[2] if len(sys.argv) > 2 else '15'
        queue(active, 10 ** 6 if arg == 'all' else int(arg))
        return 0
    if sys.argv[1:] == ['next-id']:
        print(f"#{max(used_ids(), default=0) + 1}")
        return 0
    if sys.argv[1:2] == ['check']:
        if len(sys.argv) < 4:
            print('usage: tracker.py check "<company>" "<role>" [link] [location]')
            return 2
        new = {'company': sys.argv[2], 'role': sys.argv[3], 'link': sys.argv[4] if len(sys.argv) > 4 else '',
               'location': sys.argv[5] if len(sys.argv) > 5 else ''}
        hits = [r for r in every if same_job(new, r, loose=True) and not other_town(new, r)]
        maybe = [r for r in every if r not in hits and (same_job(new, r, loose=True) or maybe_same(new, r))]
        for r in hits:
            print(f"DUPLICATE of {r['id']} [{r['status']}] | {r['company']} | {r['role'][:60]}")
            if r['status'] == 'skipped':
                print(f"  STOP: your earlier skip stands; do not add or queue anything. Reason: {r['notes'][:160]}")
        for r in maybe:
            print(f"POSSIBLE DUPLICATE of {r['id']} [{r['status']}] | {r['company']} | {r['location'][:30]}: read both before adding")
            if r['status'] == 'skipped':
                print(f"  STOP if it is the same job: your earlier skip stands. Reason: {r['notes'][:160]}")
        if not hits and not maybe:
            print('no match')
        for r in every:
            if r not in hits + maybe and same_company(new['company'], r['company']):
                print(f"  also at this company: {r['id']} [{r['status']}] | {r['role'][:60]}")
        return 1 if hits or maybe else 0
    errors = []

    st = collections.Counter(r['status'] for r in every)
    print('Status:', ' · '.join(f'{k} {v}' for k, v in st.most_common()), f'(active rows {len(active)}, archived {len(archived)})')
    sub = [r for r in every if r['status'] in SUBMITTED]
    tracks = collections.Counter(r['track'] for r in sub)
    print(f'Submitted: {len(sub)} (' + ' · '.join(f'{k} {v}' for k, v in tracks.most_common()) + ')')
    x = xlsx_count()
    if x is not None and x != len(sub):
        errors.append(f'applied.xlsx has {x} rows, tracker has {len(sub)} submitted')

    # Part 2 limits
    wip = [r for r in active if r['status'] in ('drafted', 'ready', 'waiting') and has(r, 'answers.md')]
    flag = 'PAUSED: resume answered jobs or stop, draft nothing new' if len(wip) >= WIP_LIMIT else 'open'
    print(f"Drafts waiting on you: {len(wip)} = rows at drafted, ready or waiting that have an answers.md "
          f"(limit {WIP_LIMIT}; new drafting {flag}): " + ', '.join(r['id'] for r in wip))
    pool = [r for r in active if r['status'] == 'found' and (fit(r) or 0) >= A_BAND
            and not (deadline(r) and deadline(r) < TODAY)]
    print(f"A-band (fit {A_BAND}+), unstarted, still open: {len(pool)} (/find is off at {FIND_CEILING} or more: "
          f"{'allowed' if len(pool) < FIND_CEILING else 'OFF'}). Order of work: python scripts/tracker.py queue")
    outcomes(sub)

    seen = first_seen()
    stale = sorted((seen[r['id']], r['id']) for r in active if r['status'] == 'found' and fit(r) is None
                   and r['id'] in seen and (TODAY - seen[r['id']]).days > UNSCORED_DAYS)
    if stale:
        print(f"Found, no score, over {UNSCORED_DAYS} days old (score or skip): {len(stale)}, oldest {stale[0][0]}: "
              + ', '.join(i for _, i in stale[:8]) + (' ...' if len(stale) > 8 else ''))
    dups = [(a, b) for i, a in enumerate(every) for b in every[i + 1:]
            if (a in active or b in active) and same_job(a, b)
            and not any(x['status'] == 'skipped' and re.search(r'dup', x['notes'], re.I) for x in (a, b))]
    if dups:
        print(f'Likely duplicates (same company, near-identical role): {len(dups)}')
        for a, b in dups:
            print(f"  {a['id']} [{a['status']}] ~ {b['id']} [{b['status']}]")

    # Deadlines
    soon = sorted((deadline(r), r) for r in active if r['status'] not in ARCHIVED | SUBMITTED
                  and deadline(r) and TODAY <= deadline(r) <= TODAY + dt.timedelta(days=14))
    print('Deadlines in 14 days:' + ('' if soon else ' none'))
    for d, r in soon:
        days = (d - TODAY).days
        push = '  PUSH (24h)' if days <= 1 else '  PUSH (72h)' if days <= 3 else ''
        print(f"  {d} ({days}d) {r['id']} [{r['status']}, fit {r['fit']}]{push}")

    # Consistency
    ids = collections.Counter(r['id'] for r in every)
    errors += [f'duplicate id {i}' for i, n in ids.items() if n > 1]
    errors += [f"bad row ({r['ncols']} cells): {r['id']}" for r in every if r['ncols'] != len(COLS)]
    errors += [f"bad Reply '{r['reply']}' (none | assessment/interview/rejected <date>, joined by '; '): {r['id']}"
               for r in every if r['ncols'] == len(COLS) and not REPLY.match(r['reply'])]
    errors += [f"submitted row needs a Reply (none if nothing back yet): {r['id']}" for r in every
               if r['status'] in SUBMITTED and r['reply'] == '—']
    errors += [f"rejected row's Reply does not say rejected: {r['id']}" for r in every
               if r['status'] == 'rejected' and 'rejected' not in r.get('reply', '')]
    errors += [f"unknown status '{r['status']}': {r['id']}" for r in every if r['status'] not in STATUSES]
    errors += [f"{r['status']} row still in tracker.md: {r['id']}" for r in active if r['status'] in ARCHIVED]
    errors += [f"active row in archive: {r['id']}" for r in archived if r['status'] not in ARCHIVED]
    errors += [f"notes over {NOTES_MAX} chars ({len(r['notes'])}): {r['id']}" for r in active if len(r['notes']) > NOTES_MAX]
    errors += [f"{r['status']} row has no job folder: {r['id']}" for r in active
               if r['status'] not in ('found', 'skipped', 'closed') and not os.path.isdir(os.path.join(JOBS, r['id']))]
    folders = {d for d in os.listdir(JOBS) if os.path.isdir(os.path.join(JOBS, d))}
    errors += [f'folder with no row: {d}' for d in sorted(folders - set(ids))]
    errors += [f"waiting row without '#<n>' in Notes: {r['id']}" for r in active
               if r['status'] == 'waiting' and not re.search(r'#\d+', r['notes'])]
    # A-band (75+) decides model, cover letter and panel, so an A/B mismatch on an active row is an error;
    # Drop (ineligibility overrides the score) is not checked; '(abroad)' marks a deliberate B for a 75+ job outside the UK.
    graded = [(r, int(m.group(1)), m.group(2)) for r in active
              if (m := re.match(r'\s*(\d+)\s+(A|B|C)\b', r['fit'])) and '(abroad)' not in r['fit']]
    errors += [f"fit {n} {g} should be {'A' if n >= 75 else 'B'}: {r['id']}" for r, n, g in graded
               if (n >= 75) != (g == 'A') and (g == 'A' or g == 'B' or n >= 75)]
    inbox(errors)
    guard_check(errors)
    rules_size(errors)
    print(f'Errors: {len(errors)}' + ''.join('\n  ' + e for e in errors))
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
