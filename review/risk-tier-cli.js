import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { riskTier } from './risk-tier.js';

const RISK_PATHS = '.github/risk-paths';
const RISK_LABEL = /^risk: (low|medium|high)$/;

function lines(text = '') {
  return text.split('\n').map((line) => line.trim()).filter((line) => line !== '');
}

function gitSucceeds(...args) {
  try {
    execFileSync('git', args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function projectHighPathsOn(baseRef) {
  if (!gitSucceeds('cat-file', '-e', `${baseRef}:${RISK_PATHS}`)) return [];
  const file = execFileSync('git', ['show', `${baseRef}:${RISK_PATHS}`], { encoding: 'utf8' });
  return lines(file).filter((line) => !line.startsWith('#'));
}

function tierFromLabels(labels) {
  return labels.map((label) => label.match(RISK_LABEL)?.[1]).find(Boolean);
}

const baseRef = process.env.BASE_REF;
if (!gitSucceeds('rev-parse', '--verify', '--quiet', `${baseRef}^{commit}`)) {
  console.log(`::error::No base branch ${baseRef} to read ${RISK_PATHS} from`);
  process.exit(1);
}

const tier = riskTier({
  files: lines(process.env.CHANGED_FILES),
  projectHighPaths: projectHighPathsOn(baseRef),
  currentTier: tierFromLabels(lines(process.env.CURRENT_LABELS)),
});

console.log(`risk: ${tier}`);
appendFileSync(process.env.GITHUB_OUTPUT, `tier=${tier}\n`);
