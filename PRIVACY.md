# FormKeeper privacy notes

## Your choice of site

The extension starts with no sites enabled. Clicking **Enable for this site** requests permission for the active host and scheme. FormKeeper checks the specific origin, including the port, before allowing edits. Only HTTPS sites and HTTP loopback development pages on localhost or 127.0.0.1 are eligible. Incognito mode is disabled.

- **activeTab** identifies the current page when you open the popup.
- **scripting** starts the content script on a site you approve and registers it for later visits.
- **alarms** runs periodic cleanup.
- **Optional host permissions** let you enable a particular site without granting access to every website at installation.

## Optional companion website

Linking a website is a separate choice from enabling autosave. The extension stores one linked origin in local preferences. Use the homepage connection guide and confirm the exact address in the extension. Chrome requests optional host access for the scheme and hostname. The extension checks the exact origin, including its port. The linked site is excluded from draft capture. You can disconnect from Settings without deleting drafts.

The linked homepage can open the FormKeeper dashboard in its own extension tab when you click the designated button. The button receives link and launch status events. The website has no draft access, no draft-management API and no way to choose the destination of the extension tab. The dashboard reads from the same local database as the toolbar popup. Real form restoration still requires the original page.

The static website delivers help, a ZIP download and a demo. It uses no analytics script or application account. The host processes normal HTTP requests, which can include IP addresses and requested paths. The demo keeps sample drafts in memory. Use fictional information. The website does not transmit form contents to Cloudflare.

## Data on this device

The service worker stores draft contents and field-matching keys in extension-owned IndexedDB. AES-GCM uses a random IV for each write and a non-exportable key held in the same profile. This is not a user passphrase lock. Someone able to use that browser profile can read drafts from the popup.

Settings, enabled site origins, draft origins, field counts, timestamps and page hashes are stored as metadata. A SHA-256 digest of the full URL identifies a page. Guessable URLs can be matched against their digest. FormKeeper does not keep a browsing log or a readable list of full page URLs. It sends no draft data to the developer, a server, an analytics provider or a browser sync service.

The popup requests saved values when you open a draft. It shows field type, contents and expiry without listing raw form identifiers. Each encrypted write provides a new revision identifier, so outdated selections can be rejected without sending draft text back from the popup.

The extension only restores data after a user action on the matching page. Only the chosen fields go to the page’s content script. The home screen restore action selects the whole draft. That website, including scripts running on it, can access values placed back into the form. A field copied manually goes to the system clipboard, where other software or clipboard history may be able to read it.

## Filtering and residual risk

The extension considers only user edits to recognized controls. It checks control type, visibility, labels, accessible names, autocomplete hints, linked descriptions, headings, nearby context and sensitive page markers before inspecting eligible values. It excludes password fields and blocks recognized card, bank, credential, verification, identity, contact and health fields. Values resembling long numbers, email addresses, tokens or labeled secrets are rejected as an additional safeguard.

No heuristic can identify every secret in ordinary prose. A custom widget or misleading label can defeat classification. Free text can contain confidential material. Enable only trusted sites, avoid sensitive workflows and do not enter secrets in general-purpose fields. A website can opt a subtree out with the `data-formkeeper-ignore` attribute.

## Removal

Turning autosave off stops new captures. Deleting selected fields rewrites the remaining draft without resetting its expiry times. You can also delete a full draft, remove all drafts for one exact origin from draft details, or use **Settings → Delete all drafts** to erase the draft store and its key. Retention runs per field. Expired values are filtered on access, with cleanup at extension startup and on a 30-minute alarm while Chrome runs. When Chrome is closed, cleanup resumes on its next startup. Deletion is a logical database operation and cannot erase independent backups or clipboard copies.

## Chrome API references

- [Permission requests](https://developer.chrome.com/docs/extensions/reference/api/permissions)
- [Content script registration](https://developer.chrome.com/docs/extensions/reference/api/scripting)
- [Extension storage](https://developer.chrome.com/docs/extensions/develop/concepts/storage-and-cookies)
- [Extension security guidance](https://developer.chrome.com/docs/extensions/develop/security-privacy/stay-secure)
