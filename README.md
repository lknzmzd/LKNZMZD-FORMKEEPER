# LKNZMZD FormKeeper

**04 • Chrome extension • v1.2.0**

FormKeeper saves unfinished form text on sites you choose. It runs locally in the browser, with no account, backend or telemetry. It never submits your form.

## Website and private dashboard

Version 1.2.0 adds a responsive companion website, a Chrome download, an interactive demo, a user guide and a privacy page. [Connect this repository to Cloudflare](docs/CLOUDFLARE.md) for automatic website updates from `main`.

1. On the deployed homepage, click **Connect FormKeeper**. Leave the setup dialog open.
2. Open FormKeeper in the Chrome toolbar, check the website address, select **Link website** and approve site access.
3. Click **Open dashboard** on the homepage. Review saved fields in a separate extension tab. The website receives only link and launch status.
4. To remove the shortcut, select **Settings → Connected website → Disconnect**. Autosave for other sites is independent.

You can use the extension without the website. Linking works on one approved origin per profile. No fixed hostname or Chrome Web Store ID is required.

For a separate deployment using a repository copy, you can also use Cloudflare’s setup button. Verify `npm run build` as the build command before deploying.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-FORMKEEPER)

## Draft controls from 1.1.0

- Restore only the fields you select. Review each value and its expiry in **Draft details**.
- Delete individual fields, a whole draft or all drafts from a single site.
- If a draft changes in another tab or a field expires while you are reviewing it, reopen the draft to see the latest values. The previous selection cannot act on the changed draft.
- Updated filtering recognizes more sensitive labels in Azerbaijani, Turkish, German and Russian. This version uses the same Chrome permissions and encrypted database format as 1.0.0.

## Install the built extension

Open the latest successful [Check FormKeeper run](https://github.com/lknzmzd/LKNZMZD-FORMKEEPER/actions/workflows/check.yml?query=branch%3Amain) for `main`. Download and extract **formkeeper-build**. It contains separate Chrome and Cloudflare ZIPs, a standalone demo and SHA-256 checksums. You can also build from source below.

1. Extract the Chrome ZIP into a folder you plan to keep. The folder should contain `manifest.json`.
2. Open `chrome://extensions` in desktop Chrome 120 or later. Enable **Developer mode**.
3. Choose **Load unpacked** and select that folder. Pin FormKeeper from the extensions menu if convenient.
4. Open a trusted HTTPS form, click FormKeeper and choose **Enable for this site**. Approve access to that host. Start typing after enabling it.
5. Check the popup for the saved field count. After refreshing or reopening the same page, confirm the account, then click **Restore draft**. Only matching empty fields are filled.

**Updating an unpacked copy** — Keep the same Chrome profile and extension directory. Replace the extension files in that directory, click **Reload** in `chrome://extensions` and refresh the form page. Copy important work before updating. Uninstalling the extension can erase its local drafts.

The standalone demo uses fictional drafts in memory. Open the HTML directly, restore the sample, edit it and try **Simulate refresh**. Reloading the demo file resets the simulation.

## Managing drafts

- Open a row to inspect saved text. **View all** searches by website. **Copy** works even if a redesigned form no longer matches.
- To recover part of a draft, click **Clear selection**, check the fields you want and click **Restore selected**. The home button **Restore draft** still tries all saved fields on the current page. Existing form text stays in place.
- Use **Delete selected** to discard saved fields after confirmation. **Delete draft** removes the entire saved page. If a site has multiple drafts, you can delete them together from the bottom of its draft details. The site includes the exact scheme, hostname and port.
- Deletion leaves live form values and autosave settings alone. Further edits may save new drafts. Turn off autosave for the site first if you want to stop future captures.
- Use the **Autosave** switch to stop saving on the current site. Existing drafts remain available until they expire or you delete them.
- Open **Settings** to choose 1, 7 or 30 days, remove a site, or delete all drafts. The default is 7 days after each field's last edit. An exclamation mark on the toolbar icon indicates a storage error.
- Form submissions retain drafts because the extension cannot verify server acceptance. An uncanceled form reset removes that form's entries. After a successful submission, delete the draft manually or allow it to expire.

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

Load the generated `dist` directory in Chrome. The website output is `site-dist/`. The build verifies both ZIPs and writes the extension, Cloudflare archive, self-contained demo and `SHA256SUMS.txt` to `release/`. On Linux, run `cd release && sha256sum --check SHA256SUMS.txt` to verify all three files. Run `npm run dev` for the local demo. The icon source is in `art/mark.svg` and the four packaged PNG sizes are checked in.

## Tests

```sh
npx playwright install chromium
npm run check
```

This runs Vitest policy and merge tests, TypeScript checks, a production build and Playwright tests. Browser tests exercise the standalone demo and run the compiled popup, capture script and worker in separate browser documents. The harness simulates Chrome extension APIs while using real IndexedDB, Web Crypto, form controls and browser events. Test pages are fulfilled with local fixtures.

The native Chromium test is opt-in. Set the environment variable `NATIVE_MV3=1` and run `npm run e2e` with a full Playwright Chromium installation. The workflow enables it. The native test uses a disposable extension copy with fixture-only host grants, leaving the distributed manifest unchanged. It does not automate the native permission dialog. Set `CHROMIUM_PATH` to select a custom executable if needed.

For a manual check, run `npm run dev`, open the printed loopback address with `/tests/form.html` appended and enable the actual extension there. Use fictional data. Verify that declining permission keeps autosave off, that a refresh and a browser restart allow recovery after a confirmed save, that changing a prefilled field does not cause an overwrite, and that removing access and deleting drafts work. Review these flows in the target Chrome release before public distribution.

## Project map

| Location | Responsibility |
| --- | --- |
| public/manifest.json | Manifest V3, optional hosts, popup and worker |
| src/policy.ts and src/fields.ts | Field filtering, trusted edits and safe fill |
| src/content.ts | Top-frame event listeners in the isolated world |
| src/companion.ts | Website setup marker and trusted launch clicks |
| website/ and scripts/website.mjs | Static pages, website controls, assets and hosted demo |
| docs/CLOUDFLARE.md and wrangler.jsonc | Hosting, build configuration, checks and rollback |
| src/worker.ts | Permissions, script registration, sender checks and serialized operations |
| src/vault.ts | IndexedDB, per-field expiry and AES-GCM |
| src/Popup.tsx and src/entry.tsx | React UI and Chrome adapter |
| src/DraftDetails.tsx and src/selection.ts | Field review, expiry display and revision checks |
| src/demo.tsx | Separate in-memory example adapter |
| scripts/bundle.mjs | Browser bundles, packaged notices, ZIP and offline demo |
| tests | Policy tests, browser harness, fixtures and native smoke test |

The build packages Inter, React, React DOM, Scheduler and Lucide notices in `NOTICE.txt`. There are no remote scripts, fonts or images.
