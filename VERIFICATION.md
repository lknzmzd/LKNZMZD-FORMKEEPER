# Verification for 1.0.0

| Check | Result |
| --- | --- |
| TypeScript and production build | Passed |
| Policy, limits, URL scope and merge tests | 118 passed |
| Playwright demo and browser harness tests | 8 passed |
| Native Manifest V3 smoke test | Included, not executed here |

The browser tests used a Chromium 141 headless build. The harness ran the compiled popup, capture and storage bundles in separate documents, simulating extension API calls. It verified opt-in, filtering, fresh-process recovery using a persistent profile, exact-page matching, rejection of foreign origins and subframes, encrypted storage, reclassification, dynamic controls, deletion and expiry. It also checked successful and canceled form submissions, reset and pausing. The standalone demo was exercised at desktop and mobile widths.

The fresh-process test closed the browser normally and relaunched it. It does not characterize data loss during a forced crash. The installed extension, real permission prompt and Chrome Web Store review remain unverified. Run the native smoke test and manual steps in README.md before public release.
