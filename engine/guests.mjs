// Match whole names in an episode title or an interview request. Mentions are
// leads for a reviewer, never evidence that anyone said or endorsed anything.
function normalize(text) {
  return ' ' + text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
}

export function guestIds(skills, text, host) {
  const line = normalize(text);
  return skills.filter(member => member.id !== host &&
    [member.name, ...(member.aliases || [])].some(name => name && line.includes(normalize(name)))
  ).map(member => member.id);
}
