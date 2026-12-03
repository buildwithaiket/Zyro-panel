# Zyro Panel license Worker

This Worker stores license records in Cloudflare KV. It is separate from the game panel.

## One-time setup

From this directory:

```sh
npx wrangler kv namespace create LICENSES
```

Copy the returned namespace ID into `wrangler.toml` where the placeholder is shown. Then create a strong random admin secret and store it as a Worker secret:

```sh
openssl rand -hex 32
npx wrangler secret put ADMIN_SECRET
npx wrangler deploy
```

Never put `ADMIN_SECRET` in customer panel environments. Set it only on your private operator installation.

## API

- `POST /verify`: body `{ "key": "ZYRO-XXXX-XXXX-XXXX", "node_id": "<64-char SHA-256>" }`.
- `POST /admin/create-key`: protected by `X-Admin-Secret`; body `{ "email": "...", "days": 30 }`.
- `POST /admin/revoke-key`: protected; body `{ "key": "..." }`.
- `POST /admin/list-keys`: protected; returns all stored records.

## KV record

Each value is JSON with `key`, `email`, `node_id`, `created`, `expires`, and `active`. The first successful verification writes `node_id`, binding the key to that installation.

The Worker does not issue trial keys. Create 30-day keys for the standard ₹199 monthly term. The panel caches successful verification for 24 hours and allows a 72-hour offline grace period from the last successful check.
