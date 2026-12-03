const KEY_PREFIX = "ZYRO-";
const KEY_RE = /^ZYRO-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const dateOnly = (value) => new Date(value).toISOString().slice(0, 10);
function requireAdmin(request, env) {
  const supplied = request.headers.get("X-Admin-Secret") || "";
  return Boolean(env.ADMIN_SECRET && supplied && supplied.length === env.ADMIN_SECRET.length && crypto.subtle && timingSafeEqual(supplied, env.ADMIN_SECRET));
}
function timingSafeEqual(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function randomKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), n => alphabet[n % alphabet.length]).join("");
  return KEY_PREFIX + part() + "-" + part() + "-" + part();
}
async function readBody(request) {
  try { return await request.json(); } catch { return null; }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "Content-Type, X-Admin-Secret" } });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    const body = await readBody(request);
    if (!body || typeof body !== "object") return json({ error: "Invalid JSON body" }, 400);

    if (url.pathname === "/verify") {
      const key = String(body.key || "").toUpperCase();
      const nodeId = String(body.node_id || "");
      if (!KEY_RE.test(key) || !/^[a-f0-9]{64}$/i.test(nodeId)) return json({ valid: false, error: "Invalid key or node identifier" }, 400);
      const record = await env.LICENSES.get(key, "json");
      if (!record || record.active !== true) return json({ valid: false, error: "Key is invalid or revoked" });
      if (record.node_id && record.node_id !== nodeId) return json({ valid: false, error: "Key is already bound to another server" });
      const expiresAt = Date.parse(record.expires + "T23:59:59.999Z");
      if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return json({ valid: false, expires: record.expires, error: "License expired" });
      if (!record.node_id) {
        record.node_id = nodeId;
        record.bound_at = new Date().toISOString();
        await env.LICENSES.put(key, JSON.stringify(record));
      }
      return json({ valid: true, expires: record.expires, checked_at: new Date().toISOString() });
    }

    if (url.pathname.startsWith("/admin/")) {
      if (!requireAdmin(request, env)) return json({ error: "Forbidden" }, 403);
      if (url.pathname === "/admin/create-key") {
        const email = String(body.email || "").trim().slice(0, 254);
        const days = Number(body.days);
        if (!email || !email.includes("@") || !Number.isInteger(days) || days < 1 || days > 3650) return json({ error: "A valid email and days (1-3650) are required" }, 400);
        let key;
        do { key = randomKey(); } while (await env.LICENSES.get(key));
        const created = new Date();
        const expires = new Date(created.getTime() + days * 86400000);
        const record = { key, email, node_id: null, created: created.toISOString(), expires: dateOnly(expires), active: true };
        await env.LICENSES.put(key, JSON.stringify(record));
        return json({ key, email, expires: record.expires, active: true });
      }
      if (url.pathname === "/admin/revoke-key") {
        const key = String(body.key || "").toUpperCase();
        if (!KEY_RE.test(key)) return json({ error: "Invalid key format" }, 400);
        const record = await env.LICENSES.get(key, "json");
        if (!record) return json({ error: "Key not found" }, 404);
        record.active = false;
        record.revoked = new Date().toISOString();
        await env.LICENSES.put(key, JSON.stringify(record));
        return json({ success: true });
      }
      if (url.pathname === "/admin/list-keys") {
        const names = [];
        let cursor;
        do {
          const page = await env.LICENSES.list({ limit: 1000, ...(cursor ? { cursor } : {}) });
          names.push(...page.keys.map(item => item.name));
          cursor = page.list_complete ? undefined : page.cursor;
        } while (cursor);
        const records = await Promise.all(names.map(async name => env.LICENSES.get(name, "json")));
        return json({ keys: records.filter(Boolean).sort((a,b) => String(b.created).localeCompare(String(a.created))) });
      }
    }
    return json({ error: "Not found" }, 404);
  }
};