import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, CircleAlert, RefreshCw } from 'lucide-react';

type Health = { status?: string; timestamp?: string };
export function StatusPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [error, setError] = useState(false);
  const check = async () => {
    try {
      const response = await fetch('/api/health', { cache: 'no-store' });
      if (!response.ok) throw new Error('unhealthy');
      setHealth(await response.json()); setError(false); setCheckedAt(new Date());
    } catch { setError(true); setHealth(null); setCheckedAt(new Date()); }
  };
  useEffect(() => {
    void check();
    const timer = window.setInterval(() => void check(), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const online = Boolean(health?.status === 'healthy' && !error);
  return <main className="min-h-screen bg-[#080711] px-5 py-14 text-white">
    <div className="mx-auto max-w-2xl">
      <a href="/" className="flex items-center gap-3"><img src="/zyro-logo.svg" className="h-10 w-10" alt="Zyro Panel"/><span className="text-sm font-semibold tracking-wide">ZYRO PANEL</span></a>
      <div className="mt-16"><p className="text-xs font-semibold uppercase tracking-[.3em] text-violet-300">Service status</p><h1 className="mt-3 text-4xl font-semibold">System status</h1><p className="mt-3 text-slate-400">Live availability check for this Zyro Panel installation.</p></div>
      <section className="mt-9 rounded-2xl border border-white/10 bg-white/[0.035] p-6">
        <div className="flex items-center justify-between gap-4"><div className="flex items-center gap-3">{online?<CheckCircle2 className="h-6 w-6 text-emerald-400"/>:<CircleAlert className="h-6 w-6 text-rose-400"/>}<div><h2 className="font-semibold">Panel API</h2><p className="mt-1 text-xs text-slate-500">{online?'Responding normally':'Unable to confirm availability'}</p></div></div><span className={online?'rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300':'rounded-full bg-rose-400/10 px-3 py-1 text-xs text-rose-300'}>{online?'Operational':'Issue detected'}</span></div>
        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-500"><span>{checkedAt?'Last checked '+checkedAt.toLocaleTimeString():'Checking…'}</span><button onClick={()=>void check()} className="inline-flex items-center gap-2 text-violet-300 hover:text-violet-200"><RefreshCw className="h-3.5 w-3.5"/>Check now</button></div>
      </section>
      <p className="mt-6 flex items-center gap-2 text-xs text-slate-600"><Activity className="h-4 w-4"/>Automatically refreshes every 30 seconds.</p>
      <footer className="mt-16 text-xs text-slate-600">© 2026 Zyro Panel</footer>
    </div>
  </main>;
}
