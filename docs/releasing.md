# Package and publish a Mac beta

## Build

On a Mac with Node.js 24 and Xcode Command Line Tools:

```sh
npm ci
npm run lint
npm run build
npm run test:catalog
npm run test:history
npm run test:desktop
npm run desktop:release -- --version=0.1.0-beta.1
```

The release command uses the existing desktop build, compiles `arm64` and `x86_64` slices with a macOS 13 deployment target, combines them using `lipo`, ad-hoc signs the app, then verifies its signature and architecture slices. It creates a read-only DMG with an Applications shortcut, a ZIP of the app and SHA-256 checksums.

Outputs are in `desktop/build/releases/0.1.0-beta.1/`:

- `Crosskey-0.1.0-beta.1-universal.dmg`
- `Crosskey-0.1.0-beta.1-universal.zip`
- `SHA256SUMS.txt`

Build products remain ignored by Git. The release bundle lives in `desktop/build/release/Crosskey.app`, separate from `Crosskey Preview.app`; building it does not launch it or change the Preview app’s permission or local data. Only app resources and executable code are included, not local preferences or usage records.

## Publish

1. Commit and push the source used for the build.
2. Open [new release](https://github.com/Kiara-Li/shortcut/releases/new), create a version tag at that commit, and paste the corresponding notes from `docs/releases/`.
3. Attach all three files and select **This is a pre-release** for test builds.
4. Publish, then verify the public page and downloadable assets while signed out.
5. Update the README download link when publishing the next test version. GitHub’s `/releases/latest` excludes prereleases, so beta links should point to their actual release or the releases list.

Use a new version/tag for each shared build rather than silently replacing an existing download. Do not attach source code archives as the installation instructions; GitHub lists those automatically and they do not contain a ready-to-run app.

## Signing and testing limits

These betas are **not Developer ID signed or notarized by Apple**. Testers must decide whether to allow the individual app in macOS Privacy & Security. No signing certificate is included in this repository and no command disables Gatekeeper or removes download quarantine.

For a smoother public distribution later, obtain an Apple Developer ID, sign with the hardened runtime, notarize using Apple’s service, and staple the ticket before packaging. Do not describe an ad-hoc build as notarized.

A universal executable and a macOS deployment target do not prove runtime behavior on every Mac. Cross-app physical-keyboard testing, Intel/older macOS acceptance and clean download/install acceptance should be recorded separately from build checks.
