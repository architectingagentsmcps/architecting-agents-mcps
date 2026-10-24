# Your book-matched Workbench

You do not need to wait for GitHub invitations to start the exercises.
The complete companion ZIP is a required part of the authorized book delivery.
If you received only the EPUB, request the missing ZIP through the same
purchase/review channel. Do not treat twenty-five repository invitations as
the normal setup procedure.

## Start from the supplied bundle

1. Obtain the ZIP and its SHA-256 file through your authorized delivery channel.
   Confirm the checksum before extraction using your operating system's SHA-256
   tool. A checksum inside the same editable ZIP does not authenticate its sender.
2. Extract into a new private directory. Open `START-HERE.html` at its root.
3. Run the standard-library reader check shown there before changing files.
   It verifies the matching EPUB and all delivered source bytes.
4. Begin with the Python-only first-agent lab. No Docker, model key or GitHub
   account is required for that first result.
5. For this Workbench, enter
   `architecting_intelligent_agents_800_page_prd_package/prds/book-companion`
   inside your extracted exercise copy and follow [the learning quickstart](book/quickstart.md).
6. For a Study Coach project, use the local chapter directory linked from
   `START-HERE.html`, not this Workbench's gateway or data.

The manifest identifies the Workbench release `book-2026.10.24.6`, its exact
commit, every chapter repository snapshot and the bundled EPUB checksum.
There is no `.git` directory in delivered source snapshots. Do not run
`git checkout` or `git pull` inside them; retain a verified original and create
a separate exercise copy. Initial package/image builds require internet access.
Dependencies are not preinstalled and production secrets/databases are not included.

## Optional GitHub access

All repositories remain private. GitHub is useful for updates, history and
issues, but is not the only way to receive source. Authorized members can clone
the immutable Workbench book tag:

```bash
git clone --branch book-2026.10.24.6 \
  https://github.com/architectingagentsmcps/architecting-agents-mcps.git
cd architecting-agents-mcps
git rev-parse HEAD
```

Compare that revision with the bundle manifest. A newer `main` may intentionally
differ. Historical source permalinks and retained screenshots refer to the
earlier baseline; they do not replace the current book release.

If a private link is unavailable, use the bundled source and report the issue
through your existing delivery channel. Report the release ID, chapter,
expected/actual result and redacted tool versions. No public support address,
automated store integration or response-time promise is invented here.

## Scope and rights

The bundle is for separately authorized readers. Preserve all accompanying
licenses and third-party notices. It is not an open-source grant or permission
to redistribute the original code. The book release does not imply production
certification, independent learner completion or permission to send real data
to a hosted model.
