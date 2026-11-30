const SECTIONS = ['Testing', 'Risk', 'How to revert'];
const HEADING = /^#{1,6}\s+(.+?)\s*#*\s*$/;
const TEMPLATE_COMMENT = /<!--[\s\S]*?-->/g;

function sectionsOf(body) {
  const sections = new Map();
  let current;
  for (const line of body.replaceAll('\r\n', '\n').split('\n')) {
    const heading = line.match(HEADING);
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
  return text.replace(TEMPLATE_COMMENT, '').trim() !== '';
}

export function missingSections(body) {
  const sections = sectionsOf(body ?? '');
  return SECTIONS.filter((name) => !hasText(sections.get(name.toLowerCase())));
}
