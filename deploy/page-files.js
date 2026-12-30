import { cpSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PAGE_FILES = '_astro';

export function addPageFiles(from, to) {
  const added = pageFilesIn(from).filter((file) => !existsSync(join(to, file)));
  for (const file of added) cpSync(join(from, file), join(to, file));
  return added.map((file) => `/${file}`);
}

function pageFilesIn(release) {
  const folder = join(release, PAGE_FILES);
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(release.length + 1))
    .sort();
}
