# Design: publish to npm

## Package

`package.json` gains:

```jsonc
{
  "name": "pi-to-opencode",
  "version": "0.0.0",
  "license": "MIT",
  "repository": { "type": "git", "url": "git+https://github.com/ypyl/pi-to-code.git" },
  "homepage": "https://github.com/ypyl/pi-to-code#readme",
  "bugs": { "url": "https://github.com/ypyl/pi-to-code/issues" },
  "keywords": ["pi", "opencode", "migration", "sessions", "cli"],
  "files": ["dist/src"],
  "prepublishOnly": "npm run build"
}
```

`private` is removed. `bin` already points at `dist/src/cli.js`, which starts
with a shebang. `files` keeps tests and TypeScript sources out of the tarball;
README and LICENSE are included by npm automatically.

The repository version stays `0.0.0`. The publish job rewrites it from the tag,
so the tag remains the only release version.

## Release check

`scripts/check-release.mjs <tag>` validates the tag against the repository and
prints the version:

- the tag matches `pi-to-opencode-v<semver>`;
- `CHANGELOG.md` has a `## pi-to-opencode-v<semver>` heading;
- `package.json` names `pi-to-opencode`.

It exits non-zero with one line on failure. The workflow calls it before any
build or publish.

## Workflow

`.github/workflows/publish.yml` runs on `push` of a tag `pi-to-opencode-v*`:

1. check out the tag with full history, set up Node 22 with the npm registry;
2. `npm ci`;
3. `node scripts/check-release.mjs "$GITHUB_REF_NAME"`;
4. write the returned version into `package.json`;
5. require `HEAD` to equal `origin/master`, so a tag cannot ship an unmerged
   commit;
6. `npm run lint`, `npm test`;
7. `npm publish --provenance --access public` with `NODE_AUTH_TOKEN`;
8. smoke `npx --yes pi-to-opencode@<version> --help` with a short retry;
9. `gh release create` with generated notes.

Permissions are `contents: write` for the release and `id-token: write` for
provenance. The token is a repository secret, never printed.

## Release steps

1. Green CI on trunk.
2. Rename `## Unreleased` in `CHANGELOG.md` to `pi-to-opencode-v<semver>`, and
   leave a fresh `## Unreleased` above it.
3. Commit that on trunk as `chore: release`.
4. Tag: `git tag pi-to-opencode-v<semver>` and push the tag.
5. Watch the Publish run. It publishes, smokes, and creates the release.
6. If smoke is red, deprecate the version and fix forward.

## Rollback

`npm deprecate pi-to-opencode@<version> "Broken release; use <previous>"`.
Unpublishing is not part of the process: npm allows it only briefly and the
registry record should stay.

## Tests

- `test/release.test.ts` runs `scripts/check-release.mjs` against temporary
  changelogs: a matching tag passes, a missing heading fails, a malformed tag
  fails.
- `test/package.test.ts` runs `npm pack`, asserts the file list contains
  `dist/src/cli.js` and `LICENSE` and no `dist/test`, installs the tarball in a
  temporary directory, and runs the CLI.
