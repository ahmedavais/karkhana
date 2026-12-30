export function liveRelease(version, artifacts) {
  const run = version.annotations?.['workers/tag'];
  const build = artifacts.find((artifact) => !artifact.expired && isFromMain(artifact) && `${artifact.workflow_run.id}` === run);
  return build && { artifact: build.id, run: build.workflow_run.id };
}

function isFromMain({ workflow_run: run }) {
  return run.head_branch === 'main' && run.head_repository_id === run.repository_id;
}
