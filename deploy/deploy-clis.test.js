import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { folderWith } from '../test-support/folder.js';

const cli = (name) => fileURLToPath(new URL(`./${name}`, import.meta.url));

test('the live release is handed to the next steps', (context) => {
  const folder = folderWith(context, { output: '' });
  const workflowRun = { id: 100, head_branch: 'main', repository_id: 1, head_repository_id: 1 };
  const input = JSON.stringify({ artifacts: [{ id: 10, expired: false, created_at: '2026-12-30T19:00:00Z', workflow_run: workflowRun }] });

  const run = spawnSync(process.execPath, [cli('live-release-cli.js')], { input, encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: join(folder, 'output') } });

  assert.equal(run.status, 0);
  assert.equal(readFileSync(join(folder, 'output'), 'utf8'), 'artifact=10\nrun=100\n');
});

test('without a live release the next steps get nothing, and the log says why', (context) => {
  const folder = folderWith(context, { output: '' });

  const run = spawnSync(process.execPath, [cli('live-release-cli.js')], { input: '{"artifacts":[]}', encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: join(folder, 'output') } });

  assert.equal(run.status, 0);
  assert.equal(readFileSync(join(folder, 'output'), 'utf8'), '');
  assert.match(run.stdout, /No kept release/);
});

test('an answer that is not a list of releases fails instead of passing as none', () => {
  const run = spawnSync(process.execPath, [cli('live-release-cli.js')], { input: '{"message":"Not Found"}', encoding: 'utf8' });

  assert.notEqual(run.status, 0);
});

test('added files are printed one a line, and nothing else is', (context) => {
  const next = folderWith(context, { '_astro/a.js': 'a', '_astro/b.css': 'b' });

  const run = spawnSync(process.execPath, [cli('add-page-files-cli.js'), next, folderWith(context, {})], { encoding: 'utf8' });

  assert.equal(run.stdout, '/_astro/a.js\n/_astro/b.css\n');
});

async function siteServing(context, answer) {
  const server = createServer((request, response) => response.writeHead(answer(request.url)).end());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
}

async function waitFor(context, origin, files) {
  const sitemap = `<sitemapindex><sitemap><loc>${origin}/sitemap-0.xml</loc></sitemap></sitemapindex>`;
  const folder = folderWith(context, { 'dist/sitemap-index.xml': sitemap, files: `${files.join('\n')}\n` });
  const env = { ...process.env, ROUND_SECONDS: '0.01', QUIET_ROUNDS: '3', MOST_ROUNDS: '8' };
  const run = spawn(process.execPath, [cli('wait-until-spread-cli.js'), join(folder, 'dist'), join(folder, 'files')], { env });
  let said = '';
  run.stdout.on('data', (text) => (said += text));
  const [status] = await once(run, 'close');
  return { status, said };
}

test('the wait ends when every new file keeps being served', async (context) => {
  let asked = 0;
  const origin = await siteServing(context, () => (asked++ === 1 ? 404 : 200));

  const { status, said } = await waitFor(context, origin, ['/_astro/a.js']);

  assert.equal(status, 0);
  assert.match(said, /Not there yet: \/_astro\/a\.js/);
  assert.equal(asked, 5);
});

test('files that never arrive stop the deploy, with the reason', async (context) => {
  const origin = await siteServing(context, (url) => (url === '/_astro/b.js' ? 404 : 200));

  const { status, said } = await waitFor(context, origin, ['/_astro/a.js', '/_astro/b.js']);

  assert.equal(status, 1);
  assert.match(said, /::error::.*still on the previous release/);
});
