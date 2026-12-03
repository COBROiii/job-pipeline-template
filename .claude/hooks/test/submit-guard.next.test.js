// Run: node .claude/hooks/test/submit-guard.next.test.js
const assert = require('assert');
const { execFileSync } = require('child_process');
const path = require('path');
const { check, handle } = require('../submit-guard.next');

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

// 2026-11-24 dossier (candidats.io, Workday, SuccessFactors and other portals): page advances
// and Workday/SuccessFactors entry buttons pass; true submits still stop.
for (const w of [
  'Clicks Save & Continue', 'Saves this page and continues to the next step of the application',
  'Clicks Save and Continue to complete step 1', 'Apply now to open the application form',
  'Clicks Next to finish the application section', "Clicks 'Save & Continue' to go to page 2",
  "Clicks 'Save and Continue' on step 2 of the Workday form", 'Clicks Save and next on the Personal info page',
  'Clicks Proceed to the Equal opportunities section', 'Clicks Continue on the Supporting questions page',
  'Clicks Next step', 'Clicks Save & Continue on the apply form',
  'Clicks Apply Manually', "Clicks 'Use my last application'", 'Clicks Autofill with Resume',
  'Clicks Start application', 'Clicks Apply with my Indeed profile', 'Clicks Apply now',
  'Clicks Apply to open the application form', 'Clicks the Search button to submit the job search',
  'Clicks next page of the search results',
]) assert(!check(click(w)), 'dossier passes: ' + w);
assert(!check({ tool_name: 'mcp__claude-in-chrome__find', tool_input: { query: 'Submit' } }), 'find passes');
for (const w of [
  'Clicks Submit on the review page', 'Clicks Apply', 'Send application', 'Clicks Send application',
  'Clicks Save & Continue to submit this page', 'Clicks Continue on the final review page',
  'Clicks Next to submit the application', 'Clicks Continue to send the application',
  'Clicks Next on the Easy Apply form', 'Clicks Next to apply', 'Clicks Apply Manually on the final page',
  'Clicks Start application and submit it', 'Clicks Proceed to place order',
]) assert(check(click(w)), 'still stops: ' + w);

// Missing action_summary: still denied, but the message asks for one retry with the label
const BATCH = 'mcp__claude-in-chrome__browser_batch';
const noSum = { hook_event_name: 'PreToolUse', tool_name: BATCH, tool_input: { actions: [
  { name: 'computer', input: { action: 'left_click', ref: 'ref_7' } }] } };
assert(denied(run(noSum)) && /retry once/.test(run(noSum)), 'no summary: deny with retry-once message');
assert(/retry once/.test(run({ hook_event_name: 'PreToolUse', tool_name: C, tool_input: { action: 'left_click', coordinate: [5, 5], action_summary: '  ' } })), 'blank summary counts as missing');
const mixed = { hook_event_name: 'PreToolUse', tool_name: BATCH, tool_input: { actions: [
  { name: 'computer', input: { action: 'left_click', ref: 'ref_7' } },
  { name: 'computer', input: { action: 'left_click', ref: 'ref_9', action_summary: 'Clicks Submit application' } }] } };
assert(denied(run(mixed)) && !/retry once/.test(run(mixed)) && /Do not retry/.test(run(mixed)), 'a submit in the batch outranks a missing summary');
assert(/Do not retry/.test(run({ hook_event_name: 'PreToolUse', ...click('Clicks Submit on the review page') })), 'true submit: no retry');

