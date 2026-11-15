// Run: node .claude/hooks/test/submit-guard.next.test.js
const assert = require('assert');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { check, isYes, askedToSubmit, TOKEN } = require('../submit-guard.next');

const C = 'mcp__claude-in-chrome__computer';
const click = summary => ({ tool_name: C, tool_input: { action: 'left_click', ref: 'ref_3', action_summary: summary } });

// should stop and ask the user
assert(check(click('Submits the application form')));
assert(check(click('Clicks the Apply button')));
assert(check(click('Clicks Apply now to send it')));
assert(check(click('Clicks Apply now on the final review page')));
assert(check(click('Clicks Easy Apply now')));
assert(!check(click('Clicks the Apply now button')));
assert(!check(click('Clicks the Apply for this job button')));
assert(!check(click('Clicks Apply for this job to open the application modal')));
assert(check(click('Applies for the job')));
assert(!check(click('Opens the application form via Apply now')));
assert(!check(click('Starts the application from the job page')));
assert(check(click('Opens the form and submits it')));
assert(check(click('Sends the application')));
assert(check(click('Confirms and finishes the application')));
assert(check({ tool_name: C, tool_input: { action: 'left_click', coordinate: [10, 10] } })); // no summary
assert(check({ tool_name: C, tool_input: { action: 'key', text: 'Return', action_summary: 'Presses Return to submit the form' } }));
assert(check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: 'document.forms[0].requestSubmit()' } }));
assert(check({ tool_name: 'mcp__Claude_Browser__javascript_tool', tool_input: { text: "document.querySelector('#submit').click()" } }));
assert(check({ tool_name: 'mcp__claude-in-chrome__browser_batch', tool_input: { actions: [
  { name: 'computer', input: { action: 'type', text: 'the user' } },
  { name: 'computer', input: { action: 'left_click', ref: 'ref_9', action_summary: 'Submits the form' } },
] } }));

// should pass silently
assert(!check(click('Opens the Education section')));
assert(!check(click('Focuses the first name field')));
assert(!check({ tool_name: C, tool_input: { action: 'type', text: 'I want to apply because…', action_summary: 'Types answer into Q1' } }));
assert(!check({ tool_name: C, tool_input: { action: 'screenshot' } }));
assert(!check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: 'document.title' } }));
assert(!check({ tool_name: 'mcp__claude-in-chrome__read_page', tool_input: { tabId: 1 } }));

// NEXT: everything except submits passes, consent ticks included
assert(!check({ tool_name: C, tool_input: { action: 'key', text: 'Return', action_summary: 'Presses Return in the city field' } }));
assert(!check(click('Ticks the privacy notice consent box')));
assert(!check(click('Accepts the terms and conditions')));
assert(!check(click('Confirms the country selection')));
assert(!check(click('Sends focus to the phone field')));
assert(!check(click('Completes the dropdown choice')));
assert(!check(click('Clicks Next to go to step 3')));
assert(!check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: "el.dispatchEvent(new Event('change',{bubbles:true}))" } }));
assert(!check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: "document.querySelector('.chip__remove').click()" } }));
assert(check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: "document.querySelector('button[type=submit]').click()" } }));
assert(check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: "btn.dispatchEvent(new MouseEvent('click')); // Submit application" } }));
// FlowCV: pasting a cover letter (long string mentioning apply/submit) is not a submit; a click still is
const LETTER = 'I would be delighted to apply for this role and will submit anything you need. '.repeat(3);
const PASTE = "b.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt}));const t=" + JSON.stringify(LETTER) + ";";
assert(!check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: PASTE } }));
assert(check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: PASTE + "document.querySelector('#submit').click()" } }));
assert(check(click('Clicks Send application')));
assert(check(click('Finishes the application')));

