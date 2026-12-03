import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

type WorkerReply = { valid?: boolean; expires?: string; error?: string; checked_at?: string };
type LicenseCache = { keyHash: string; valid: boolean; expires: string | null; checkedAt: number; lastSuccessAt: number; error?: string };
const DATA_FILE = '/data/zyro-license-cache.json';
const CACHE_MS = 24 * 60 * 60 * 1000;
const GRACE_MS = 72 * 60 * 60 * 1000;

function currentKey(): string {
  return (process.env.LICENSE_KEY || '').trim().toUpperCase();
}
function workerUrl(): string {
  return (process.env.WORKER_URL || '').trim().replace(/\/+$/, '');
}
function nodeId(): string {
  const configured = (process.env.LICENSE_NODE_ID || '').trim();
  if (/^[a-f0-9]{64}$/i.test(configured)) return configured;
  const mac = Object.values(os.networkInterfaces()).flat().find((item) => item && !item.internal && item.mac && item.mac !== '00:00:00:00:00:00')?.mac || 'unknown';
  return crypto.createHash('sha256').update(os.hostname() + mac).digest('hex');
}
async function readCache(): Promise<LicenseCache | null> {
  try { return JSON.parse(await fs.readFile(DATA_FILE, 'utf8')) as LicenseCache; } catch { return null; }
}
async function writeCache(cache: LicenseCache): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(cache, null, 2), { mode: 0o600 });
}
function keyDigest(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}
async function verifyRemote(key: string): Promise<WorkerReply> {
  const base = workerUrl();
  if (!base) throw new Error('License service URL is not configured');
  const response = await fetch(base + '/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key, node_id: nodeId() }),
    signal: AbortSignal.timeout(8000),
  });
  const body = await response.json() as WorkerReply;
  if (!response.ok && response.status >= 500) throw new Error('License service temporarily unavailable');
  return body;
}
export async function getLicenseStatus(force = false) {
  const key = currentKey();
  if (!key) return { state: 'unlicensed', needsKey: true, valid: false, contact: 'contact_aniket.banerjee@gmail.com' };
  const digest = keyDigest(key);
  const cached = await readCache();
  const now = Date.now();
  if (!force && cached && cached.keyHash === digest && now - cached.checkedAt < CACHE_MS) {
    const notExpired = !cached.expires || Date.parse(cached.expires + 'T23:59:59.999Z') >= now;
    return { state: cached.valid && notExpired ? 'licensed' : 'unlicensed', valid: cached.valid && notExpired, expires: cached.expires, cached: true };
  }
  try {
    const result = await verifyRemote(key);
    const valid = result.valid === true;
    const next: LicenseCache = {
      keyHash: digest, valid, expires: result.expires || null,
      checkedAt: now, lastSuccessAt: now, ...(result.error ? { error: result.error } : {}),
    };
    await writeCache(next);
    const notExpired = !next.expires || Date.parse(next.expires + 'T23:59:59.999Z') >= now;
    return { state: valid && notExpired ? 'licensed' : 'unlicensed', valid: valid && notExpired, expires: next.expires, error: result.error || null, cached: false };
  } catch (error) {
    if (cached && cached.keyHash === digest && cached.valid && now - cached.lastSuccessAt <= GRACE_MS) {
      const notExpired = !cached.expires || Date.parse(cached.expires + 'T23:59:59.999Z') >= now;
      if (notExpired) return { state: 'grace', valid: true, expires: cached.expires, grace: true, graceHoursRemaining: Math.max(0, Math.ceil((GRACE_MS - (now - cached.lastSuccessAt)) / 3600000)) };
    }
    return { state: 'unlicensed', valid: false, error: error instanceof Error ? error.message : 'License verification failed' };
  }
}
async function persistKeyToEnv(key: string): Promise<void> {
  const envFile = process.env.LICENSE_ENV_FILE || '/app/config/.env';
  let content = '';
  try { content = await fs.readFile(envFile, 'utf8'); } catch { throw new Error('Cannot access the installation .env file. Check the backend bind mount and permissions.'); }
  const line = 'LICENSE_KEY=' + JSON.stringify(key);
  const pattern = /^LICENSE_KEY=.*$/m;
  content = pattern.test(content) ? content.replace(pattern, line) : content.trimEnd() + '\n' + line + '\n';
  await fs.writeFile(envFile, content, { mode: 0o640 });
}
export async function activateLicense(keyInput: string) {
  const key = keyInput.trim().toUpperCase();
  if (!/^ZYRO-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) return { valid: false, error: 'Enter a valid Zyro license key.' };
  const result = await verifyRemote(key);
  if (result.valid !== true) return { valid: false, error: result.error || 'Invalid, expired, revoked, or already-bound license.' };
  await persistKeyToEnv(key);
  process.env.LICENSE_KEY = key;
  await writeCache({ keyHash: keyDigest(key), valid: true, expires: result.expires || null, checkedAt: Date.now(), lastSuccessAt: Date.now() });
  return { valid: true, expires: result.expires || null };
}
export async function adminWorkerRequest(pathname: string, body: Record<string, unknown> = {}) {
  const base = workerUrl();
  const secret = (process.env.ADMIN_SECRET || '').trim();
  if (!base || !secret) throw new Error('Key management is available only on the private Zyro operator instance.');
  const response = await fetch(base + pathname, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Admin-Secret': secret },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json() as Record<string, unknown>;
  if (!response.ok) throw new Error(String(result.error || 'License service request failed'));
  return result;
}
export async function licenseGate(_req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) {
  const status = await getLicenseStatus();
  if (status.valid) return next();
  res.status(423).json({ error: 'A valid Zyro Panel license is required.', license: status });
}
