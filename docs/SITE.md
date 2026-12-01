# The website (SHIP-9)

The website is plain files in `site/`: Home, the Atlas, How to play, Press, Privacy, Terms, a 404 page and `llms.txt`. Cloudflare serves them as they are, with no build step (D35). Nothing on it loads from anywhere else: the fonts, images and clips are all in the folder, and `site/_headers` tells browsers to refuse anything else.

## Where it lives

- **Address:** https://isle-of-maybe.dualmindlab.tech, a subdomain of the DualMind Labs domain, like the other projects.
- **How it runs:** a Cloudflare Worker named `isle-of-maybe` that serves the plain files in `site/` as static assets (`wrangler.jsonc`). Cloudflare no longer lets new classic Pages projects be created through the API, so this uses the Workers route. The `_headers` file and clean URLs (`/how-to-play`) work the same.
- **Deploying a change:** `npm run site`, merge the change, then `npx wrangler deploy`. Deploys are manual: a merge does not redeploy the site by itself.
- **Fallback address:** `isle-of-maybe.<account>.workers.dev`, if enabled for the account.
- The default address is `SITE_URL` in `tools/site/build.mjs`.
- **Known console noise:** the `dualmindlab.tech` zone injects Cloudflare Zaraz (Google Analytics) and bot-detection scripts into every subdomain. The site's Content Security Policy blocks their requests, so nothing is sent, but the browser console shows the blocked calls. Turning Zaraz off for this hostname is a zone setting in the Cloudflare dashboard.

## The live endpoints (SHIP-9.7)

The Worker also answers two paths, and nothing else: `/today.svg` (an inked card of today's island, used by the README) and `/today.json`. They're computed from the date with the game's shared generator, coastline only, cached for at most 10 minutes. `wrangler.jsonc` sends only these two paths to the Worker (`run_worker_first`); every file in `site/` is served first, as before. The code is `tools/site/worker.ts` and `tools/site/island-facts.ts`.

**After merging, deploy once:** `npm run site && npx wrangler deploy`. Until then the README's live card shows as a broken image. Check it with `curl -I https://isle-of-maybe.dualmindlab.tech/today.svg` (expect `200` and `image/svg+xml`). Note: a Pages project connected from Git (below) serves files only; the live card needs the Worker.

## Connect it to Cloudflare from Git instead (about 5 minutes, works on a phone)

1. Open **dash.cloudflare.com**, sign in, and go to **Workers & Pages**.
2. Tap **Create** (or **Create application**), then the **Pages** tab, then **Connect to Git** (on some screens it says **Import an existing Git repository**).
3. Pick **GitHub** and allow the Cloudflare app to see **harshbhx/isle-of-maybe** (only that repo is enough). Select it and tap **Begin setup**.
4. Fill in the settings:
   | Field                  | Value                                                              |
   | ---------------------- | ------------------------------------------------------------------ |
   | Project name           | `isle-of-maybe` (this makes the address `isle-of-maybe.pages.dev`) |
   | Production branch      | `main`                                                             |
   | Framework preset       | None                                                               |
   | Build command          | `exit 0`                                                           |
   | Build output directory | `site`                                                             |
5. Optional but faster: open **Environment variables (advanced)** and add `SKIP_DEPENDENCY_INSTALL` = `1`, so Cloudflare doesn't install the game's packages it doesn't need.
6. Tap **Save and Deploy**. When it finishes, open `https://isle-of-maybe.pages.dev`. You should see "Trust a stranger's map." and today's island coastline.

After this, every merge to `main` redeploys the site by itself.

**If Cloudflare gives a different address** (for example `isle-of-maybe-abc.pages.dev`, or a custom domain), tell the coding agent the address. It reruns `SITE_URL=https://that-address npm run site` so the share cards and canonical links point to the right place.

**Custom domain (optional):** in the project, go to **Custom domains** → **Set up a domain**, then follow the prompts.

## After it's live

- Paste the address into the Devvit app page's **Website** field (see `docs/assets/README.md`). Use `/privacy` and `/terms` for the policy fields.
- Check one link preview: paste the address into a chat. The card should show the island art and "Isle of Maybe".

## Editing the site

- Page sources are in `tools/site/pages/`, with the shared header and footer in `_layout.html`. Styles are in `site/assets/site.css`.
- Privacy and Terms are generated from `PRIVACY.md` and `TERMS.md`. Edit the Markdown, never the HTML.
- After any change, run `npm run site`. The unit tests fail if `site/` is out of date with its sources (SHIP-9.3) or if a page tries to load anything from outside (SHIP-9.2).
- To try it locally, serve `site/` with any static server. Cloudflare maps `/how-to-play` to `how-to-play.html`, and so do most static servers with "clean URLs" on.
