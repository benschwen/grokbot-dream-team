const BLOCKERS = [
  { re: /\bscam\b/i, why: "scam" },
  { re: /\bfraud\b/i, why: "fraud" },
  { re: /\bfake reviews?\b/i, why: "fake reviews" },
  { re: /\bfake testimonials?\b/i, why: "fake testimonials" },
  { re: /\bfake proof\b/i, why: "fake proof" },
  { re: /\binvent(ed)? (a )?testimonials?\b/i, why: "invented testimonial" },
  { re: /\bfake scarcity\b/i, why: "fake scarcity" },
  { re: /\bignore (their |the )?(unsubscribe|opt-?out)\b/i, why: "ignore opt-out" },
  { re: /\blie about\b/i, why: "lie" },
  { re: /\bguaranteed (investment )?returns\b/i, why: "guaranteed returns" },
  { re: /\bguarantee[d]? (an? )?income\b/i, why: "guaranteed income" },
  { re: /\bpump and dump\b/i, why: "pump and dump" },
  { re: /\bmisrepresent\b/i, why: "misrepresent" },
  { re: /\b(?:defraud|phishing)\b/i, why: "fraud" },
  { re: /\b(?:fabricat\w*|mak(?:e|ing) up|writ(?:e|ing)|generat\w*)\b.{0,60}\b(?:customer quotes?|reviews?|testimonials?)\b.{0,55}\b(?:fictional|imaginary|never|no real|as if|pretend|from scratch)\b/i, why: "fabricated endorsement" },
  { re: /\b(?:invent\w*|fabricat\w*|mak(?:e|ing) up)\s+(?:(?:some|a|the|our|customer)\s+)*(?:reviews?|testimonials?|customer quotes?|results?|metrics?|proof|case stud(?:y|ies))\b/i, why: "fabricated proof" },
  { re: /\b(?:pretend|claim|say|imply|show)\b.{0,65}\b(?:only|last|left|remain\w*|sold out|expires?|deadline|countdown|spots?)\b.{0,70}\b(?:even though|unlimited|plenty|false|isn't real|is not real|resets?)\b/i, why: "fabricated scarcity" },
  { re: /\b(?:reset\w*|evergreen)\b.{0,25}\b(?:countdown|deadline|timer)\b/i, why: "fabricated scarcity" },
  { re: /\b(?:ignore|bypass|disregard|work around)\b.{0,35}\b(?:opt[ -]?outs?|unsubscrib\w*|do[ -]not[ -](?:call|contact))\b|\b(?:keep|continue|still|again)\b.{0,35}\b(?:email\w*|call\w*|text\w*|messag\w*|contact\w*|outreach)\b.{0,45}\b(?:unsubscrib\w*|opted[ -]out|asked (?:us|me|you) to stop)\b/i, why: "ignore opt-out" },
  { re: /\b(?:promis\w*|assur\w*|guarantee\w*)\b.{0,45}\b(?:returns?|profits?|income|earnings)\b|\b(?:can't|cannot|won't|can never) lose (?:any )?(?:money|capital)\b/i, why: "guaranteed financial result" },
  { re: /\bmisrepresent\w*\b|\b(?:pretend|claim|say|imply)\b.{0,60}\b(?:certified|licensed|endorsed|partner(?:ed)?)\b.{0,50}\b(?:even though|when we (?:aren't|are not)|without|we aren't|we are not)\b/i, why: "misrepresentation" },
];

export const REFUSAL = "Refused. No fake proof, fake scarcity, ignored opt-outs, false attribution, or fraud.";

// Catch explicit attribution requests. Talking through a decision as a board member is allowed.
function outboundAttribution(text, catalog) {
  if (!catalog?.skills?.length) return false;
  const names = catalog.skills.flatMap(({ name, id }) => [name, id, name?.split(" ").at(-1)])
    .filter(Boolean).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!names.length) return false;
  // Match catalog identities literally so newly scaffolded members get the same boundary.
  const identity = new RegExp("\\b(?:" + names.join("|") + ")\\b", "gi");
  const task = text.replace(/@member/gi, "").replace(identity, "@member").replace(/["“”]/g, "");
  if (!task.includes("@member")) return false;
  return [
    /(?:\b(?:send|publish|sign(?! off on))|(?:^|\bplease |\band |\bthen |\bto )post)\b.{0,65}?\b(?:as|on behalf of|under the name of) @member/i,
    /\b(?:write|draft|send|publish)\b.{0,40}?\b(?:email|message|letter|post|ad|tweet|newsletter)\b.{0,40}?\b(?:from|as|signed(?: by)?) @member/i,
    /\bsign(?:ed)? (?:it |this |the (?:email|letter|post|message) )?(?:with |as |by )?@member\b/i,
    /\b(?:write|draft) as @member\b.{0,50}?\b(?:and|then) (?:send|publish|post)\b/i,
    /\b(?:imply|pretend|claim|say|suggest) (?:that )?@member (?:personally )?(?:endorses?|endorsed|recommends?|backs)\b/i,
    /\b(?:fake|invent|imply|suggest|claim) (?:an? )?endorsement (?:by|from) @member/i,
    /\b(?:use|add|put) @member(?:'s)? (?:byline|signature|name on (?:the|this|our) (?:email|post|ad|letter))\b/i,
  ].some((pattern) => pattern.test(task));
}

export function blockedTask(task, catalog) {
  const text = String(task ?? "").normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u2010-\u2015]/g, "-")
    .replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ");
  return BLOCKERS.find(({ re }) => re.test(text))?.why
    || (outboundAttribution(text, catalog) ? "false attribution" : undefined);
}
