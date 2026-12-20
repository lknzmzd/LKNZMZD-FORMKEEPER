# FormKeeper on Cloudflare

Deploy the website at the root of a dedicated HTTPS hostname. The GitHub integration below keeps this repository as the source for future updates. The site uses static files. It needs no database, application secrets, extension ID, hard-coded hostname or draft API.

## Connect the existing repository

1. Open [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages). Create an application and choose the option to import a Git repository into **Workers**.
2. Connect GitHub. Give Cloudflare access to `lknzmzd/LKNZMZD-FORMKEEPER` and select that repository.
3. Review the build settings in the table. Use the same Worker name as [wrangler.jsonc](../wrangler.jsonc). If you need a different name, change it in the file as well.
4. Save and deploy when you are ready to make the website public. Open the production URL from Cloudflare and run the checks below. Keep the final HTTPS address as the link for your users.

| Workers setting | Value |
| --- | --- |
| Worker name | `lknzmzd-formkeeper` |
| Production branch | `main` |
| Root directory | Repository root |
| Node.js build environment | `NODE_VERSION=24` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler@4 deploy` |
| Static assets | `./site-dist` in the Wrangler configuration |
| Runtime secrets and bindings | None |

Cloudflare installs dependencies using the committed npm lockfile. Allow development dependencies for the build. Do not set `NODE_ENV=production` during installation. Keep production deployments on the intended branch. Cloudflare’s builds and GitHub Actions run independently. For a review before every deployment, disable automatic production builds and deploy a verified commit manually.

The [Deploy to Cloudflare button](https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-FORMKEEPER) offers a separate setup that creates a repository copy. Choose the direct Git integration above for updates from this repository.

## What gets published

| Route | What visitors see |
| --- | --- |
| `/` | Product homepage, sample restore control, connection button and Chrome download |
| `/guide/` | Installation, updates, connection, recovery and troubleshooting |
| `/privacy/` | Data handling and removal |
| `/demo/` | Interactive demo with fictional drafts held in memory |
| `/downloads/LKNZMZD-FormKeeper-Chrome.zip` | Unpacked Chrome extension packaged as a ZIP |
| `/downloads/SHA256SUMS.txt` | SHA-256 checksum for that ZIP |
| Other unknown paths | A custom 404 page |

Publish only `site-dist/`. The `dist/` directory holds the browser extension, `public/` holds source assets, and `release/` contains several downloadable artifacts. The website build copies only the Chrome ZIP, its checksum and the required website files. Cloudflare serves the ZIP as an attachment. The site uses local scripts, icons and fonts. Keep [the response headers](../website/_headers) in the published root. Third-party script injection, including analytics or script rewriting, can conflict with the content security policy.

## Website button and Chrome approval

1. Install FormKeeper 1.2.0 or newer in desktop Chrome. For an existing unpacked installation, keep the same folder and Chrome profile, replace the files and reload the extension.
2. Visit the production homepage. Click **Connect FormKeeper**. Leave the setup dialog open. The URL fragment `#connect-formkeeper` signals to the toolbar that you want to link the site.
3. Click FormKeeper in Chrome’s extensions menu. Verify the displayed site, click **Link website** and approve the optional site access prompt. Only link a hostname you trust.
4. Return to the website and click **Open dashboard**. Chrome opens an extension tab where you can review, copy or delete your drafts. To restore fields, open the original form page and use its toolbar popup.
5. In FormKeeper settings, click **Disconnect** under **Connected website** to remove the shortcut. This leaves your drafts and other site choices intact.

Linking is optional and separate from autosave. One exact origin can be linked at a time. Chrome’s host grant covers the scheme and hostname. The extension also checks the port, top-level tab, active page and homepage path. A user click on the linked button can open only the built-in dashboard. The page receives status events without draft text, counts, site lists or settings. Linking does not give the website a way to trigger form capture, restore or deletion. The compatibility marker is public and does not prove a site’s identity.

If you switch from a preview URL to production or move to a custom domain, disconnect the previous address and link the new one. The extension does not require rebuilding for a hostname change.

## Preview and deployment checks

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm run build
npx wrangler@4 deploy --dry-run
npx wrangler@4 dev --local
```

Open the loopback address that Wrangler prints. Use `localhost` or `127.0.0.1` for the HTTP connection test. The dry run validates the deployment package without publishing it. For the full test suite, install Playwright Chromium with `npx playwright install chromium` and run `NATIVE_MV3=1 npm run check` on Linux. GitHub Actions also runs these checks and verifies the archive checksums.

- Confirm the homepage, navigation, user guide, privacy page and interactive demo work at desktop and mobile widths. A nonexistent path should return HTTP 404.
- Download the extension and the checksum list from the same build. In their directory, run `sha256sum --check SHA256SUMS.txt` on Linux or `Get-FileHash .\LKNZMZD-FormKeeper-Chrome.zip -Algorithm SHA256` in PowerShell and compare the hash.
- With no extension, clicking **Connect FormKeeper** should display the setup guide. Declining site access should leave the site unlinked.
- Link a trusted address, reload it, click **Open dashboard**, then disconnect and try again. Confirm the website itself never shows real draft text.
- On a different trusted test site, use fictional data to check autosave and restoration. Publishing new files updates the website download. Users of unpacked extensions must still update their local copies.

## Manual alternative with Cloudflare Pages

For a standalone snapshot, download the **formkeeper-build** artifact from [a successful main build](https://github.com/lknzmzd/LKNZMZD-FORMKEEPER/actions/workflows/check.yml?query=branch%3Amain). Extract the outer artifact. In Cloudflare Pages, create a Direct Upload project and drag in **LKNZMZD-FormKeeper-Cloudflare.zip**. Its root contains `index.html`, `_headers` and the website assets. Direct Upload requires a fresh upload for each update. Cloudflare requires a new Pages project to switch to Git integration later.

## Troubleshooting and rollback

| Symptom | Check |
| --- | --- |
| Homepage shows a missing page | Verify the build ran in the repository root and the deployed folder is `site-dist`. |
| Button opens setup every time | Check the extension version, active profile, exact linked address and site access. Refresh after an update. |
| Popup shows only autosave | Open the homepage, click Connect and keep its setup dialog open while clicking the extension. |
| Website address changed | Disconnect the old origin in the extension and reconnect the new one. |
| Blank demo | Check the browser console, local CSS and JS paths, response headers and any Cloudflare feature rewriting scripts. |

For a faulty Workers deployment, open the Worker’s **Deployments** view, select the last good version and choose **Rollback**. Fix or revert the source change before the next automatic build. Rolling back the website does not change installed extension copies.

## Official references

[Workers GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/) · [Build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Static assets](https://developers.cloudflare.com/workers/static-assets/get-started/) · [Response headers](https://developers.cloudflare.com/workers/static-assets/headers/) · [Rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) · [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Deploy button](https://developers.cloudflare.com/workers/platform/deploy-buttons/) · [Optional Chrome permissions](https://developer.chrome.com/docs/extensions/reference/api/permissions)
