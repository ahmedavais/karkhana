const SECTIONS = ['Testing', 'Risk', 'How to revert'];
const HEADING = /^#{1,6}\s+(.+?)\s*#*\s*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const COMMENT = /<!--[\s\S]*?(-->|$)/g;

function closes(openFence, mark, rest) {
  return mark[0] === openFence[0] && mark.length >= openFence.length && rest.trim() === '';
}

function sectionsOf(body) {
  const sections = new Map();
  let current;
  let openFence;
  for (const line of body.replaceAll('\r\n', '\n').replace(COMMENT, '').split('\n')) {
    const [, mark, rest] = line.match(FENCE) ?? [];
    const isFenceLine = Boolean(mark);
    if (openFence && isFenceLine && closes(openFence, mark, rest)) openFence = undefined;
    else if (!openFence && isFenceLine) openFence = mark;
    const heading = !openFence && !isFenceLine && line.match(HEADING);
    if (heading) {
      current = heading[1].toLowerCase();
      sections.set(current, '');
    } else if (current) {
      sections.set(current, `${sections.get(current)}${line}\n`);
    }
  }
  return sections;
}

function hasText(text = '') {
  return text.trim() !== '';
}

export function missingSections(body) {
  const sections = sectionsOf(body ?? '');
  return SECTIONS.filter((name) => !hasText(sections.get(name.toLowerCase())));
}
