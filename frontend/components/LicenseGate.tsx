import { useEffect, useState, type ReactNode } from 'react';
import { KeyRound, ShieldCheck, AlertTriangle, LoaderCircle } from 'lucide-react';

type LicenseStatus = { state?: string; valid?: boolean; needsKey?: boolean; expires?: string | null; error?: string; grace?: boolean; graceHoursRemaining?: number };
const CONTACT = 'contact_aniket.banerjee@gmail.com';

export function LicenseGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const refresh = async () => {
    try {
      const response = await fetch('/api/license/status', { cache: 'no-store' });
      const result = await response.json() as LicenseStatus;
      setStatus(result);
    } catch {
      setStatus({ state: 'unlicensed', valid: false, error: 'Unable to contact the panel license service.' });
    }
  };
  useEffect(() => { void refresh(); }, []);

  const activate = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/license/activate', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: key.trim().toUpperCase() }),
      });
      const result = await response.json() as { valid?: boolean; error?: string };
      if (!response.ok || !result.valid) {
        setError(result.error || 'Invalid key. Check the key and try again.');
        setShake(true);
        window.setTimeout(() => setShake(false), 450);
        return;
      }
      await refresh();
    } catch {
      setError('The license server could not be reached. Please try again.');
    } finally { setBusy(false); }
  };

  if (!status) return <div className="min-h-screen grid place-items-center bg-[#080711] text-white"><LoaderCircle className="animate-spin" /></div>;
  if (status.valid) return <>{children}</>;

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#080711] px-5 py-10 text-white">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src="/zyro-logo.svg" alt="Zyro Panel" className="mb-5 h-14 w-14" />
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-violet-300">Zyro Panel</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">License activation</h1>
          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
            {status.needsKey ? 'Enter the license key supplied with your purchase to unlock this panel.' : 'This installation does not currently have a valid license. Enter a replacement key or contact support.'}
          </p>
        </div>
        <form onSubmit={activate} className={`rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-violet-950/30 ${shake ? 'zyro-shake' : ''}`}>
          <label htmlFor="zyro-license" className="mb-2 block text-sm font-medium text-slate-200">License key</label>
          <div className="relative">
            <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300" />
            <input id="zyro-license" value={key} onChange={e => setKey(e.target.value.toUpperCase())}
              placeholder="ZYRO-XXXX-XXXX-XXXX" autoComplete="off" spellCheck={false}
              className="w-full rounded-xl border border-white/10 bg-black/30 py-3 pl-10 pr-3 font-mono text-sm tracking-wider text-white outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              required pattern="ZYRO-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}" />
          </div>
          {error && <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-rose-300"><AlertTriangle className="h-4 w-4 shrink-0" />{error}</p>}
          {status.error && !error && <p className="mt-3 text-sm text-amber-300">{status.error}</p>}
          <button disabled={busy || key.trim().length < 19} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {busy ? 'Verifying…' : 'Activate license'}
          </button>
          <div className="mt-5 border-t border-white/10 pt-4 text-center text-xs leading-5 text-slate-400">
            No key? Contact <a className="font-medium text-violet-300 hover:text-violet-200" href="mailto:contact_aniket.banerjee@gmail.com">{CONTACT}</a>
          </div>
        </form>
        <p className="mt-6 text-center text-[11px] text-slate-600">© 2026 Zyro Panel. Original upstream notices retained.</p>
      </div>
      <style>{`@keyframes zyro-shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}.zyro-shake{animation:zyro-shake .35s ease-in-out}`}</style>
    </main>
  );
}
