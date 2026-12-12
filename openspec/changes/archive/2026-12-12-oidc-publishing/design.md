# Design: npm trusted publishing over OIDC

## Workflow

`.github/workflows/publish.yml` keeps the tag trigger, the changelog check, the
trunk-tip check, lint, build, tests, provenance, smoke, and the GitHub release.
Four things change:

- `node-version: 24`, because trusted publishing needs npm 11.5.1 or newer and
  Node 22 ships npm 10.
- `registry-url` is removed from `actions/setup-node`; it writes an `.npmrc`
  with a token placeholder that no longer exists. npm defaults to the public
  registry.
- The publish step no longer sets `NODE_AUTH_TOKEN`; npm exchanges the OIDC
  identity for a short-lived publish token because the job has
  `id-token: write`.
- Publishing is idempotent:

```bash
if npm view "pi-to-opencode@$version" version >/dev/null 2>&1; then
  echo "pi-to-opencode@$version already exists; skipping publish"
else
  npm publish --provenance --access public
fi
```

The smoke waits for the registry instead of a fixed 40 seconds:

```bash
for attempt in $(seq 1 20); do
  if npm view "pi-to-opencode@$version" version >/dev/null 2>&1; then
    npx --yes "pi-to-opencode@$version" --help && exit 0
  fi
  sleep 10
done
exit 1
```

## Trusted publisher

On npmjs.com, package **pi-to-opencode** → Settings → Trusted Publishing:

- Publisher: GitHub Actions
- Organization or user: `ypyl`
- Repository: `pi-to-code`
- Workflow filename: `publish.yml`
- Environment name: empty
- Allowed actions: `npm publish` and `npm dist-tag`

The connection cannot be edited later; a mistake means deleting and recreating
it. The workflow file name is part of the trust, so renaming it needs a matching
npm change.

## Verification release

`0.1.1` is the first release through OIDC. The changelog gets an entry and the
usual tag. The run must be green without `NPM_TOKEN`. After it succeeds:

1. Delete the `NPM_TOKEN` secret.
2. Revoke the granular token on npm.
3. Switch npm publishing access to "Require two-factor authentication and
   disallow bypass 2fa tokens".

Until the verification release passes, the token stays as a fallback.

## Rollback

If OIDC fails, restore the token step and secret, publish, and investigate. No
package version is lost: a failed publish writes nothing.

## Tests

No code changes. The release run is the test: it must publish, smoke, and
create the release without a stored secret. `scripts/verify.sh` still covers the
repository.
