# Zyro Panel distribution service

This directory contains the licence service Worker and the D1 schema.

## D1
Create a dedicated D1 database named `zyro-panel-licensing` and apply `schema.sql`.

## Worker bindings and secrets
- D1 binding: `DB` -> the dedicated Zyro Panel licensing database
- Secret: `ADMIN_TOKEN` -> a long random admin bearer token
- Secret: `GITHUB_TOKEN` -> fine-grained GitHub token with read-only Contents access to the private `buildwithaiket/Zyro-panel` repository

The Worker is designed to expose:
- `POST /admin/licenses` to issue keys (keys are shown once)
- `POST /admin/licenses/revoke` to revoke a licence by ID
- `POST /admin/licenses/reset` to clear an installation binding after a support-approved reset
- `POST /v1/redeem` to activate a key against one installation ID
- `POST /v1/authorize` to validate a saved installation token
- `GET /v1/release/latest` and `GET /v1/download` for private GitHub Release assets

A key is redeemed once. The installation token is returned once and must be saved on the customer's server. The raw licence key is never stored in D1.
