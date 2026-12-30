# ocb.wapenshaw.dev

OCB Inspector's website: a static page made with [Astro](https://docs.astro.build) and served by Cloudflare as a static-assets Worker. It's separate from the app.

## Change the page

```sh
cd site
npm ci
npm run dev        # shows changes as you save them, at http://localhost:4321/
npm run preview    # the finished page with its security headers, at http://127.0.0.1:4175/
```

| To change | Edit |
| --- | --- |
| Which boards and systems work | `src/data/app.ts` (the README has them too) |
| The page's sections and text | `src/pages/index.astro` |
| The pictures of the app | nothing: run `npm run pictures` |
| Search engine and link-preview text | `src/components/SearchTags.astro` |
| The look | `src/styles/site.css` |

A change to the app and to its page can go in the same pull request. Both reach people with the next release.

## Before a release

The version and the download links change by themselves. If the release changes how the app looks, or which boards it works with, also:

1. Update the boards in `src/data/app.ts` and the README.
2. Run `npm run pictures` and look at what changed.

`npm run pictures` opens the app's interface in Chrome and takes every picture on the page again, with the heat map, its numbers and the link-preview card. It needs `pnpm install` in `ui/` and the preview data in `ui/public/mock`. That data comes from private profiles and BIOS images and must never be committed, so GitHub can't run this. If the data is somewhere else, put its folder in `OCB_PREVIEW_DATA`. The pictures leave out the app's version, so they stay right until the app looks different.

## Deploy

[`site.yml`](../.github/workflows/site.yml) deploys by itself after each release, once its downloads are published. A change to `site/` that reaches `master` is only built, to find mistakes, and goes live with the next release.

A change to `site/` alone doesn't start a release. To put a small fix live sooner, run it from the Actions tab (Site, Run workflow) or with `gh workflow run site.yml`. This deploys everything in `site/` on `master`, so first check that nothing there describes a feature that isn't released. The last step checks that the live page shows the latest release.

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

- `src/data/release.ts` works out the version and the download links. It takes the release tag from `OCB_TAG`, otherwise the version in `.release-please-manifest.json`. That file changes before a release has its downloads, so always pass `OCB_TAG` when you deploy.
- The heat map has one square for each setting in a real profile. It keeps no names or values, except the three in the table under it, which are listed in `art/pictures.mjs`.
- `src/scripts/lens.js` moves the magnifying glass. Without JavaScript the picture and the table are still there, and with reduced motion the glass does not move by itself.
- The colours are the app's own dark mode, from `ui/src/app.css`.
- The Content-Security-Policy in `public/_headers` allows no inline styles or scripts, and the build stops if a page has one. It allows Cloudflare Web Analytics, whose script Cloudflare adds to the page.
