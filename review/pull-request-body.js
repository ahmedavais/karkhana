const SECTIONS = ['Testing', 'Risk', 'How to revert'];
const HEADING = /^#{1,6}\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;
const COMMENT = /<!--[\s\S]*?(-->|$)/g;

function sectionsOf(body) {
  const sections = new Map();
  let current;
  let fence;
  for (const line of body.replaceAll('\r\n', '\n').replace(COMMENT, '').split('\n')) {
    const fenceMark = line.match(FENCE)?.[1];
    if (fenceMark && (!fence || fence === fenceMark)) fence = fence ? undefined : fenceMark;
    const heading = !fence && !fenceMark && line.match(HEADING);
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
