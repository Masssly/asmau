# Recording sync (optional, live)

`worker.js` is a small Cloudflare Worker that stores parents' **already
encrypted** recordings in the `asmau` R2 bucket, so a parent who chooses to can
record once and hear it on every device. Parents who don't choose it are
unaffected: recording on each device keeps working with no sign-in.

Browser side: `shared/sync.js` and the panel in `tools/record-voice`.
Deployed at the address in `../config.json` (the one place it is written down).

## Deploy (needs a Cloudflare API token, or `wrangler login`)

    cd sync
    npx wrangler login
    npx wrangler deploy

This prints a `https://asmau-sync.<your-subdomain>.workers.dev` address.
No secret is needed: access is by a secret family id the browser derives.

## Before switching it on for families

- `privacy.html` already describes it; keep it in step with any change here.
- Per family: 10 MB total (owner, 14 December 2026; 25 MB for families from before), 5 MB per file (`FREE_LIMIT`,
  `EARLY_LIMIT`, `MAX` in `worker.js`).
  Requests: 120 a minute per code and 300 per network address (`wrangler.toml`).
  Cloudflare's limiter is approximate and per location, so it stops a runaway
  device but not a determined flood; add a Cloudflare WAF rule if that matters.
- Retention: a daily job (03:17 UTC) deletes a family unused for 365 days.
  "Used" = any request with the code (a marker object `_active/<family>`,
  refreshed at most once a day). `purgeInactive()` in `worker.js` works through
  the markers 500 at a time and remembers where it stopped.
- Making a new family: 10 a minute per network address, and no more than 1000 families in
  all (`MAX_FAMILIES`); beyond that the Worker answers 503 until you raise it.
- Decide retention: delete a family's data after N months of no use.
- The family code cannot be recovered if lost (said in the panel and the privacy note).

## Raising one family's limit (after a donation, or for family and friends)

The short way: the parent sends their support reference (My recordings shows it under the space used), and the owner
opens **Asmau Space** in My Tools (`~/scripts/asmau-space/`). It puts the size in MB into the bucket as
`_space/<reference>`, with the owner's own Cloudflare login. The same by hand:

    echo 100 > mb && npx wrangler r2 object put asmau/_space/3F9A12C0 --file mb --remote

The other way, with the owner token:

A parent who hits the limit sees a support reference (like `3F9A-12C0`) and a
Ko-fi link. They put the reference in their Ko-fi message. To raise their limit:

    curl -X PUT https://asmau-sync.mohammed-sadat-abdulai.workers.dev/admin/limit \
      -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" \
      -d '{"ref":"3F9A12C0","mb":100}'

`GET /admin/limit?ref=3F9A12C0` shows the space used and the limit. The token is
the Worker secret `ADMIN_TOKEN` (set with `npx wrangler secret put ADMIN_TOKEN`);
keep it out of the repository. The limit can only go up from the free 10 MB, to
at most 5000 MB, and is deleted with the family when it is cleaned up after a
year unused.

## Pictures and sounds on R2

`GET /media/<10 hex>/<repo path>` serves a picture or sound (public, cached for a
year, any origin). `PUT /admin/media/<key>` uploads one (owner token; the key's
first 10 hex digits must be the start of the file's SHA-1, so a wrong or partial
upload is refused). Use `node scripts/publish-media.js` rather than calling it by
hand. Objects live under `media/` in the same bucket as the recordings, and the
yearly clean-up never touches them.
