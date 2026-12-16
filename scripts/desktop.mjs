import { spawnSync } from 'node:child_process'
import { mkdir, cp, writeFile, readFile, access, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

if (process.platform !== 'darwin') {
  console.error('The native Crosskey app currently requires macOS. The web build still works on other platforms.')
  process.exit(1)
}
const root = fileURLToPath(new URL('../', import.meta.url))
// A distinct staging identity keeps Launch Services, TCC and UserDefaults from
// resolving the review build to an already-installed production application.
const staging = process.argv.includes('--staging')
const release = process.argv.includes('--release')
const universal = process.argv.includes('--universal')
if (staging && release) throw new Error('Choose either --staging or --release.')
const packageInfo = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const version = process.argv.find(arg => arg.startsWith('--version='))?.slice('--version='.length) ?? packageInfo.version
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) throw new Error('Expected a semantic version, e.g. 0.1.0-beta.1.')
const numericVersion = version.split('-')[0]
const bundleID = staging ? 'design.kiara.shortcut.preview' : 'design.kiara.shortcut'
const appName = staging ? 'Crosskey Preview' : 'Crosskey'
const app = path.join(root, staging ? `desktop/build/staging/${appName}.app` : release ? `desktop/build/release/${appName}.app` : `desktop/build/${appName}.app`)
const contents = path.join(app, 'Contents')
const command = process.argv[2] ?? 'run'

function run(executable, args, options = {}) {
  const result = spawnSync(executable, args, { cwd: root, stdio: 'inherit', ...options })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

// Build first, then launch. Never modify Accessibility settings or install a daemon.
if (command !== 'open') {
  run('npm', ['run', 'build', '--', '--base=./', '--outDir=desktop/build/web', '--mode=desktop'])
  await mkdir(path.join(contents, 'MacOS'), { recursive: true })
  await mkdir(path.join(contents, 'Resources'), { recursive: true })
  await rm(path.join(contents, 'Resources/web'), { recursive: true, force: true })
  await cp(path.join(root, 'desktop/build/web'), path.join(contents, 'Resources/web'), { recursive: true })
  await cp(path.join(root, 'desktop/Resources/Crosskey.icns'), path.join(contents, 'Resources/Crosskey.icns'))
  await cp(path.join(root, 'public/crosskey-menu.png'), path.join(contents, 'Resources/CrosskeyMenu.png'))
  await cp(path.join(root, 'src/data'), path.join(contents, 'Resources/decks'), { recursive: true, force: true })
  await writeFile(path.join(contents, 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Shortcut</string>
<key>CFBundleIdentifier</key><string>${bundleID}</string>
<key>CFBundleName</key><string>${appName}</string>
<key>CFBundleDisplayName</key><string>${appName}</string>
<key>CFBundleIconFile</key><string>Crosskey</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>${numericVersion}</string>
<key>CFBundleVersion</key><string>${numericVersion}</string>
<key>CFBundleDevelopmentRegion</key><string>en</string>
<key>CrosskeyReleaseVersion</key><string>${version}</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSAccessibilityUsageDescription</key><string>Recognize Figma shortcuts in your selected app, show learning hints or send supported target shortcuts, while protecting text input.</string>
</dict></plist>
`)
  const sources = [
    'desktop/ShortcutPolicy.swift', 'desktop/CompletionTracker.swift', 'desktop/ChallengeTracker.swift', 'desktop/ModeHotKey.swift', 'desktop/TextEntryGuard.swift', 'desktop/ModePopover.swift', 'desktop/HintPlacement.swift',
    'desktop/Remapping.swift', 'desktop/RemapHistory.swift', 'desktop/Diagnostics.swift', 'desktop/main.swift',
  ]
  const architectures = universal ? ['arm64', 'x86_64'] : [process.arch === 'arm64' ? 'arm64' : 'x86_64']
  const nativeOutput = path.join(root, 'desktop/build/native', staging ? 'preview' : release ? 'release' : 'app')
  await mkdir(nativeOutput, { recursive: true })
  const binaries = architectures.map(arch => path.join(nativeOutput, `Shortcut-${arch}`))
  for (const [index, arch] of architectures.entries()) {
    run('xcrun', ['swiftc', '-O', '-target', `${arch}-apple-macosx13.0`, '-module-cache-path', '/tmp/shortcut-swift-cache',
      ...sources, '-o', binaries[index], '-framework', 'AppKit', '-framework', 'WebKit', '-framework', 'Carbon'])
  }
  if (universal) run('xcrun', ['lipo', '-create', ...binaries, '-output', path.join(contents, 'MacOS/Shortcut')])
  else await cp(binaries[0], path.join(contents, 'MacOS/Shortcut'))
  // Ad-hoc signing supports local execution without an Apple developer account.
  // Rebuilt ad-hoc binaries can require re-enabling Accessibility in macOS.
  run('codesign', ['--force', '--sign', '-', '--identifier', bundleID, app])
  console.log(`\nBuilt ${app}`)
}
if (command === 'run' || command === 'open') {
  await access(path.join(contents, 'MacOS/Shortcut'))
  const childArgs = ['-a', app]
  run('open', childArgs)
  console.log('Opened Crosskey. Complete setup, then allow Accessibility in the app.\nAfter rebuilding a running app, quit and reopen it to load the new build.')
}
// Detect a missing bundled entry before reporting a successful build.
await readFile(path.join(contents, 'Resources/web/index.html'))
