"""Tracker summary. Sessions run this instead of reading applications/tracker.md.

python scripts/tracker.py            counts, limits, deadlines, errors
python scripts/tracker.py known      id | company | role | link for every row (dedup list for /find)
Exit code 1 when it finds consistency errors.
"""
import collections, datetime as dt, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACKER = os.path.join(ROOT, 'applications', 'tracker.md')
ARCHIVE = os.path.join(ROOT, 'applications', 'tracker-archive.md')
JOBS = os.path.join(ROOT, 'applications', 'jobs')
STATUSES = {'found', 'scouted', 'drafted', 'ready', 'waiting', 'applied', 'interview',
            'skipped', 'closed', 'rejected'}
ARCHIVED = {'skipped', 'closed', 'rejected'}
SUBMITTED = {'applied', 'interview', 'rejected'}
WIP_LIMIT, FIND_FLOOR, NOTES_MAX = 5, 10, 200
TODAY = dt.date.today()
COLS = ['id', 'company', 'role', 'track', 'location', 'source', 'link', 'deadline', 'fit',
        'status', 'cv', 'answers', 'notes']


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


def xlsx_count():
    try:
        import openpyxl
    except ImportError:
        return None
    wb = openpyxl.load_workbook(os.path.join(ROOT, 'applications', 'applied.xlsx'), read_only=True)
    return sum(1 for ws in wb for r in ws.iter_rows(min_row=2, values_only=True) if any(r))


def inbox(errors):
    p = os.path.join(ROOT, 'inbox', 'waiting-on-user.md')
    if not os.path.exists(p):
        return
    t = open(p, encoding='utf-8').read()
    t = t[t.find('## Open'):t.find('## Answered')]
    items = re.findall(r'^- (#\d+).*?added (\d{4}-\d\d-\d\d).*$', t, re.M)
    lines = [l for l in t.splitlines() if l.startswith('- #')]
    age = {n: (TODAY - dt.date.fromisoformat(d)).days for n, d in items}
    parsec = sum('[parsec]' in l for l in lines)
    old = [n for n, a in age.items() if a > 7]
    print(f"Inbox: {len(lines)} open ({parsec} parsec), oldest {max(age.values(), default=0)} days"
          + (f"; over 7 days (do it or drop it): {' '.join(old)}" if old else ''))
    open_ids = set(re.findall(r'^- (#\d+)', t, re.M))
    errors += [f"{r['id']} points at {m.group()}, not an open inbox item" for r in rows(TRACKER)
               if r['status'] == 'waiting' and (m := re.search(r'#\d+', r['notes'])) and m.group() not in open_ids]
    errors += [f"inbox item without url: {l[2:6]}" for l in lines if 'url:' not in l]
    errors += [f"inbox item over 7 days not asked: {n}" for n in old
               if not re.search(re.escape(n) + r' .*(asked-drop|kept by the user)', t)]


def main():
    active, archived = rows(TRACKER), rows(ARCHIVE)
    every = active + archived
    if sys.argv[1:] == ['known']:
        for r in every:
            print(f"{r['id']} | {r['company']} | {r['role'][:60]} | {r['link']}")
        return 0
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
    print(f"Drafts waiting on you: {len(wip)} (limit {WIP_LIMIT}; new drafting {flag}): " + ', '.join(r['id'] for r in wip))
    pool = [r for r in active if r['status'] == 'found' and (fit(r) or 0) >= 65
            and not (deadline(r) and deadline(r) < TODAY)]
    print(f"Unstarted fit 65+ still open: {len(pool)} (/find runs only below {FIND_FLOOR}: {'allowed' if len(pool) < FIND_FLOOR else 'not needed'})")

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
    inbox(errors)
    print(f'Errors: {len(errors)}' + ''.join('\n  ' + e for e in errors))
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
