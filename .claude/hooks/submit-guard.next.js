// Submit guard (PreToolUse, browser tools): deny any click/keypress/script that looks like a submit.
// D1 (2026-11-19): agents never submit. They fill to the pre-submit stop; after their yes to the
// rule-1 question the user clicks Submit themself. So there is no approval token and no UserPromptSubmit half.
// shortcut: judges clicks by their action_summary, since a coordinate or ref says
// nothing about the button; a mislabelled click can slip through. Rule 1 stays the real rule.

// NEXT (2026-11-09: everything except submits is allowed, consent ticks included):
// only phrases that really mean "send the application" count; bare confirm/finish/complete don't.
// SEND (2026-11-19 review): any send is a submit, except sending a code/OTP/verification or focus.
const SUBMIT = /\bsubmit\w*|\bfinali[sz]\w*|\bsend(?:s|ing)?\b(?!\s+(?:a\s+|the\s+|new\s+)?(?:code|otp|verification|focus))|\b(?:finish(?:es)?|complete[sd]?)\s+(?:and\s+\w+\s+)?(?:the\s+|my\s+|this\s+)?(?:application|submission)\b|\bconfirm(?:s|ing)?\s+(?:and\s+)?(?:submit\w*|send\w*|the\s+application|application)\b|\bplaces?\s+(?:the\s+)?order\b/i;
// PROPOSED 2026-11-09: "apply" alone is no longer a submit word. A click whose summary says it
// OPENS or STARTS the application form (an entry button such as Apply now) passes; any other
// click mentioning apply is still stopped. Consent/terms ticks stay your (not loosened).
const APPLY = /\bapply\w*|\bapplies\b/i;
const ENTRY = /\b(opens?|starts?|begins?|navigates? to)\b[^.]*\b(application|apply|form)\b/i;
// ENTRY LABELS (2026-11-15): a click that names an entry button ("Apply for this job",
// "Apply now", "Apply here") passes even when the summary doesn't say "opens", unless the summary
// also says it is a final step. A bare "Apply" or "Applies for the job" still stops.
const ENTRY_LABEL = /\bapply\s+(?:now|here|online|today|for\s+(?:this|the|a)\s+(?:job|role|position|vacancy|opportunity|graduate\s+\w+))\b/i;
const FINAL_STEP = /\b(final|finally|last\s+step|review(?:s|ing)?\s+page|confirm\w*|send\w*|complete\w*|finish\w*|submit\w*)\b/i;
const entryClick = s => !/\beasy\s*apply\b/i.test(s) && (ENTRY.test(s) || (ENTRY_LABEL.test(s) && !FINAL_STEP.test(s)));
// COOKIE (2026-11-15): declining cookies on an apply page passes unless the summary also names a submit.
const cookieDecline = s => /\bcookies?\b/i.test(s) && /\b(declin|reject)\w*/i.test(s) && !SUBMIT.test(s) && !/\beasy\s*apply\b|\bclicks?\s+(?:the\s+)?apply\b|\bapplies\b/i.test(s);
// FALSE POSITIVES (2026-11-19): a submit word passes only when it is tied to a search or picker
// ("submits the job search", "submit the Field of Study search"), and nothing else in the summary
// names a submit or the form. Plain search/pagination clicks never needed this (no submit word).
const SEARCH_SUBMIT = /\bsubmit\w*\s+(?:\w+\s+){0,4}?(?:search|selection|picker|query|filters?)\b/i;
const NOT_SEARCH = /\bapplication\b|\bform\b|\banswers?\b|\beasy\s*apply\b|\bfinal\b|\breview\s+page\b/i;
const searchSubmit = s => SEARCH_SUBMIT.test(s) && !NOT_SEARCH.test(s) && !SUBMIT.test(s.replace(SEARCH_SUBMIT, ''));
// An aggregator's Apply link that only opens the employer's page (an interstitial, or a link that
// opens/goes/redirects to the employer or an external site). Never "applies", Easy Apply, LinkedIn
// (rule 3) or a final step.
const OUT_VERB = /\b(?:opens?|goes|go|going|navigates?|follows?|redirects?|leads?|link)\b[^.]*\b(?:employer|external)\b/i;
const outbound = s => (/\binterstitial\b/i.test(s) || OUT_VERB.test(s)) && !/\bapplies\b|\beasy\s*apply\b|\blinkedin\b/i.test(s) && !FINAL_STEP.test(s);
const CLICKS = new Set(['left_click', 'right_click', 'double_click', 'triple_click']);

function risky(name, input = {}) {
  name = String(name).split('__').pop();
  if (name === 'computer') {
    const summary = input.action_summary || '';
    if (CLICKS.has(input.action)) {
      if (!summary) return true;
      if (cookieDecline(summary)) return false;
      if (SUBMIT.test(summary)) return !searchSubmit(summary);
      return APPLY.test(summary) && !entryClick(summary) && !outbound(summary);
    }
    if (input.action === 'key') return SUBMIT.test(summary) && !searchSubmit(summary); // Enter alone is fine ; a summary naming a submit stops
    return false;
  }
  if (name === 'javascript_tool' || name === 'javascript_exec') {
    const code = input.text || '';
    // FLOWCV (2026-11-15): string literals of 80+ characters are pasted prose (a cover letter),
    // not selectors or button labels, so they don't count as naming a submit/apply button.
    const logic = code.replace(/(["'`])(?:\\.|(?!\1)[^\\]){80,}\1/g, '""');
    const names = SUBMIT.test(logic) || APPLY.test(logic) || /type\s*=\s*['"]?submit/i.test(logic);
    return /requestSubmit|\.submit\s*\(|\.submit\s*\.\s*(?:call|apply)\b|\[\s*['"]submit['"]\s*\]/i.test(code) || (/dispatchEvent|\.click\s*\(/.test(code) && names);
  }
  return false;
}

function check(event) {
  const input = event.tool_input || {};
  const steps = Array.isArray(input.actions) ? input.actions : [{ name: event.tool_name, input }];
  return steps.some(s => risky(s.name, s.input));
}

const deny = reason => JSON.stringify({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
});

function handle(event) {
  if (event.hook_event_name !== 'PreToolUse' || !check(event)) return '';
  return deny('Looks like a submit. Agents never submit (rule 1): stop at the pre-submit page and report it. The user clicks Submit themself after their yes. Do not retry, reword the action summary or use another route.');
}

if (require.main === module) {
  let raw = '';
  process.stdin.on('data', d => (raw += d));
  process.stdin.on('end', () => {
    let event;
    try { event = JSON.parse(raw); } catch {
      process.stdout.write(deny('Submit guard could not read this action: stop and ask the user.'));
      return;
    }
    process.stdout.write(handle(event));
  });
}

module.exports = { check, handle };
