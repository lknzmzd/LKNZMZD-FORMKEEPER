# FormKeeper 1.1.0 verification

Run `npm ci`, `npx playwright install chromium` and `NATIVE_MV3=1 npm run check` with Node.js 24 on Linux. For current results, open [Check FormKeeper](https://github.com/lknzmzd/LKNZMZD-FORMKEEPER/actions/workflows/check.yml) and select the run for the commit being installed.

| Check | Coverage |
| --- | --- |
| Unit tests | 163 cases for supported sites, multilingual filtering, limits, field merging, expiry and revision checks |
| Browser tests | 16 cases for the popup, offline demo, browser restart, selective restore and deletion, cross-origin isolation, permission denial, tab changes and concurrent edits |
| Installed extension | One full Chromium test with a temporary host grant for a local fixture. Exercises script registration, encrypted persistence across a page reload, selective restore, deletion and rejection of an outdated selection |
| Build | TypeScript, Vite and esbuild. The package check verifies version agreement, manifest, required files, absence of fixture host grants and a byte-for-byte ZIP round trip |
| Artifacts | The workflow checks both SHA-256 sums before uploading the Chrome ZIP, demo and checksum list |

## Upgrade check

A separate local test saved fictional notes with the 1.0.0 bundles, closed Chromium, replaced the bundles with 1.1.0, reopened the same test profile and restored the original notes. This passed with real IndexedDB and Web Crypto in the browser harness. The harness simulates Chrome extension APIs and host grants.

## Remaining manual checks

The test server uses fictional web forms. Check the real Chrome permission prompt and intended websites before distribution. The restart test closes the browser normally. A sudden process failure or power loss can discard pending edits. See [installation and manual checks](README.md) for the procedure.
