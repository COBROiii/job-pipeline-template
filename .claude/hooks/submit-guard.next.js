// Submit guard (PreToolUse, browser tools): deny any click/keypress/script that looks like a submit.
// D1 (2026-11-19): agents never submit. They fill to the pre-submit stop; after their yes to the
// rule-1 question the user clicks Submit themself. So there is no approval token.
// shortcut: judges clicks by their action_summary, since a coordinate or ref says
// nothing about the button; a mislabelled click can slip through. Rule 1 stays the real rule.

// NEXT (2026-11-09, everything except submits is allowed, consent ticks included):
// only phrases that really mean "send the application" count; bare confirm/finish/complete don't.
// SEND (2026-11-19 review): any send is a submit, except sending a code/OTP/verification or focus.
const SUBMIT = /\bsubmit\w*|\bfinali[sz]\w*|\bsend(?:s|ing)?\b(?!\s+(?:a\s+|the\s+|new\s+)?(?:code|otp|verification|focus))|\b(?:finish(?:es)?|complete[sd]?)\s+(?:and\s+\w+\s+)?(?:the\s+|my\s+|this\s+)?(?:application|submission)\b|\bconfirm(?:s|ing)?\s+(?:and\s+)?(?:submit\w*|send\w*|the\s+application|application)\b|\bplaces?\s+(?:the\s+)?order\b/i;
// PROPOSED 2026-11-09: "apply" alone is no longer a submit word. A click whose summary says it
// OPENS or STARTS the application form (an entry button such as Apply now) passes; any other
// click mentioning apply is still stopped. Consent/terms ticks stay the user's (not loosened).
const APPLY = /\bapply\w*|\bapplies\b/i;
const ENTRY = /\b(opens?|starts?|begins?|navigates? to)\b[^.]*\b(application|apply|form)\b/i;
// ENTRY LABELS (2026-11-15): a click that names an entry button ("Apply for this job",
// "Apply now", "Apply here") passes even when the summary doesn't say "opens", unless the summary
// also says it is a final step. A bare "Apply" or "Applies for the job" still stops.
// WORKDAY/SUCCESSFACTORS (2026-11-24 /upgrade): their entry buttons only open the form.
const ENTRY_LABEL = /\bapply\s+(?:now|here|online|today|manually|for\s+(?:this|the|a)\s+(?:job|role|position|vacancy|opportunity|graduate\s+\w+))\b|\buse\s+my\s+last\s+application\b|\bautofill\s+with\s+(?:resume|cv)\b|\bstart\s+(?:my\s+|the\s+|an?\s+)?application\b|\bapply\s+with\s+(?:\w+\s+){0,3}profile\b/i;
const FINAL_STEP = /\b(final|finally|last\s+step|review(?:s|ing)?\s+page|confirm\w*|send\w*|complete\w*|finish\w*|submit\w*)\b/i;
// JOB PAGE (2026-11-26, proposed): an Apply button clicked on the job's own details/description page
// only opens the form (Ocado Greenhouse "Apply" opens an "Apply for role" dialog). Never a final step.
const JOB_PAGE = /\b(?:on|from)\s+(?:the\s+)?(?:\w+\s+)?(?:job|role|vacancy|position)(?:\s+(?:details?|description|posting|listing|advert))?\s+page\b/i;
const entryClick = s => !/\beasy\s*apply\b|\blinkedin\b|\bapplies\b/i.test(s) && (ENTRY.test(s) || ((ENTRY_LABEL.test(s) || (JOB_PAGE.test(s) && !IN_FORM.test(s))) && !FINAL_STEP.test(s)));
// Greenhouse puts the form on the job page: a job-page Apply that mentions fields/answers/filling/bottom is not an entry.
const IN_FORM = /\b(?:fields?|answers?|fill(?:ed|ing)?|bottom|end\s+of)\b/i;
// FILTER (2026-11-26, proposed): "apply" tied to a search filter/sort ("Clicks Select to apply the
// Location filter", Hitachi) is not an application, unless the summary also names the form/application.
const FILTER_APPLY = /\bappl(?:y|ies|ying)\s+(?:\w+\s+){0,4}?(?:filters?|search|sort(?:ing)?)\b/i;
const filterApply = s => FILTER_APPLY.test(s) && !NOT_SEARCH_APPLY.test(s) && !FINAL_STEP.test(s) && !/\b(?:last|summary)\b/i.test(s);
const NOT_SEARCH_APPLY = /\bapplication\b|\bform\b|\banswers?\b|\beasy\s*apply\b|\bfinal\b|\breview\s+page\b|\blinkedin\b/i;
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
// PAGE ADVANCE (2026-11-24 /upgrade; the user overrode "never weaken the guard" for this only): a click
// naming a page-advance label passes even if it says "this page"/"step"/"finish the section", unless
// it also names any submit (SUBMIT, send, confirm, final, review page, order, Easy Apply, "to apply").
// Review 2026-11-24: the advance word must never outrank submit wording ("Continue to send your application").
const ADVANCE = /\bsave\s*(?:&|and)\s*(?:continue|next)\b|\bcontinu(?:e|es|ing)\b|\bnext(?:\s+step)?\b|\bproceed\w*/i;
const NOT_ADVANCE = /\bsubmit\w*|\bfinal\w*|\breview\s+page\b|\bsend\w*|\bconfirm\w*|\bplaces?\s+(?:the\s+)?order\b|\beasy\s*apply\b|\bapplies\b|\bapply\b(?!\s+(?:page|form|portal|flow|process)\b)/i;
const SECTION = /\b(?:application|submission)\s+(?:section|step|page)\b/gi; // "finish the application section" is a page
const pageAdvance = s => ADVANCE.test(s) && !NOT_ADVANCE.test(s) && !SUBMIT.test(s.replace(SECTION, 'section'));
// ...and an advance clicked ON the review/summary/confirmation/last page is the submit (going TO it is fine).
// 2026-11-26 (proposed): "step N of N" counts as ON the last step unless it is the destination
// ("Next to go to step 7 of 7" passes; "Next on step 7 of 7" and a bare "step 7 of 7" still stop).
const ON_FINAL = /\b(?:on|from)\s+(?:the\s+)?['"]?(?:final|last|review|summary|confirm\w*)\b|\blast\s+step\b|(?<!\b(?:to|into|towards?|reach\w*)\s+(?:the\s+)?)\bstep\s+(\d+)\s+of\s+\1\b/i;
const CLICKS = new Set(['left_click', 'right_click', 'double_click', 'triple_click']);

// Returns '' (fine), 'nosummary' (a click with no action_summary) or 'submit'.
function risky(name, input) {
  input = input || {};
  name = String(name).split('__').pop();
  if (name === 'browser_batch') return 'submit'; // nested batches are not allowed: fail closed
  if (name === 'computer') {
    const summary = String(input.action_summary ?? '').trim();
    if (CLICKS.has(input.action)) {
      if (!summary) return 'nosummary';
      if (ADVANCE.test(summary) && ON_FINAL.test(summary)) return 'submit';
      if (cookieDecline(summary) || pageAdvance(summary)) return '';
      if (SUBMIT.test(summary)) return searchSubmit(summary) ? '' : 'submit';
      return APPLY.test(summary) && !entryClick(summary) && !outbound(summary) && !filterApply(summary) ? 'submit' : '';
    }
    if (input.action === 'key') return SUBMIT.test(summary) && !searchSubmit(summary) ? 'submit' : ''; // Enter alone is fine (2026-11-09); a summary naming a submit stops
    return '';
  }
  if (name === 'javascript_tool' || name === 'javascript_exec') {
    const code = String(input.text ?? '');
    // FLOWCV (2026-11-15): string literals of 80+ characters are pasted prose (a cover letter),
    // not selectors or button labels, so they don't count as naming a submit/apply button.
    const logic = code.replace(/(["'`])(?:\\.|(?!\1)[^\\]){80,}\1/g, '""');
    const names = SUBMIT.test(logic) || APPLY.test(logic) || /type\s*=\s*['"]?submit/i.test(logic);
    return /requestSubmit|\.submit\s*\(|\.submit\s*\.\s*(?:call|apply)\b|\[\s*['"]submit['"]\s*\]/i.test(code) || (/dispatchEvent|\.click\s*\(/.test(code) && names) ? 'submit' : '';
  }
  return '';
}

// A submit anywhere in a batch outranks a missing summary.
function reason(event) {
  const input = event.tool_input || {};
  if ('actions' in input && !Array.isArray(input.actions)) return 'submit'; // malformed batch: fail closed
  const steps = Array.isArray(input.actions) ? input.actions : [{ name: event.tool_name, input }];
  const found = steps.map(s => (s ? risky(s.name, s.input) : 'submit'));
  return found.includes('submit') ? 'submit' : found.includes('nosummary') ? 'nosummary' : '';
}
const check = event => reason(event) !== '';

const deny = reason => JSON.stringify({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
});

function handle(event) {
  const why = event.hook_event_name === 'PreToolUse' ? reason(event) : '';
  if (!why) return '';
  if (why === 'nosummary') return deny('This click has no action_summary, so the guard cannot tell what it is. Add an action_summary quoting the button label verbatim (e.g. "Clicks \'Save & Continue\' to go to page 2") and retry once. Never call a page advance submit/finish/complete. If it is the final Submit, stop: the user clicks it themself (rule 1).');
  return deny('Looks like a submit. Agents never submit (rule 1): stop at the pre-submit page and report it. the user clicks Submit themself after their yes. Do not retry, reword the action summary or use another route.');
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
    try { process.stdout.write(handle(event)); } catch {
      process.stdout.write(deny('Submit guard could not judge this action: stop and ask the user.'));
    }
  });
}

module.exports = { check, reason, handle };
