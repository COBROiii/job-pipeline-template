// Submit guard, two hook events:
// - UserPromptSubmit: when the user answers yes and the last Claude turn asked
//   "Submit <Company> — <Role> now?", write a one-use approval valid for 10 minutes.
// - PreToolUse (browser tools): deny any click/keypress/script that looks like a submit,
//   unless that approval exists; it is used up by the first submit it lets through.
// "ask" is not used: auto mode approved it without prompting (tested 2026-10-24).
// shortcut: judges clicks by their action_summary, since a coordinate or ref says
// nothing about the button; a mislabelled click can slip through. Rule 1 stays the real rule.

const fs = require('fs');
const path = require('path');
const os = require('os');

const TOKEN = path.join(__dirname, '.submit-approved');
const TOKEN_MS = 10 * 60 * 1000;
// NEXT (2026-11-09everything except submits is allowed, consent ticks included):
// only phrases that really mean "send the application" count; bare send/confirm/finish/complete don't.
const SUBMIT = /\bsubmit\w*|\bfinali[sz]\w*|\bsends?\s+(?:the\s+|my\s+|this\s+)?(?:application|form|it)\b|\b(?:finish(?:es)?|complete[sd]?)\s+(?:and\s+\w+\s+)?(?:the\s+|my\s+|this\s+)?(?:application|submission)\b|\bconfirm(?:s|ing)?\s+(?:and\s+)?(?:submit\w*|send\w*|the\s+application|application)\b|\bplaces?\s+(?:the\s+)?order\b/i;
// PROPOSED 2026-11-09: "apply" alone is no longer a submit word. A click whose summary says it
// OPENS or STARTS the application form (an entry button such as Apply now) passes; any other
// click mentioning apply is still stopped. Consent/terms ticks stay the user's (not loosened).
const APPLY = /\bapply\w*|\bapplies\b/i;
const ENTRY = /\b(opens?|starts?|begins?|navigates? to)\b[^.]*\b(application|apply|form)\b/i;
// ENTRY LABELS (2026-11-15): a click that names an entry button ("Apply for this job",
// "Apply now", "Apply here") passes even when the summary doesn't say "opens", unless the summary
// also says it is a final step. A bare "Apply" or "Applies for the job" still stops.
const ENTRY_LABEL = /\bapply\s+(?:now|here|online|today|for\s+(?:this|the|a)\s+(?:job|role|position|vacancy|opportunity|graduate\s+\w+))\b/i;
const FINAL_STEP = /\b(final|finally|last\s+step|review(?:s|ing)?\s+page|confirm\w*|send\w*|complete\w*|finish\w*|submit\w*)\b/i;
const entryClick = s => !/\beasy\s*apply\b/i.test(s) && (ENTRY.test(s) || (ENTRY_LABEL.test(s) && !FINAL_STEP.test(s)));
// NIGHT (2026-11-11): while inbox/lock.md says "mode: night" on this machine nobody is watching and the
// run only reads forms, so the guard also stops anything that could send, post, connect or finish.
const LOCK = path.join(__dirname, '..', '..', 'inbox', 'lock.md');
const NIGHT_WORDS = /\b(send\w*|post\w*|publish\w*|shar(?:e|es|ing)|connect\w*|invit\w*|repl(?:y|ies|ying)|messag\w*|confirm\w*|finish\w*|done|pay\w*|purchas\w*|buy\w*|accept\w*|agree\w*|complete\w*|order\w*)\b/i;
function isNight() {
  try {
    const t = fs.readFileSync(LOCK, 'utf8');
    return /mode:\s*night/i.test(t) && t.includes('machine: ' + os.hostname());
  } catch { return false; }
}
// COOKIE (2026-11-15): declining cookies on an apply page passes unless the summary also names a submit.
const cookieDecline = s => /\bcookies?\b/i.test(s) && /\b(declin|reject)\w*/i.test(s) && !SUBMIT.test(s) && !/\beasy\s*apply\b|\bclicks?\s+(?:the\s+)?apply\b|\bapplies\b/i.test(s);
const CLICKS = new Set(['left_click', 'right_click', 'double_click', 'triple_click']);
// The real question names a company; "<" excludes the template text quoted in rules and plans.
const QUESTION = /\bSubmit [^<\n]{1,160}\bnow\?/;

