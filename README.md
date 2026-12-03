# Zyro Panel

**A self-hosted control panel for deploying and managing game servers.**

Zyro Panel is a branded fork of [OVHcloud Game Panel](https://github.com/ovh/game-panel), built on React, TypeScript, Node.js, Express, SQLite and Docker.

> **Open-source notices:** This project is derived from OVHcloud Game Panel and retains the original Apache License 2.0 terms and upstream attribution. Original OVH copyright and attribution notices remain in place. Zyro-specific additions are separately identified.

## Zyro licensing

- Price: **₹199 per server / month**
- Trial: **No free trial**
- License delivery: manually issued by the operator
- Contact: **contact_aniket.banerjee@gmail.com**
- License format: `ZYRO-XXXX-XXXX-XXXX`

A license binds to the first server that activates it. License verification uses a separate Cloudflare Worker and KV namespace. See [license-worker](license-worker/) and [the selling guide](docs/ZYRO-PANEL-SELLING.md).

## Installation

Follow the existing Linux installation flow in `deploy/install.sh`. The installer configures the panel and does not ask for a license key. After installation, open the panel and enter the key supplied by Zyro support.

Set `WORKER_URL` in `deploy/.env` to your deployed Worker URL. Keep `ADMIN_SECRET` empty on customer installations. Only your private operator installation may hold the Worker admin secret. The installer intentionally does not prompt for a license key.\n\n### Deploy the license Worker\n\n1. Create a Cloudflare KV namespace named `LICENSES`.\n2. Put its namespace ID in `license-worker/wrangler.toml`.\n3. From `license-worker/`, run `npx wrangler secret put ADMIN_SECRET` and set a long random secret.\n4. Deploy with `npx wrangler deploy`.\n5. Set the resulting HTTPS Worker URL in the private operator panel and each customer installation's `WORKER_URL`.\n6. Set `ADMIN_SECRET` only in the private operator panel's `deploy/.env`. Keep it empty on all customer servers.\n7. Restart the backend stack after editing `.env` so Docker receives the updated environment.\n\nThe operator's private instance must also have an active Zyro license. The key manager is available at `/admin/keys`; the public health page is at `/status`. 

## Project structure

- `frontend/`: React + Vite interface.
- `backend/`: Express API, background services and SQLite.
- `deploy/`: Docker Compose and installation scripts.
- `license-worker/`: Cloudflare Worker and KV-backed license API.
- `docs/ZYRO-PANEL-SELLING.md`: manual license sales workflow.

## Build and development

Use the package scripts in the respective `backend` and `frontend` directories. See the upstream documentation for the original game-server and deployment capabilities.

## License and attribution

The upstream project is licensed under Apache License 2.0. See [LICENSE](LICENSE). Preserve upstream notices when redistributing. Zyro-specific additions are copyright Aniket Banerjee, 2026.
