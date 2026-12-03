"""Mechanical answer checks for one job: python scripts/check_answers.py <id or folder path>

Reads applications/jobs/<id>/answers.md (and cover-letter.md if present). Checks each
"## Q<n>." / "## Cover letter" section's answer text (the lines after the heading, up to the
first italic note line, rule or next heading):
  - word / character limit from the heading's brackets ("max 200 words", "1440 characters",
    "≤2000 chars", "up to 150 words", "150–250 words" → 250); "~", "≈", "unknown", "aimed" = no limit
  - leftover [CHECK (rule 6), or [UNCONFIRMED] left in an old draft · stale status (rule 4: patterns in STALE below)
  - an answer written as a "> " quote under a recommendation: only the quoted lines count
  - cover-letter.md: the letter above the first "---" or italic note line
  - another tracked company's name (copy-paste slip; names in facts.md or the CVs are your own history)
  - a required question left blank (heading without "optional" / "leave blank")
  - layout: line 1 not the H1, or no "## Q<n>." sections (WARN: nothing was checked)
Prints FAIL / WARN lines and "clear" when there are no FAILs. Exit 1 on any FAIL.
Judgement checks (traceable claims, keywords) stay with evaluator chair / final.
"""
import os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tracker import ROOT, TRACKER, ARCHIVE, JOBS, rows  # noqa: E402

LETTER_MAX = 575  # words, greeting to sign-off
SECTION = re.compile(r'^## (?:Likely )?(Q\d+[a-z]?\.?.*|Cover letter.*)$', re.I)
STALE = [
    # TODO: claims that are no longer true, as (regex, reason). Mirror "Claims to avoid" in answer-bank/facts.md.
    # e.g. (r'currently[^.]{0,60}Acme Ltd', 'says you are currently at Acme Ltd (ended)'),
]
TAGS = re.compile(r'\[(?:CHECK|UNCONFIRMED)', re.I)
NUM = r'(\d[\d,]*)'


def limit(heading):
    m = re.search(r'\(([^()]*)\)\s*$', heading)
    if not m:
        return None
    text = m.group(1)
    found = None
    for part in re.split(r',\s*(?=\D)', text):
        part = part.strip()
        if re.search(r'[~≈]|unknown|aimed|no limit', part, re.I):
            continue
        u = re.search(NUM + r'(?:\s*[–-]\s*' + NUM + r')?\s*(words|characters|chars)\b', part, re.I)
        if u:
            n = int((u.group(2) or u.group(1)).replace(',', ''))
            unit = 'words' if u.group(3).lower() == 'words' else 'chars'
            found = found or (n, unit)
            if unit == 'chars':  # a character cap is the hard one
                found = (n, unit)
    return found


def sections(path):
    out, cur = [], None
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if line.startswith('#'):
            m = SECTION.match(line)
            cur = {'head': m.group(1), 'body': [], 'open': True} if m else None
            if cur:
                out.append(cur)
            continue
        if cur and cur['open']:
            if line.startswith('_') or line.strip() == '---':
                cur['open'] = False
            else:
                cur['body'].append(line)
    for s in out:
        quoted = [l[1:].strip() for l in s['body'] if l.startswith('>')]
        if quoted:  # answer given as a > quote under a recommendation
            s['body'] = quoted
        paras = re.split(r'\n\s*\n', '\n'.join(s['body']).strip())
        s['text'] = '\n\n'.join(p.strip() for p in paras if p.strip())
    return out


def other_companies(own):
    history = ''
    for p in ('answer-bank/facts.md', 'cv/technical/Your_Name_CV.md',
              'cv/non-technical/Your_Name_CV_Other.md'):
        f = os.path.join(ROOT, p)
        if os.path.exists(f):
            history += open(f, encoding='utf-8').read().lower()
    names = set()
    for r in rows(TRACKER) + rows(ARCHIVE):
        c = re.sub(r'\(.*?\)', '', r.get('company', '')).strip()
        if len(c) < 4 or c.lower() in own.lower() or own.lower() in c.lower():
            continue
        if c.lower() in history:
            continue
        names.add(c)
    return names


