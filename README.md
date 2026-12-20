# LKNZMZD FormKeeper

**04 • Chrome extension • v1.0.0**

FormKeeper saves unfinished form text on sites you choose. It runs locally in the browser, with no account, backend or telemetry. It never submits your form.

## Install the built extension

1. Extract the Chrome ZIP into a folder you plan to keep. The folder should contain `manifest.json`.
2. Open `chrome://extensions` in desktop Chrome 120 or later. Enable **Developer mode**.
3. Choose **Load unpacked** and select that folder. Pin FormKeeper from the extensions menu if convenient.
4. Open a trusted HTTPS form, click FormKeeper and choose **Enable for this site**. Approve access to that host. Start typing after enabling it.
5. Check the popup for the saved field count. After refreshing or reopening the same page, confirm the account, then click **Restore draft**. Only matching empty fields are filled.

The standalone demo uses fictional drafts in memory. Open the HTML directly, restore the sample, edit it and try **Simulate refresh**. Reloading the demo file resets the simulation.

## Managing drafts

- Click a row to inspect saved text, copy a field or delete the draft. **View all** searches by website. If the original link has changed or a redesigned form no longer matches, copy individual fields from this view.
- Use the **Autosave** switch to stop saving on the current site. Existing drafts remain available until they expire or you delete them.
- Open **Settings** to choose 1, 7 or 30 days, remove a site, or delete all drafts. The default is 7 days after each field's last edit. An exclamation mark on the toolbar icon indicates a storage error.
- Regular, uncanceled form submissions and resets remove that form's entries. Sites that intercept submission, use custom buttons, or do not dispatch a form event may leave a draft. Delete it manually if needed.

## Scope and limitations

FormKeeper recognizes visible, editable, named text inputs, text areas and simple single selects on the top-level page. Descriptive names and labels such as subject, project title, notes, description and category work best. Fields without a stable ID or name, ambiguous duplicates, rich-text editors, shadow DOM controls, embedded frames, files, password inputs, contact fields, numeric controls and explicit autocomplete hints other than on are skipped. The field filter favors privacy over coverage. See [the privacy notes](PRIVACY.md).

One draft is kept per exact URL, including its query and fragment. Multiple tabs or accounts on the same URL share that draft. The last edit to a field wins. Check the site and account before restoring. FormKeeper dispatches input and change events, so the website can process restored data. It does not replace existing values or trigger a submit.

Saves normally follow a 320 ms pause, with periodic saves during longer edits. A change, page hide or switch away also flushes pending entries. A sudden process or machine failure can lose the last uncommitted changes. Storage pressure, uninstalling or losing the browser profile can remove drafts. Keep a separate copy of important work.

There are at most 100 drafts, 48 fields per draft, 32,000 UTF-16 code units per value, and a 192,000-unit combined page budget for values and matching keys. The oldest entries are discarded at capacity. Blanking a field or entering a blocked or oversized value removes the saved field. Some sites may clear the form before an unsuccessful submission completes.

## Build from source

Use Node.js 24 and npm. No development packages are needed for the built extension.

```sh
npm ci
npm run build
```

Load the generated `dist` directory in Chrome. The build also writes the Chrome ZIP and the self-contained demo to `release`. Run `npm run dev` for the local demo. The icon source is in `art/mark.svg` and the four packaged PNG sizes are checked in.

## Tests

```sh
npx playwright install chromium
npm run check
```

This runs Vitest policy and merge tests, TypeScript checks, a production build and Playwright tests. Browser tests exercise the standalone demo and run the compiled popup, capture script and worker in separate browser documents. The harness simulates Chrome extension APIs while using real IndexedDB, Web Crypto, form controls and browser events. Test pages are fulfilled with local fixtures.

The native Chromium test is opt-in. Set the environment variable `NATIVE_MV3=1` and run `npm run e2e` with a full Playwright Chromium installation. The workflow enables it. The native test uses a disposable extension copy with a fixture-only host grant, leaving the distributed manifest unchanged. It does not automate the native permission dialog. Set `CHROMIUM_PATH` to select a custom executable if needed.

For a manual check, run `npm run dev`, open the printed loopback address with `/tests/form.html` appended and enable the actual extension there. Use fictional data. Verify that declining permission keeps autosave off, that a refresh and a browser restart allow recovery after a confirmed save, that changing a prefilled field does not cause an overwrite, and that removing access and deleting drafts work. Review these flows in the target Chrome release before public distribution.

## Project map

| Location | Responsibility |
| --- | --- |
| public/manifest.json | Manifest V3, optional hosts, popup and worker |
| src/policy.ts and src/fields.ts | Field filtering, trusted edits and safe fill |
| src/content.ts | Top-frame event listeners in the isolated world |
| src/worker.ts | Permissions, script registration, sender checks and serialized operations |
| src/vault.ts | IndexedDB, per-field expiry and AES-GCM |
| src/Popup.tsx and src/entry.tsx | React UI and Chrome adapter |
| src/demo.tsx | Separate in-memory example adapter |
| scripts/bundle.mjs | Browser bundles, packaged notices, ZIP and offline demo |
| tests | Policy tests, browser harness, fixtures and native smoke test |

The build packages Inter, React, React DOM, Scheduler and Lucide notices in `NOTICE.txt`. There are no remote scripts, fonts or images.