// approval: a yes counts only as the answer to the submit question
assert(isYes('yes'));
assert(isYes('Yes, submit it'));
assert(isYes('yes submit now'));
assert(isYes('submit'));
assert(!isYes('yes, these are the final answers'));
assert(!isYes("don't submit yet"));
assert(!isYes('no'));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
const transcript = (name, entries) => {
  const f = path.join(tmp, name);
  fs.writeFileSync(f, entries.map(e => JSON.stringify(e)).join('\n') + '\n');
  return f;
};
const said = text => ({ type: 'assistant', message: { content: [{ type: 'text', text }] } });
const user = text => ({ type: 'user', message: { content: text } });
const toolResult = { type: 'user', message: { content: [{ type: 'tool_result', content: 'ok' }] } };
const Q = 'Submit Acme — Graduate Engineer now? (yes / no) — tracker: not yet applied';

const asked = transcript('asked.jsonl', [user('go'), said(Q)]);
const askedThenTool = transcript('tool.jsonl', [user('go'), said(Q), toolResult, said('Filled.')]);
const inBox = transcript('box.jsonl', [user('go'), { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'wrap_up', input: { ask: Q } }] } }]);
const inThinking = transcript('think.jsonl', [user('go'), { type: 'assistant', message: { content: [{ type: 'thinking', thinking: Q }, { type: 'text', text: 'Shall I draft it?' }] } }]);
const inFileWrite = transcript('write.jsonl', [user('go'), { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: 'x.js', content: Q } }] } }]);
const inAskTool = transcript('askq.jsonl', [user('go'), { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'AskUserQuestion', input: { questions: [{ question: Q }] } }] } }]);
const earlierTurn = transcript('old.jsonl', [said(Q), user('no'), said('Shall I move on?')]);
const template = transcript('tmpl.jsonl', [said('I will ask "Submit <Company> — <Role> now?" at the end. OK?')]);
const withPrompt = transcript('prompt.jsonl', [user('go'), said(Q), user('yes')]);

assert(askedToSubmit(asked));
assert(askedToSubmit(askedThenTool));
assert(askedToSubmit(inBox), 'the next-step box counts');
assert(askedToSubmit(withPrompt), 'his reply may already be in the transcript');
assert(askedToSubmit(inAskTool), 'AskUserQuestion counts');
assert(!askedToSubmit(inFileWrite), 'a file being written is not a question');
assert(!askedToSubmit(inThinking), 'thinking is not shown to the user');
assert(!askedToSubmit(earlierTurn), 'an earlier turn does not count');
assert(!askedToSubmit(template), 'quoted template text does not count');
const interrupted = transcript('note.jsonl', [user('go'), said(Q), user('<task-notification>server stopped</task-notification>'), said('That was only the test server.')]);
assert(!askedToSubmit(interrupted), 'a notification turn in between means asking again');
assert(!askedToSubmit(path.join(tmp, 'missing.jsonl')));

// end to end through stdin
const script = path.join(__dirname, '..', 'submit-guard.next.js');
const run = ev => execFileSync(process.execPath, [script], { input: typeof ev === 'string' ? ev : JSON.stringify(ev) }).toString();
const denied = out => JSON.parse(out).hookSpecificOutput.permissionDecision === 'deny';
const submitClick = { hook_event_name: 'PreToolUse', ...click('Submits the application form') };
const reply = (prompt, transcript_path) => run({ hook_event_name: 'UserPromptSubmit', prompt, transcript_path });
fs.rmSync(TOKEN, { force: true });

assert(denied(run(submitClick)));
assert.strictEqual(run({ hook_event_name: 'PreToolUse', ...click('Opens the menu') }), '');
assert(denied(run('not json')), 'unreadable input is denied');

reply('yes', template);
assert(!fs.existsSync(TOKEN), 'yes to anything else must not approve');
reply('no', asked);
assert(!fs.existsSync(TOKEN), 'no must not approve');
reply('yes', asked);
assert.strictEqual(run(submitClick), '', 'approved submit goes through');
assert(denied(run(submitClick)), 'approval is one use');

fs.writeFileSync(TOKEN, 'old');
const old = new Date(Date.now() - 11 * 60 * 1000);
fs.utimesSync(TOKEN, old, old);
assert(denied(run(submitClick)), 'approval expires');
assert(!fs.existsSync(TOKEN));

