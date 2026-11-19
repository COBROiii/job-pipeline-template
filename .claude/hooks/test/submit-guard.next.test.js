// Run: node .claude/hooks/test/submit-guard.next.test.js
const assert = require('assert');
const { execFileSync } = require('child_process');
const path = require('path');
const { check } = require('../submit-guard.next');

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

// end to end through stdin
const script = path.join(__dirname, '..', 'submit-guard.next.js');
const run = ev => execFileSync(process.execPath, [script], { input: typeof ev === 'string' ? ev : JSON.stringify(ev) }).toString();
const denied = out => JSON.parse(out).hookSpecificOutput.permissionDecision === 'deny';
const submitClick = { hook_event_name: 'PreToolUse', ...click('Submits the application form') };
assert(denied(run(submitClick)));
assert(/[Tt]he user clicks Submit themself/.test(run(submitClick)), 'denial tells the agent the user clicks Submit');
assert.strictEqual(run({ hook_event_name: 'PreToolUse', ...click('Opens the menu') }), '');
assert(denied(run('not json')), 'unreadable input is denied');
assert.strictEqual(run({ hook_event_name: 'UserPromptSubmit', prompt: 'yes' }), '', 'no approval route: a yes does nothing');
assert(denied(run(submitClick)), 'D1: a submit is always denied, even after a yes');

// False positives logged 2026-11-16 to 2026-11-19 (company and job-board names containing apply or submit): all pass
const KEY = summary => ({ tool_name: C, tool_input: { action: 'key', text: 'Return', action_summary: summary } });
for (const e of [
  click('Clicks the Search button to submit the job search'), click('Clicks next page of the search results'),
  click('Clicks page 2 of the 39 jobs'), KEY('Presses Return to submit the Field of Study search'),
  KEY('Presses Return to submit the picker selection'),
  click('Clicks Apply now on Bright Network, which goes to the employer site'),
  click('Clicks the TARGETjobs Apply link to the external site'), click('Clicks Apply on the interstitial page'),
]) assert(!check(e), 'passes: ' + e.tool_input.action_summary);
for (const e of [
  click('Submits the application after the search'), KEY('Presses Return to submit the application'),
  click('Clicks Easy Apply on the search results'), click('Clicks Apply on the external site to send the form'),
  click('Clicks Submit on the final review page'), click('Clicks Apply, going to the employer site to submit'),
]) assert(check(e), 'still stops: ' + e.tool_input.action_summary);

// Review 2026-11-19: bypasses found in the first false-positive fix; all must stop
for (const e of [
  click('Clicks Submit on page 3 of the form'), click('Clicks Submit on the Your options page'),
  click('Submits the form after choosing the dropdown option'), click('Clicks Submit my answers in the field of study step'),
  click('Clicks the Submit button below the results'),
  KEY('Presses Enter to submit the form with the dropdown option chosen'),
  click('Applies on the employer website'), click('Clicks Apply on the employer careers page'),
  click('Clicks Apply on LinkedIn, which redirects to the employer site'),
  click('Clicks Done to send my answers'), click('Clicks the Send button on the external site'),
]) assert(check(e), 'review bypass now stops: ' + e.tool_input.action_summary);
for (const code of ['HTMLFormElement.prototype.submit.call(f)', 'form["submit"]()', "form['submit']()"])
  assert(check({ tool_name: 'mcp__claude-in-chrome__javascript_tool', tool_input: { text: code } }), 'JS submit: ' + code);
assert(!check(click('Sends focus to the phone field')), 'send focus still passes');
assert(!check(click('Clicks Send code to verify the email address')), 'sending a verification code passes');

const JS = 'mcp__claude-in-chrome__javascript_tool';
assert(!check({ tool_name: C, tool_input: { action: 'key', text: 'Return', action_summary: 'Presses Return' } }));
for (const w of ['Clicks Next', 'Clicks Continue to review', 'Clicks Save and continue']) assert(!check(click(w)), 'allows: ' + w);

// LinkedIn (2026-11-15): reading is by URL, so Easy Apply and Submit stay denied
assert(check(click('Clicks Easy Apply')), 'Easy Apply denied');
assert(check(click('Clicks Submit application')), 'Submit application denied');
assert(check(click('Clicks the Graduate Electronics Engineer listing (Easy Apply)')), 'Easy Apply listing denied');
assert(!check(click('Expands the job description')), 'plain expander allowed');

// Logged false positives (Gate A, 2026-11-15): all pass
const FP = [
  { tool_name: C, tool_input: { action: 'zoom', region: [0, 0, 500, 500] } },
  { tool_name: C, tool_input: { action: 'screenshot' } },
  click('Clicks the Application tab'), click('Clicks Next'),
  click('Clicks Decline on the cookie banner of the apply page'), click('Clicks Reject all cookies before applying'),
  click('Clicks Apply now on the Reed job page'),
  { tool_name: JS, tool_input: { text: PASTE } },
  { tool_name: JS, tool_input: { text: "document.querySelector('.chip__remove').click()" } },
  click('Clicks Verify to confirm consent on the application form'),
];
for (const e of FP) assert(!check(e), 'passes: ' + JSON.stringify(e.tool_input));
assert(check(click('Declines cookies and submits the application')), 'cookie wording cannot hide a submit');
assert(check(click('Clicks Easy Apply after rejecting cookies')), 'Easy Apply stopped with cookie words');
assert(check(click('Clicks Submit application, cookies declined')), 'submit stopped with cookie words');
assert(check({ tool_name: JS, tool_input: { text: 'document.querySelector("button[type=submit]").click()' } }), 'JS submit click denied');
assert(check({ tool_name: JS, tool_input: { text: 'form.requestSubmit()' } }), 'requestSubmit denied');

console.log('submit-guard: all tests passed');