// Independent review 2026-11-24: advance words must not outrank submit wording; ON_FINAL wider; odd input fails closed
for (const w of [
  'Clicks Proceed to send', 'Clicks Continue to send your application', 'Clicks Continue, which sends it to the employer',
  'Clicks Continue — this sends everything', 'Clicks Proceed and sends my answers', 'Clicks Continue after declaration to send',
  'Clicks Continue to finish the application', 'Clicks Next to finish my application', 'Clicks Continue to complete the application',
  'Clicks Continue - completes the application', 'Clicks Proceed to complete application', 'Clicks Continue to complete submission',
  'Clicks Continue to confirm the application',
  'Clicks Next on the last step', 'Clicks Continue on the summary page', 'Clicks Continue on review', 'Clicks Continue on the Review tab',
  "Clicks Continue on the 'Review' page", 'Clicks Next on step 5 of 5 (Review)', 'Clicks Continue on the review screen',
  'Clicks Continue on the confirmation page', 'Clicks Next on the Review your application page', 'Clicks Continue on final review',
  'Clicks Proceed on the Confirm details step', 'Clicks Apply with LinkedIn profile',
]) assert(check(click(w)), 'review bypass stops: ' + w);
// 2026-12-03 /upgrade: "next to '<label>'" is a position; a real Next on the review step still stops
assert(!check(click("Clicks 'Edit' next to '2. Profile Information' on the Review step to go back to the profile fields")));
assert(!check(click("Clicks 'Back' next to the 'Review' heading")));
for (const w of ["Clicks 'Next' on the Review step", "Clicks 'Next' next to 'Submit' on the review page",
  'Clicks Next to the confirmation on the review page', "Clicks 'Edit' next to 'Submit application'",
]) assert(check(click(w)), 'still stops: ' + w);
// 2026-12-03 /upgrade, after two independent tests (code review + live Chrome): Edit/Back/Previous/Change labels
// pass; vague, positional or finish-type targets and any other click on a final-type page stop.
for (const w of ["Clicks the button next to 'Previous' on the last step","Clicks the main action button next to 'Save for later' on the last page","Clicks the button next to 'Back' on the confirmation page","Clicks the button next to 'Back' on the final page","Clicks the button next to 'Back' on the review step","Clicks the button next to the 'Back' button on step 5 of 5","Clicks button next to 'Back' on step 5 of 5","Clicks the button next to 'Back', step 6 of 6","Clicks the button next to 'Cancel' on the last step","Clicks the button next to 'Edit' on the summary page","Clicks the button next to the 'Back' on the Review and Finish page",
"Clicks the final button next to 'Back' to proceed to the confirmation page","Clicks 'Finish' below the Documents section to complete step 5","Clicks the primary button next to 'Save draft' to move forward","Clicks 'Confirm and continue' at the bottom of the review page","Clicks the last button next to the Search box to go to the next page","Clicks 'Go' to complete the wizard",
"Clicks Confirm on the review page","Clicks Done on the review page","Clicks 'Finish' on the last step","Clicks the button next to 'Back' on the declaration page","Clicks 'Submit application'","Clicks 'Edit' next to 'Submit application'","Clicks 'Back' to send the application","Clicks the blue button at the bottom","Clicks 'Done'"]) assert(check(click(w)), 'vague/final stops: ' + w);
for (const w of ["Clicks 'Edit' next to '2. Profile Information' on the Review step to go back to the profile fields","Clicks 'Edit' next to '1. Contact details' on the review page","Clicks the 'Edit' link next to 'Work Experience' on the review page","Clicks 'Back' to return to step 4","Clicks 'Previous' on the Review step","Clicks the Search button to search the careers site for electronics","Clicks 'Save draft'","Clicks Next to go to step 3","Clicks 'Save & Continue' to go to page 2","Clicks Next to finish the application section","Clicks Continue to the final review page","Clicks Change next to 'Address' on the summary page","Clicks the 'Search' button on Dyson careers","Clicks 'Next' next to the 'Back' button on step 2 of 5"]) assert(!check(click(w)), 'nav passes: ' + w);
for (const w of [
  'Clicks Continue to the final review page', 'Clicks Continue to the review page', 'Clicks Next to finish the application section',
  'Clicks Next on step 2 of 5', 'Clicks Next to confirm the country selection', 'Clicks Continue', 'Clicks Save and Next',
  'Clicks Proceed to the application form', 'Clicks Start my application',
]) assert(!check(click(w)), 'review: still passes: ' + w);
for (const ev of [
  { tool_name: C, tool_input: { action: 'left_click', ref: 'r', action_summary: 7 } },
  { tool_name: BATCH, tool_input: { actions: [null] } },
  { tool_name: BATCH, tool_input: { actions: [{ name: 'computer', input: null }] } },
  { tool_name: BATCH, tool_input: { actions: { name: 'computer' } } },
  { tool_name: BATCH, tool_input: { actions: [{ name: 'browser_batch', input: { actions: [] } }] } },
  { tool_name: JS, tool_input: { text: { a: 1 } } },
]) { let out; try { out = handle({ hook_event_name: 'PreToolUse', ...ev }); } catch (e) { out = 'threw'; }
  assert(out === 'threw' || out === '' || denied(out), 'odd input handled: ' + JSON.stringify(ev.tool_input)); }
for (const ev of [{ tool_name: BATCH, tool_input: { actions: [null] } }, { tool_name: BATCH, tool_input: { actions: { name: 'computer' } } },
  { tool_name: BATCH, tool_input: { actions: [{ name: 'browser_batch', input: { actions: [] } }] } }])
  assert(check(ev), 'fails closed: ' + JSON.stringify(ev.tool_input));
assert.strictEqual(run({ hook_event_name: 'PreToolUse', tool_name: C, tool_input: { action: 'left_click', ref: 'r', action_summary: 7 } }), ''); // judged as "7": no crash
assert.doesNotThrow(() => run({ hook_event_name: 'PreToolUse', tool_name: BATCH, tool_input: { actions: [{ name: 'computer', input: null }] } }));

// 2026-11-26 false positives (proposed fix): these must pass
for (const w of [
  "Clicks 'Next' to try going to step 7 of 7", "Clicks 'Next' to go to step 7 of 7", 'Clicks Next to move into step 5 of 5',
  "Clicks the 'Apply' button on the job details page", 'Clicks Apply on the job page', "Clicks 'Apply' on the Ocado job description page",
  "Clicks 'Select' to apply the Location filter", 'Clicks Select to apply the location filter on the careers search', 'Applies the Country filter',
]) assert(!check(click(w)), 'fix: now passes: ' + w);
// ...and real submits must still stop
for (const w of [
  'Clicks Submit', "Clicks 'Submit application'", 'Clicks Send', 'Clicks Apply on the final review page', 'Clicks Easy Apply',
  "Clicks 'Next' on step 7 of 7", 'Clicks Next (step 7 of 7)', 'Clicks Continue from step 5 of 5', 'Clicks Next on the last step',
  "Clicks the 'Submit' link in the left menu to open the summary page", // Cambridge: stays denied (the user opens it)
  'Clicks Apply on the job page to submit the application', 'Clicks Apply', 'Applies for the job on the job page',
  'Clicks Apply on the LinkedIn job page', 'Clicks Easy Apply on the job page', 'Clicks Apply to apply the filters and submit the application form',
  'Clicks Apply to apply the filter on the application form',
]) assert(check(click(w)), 'fix: still stops: ' + w);

// 2026-11-26 independent review: adversarial loose descriptions of a final "Apply" must stop
for (const w of [
  "Clicks 'Apply' at the bottom of the form on the job page", "Clicks 'Apply' on the job details page after filling all fields",
  "Clicks 'Apply' on the vacancy page with all answers entered", "Clicks 'Apply' on the last page to apply my selection",
  'Clicks Apply to apply my selection',
]) assert(check(click(w)), 'review: still stops: ' + w);

console.log('submit-guard: all tests passed');
