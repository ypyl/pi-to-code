import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../../scripts/check-release.mjs', import.meta.url))

async function homeWithChangelog(text: string): Promise<string> {
  const home = await mkdtemp(path.join(tmpdir(), 'p2o-release-'))
  await writeFile(path.join(home, 'CHANGELOG.md'), text, 'utf8')
  return home
}

function check(tag: string, root: string) {
  return spawnSync(process.execPath, [script, tag, root], { encoding: 'utf8' })
}

test('A release tag must match the changelog', async () => {
  const home = await homeWithChangelog('# Changelog\n\n## pi-to-opencode-v0.1.0\n\n- First.\n')

  const result = check('pi-to-opencode-v0.1.0', home)

  assert.equal(result.status, 0)
  assert.equal(result.stdout.trim(), '0.1.0')
})

test('a tag without a changelog heading is refused', async () => {
  const home = await homeWithChangelog('# Changelog\n\n## Unreleased\n\n- Later.\n')

  const result = check('pi-to-opencode-v0.1.0', home)

  assert.equal(result.status, 1)
  assert.match(result.stderr, /no "## pi-to-opencode-v0\.1\.0" heading/)
})

test('a malformed tag is refused', async () => {
  const home = await homeWithChangelog('# Changelog\n\n## pi-to-opencode-v0.1.0\n')

  const result = check('v0.1.0', home)

  assert.equal(result.status, 1)
  assert.match(result.stderr, /must look like pi-to-opencode-v1\.2\.3/)
})
