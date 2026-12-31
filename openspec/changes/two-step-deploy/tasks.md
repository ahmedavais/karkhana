# Tasks

## Every calling site grants the permission

- [ ] Grant `actions: read` to the `site` job in each calling site. Verify: each site's pull request shows its
  `site / verify` check passing, and each is merged before the next group

## Files deploy before pages

- [x] Pick the live release, add its missing files and wait for them, each with tests. Verify: `npm test`. Result: the
  deploy, review and update tests pass
- [x] Wire the steps into the deploy job. Verify: a rehearsal runs the job's own steps on two real releases against a
  local site that spreads each deploy slowly. Result: the single step missed a file on 380 of 476 visits. The two steps
  missed none of 631, nor of 890 and 1,041 when the last step failed and was rerun or followed by another push
- [x] Check the workflow with actionlint. Verify: `lint-workflows` passes on the pull request. Result: passed on
  karkhana#117
- [x] Update `README.md` and `AGENTS.md`
- [ ] Merge. Verify: each site's next deploy keeps a `live-release` artifact, and its
  Cloudflare version carries the run as its tag
- [x] Watch a deploy that changes files after that. Verify: its log shows both deploys and the wait, and the new files
  are never missing from repeated requests from one place. Result: checked on ahmedavais.com on December 31, 2026 (UTC).
  The log shows the live pages deployed with the 2 new files, a wait of 2 minutes and 1 second, then the new pages. From
  one Mac, 200 visits to the page that changed, 173 before the switch and 27 after, found the page and every script and
  style file it named each time. The production watch, run once from GitHub 39 seconds after the switch, found every file
  the site's pages load. This doesn't show that every Cloudflare location had the files: a visitor sent to another one
  could still have missed them