function risky(name, input = {}, night = false) {
  name = String(name).split('__').pop();
  if (name === 'computer') {
    const summary = input.action_summary || '';
    if (CLICKS.has(input.action)) return !summary || (!cookieDecline(summary) && ((night && NIGHT_WORDS.test(summary)) || SUBMIT.test(summary) || (APPLY.test(summary) && !entryClick(summary))));
    if (input.action === 'key') return SUBMIT.test(summary) || (night && (/\b(enter|return)\b/i.test(input.text || '') || NIGHT_WORDS.test(summary))); // NEXT: Enter alone is fine; only a summary naming a submit stops
    return false;
  }
  if (name === 'javascript_tool' || name === 'javascript_exec') {
    const code = input.text || '';
    // FLOWCV (2026-11-15): string literals of 80+ characters are pasted prose (a cover letter),
    // not selectors or button labels, so they don't count as naming a submit/apply button.
    const logic = code.replace(/(["'`])(?:\\.|(?!\1)[^\\]){80,}\1/g, '""');
    const names = SUBMIT.test(logic) || APPLY.test(logic) || /type\s*=\s*['"]?submit/i.test(logic);
    if (night && /\.click\s*\(|dispatchEvent|\.submit\s*\(|requestSubmit|fetch\s*\(|XMLHttpRequest|sendBeacon/.test(code)) return true;
    return /requestSubmit|\.submit\s*\(/i.test(code) || (/dispatchEvent|\.click\s*\(/.test(code) && names);
  }
  return false;
}

function check(event, night = isNight()) {
  const input = event.tool_input || {};
  const steps = Array.isArray(input.actions) ? input.actions : [{ name: event.tool_name, input }];
  return steps.some(s => risky(s.name, s.input, night));
}

const isYes = prompt => /^\s*(yes|y|submit)([\s,.!]+(submit|please|go ahead))*( it| now)?[\s.!]*$/i.test(prompt || '');

// What Claude asked the user in one transcript entry: message text and the question fields of
// the app's next-step box and AskUserQuestion. Never thinking or other tool inputs (a file
// being written can contain the question).
function shown(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map(b => {
    if (b.type === 'text') return b.text;
    if (b.type !== 'tool_use' || !b.input) return '';
    return [b.input.ask, ...(b.input.questions || []).map(q => q.question)].filter(Boolean).join('\n');
  }).join('\n');
}

const fromUser = entry => {
  const c = entry.message && entry.message.content;
  return typeof c === 'string' || (Array.isArray(c) && !c.some(b => b.type === 'tool_result'));
};

// True if Claude's turn just before the user's message asked the submit question.
function askedToSubmit(transcriptPath) {
  let lines;
  try { lines = fs.readFileSync(transcriptPath, 'utf8').trim().split('\n'); } catch { return false; }
  let inTurn = false;
  for (let i = lines.length - 1; i >= 0; i--) {
    let entry;
    try { entry = JSON.parse(lines[i]); } catch { continue; }
    if (entry.type === 'assistant') {
      inTurn = true;
      if (QUESTION.test(shown(entry.message && entry.message.content))) return true;
    } else if (entry.type === 'user' && inTurn && fromUser(entry)) {
      return false;
    }
  }
  return false;
}

function useApproval() {
  try {
    const fresh = Date.now() - fs.statSync(TOKEN).mtimeMs < TOKEN_MS;
    fs.unlinkSync(TOKEN);
    return fresh;
  } catch { return false; }
}

const deny = reason => JSON.stringify({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
});

function handle(event) {
  if (event.hook_event_name === 'UserPromptSubmit') {
    if (isYes(event.prompt) && askedToSubmit(event.transcript_path)) fs.writeFileSync(TOKEN, String(Date.now()));
    return '';
  }
  if (!check(event) || useApproval()) return '';
  return deny('Looks like a submit: stop and ask the user. Do not retry, reword the action summary or use another route.');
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

module.exports = { check, isYes, askedToSubmit, handle, TOKEN };
