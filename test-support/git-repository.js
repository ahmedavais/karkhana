import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export function gitRepository(context, { committedAt } = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'karkhana-test-'));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  const withoutPersonalConfig = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    ...(committedAt && { GIT_COMMITTER_DATE: committedAt }),
  };
  const git = (...args) => execFileSync('git', args, { cwd: folder, env: withoutPersonalConfig });
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  const write = (files) => {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(folder, path)), { recursive: true });
      if (content.symlinkTo) symlinkSync(content.symlinkTo, join(folder, path));
      else writeFileSync(join(folder, path), content);
    }
  };
  const commit = (files) => {
    write(files);
    git('add', '.');
    git('commit', '--quiet', '--message', 'change');
  };
  return { folder, git, write, commit, branch: () => git('switch', '--quiet', '--create', 'change') };
}
