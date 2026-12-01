import assert from 'node:assert/strict';
import { test } from 'node:test';
import { riskTier } from './risk-tier.js';

function tier(changes = {}) {
  return riskTier({ files: ['src/page.ts'], projectHighPaths: [], currentTier: undefined, ...changes });
}

test('a change to ordinary code is medium', () => {
  assert.equal(tier(), 'medium');
});

test('a change to prose, content, images and OpenSpec alone is low', () => {
  const files = ['README.md', 'docs/guide.mdx', 'src/content/posts/hello.md', 'public/logo.svg', 'openspec/x.yaml'];

  assert.equal(tier({ files }), 'low');
});

test('one ordinary file among docs makes it medium', () => {
  assert.equal(tier({ files: ['README.md', 'src/page.ts'] }), 'medium');
});

for (const file of [
  '.github/workflows/ci.yml',
  '.github/actions/run-claude/action.yml',
  'wrangler.toml',
  'site/wrangler.jsonc',
  'netlify.toml',
  'vercel.json',
  'Dockerfile',
  'scripts/install.sh',
  'scripts/release.ts',
  'src/auth/session.ts',
  'src/lib/secrets.ts',
  'src/api/token-refresh.ts',
  'src/billing.ts',
  'src/payment/checkout.ts',
  '.claude/settings.json',
  'renovate.json',
  'default.json',
  '.github/risk-paths',
  'AGENTS.md',
  'CLAUDE.md',
  'REVIEW.md',
  'site/AGENTS.md',
  '.jscpd.json',
  '.habit-hooks/config.toml',
  'vitest.config.ts',
  'vitest.live.config.ts',
  'playwright.config.ts',
  'pytest.ini',
  'eslint.config.js',
  '.claude/rules/api.md',
  '.claude/skills/review/SKILL.md',
  '.claude/agents/reviewer.md',
  '.claude/commands/ship.md',
  '.agents/skills/openspec-explore/SKILL.md',
  'site/eslint.config.mjs',
  '.eslintrc.json',
  'src/claude/credentials.ts',
  'src/infrastructure/keychain.ts',
]) {
  test(`a change to ${file} is high`, () => {
    assert.equal(tier({ files: ['README.md', file] }), 'high');
  });
}

for (const file of ['src/oauth/callback.ts', 'src/user_auth.py', 'config/api-tokens.json']) {
  test(`a sensitive word as its own part of a name makes ${file} high`, () => {
    assert.equal(tier({ files: [file] }), 'high');
  });
}

for (const file of ['src/components/Author.astro', 'src/authors/list.ts', 'src/tokenizer.ts']) {
  test(`a sensitive word inside a longer word leaves ${file} medium`, () => {
    assert.equal(tier({ files: [file] }), 'medium');
  });
}

test('a path the project names as high risk is high', () => {
  assert.equal(tier({ files: ['src/data/members.ts'], projectHighPaths: ['src/data/**'] }), 'high');
});

test("a project's high-risk path makes docs under it high", () => {
  assert.equal(tier({ files: ['legal/terms.md'], projectHighPaths: ['legal/**'] }), 'high');
});

test('a project can mark every file high', () => {
  assert.equal(tier({ files: ['README.md'], projectHighPaths: ['**'] }), 'high');
});

test('the tier never drops below the current label', () => {
  assert.equal(tier({ files: ['README.md'], currentTier: 'high' }), 'high');
  assert.equal(tier({ files: ['README.md'], currentTier: 'medium' }), 'medium');
});

test('a higher tier from the files raises the current label', () => {
  assert.equal(tier({ files: ['.github/workflows/ci.yml'], currentTier: 'low' }), 'high');
});

test('a pull request with no changed files is medium', () => {
  assert.equal(tier({ files: [] }), 'medium');
});
