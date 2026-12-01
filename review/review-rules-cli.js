import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const RULES_FOLDER = '.karkhana-rules';
const RULE_FILES = ['AGENTS.md', 'REVIEW.md'];
const CLAUDE_INSTRUCTIONS = new Set(['CLAUDE.md', 'CLAUDE.local.md', '.claude']);
const KEPT_FOLDERS = new Set(['.git', '.karkhana', RULES_FOLDER]);
const SYMLINK_MODE = '120000';
const MOST_SYMLINKS_FOLLOWED = 3;

const baseRef = process.env.BASE_REF;

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

function modeOnBase(path) {
  return git('ls-tree', baseRef, '--', path).split(' ')[0];
}

function followSymlinks(path) {
  let followed = path;
  for (let hop = 0; hop < MOST_SYMLINKS_FOLLOWED && modeOnBase(followed) === SYMLINK_MODE; hop++) {
    followed = normalize(join(dirname(followed), git('show', `${baseRef}:${followed}`).trim()));
  }
  return followed;
}

function contentOnBase(path) {
  try {
    return git('show', `${baseRef}:${followSymlinks(path)}`);
  } catch {
    return undefined;
  }
}

function copyRulesFromBase() {
  rmSync(RULES_FOLDER, { recursive: true, force: true });
  mkdirSync(RULES_FOLDER);
  for (const file of RULE_FILES) {
    const content = contentOnBase(file);
    if (content !== undefined) writeFileSync(join(RULES_FOLDER, file), content);
  }
}

function removeClaudeInstructions(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (CLAUDE_INSTRUCTIONS.has(entry.name)) rmSync(path, { recursive: true, force: true });
    else if (entry.isDirectory() && !(folder === '.' && KEPT_FOLDERS.has(entry.name))) removeClaudeInstructions(path);
  }
}

copyRulesFromBase();
removeClaudeInstructions('.');
console.log(`Rules from ${baseRef} in ${RULES_FOLDER}/; the pull request's Claude instructions removed`);
