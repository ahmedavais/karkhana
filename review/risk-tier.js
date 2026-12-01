import { posix } from 'node:path';

const TIERS = ['low', 'medium', 'high'];

const HIGH_RISK_PATHS = [
  '.github/workflows/**',
  '.github/actions/**',
  '.github/risk-paths',
  '**/wrangler.*',
  '**/netlify.toml',
  '**/vercel.json',
  '**/Dockerfile',
  '**/.claude/**',
  '**/.agents/**',
  '**/renovate.json',
  'default.json',
  '**/AGENTS.md',
  '**/CLAUDE.md',
  '**/REVIEW.md',
  '**/.jscpd.json',
  '**/.habit-hooks/**',
  '**/vitest*.config.*',
  '**/playwright.config.*',
  '**/pytest.ini',
  '**/eslint.config.*',
  '**/.eslintrc*',
];

const SENSITIVE_NAME = /(^|[-_.])(o?auth|secrets?|tokens?|credentials?|keychain|billing|payments?)([-_.]|$)/i;
const INSTALL_OR_RELEASE_SCRIPT = /^(install|release)\b/i;

const LOW_RISK_PATHS = ['openspec/**', '**/content/**'];
const LOW_RISK_EXTENSIONS = new Set([
  '.md', '.mdx', '.txt', '.rst', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif', '.ico',
]);

function matchesAny(file, globs) {
  return globs.some((glob) => posix.matchesGlob(file, glob));
}

function isHighRisk(file, projectHighPaths) {
  const segments = file.split('/');
  return (
    matchesAny(file, HIGH_RISK_PATHS) ||
    matchesAny(file, projectHighPaths) ||
    segments.some((segment) => SENSITIVE_NAME.test(segment)) ||
    INSTALL_OR_RELEASE_SCRIPT.test(segments.at(-1))
  );
}

function isLowRisk(file) {
  return matchesAny(file, LOW_RISK_PATHS) || LOW_RISK_EXTENSIONS.has(posix.extname(file).toLowerCase());
}

function tierOfChange(files, projectHighPaths) {
  if (files.some((file) => isHighRisk(file, projectHighPaths))) return 'high';
  if (files.length > 0 && files.every(isLowRisk)) return 'low';
  return 'medium';
}

function higherOf(tier, otherTier) {
  return TIERS.indexOf(otherTier) > TIERS.indexOf(tier) ? otherTier : tier;
}

export function riskTier({ files, projectHighPaths, currentTier }) {
  return higherOf(tierOfChange(files, projectHighPaths), currentTier);
}
