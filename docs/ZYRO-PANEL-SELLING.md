# Selling Zyro Panel licenses

## Offer

- Product: Zyro Panel, a self-hosted game-server control panel.
- Price: ₹199 per server per month.
- Trial: No free trial.
- Delivery: Manual. Create a license in your private management panel, then send the key by email or WhatsApp.
- Contact: contact_aniket.banerjee@gmail.com

## Fulfil an order

1. Confirm payment and the buyer's email.
2. Open your private management instance at `/admin/keys`.
3. Create a key for the buyer with the purchased number of days (30 days is the usual monthly term).
4. Copy the generated `ZYRO-XXXX-XXXX-XXXX` key.
5. Send the key and activation instructions to the buyer.
6. Keep the order record and expiry date in your own sales ledger.

## Customer activation

The customer installs Zyro Panel, opens the activation screen, pastes their key, and selects **Activate**. The first successful activation binds the key to that server. A key cannot be activated on a second server after binding.

## Renewals, transfers and revocation

- Renewal: create a replacement key for the new paid period and send it to the customer. (Automated extension/renewal is not currently implemented.)
- Server migration: contact the operator. Do not promise self-service transfers; the current binding is intentionally strict.
- Refund/cancellation: revoke the relevant key from the private management panel.
- Support: contact_aniket.banerjee@gmail.com

## Important operations

- Keep the Cloudflare Worker `ADMIN_SECRET` private. It must exist only on your own management installation, never on customer servers.
- Set `WORKER_URL` on every installation.
- Back up the Cloudflare KV namespace and your order ledger.
- The license check is a technical control, not a substitute for clear customer terms, invoices, tax compliance, or refund policies.
- Do not advertise a trial: this product configuration has no free trial.
