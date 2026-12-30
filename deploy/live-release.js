export function liveRelease(artifacts) {
  const [newest] = artifacts.filter((artifact) => !artifact.expired && isFromMain(artifact)).sort(newestFirst);
  return newest && { artifact: newest.id, run: newest.workflow_run.id };
}

function isFromMain({ workflow_run: run }) {
  return run.head_branch === 'main' && run.head_repository_id === run.repository_id;
}

function newestFirst(one, other) {
  return Date.parse(other.created_at) - Date.parse(one.created_at);
}