def check(text, label, fails, warns, companies):
    if TAGS.search(text):
        fails.append(f'{label}: leftover tag "{TAGS.search(text).group(0)}"')
    for pat, why in STALE:
        m = re.search(pat, text, re.I)
        if m:
            fails.append(f'{label}: {why}: "{m.group(0)}"')
    for c in companies:
        if re.search(r'(?<!\w)' + re.escape(c) + r'(?!\w)', text, re.I):
            warns.append(f'{label}: names another tracked company "{c}"')


def main():
    if len(sys.argv) != 2:
        print(__doc__.strip().splitlines()[0])
        return 2
    job = sys.argv[1] if os.path.isdir(sys.argv[1]) else os.path.join(JOBS, sys.argv[1])  # a path = scratch copy
    ans = os.path.join(job, 'answers.md')
    if not os.path.exists(ans):
        print(f'FAIL: no answers.md in {job}')
        return 1
    first = open(ans, encoding='utf-8').readline()
    own = re.sub(r'^#\s*', '', first).split('—')[0].strip()
    companies = other_companies(own)
    fails, warns, counted = [], [], []
    # Layout (upgrade 2026-11-26, Workday): line 1 must be the H1 and answers must sit under "## Q<n>." headings,
    # or the company name and the answers are not read and the file passes unchecked.
    if not first.startswith('# '):
        warns.append(f'layout: line 1 is not the "# <Company> — <Role>" H1 (company read as "{own[:40]}")')
    if not any(re.match(r'Q\d', s['head']) for s in sections(ans)):
        warns.append('layout: no "## Q<n>." sections, so no answer was checked; fix the headings and rerun')
    for s in sections(ans):
        label = re.match(r'(Q\d+[a-z]?|Cover letter)', s['head'], re.I).group(1)
        text, head = s['text'], s['head']
        if not text:
            if not re.search(r'optional|leave blank|not asked|n/a', head, re.I) and label.lower() != 'cover letter':
                fails.append(f'{label}: required question has no answer')
            continue
        if label.lower() == 'cover letter':  # a pointer or note; the letter itself is read from cover-letter.md below
            check(text, label, fails, warns, companies)
            continue
        words, chars = len(text.split()), len(text)
        strict = len(re.split(r'[\s\-–—/]+', text.strip()))
        lim = limit(head)
        if lim:
            n, unit = lim
            used = words if unit == 'words' else chars
            counted.append(f'{label} {used}/{n} {unit}')
            if used > n:
                fails.append(f'{label}: over limit, {used} {unit} > {n}')
            elif unit == 'words' and strict > n:
                warns.append(f'{label}: {strict} words if hyphens and slashes split (limit {n})')
        else:
            counted.append(f'{label} {words} words / {chars} chars (no limit read)')
        check(text, label, fails, warns, companies)
    letter = os.path.join(job, 'cover-letter.md')
    if os.path.exists(letter):
        lines = open(letter, encoding='utf-8').read().splitlines()
        start = next((i for i, l in enumerate(lines) if l.startswith('Dear ')), 0)
        body = []
        for line in lines[start:]:
            if line.startswith('_') or line.strip() == '---':
                break  # notes around the letter are not sent
            body.append(line)
        # Body = "Dear …" up to the sign-off; FlowCV fits ~575 words on one page.
        end = next((i for i, l in enumerate(body) if re.match(r'(Kind|Best|Warm)?\s*regards|Yours (sincerely|faithfully)', l.strip(), re.I)), len(body))
        n = len(' '.join(body[:end]).split())
        counted.append(f'cover letter {n} words')
        if n > LETTER_MAX:
            warns.append(f'cover letter: {n} words > {LETTER_MAX}, FlowCV PDF will likely spill onto page 2; cut first')
        check('\n'.join(body), 'cover-letter.md', fails, warns, companies)
    print(f'{sys.argv[1]} · company: {own}')
    print('Counts: ' + (' · '.join(counted) or 'no Q sections found'))
    for f in fails:
        print('FAIL ' + f)
    for w in warns:
        print('WARN ' + w)
    print('clear' if not fails else f'{len(fails)} fail(s)')
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
