import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const shell = process.platform === 'win32'

interface PackInfo {
  filename: string
  files: Array<{ path: string }>
}

async function pack(): Promise<PackInfo> {
  const destination = await mkdtemp(path.join(tmpdir(), 'p2o-pack-'))
  const result = spawnSync('npm', ['pack', '--json', '--pack-destination', destination], {
    cwd: root,
    encoding: 'utf8',
    shell,
  })
  assert.equal(result.status, 0, result.stderr)
  const [info] = JSON.parse(result.stdout) as PackInfo[]
  assert.ok(info)
  return { ...info, filename: path.join(destination, info.filename) }
}

test('The package runs from its tarball', async () => {
  const packed = await pack()
  const app = await mkdtemp(path.join(tmpdir(), 'p2o-install-'))

  if (process.platform !== 'win32') {
    const mode = statSync(path.join(root, 'dist/src/cli.js')).mode
    assert.ok((mode & 0o100) !== 0, 'dist/src/cli.js must be executable')
  }

  const install = spawnSync(
    'npm',
    ['install', '--prefix', app, '--no-audit', '--no-fund', '--ignore-scripts', packed.filename],
    { cwd: app, encoding: 'utf8', shell },
  )
  assert.equal(install.status, 0, install.stderr)

  const cli = path.join(app, 'node_modules', 'pi-to-opencode', 'dist', 'src', 'cli.js')
  const run = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' })

  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stdout, /Usage:/)

  if (process.platform !== 'win32') {
    const bin = path.join(app, 'node_modules', '.bin', 'pi-to-opencode')
    const binRun = spawnSync(bin, ['--help'], { encoding: 'utf8' })
    assert.equal(binRun.status, 0, binRun.stderr)
    assert.match(binRun.stdout, /Usage:/)
  }
})

test('The package excludes tests', async () => {
  const packed = await pack()
  const files = packed.files.map((file) => file.path)

  assert.ok(files.includes('dist/src/cli.js'))
  assert.ok(files.includes('LICENSE'))
  assert.ok(files.includes('README.md'))
  assert.equal(
    files.some((file) => file.startsWith('dist/test/')),
    false,
  )
  assert.equal(
    files.some((file) => file.endsWith('.ts')),
    false,
  )
})
