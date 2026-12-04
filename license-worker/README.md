# Zyro Panel license Worker

This Worker stores license records in Cloudflare KV. It is separate from the game panel.

## One-time setup

From this directory:

```sh
npx wrangler kv namespace create LICENSES
```

The production namespace is already provisioned for Zyro Panel. Its ID is configured in `wrangler.toml`. If you deploy into another Cloudflare account, create a new namespace and replace that ID. Then create a strong random admin secret and store it as a Worker secret:

```sh
openssl rand -hex 32
npx wrangler secret put ADMIN_SECRET
npx wrangler deploy
```

## Existing Zyro Cloudflare deployment

The production Worker is deployed at `https://zyro-panel-license.aniketbanerjee12233.workers.dev` and is bound to the `zyro-panel-licenses` KV namespace. The repository `wrangler.toml` is configured for that namespace. To deploy updates, authenticate Wrangler to the same Cloudflare account and run `npx wrangler deploy` from this directory.

The panel installer defaults `WORKER_URL` to the production endpoint. Override it with `--worker-url https://your-worker.example` or `GP_WORKER_URL` if deploying a separate Worker.

For the private operator installation only, set the same `ADMIN_SECRET` value in the panel host `.env` that is configured as the Cloudflare Worker secret. Leave `ADMIN_SECRET` empty on all customer installations. Never commit this value or expose it in frontend code. If the Worker secret has been rotated, update the operator `.env` to match before using `/admin/keys`.


Never put `ADMIN_SECRET` in customer panel environments. Set it only on your private operator installation.

## API

- `POST /verify`: body `{ "key": "ZYRO-XXXX-XXXX-XXXX", "node_id": "<64-char SHA-256>" }`.
- `POST /admin/create-key`: protected by `X-Admin-Secret`; body `{ "email": "...", "days": 30 }`.
- `POST /admin/revoke-key`: protected; body `{ "key": "..." }`.
- `POST /admin/list-keys`: protected; returns all stored records.

## KV record

Each value is JSON with `key`, `email`, `node_id`, `created`, `expires`, and `active`. The first successful verification writes `node_id`, binding the key to that installation.

The Worker does not issue trial keys. Create 30-day keys for the standard ₹199 monthly term. The panel caches successful verification for 24 hours and allows a 72-hour offline grace period from the last successful check.
