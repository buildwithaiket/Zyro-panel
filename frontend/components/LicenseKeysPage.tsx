import { useEffect, useState } from 'react';
import { Login } from './Login';
import { Copy, Plus, RefreshCw, ShieldAlert, Ban, X } from 'lucide-react';

type LicenseKey = { key: string; email: string; node_id: string | null; created: string; expires: string; active: boolean };
const token = () => localStorage.getItem('auth_token') || '';
async function request(path: string, method = 'GET', body?: unknown) {
  const response = await fetch('/api/admin/licenses' + path, {
    method, headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + token() },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
export function LicenseKeysPage() {
  const [authenticated, setAuthenticated] = useState(Boolean(token()));
  const [keys, setKeys] = useState<LicenseKey[]>([]);
  const [email, setEmail] = useState('');
  const [days, setDays] = useState('30');
  const [createdKey, setCreatedKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const load = async () => {
    setLoading(true); setError('');
    try { const data = await request(''); setKeys(data.keys || []); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load licenses'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (authenticated) void load(); }, [authenticated]);
  if (!authenticated) return <Login onLogin={() => setAuthenticated(true)} />;
  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setCreating(true); setError('');
    try {
      const result = await request('', 'POST', { email, days: Number(days) });
      setCreatedKey(result.key); setEmail(''); setShowCreate(false); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create key'); }
    finally { setCreating(false); }
  };
  const revoke = async (key: string) => {
    if (!window.confirm('Revoke ' + key + '?')) return;
    try { await request('/revoke', 'POST', { key }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not revoke key'); }
  };
  const copy = async (value: string) => { await navigator.clipboard.writeText(value); };
  return <main className="min-h-screen bg-[#080711] px-4 py-8 text-white sm:px-8">
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div><div className="flex items-center gap-3"><img src="/zyro-logo.svg" className="h-9 w-9" alt="Zyro Panel"/><span className="text-xs font-semibold uppercase tracking-[.25em] text-violet-300">Zyro Panel</span></div><h1 className="mt-3 text-3xl font-semibold">License management</h1><p className="mt-1 text-sm text-slate-400">Private operator console · ₹199 per month</p></div>
        <div className="flex gap-2">
          <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold hover:bg-violet-500"><Plus className="h-4 w-4"/>Create key</button>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/5"><RefreshCw className="h-4 w-4"/>Refresh</button>
        </div>
      </header>
      {error && <p role="alert" className="mb-4 rounded-lg border border-rose-400/20 bg-rose-400/5 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {createdKey && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><div><p className="text-xs font-semibold text-emerald-300">License created. Send this key to the customer.</p><code className="mt-1 block font-mono text-sm">{createdKey}</code></div><button onClick={() => void copy(createdKey)} className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/20 px-3 py-2 text-xs text-emerald-200"><Copy className="h-3.5 w-3.5"/>Copy key</button></div>}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
        <div className="border-b border-white/10 px-5 py-4"><h2 className="font-semibold">Issued keys</h2><p className="mt-1 text-xs text-slate-400">Each key binds to the first server that activates it.</p></div>
        {loading ? <p className="p-6 text-sm text-slate-400">Loading keys…</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Expiry</th><th className="px-5 py-3">Node</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Actions</th></tr></thead><tbody>{keys.map(item => {const remaining=Math.ceil((new Date(item.expires+'T23:59:59Z').getTime()-Date.now())/86400000);return <tr key={item.key} className="border-t border-white/[0.07]"><td className="px-5 py-4"><div className="font-medium">{item.email}</div><div className="mt-1 font-mono text-xs text-slate-500">{item.key}</div></td><td className="whitespace-nowrap px-5 py-4">{item.expires}<div className="text-xs text-slate-500">{remaining>0?remaining+' days left':'Expired'}</div></td><td className="px-5 py-4 font-mono text-xs text-slate-500">{item.node_id?item.node_id.slice(0,12)+'…':'Not bound'}</td><td className="px-5 py-4"><span className={item.active&&remaining>=0?'text-emerald-300':'text-rose-300'}>{item.active&&remaining>=0?'Active':'Inactive'}</span></td><td className="whitespace-nowrap px-5 py-4"><button onClick={()=>void copy(item.key)} title="Copy key" className="mr-2 rounded-md p-2 hover:bg-white/10"><Copy className="h-4 w-4"/></button>{item.active&&<button onClick={()=>void revoke(item.key)} title="Revoke key" className="rounded-md p-2 text-rose-300 hover:bg-rose-400/10"><Ban className="h-4 w-4"/></button>}</td></tr>})}{keys.length===0&&<tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">No keys have been issued yet.</td></tr>}</tbody></table></div>}
      </section>
      {showCreate && <div className="fixed inset-0 z-[100] grid place-items-center bg-black/75 p-4" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowCreate(false); }}><section role="dialog" aria-modal="true" aria-labelledby="create-license-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151124] p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h2 id="create-license-title" className="text-lg font-semibold">Create license key</h2><button type="button" onClick={() => setShowCreate(false)} className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Close"><X className="h-4 w-4"/></button></div><form onSubmit={create} className="space-y-4"><label className="block text-xs text-slate-400">Customer email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-400"/></label><label className="block text-xs text-slate-400">License duration (days)<input required type="number" min="1" max="3650" value={days} onChange={e=>setDays(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-400"/></label><button disabled={creating} className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50">{creating?'Creating…':'Create key'}</button></form></section></div>}
      <p className="mt-6 flex items-center gap-2 text-xs text-slate-600"><ShieldAlert className="h-4 w-4"/>Operator-only page. Worker admin credentials must never be installed on customer servers.</p>
      <button onClick={()=>{localStorage.removeItem('auth_token');setAuthenticated(false)}} className="mt-5 text-xs text-slate-500 hover:text-white">Sign out</button>
    </div>
  </main>;
}
