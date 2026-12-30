# ocb.wapenshaw.dev

OCB Inspector's website: plain HTML, CSS and a little JavaScript, served by Cloudflare as a static-assets Worker. It's separate from the app and has no framework.

## Change the page

```sh
cd site
npm ci
npm run preview    # writes dist/ and serves it at http://127.0.0.1:4175/
```

Edit the files in `src/`, then open a pull request. The page goes live when it is merged.

## Deploy

[`site.yml`](../.github/workflows/site.yml) deploys by itself:

- after each release, once its downloads are published, with the new version and links
- when a change to `site/` reaches `master`

To deploy again without a change, run it from the Actions tab (Site, Run workflow) or with `gh workflow run site.yml`. The last step checks that the live page shows the latest release.

To deploy from your own computer:

```sh
cd site
npm ci
OCB_TAG="$(gh release view --json tagName --jq .tagName)" npm run deploy
```

This needs `CLOUDFLARE_API_TOKEN` in the environment, and `CLOUDFLARE_ACCOUNT_ID` if the token can see more than one account.

To go back to an earlier version, run `npx wrangler rollback` in `site/`, or pick a deployment of the Worker `ocb-inspector-site` in Cloudflare. The next deploy replaces it, so revert the change on `master` too.

### Secrets

The workflow needs two repository secrets:

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A token from Cloudflare's "Edit Cloudflare Workers" template, limited to this account and the zone `wapenshaw.dev` |
| `CLOUDFLARE_ACCOUNT_ID` | The ID of the Cloudflare account with that zone |

Set the token with `gh secret set CLOUDFLARE_API_TOKEN`, which asks for the value. When a token expires or is replaced, set it again. The address itself is in `wrangler.jsonc`; the first deploy created it.

## How it works

- `build.mjs` fills in the version and the download links. It takes the release tag from `OCB_TAG`, otherwise the version in `.release-please-manifest.json`. That file changes before a release has its downloads, so always pass `OCB_TAG` when you deploy.
- `src/field.webp` has one square for each setting in a real profile. `art/field.mjs` draws it from a report of the app. It keeps no names or values. If it changes, change the numbers in `index.html` and the places (`data-at`) in the table.
- `src/lens.js` moves the magnifying glass. Without JavaScript the picture and the table are still there, and with reduced motion the glass does not move by itself.
- `inspect.webp`, `compare.webp`, `browse.webp` and `inspect-phone.webp` are pictures of the app's interface with its preview data (`ui/public/mock`, not in Git), in dark mode at twice the size. The preview says v0.1.0: change `version` in `ui/src/api/mock.ts` to the real one while taking them, and do not commit that.
- `src/og.png`, the link-preview card, is the top of the page at 1200 × 630. Take it again when that changes.
- The colours are the app's own dark mode, from `ui/src/app.css`.
- The Content-Security-Policy in `src/_headers` allows no inline styles or scripts, and the build stops if a page has one. It allows Cloudflare Web Analytics, whose script Cloudflare adds to the page.
