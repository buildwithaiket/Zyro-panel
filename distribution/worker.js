const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const corsHeaders = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type,authorization" };
const REPO = "buildwithaiket/Zyro-panel";
const BUNDLE_ASSET = "zyro-panel-bundle.tar.gz";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...corsHeaders } });
}
function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function randomToken(bytes = 32) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return b64url(data);
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function validId(value) {
  return typeof value === "string" && /^[a-zA-Z0-9._:-]{8,128}$/.test(value);
}
function bearer(request) {
  return request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
}
async function github(path, env, accept = "application/vnd.github+json") {
  if (!env.GITHUB_TOKEN) throw new Error("GitHub release access is not configured yet");
  return fetch("https://api.github.com" + path, {
    headers: { authorization: "Bearer " + env.GITHUB_TOKEN, accept, "x-github-api-version": "2022-11-28", "user-agent": "Zyro-Panel-Distribution" },
    redirect: "manual"
  });
}
async function handle(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (url.pathname === "/health") return json({ ok: true, service: "zyro-panel-distribution" });

  if (url.pathname === "/install.sh" && request.method === "GET") {
    const response = await github("/repos/" + REPO + "/contents/distribution/install.sh?ref=main", env);
    if (!response.ok) return json({ error: "Unable to load the installer bootstrap", upstreamStatus: response.status }, 502);
    const file = await response.json();
    const binary = atob(String(file.content || "").replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new Response(new TextDecoder().decode(bytes), { headers: { "content-type": "text/x-shellscript; charset=utf-8", "cache-control": "no-store" } });
  }

  if (url.pathname === "/admin/licenses" && request.method === "POST") {
    if (!env.ADMIN_TOKEN || bearer(request) !== env.ADMIN_TOKEN) return json({ error: "Unauthorized" }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
    const count = Math.max(1, Math.min(20, Number(body.count) || 1));
    const note = typeof body.note === "string" ? body.note.slice(0, 160) : null;
    const issued = [];
    for (let i = 0; i < count; i++) {
      const key = "ZYRO-" + randomToken(18).toUpperCase().replace(/[-_]/g, "").match(/.{1,6}/g).join("-");
      const id = crypto.randomUUID();
      await env.DB.prepare("INSERT INTO licenses (id,key_hash,status,note,created_at) VALUES (?,?, 'active', ?, ?)")
        .bind(id, await sha256(key), note, new Date().toISOString()).run();
      issued.push({ id, key });
    }
    return json({ issued });
  }

  if (url.pathname === "/admin/licenses/revoke" && request.method === "POST") {
    if (!env.ADMIN_TOKEN || bearer(request) !== env.ADMIN_TOKEN) return json({ error: "Unauthorized" }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
    if (typeof body.id !== "string") return json({ error: "License id required" }, 400);
    const result = await env.DB.prepare("UPDATE licenses SET status='revoked' WHERE id=?").bind(body.id).run();
    return json({ success: result.meta.changes === 1 });
  }

  if (url.pathname === "/admin/licenses/reset" && request.method === "POST") {
    if (!env.ADMIN_TOKEN || bearer(request) !== env.ADMIN_TOKEN) return json({ error: "Unauthorized" }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
    if (typeof body.id !== "string") return json({ error: "License id required" }, 400);
    const result = await env.DB.prepare("UPDATE licenses SET activated_at=NULL, installation_id=NULL, installation_token_hash=NULL WHERE id=? AND status='active'").bind(body.id).run();
    return json({ success: result.meta.changes === 1 });
  }

  if (url.pathname === "/v1/redeem" && request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
    const key = typeof body.key === "string" ? body.key.trim().toUpperCase() : "";
    const installationId = body.installationId;
    if (!/^ZYRO-[A-Z0-9-]{20,80}$/.test(key) || !validId(installationId)) return json({ error: "A valid licence key and installation ID are required" }, 400);
    const license = await env.DB.prepare("SELECT id,status,activated_at,installation_id FROM licenses WHERE key_hash=?").bind(await sha256(key)).first();
    if (!license || license.status !== "active") return json({ error: "Licence is invalid or revoked" }, 403);
    if (license.activated_at) return json({ error: license.installation_id === installationId ? "This licence is already activated. Use the saved installation token." : "This licence has already been activated. Contact Zyro support for a reset." }, 409);
    const token = randomToken(32);
    const now = new Date().toISOString();
    const updated = await env.DB.prepare("UPDATE licenses SET activated_at=?,installation_id=?,installation_token_hash=? WHERE id=? AND status='active' AND activated_at IS NULL")
      .bind(now, installationId, await sha256(token), license.id).run();
    if (updated.meta.changes !== 1) return json({ error: "Licence was redeemed by another request. Retry using your installation token or contact support." }, 409);
    return json({ success: true, installationToken: token, installationId, message: "Licence activated. Save the installation token securely." });
  }

  if (url.pathname === "/v1/authorize" && request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
    const token = typeof body.token === "string" ? body.token : "";
    const installationId = body.installationId;
    if (!token || !validId(installationId)) return json({ error: "Installation token and ID are required" }, 400);
    const license = await env.DB.prepare("SELECT id FROM licenses WHERE status='active' AND installation_id=? AND installation_token_hash=?")
      .bind(installationId, await sha256(token)).first();
    if (!license) return json({ error: "Installation is not authorised" }, 403);
    return json({ success: true });
  }

  if (url.pathname === "/v1/releases" && request.method === "GET") {
    const auth = await authorizeRequest(request, env);
    if (!auth) return json({ error: "Installation is not authorised" }, 403);
    const response = await github("/repos/" + REPO + "/releases?per_page=100", env);
    if (!response.ok) return json({ error: "Unable to read Zyro releases", upstreamStatus: response.status }, 502);
    const entries = await response.json();
    const releases = (Array.isArray(entries) ? entries : []).filter(item => item && item.draft !== true && typeof item.tag_name === "string");
    return json(releases.map(item => ({
      tag_name: item.tag_name,
      name: item.name,
      body: item.body,
      html_url: null,
      published_at: item.published_at,
      draft: false,
      prerelease: item.prerelease === true
    })));
  }

  if (url.pathname === "/v1/release/latest" && request.method === "GET") {
    const auth = await authorizeRequest(request, env);
    if (!auth) return json({ error: "Installation is not authorised" }, 403);
    const response = await github("/repos/" + REPO + "/releases/latest", env);
    if (!response.ok) return json({ error: "Unable to read the latest Zyro release", upstreamStatus: response.status }, 502);
    const release = await response.json();
    const asset = (release.assets || []).find(item => item.name === BUNDLE_ASSET);
    if (!asset) return json({ error: "The latest release does not contain the Zyro installer bundle" }, 404);
    return json({ version: release.tag_name, name: release.name, publishedAt: release.published_at, asset: { name: asset.name, size: asset.size, url: "/v1/download?installationId=" + encodeURIComponent(url.searchParams.get("installationId")) + "&asset=zyro-panel-bundle.tar.gz" }, checksumUrl: "/v1/download?installationId=" + encodeURIComponent(url.searchParams.get("installationId")) + "&asset=SHA256SUMS" });
  }

  if (url.pathname === "/v1/download" && request.method === "GET") {
    const auth = await authorizeRequest(request, env);
    if (!auth) return json({ error: "Installation is not authorised" }, 403);
    const tag = url.searchParams.get("tag");
    const releasePath = tag
      ? "/repos/" + REPO + "/releases/tags/" + encodeURIComponent(tag)
      : "/repos/" + REPO + "/releases/latest";
    const releaseResponse = await github(releasePath, env);
    if (!releaseResponse.ok) return json({ error: "Unable to read the latest Zyro release", upstreamStatus: releaseResponse.status }, 502);
    const release = await releaseResponse.json();
    const requestedAsset = url.searchParams.get("asset") || BUNDLE_ASSET;
    if (![BUNDLE_ASSET, "SHA256SUMS"].includes(requestedAsset)) return json({ error: "Unsupported release asset" }, 400);
    const asset = (release.assets || []).find(item => item.name === requestedAsset);
    if (!asset) return json({ error: "Release asset not found: " + requestedAsset }, 404);
    const assetResponse = await github("/repos/" + REPO + "/releases/assets/" + asset.id, env, "application/octet-stream");
    if (![200, 302, 301].includes(assetResponse.status)) return json({ error: "GitHub did not authorise the release download", upstreamStatus: assetResponse.status }, 502);
    const location = assetResponse.headers.get("location");
    if (location) return Response.redirect(location, 302);
    return new Response(assetResponse.body, { status: 200, headers: { "content-type": "application/gzip", "content-disposition": 'attachment; filename="zyro-panel-bundle.tar.gz"', "cache-control": "private, no-store" } });
  }

  return json({ error: "Not found" }, 404);
}
async function authorizeRequest(request, env) {
  const url = new URL(request.url);
  const token = bearer(request) || url.searchParams.get("token") || "";
  const installationId = url.searchParams.get("installationId") || "";
  if (!token || !validId(installationId)) return false;
  const row = await env.DB.prepare("SELECT id FROM licenses WHERE status='active' AND installation_id=? AND installation_token_hash=?")
    .bind(installationId, await sha256(token)).first();
  return Boolean(row);
}
export default { async fetch(request, env) {
  try { return await handle(request, env); }
  catch (error) { return json({ error: error instanceof Error ? error.message : "Internal error" }, 500); }
} };
