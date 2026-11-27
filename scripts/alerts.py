"""Jobs in saved job-alert emails (LinkedIn, IrishJobs), checked against the tracker. Used by /find step 3.

python scripts/alerts.py <get_message .txt file> [more files]
Prints one line per untracked job: title | company | location | LinkedIn link. Never prints email bodies.
"""
import json, os, re, sys
import tracker as t

# IrishJobs only (mostly building services). LinkedIn titles, recruiters included, are judged on the full listing.
IRISH_OK = re.compile(r'electronic|hardware|pcb|printed circuit|embedded|fpga|analog', re.I)  # TODO: your keywords
NOT_ALERT = re.compile(r'your application|application was|apply now to|viewed jobs|saved job', re.I)
OPENED = os.path.join(t.ROOT, 'inbox', 'alerts-opened.txt')  # LinkedIn ids already opened and not added, one per line
FAKE = re.compile(r'\btesting\b.*\bttp\b|bright apply', re.I)


def clean(line):
    return re.sub(r'\s+', ' ', line).strip()


def linkedin(body):
    block = []
    for line in map(clean, body.splitlines()):
        m = re.search(r'View job:.*?/jobs/view/(\d{8,})', line)
        if m:
            block = [b for b in block if 'http' not in b]
            # title, company, location come first after the last rule or section link
            if len(block) >= 3:
                yield block[0], block[1], block[2], f'https://www.linkedin.com/jobs/view/{m[1]}/'
            block = []
        elif line.startswith('---') or line.startswith('http') or 'http' in line:
            block = []
        elif line:
            block.append(line)


def irishjobs(body):
    lines = [l for l in map(clean, body.splitlines()) if l]
    for i, line in enumerate(lines):
        if i > 1 and i + 2 < len(lines) and line.startswith(('http', '<http')) and 'http' not in lines[i - 1] \
                and 'http' not in lines[i + 1] and re.search(r'^(Permanent|Temporary|Contract|Fixed|Part)', lines[i + 3] if i + 3 < len(lines) else ''):
            yield lines[i - 1], lines[i + 1], lines[i + 2], ''


def main(files):
    every = t.rows(t.TRACKER) + t.rows(t.ARCHIVE)
    sys.stdout.reconfigure(encoding='utf-8')
    opened = set(re.findall(r'\d{8,}', open(OPENED, encoding='utf-8').read())) if os.path.exists(OPENED) else set()
    seen, total, tracked, dropped, out, empty = set(), 0, 0, 0, [], []
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        sender, body = d.get('sender', ''), d.get('plaintextBody', '')
        parse = linkedin if 'linkedin.com' in sender else irishjobs if 'irishjobs.ie' in sender else None
        if NOT_ALERT.search(d.get('subject', '')):
            print(f"skipped, not an alert: {d['subject'][:60]}")
            continue
        found = list(parse(body)) if parse else []
        if not found:
            empty.append(d.get('subject', f)[:60])
        for title, company, place, link in found:
            key = link or (title.lower(), company.lower())
            if key in seen:
                continue
            seen.add(key)
            total += 1
            new = {'company': company, 'role': title, 'link': link}
            hits = [r for r in every if t.same_job(new, r, loose=True)]
            ids, town = t.job_ids(new), place.lower().split(',')[0]
            # same title and company, but another LinkedIn id and another town: maybe a second opening
            other = hits and ids and not any(ids & t.job_ids(r) for r in hits) and all(
                t.job_ids(r) and town not in r['location'].lower() for r in hits)
            if hits and not other:
                tracked += 1
            elif ids & opened or FAKE.search(title) or (parse is irishjobs and not IRISH_OK.search(title)):
                dropped += 1
            else:
                note = f' | same title as {hits[0]["id"]}: flag, do not add' if hits else ''
                out.append(f'{title.replace("|", "/")} | {company} | {place} | {link or "search by title and company"}{note}')
    print(f'{total} jobs in {len(files)} emails: {tracked} tracked, {dropped} dropped (opened before, fake, off track), {len(out)} to open')
    print('\n'.join(out))
    for s in empty:
        print(f'NOT READ (0 jobs parsed): {s}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