// Night mode (check(event, true)): send/post/connect and bare confirm/finish/done/pay clicks, Enter, JS clicks are stopped; day mode is unchanged.
const JS = 'mcp__claude-in-chrome__javascript_tool';
for (const w of ['Clicks Send', 'Clicks Send message on LinkedIn', 'Clicks Connect', 'Clicks Post', 'Clicks Send invitation', 'Clicks Confirm', 'Clicks Finish', 'Clicks Done', 'Clicks Pay now', 'Clicks the final Finish button on step 4 of 4']) {
  assert(!check(click(w), false), 'day allows: ' + w);
  assert(check(click(w), true), 'night stops: ' + w);
}
for (const w of ['Clicks Next', 'Clicks Continue to review', 'Clicks Save and continue']) assert(!check(click(w), true), 'night allows: ' + w);
assert(!check({ tool_name: C, tool_input: { action: 'key', text: 'Return', action_summary: 'Presses Return' } }, false));
assert(check({ tool_name: C, tool_input: { action: 'key', text: 'Return', action_summary: 'Presses Return' } }, true), 'night stops Enter');
assert(check({ tool_name: JS, tool_input: { text: 'document.querySelector(".btn").click()' } }, true), 'night stops JS click');
assert(!check({ tool_name: JS, tool_input: { text: 'document.body.innerText' } }, true), 'night allows reading');
// Lock detection: only a night lock held by this machine switches night mode on.
const LOCKF = path.join(__dirname, '..', '..', '..', 'inbox', 'lock.md');
const hadLock = fs.existsSync(LOCKF) ? fs.readFileSync(LOCKF) : null;
fs.writeFileSync(LOCKF, 'machine: ' + os.hostname() + ' · mode: night');
assert(check(click('Clicks Confirm')), 'night lock on this machine');
fs.writeFileSync(LOCKF, 'machine: OTHER-PC · mode: night');
assert(!check(click('Clicks Confirm')), 'night lock on another machine does not count');
fs.writeFileSync(LOCKF, 'machine: ' + os.hostname() + ' · mode: day');
assert(!check(click('Clicks Confirm')), 'day lock does not count');
if (hadLock) fs.writeFileSync(LOCKF, hadLock); else fs.rmSync(LOCKF, { force: true });

// LinkedIn (2026-11-15): reading is by URL, so Easy Apply and Submit stay denied by day and by night
for (const night of [false, true]) {
  assert(check(click('Clicks Easy Apply'), night), 'Easy Apply denied, night=' + night);
  assert(check(click('Clicks Submit application'), night), 'Submit application denied, night=' + night);
  assert(check(click('Clicks the Graduate Electronics Engineer listing (Easy Apply)'), night), 'Easy Apply listing denied, night=' + night);
  assert(!check(click('Expands the job description'), night), 'plain expander allowed, night=' + night);
}

// Logged false positives (Gate A, 2026-11-15): all pass by day; night only reads, so JS clicks and consent verify stay stopped there
const FP = [
  { tool_name: C, tool_input: { action: 'zoom', region: [0, 0, 500, 500] } },
  { tool_name: C, tool_input: { action: 'screenshot' } },
  click('Clicks the Application tab'), click('Clicks Next'),
  click('Clicks Decline on the cookie banner of the apply page'), click('Clicks Reject all cookies before applying'),
  click('Clicks Apply now on the Reed job page'),
];
for (const night of [false, true]) for (const e of FP) assert(!check(e, night), 'passes: ' + JSON.stringify(e.tool_input) + ' night=' + night);
const DAY_ONLY = [
  { tool_name: JS, tool_input: { text: PASTE } },
  { tool_name: JS, tool_input: { text: "document.querySelector('.chip__remove').click()" } },
  click('Clicks Verify to confirm consent on the application form'),
];
for (const e of DAY_ONLY) { assert(!check(e, false), 'day passes'); assert(check(e, true), 'night stops'); }
assert(check(click('Declines cookies and submits the application'), false), 'cookie wording cannot hide a submit');
for (const night of [false, true]) {
  assert(check(click('Clicks Easy Apply after rejecting cookies'), night), 'Easy Apply stopped with cookie words');
  assert(check(click('Clicks Submit application, cookies declined'), night), 'submit stopped with cookie words');
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log('submit-guard: all tests passed');
