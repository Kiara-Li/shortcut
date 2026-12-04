import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const version = process.argv.find(arg => arg.startsWith('--version='))?.slice('--version='.length)
if (process.platform !== 'darwin') throw new Error('Build the Mac release on macOS.')
if (!version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  throw new Error('Usage: npm run desktop:release -- --version=0.1.0-beta.1')
}
function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${command} failed (${result.status}).`)
}

// Isolated production bundle: do not rebuild or launch the user's Preview app.
run(process.execPath, ['scripts/desktop.mjs', 'build', '--release', '--universal', `--version=${version}`])
const app = path.join(root, 'desktop/build/release/Crosskey.app')
run('codesign', ['--verify', '--deep', '--strict', app])
run('xcrun', ['lipo', path.join(app, 'Contents/MacOS/Shortcut'), '-verify_arch', 'arm64', 'x86_64'])

const output = path.join(root, 'desktop/build/releases', version)
await mkdir(output, { recursive: true })
const stem = `Crosskey-${version}-universal`
const zip = path.join(output, `${stem}.zip`)
const dmg = path.join(output, `${stem}.dmg`)
await rm(zip, { force: true })
run('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', app, zip])

const staging = await mkdtemp(path.join(tmpdir(), 'crosskey-dmg-'))
try {
  await cp(app, path.join(staging, 'Crosskey.app'), { recursive: true })
  await symlink('/Applications', path.join(staging, 'Applications'))
  await rm(dmg, { force: true })
  run('hdiutil', ['create', '-volname', 'Crosskey', '-srcfolder', staging, '-fs', 'HFS+', '-format', 'UDZO', dmg])
  run('hdiutil', ['verify', dmg])
} finally {
  await rm(staging, { recursive: true, force: true })
}

const checksums = await Promise.all([dmg, zip].map(async file => {
  const hash = createHash('sha256').update(await readFile(file)).digest('hex')
  return `${hash}  ${path.basename(file)}`
}))
await writeFile(path.join(output, 'SHA256SUMS.txt'), `${checksums.join('\n')}\n`)
console.log(`\nRelease files: ${output}\nUniversal macOS 13+ test build. Ad-hoc signed; not Apple-notarized.`)
