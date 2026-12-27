import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

const LINKS: [href: string, label: string][] = [
  ['#how', 'AnalyteX'],
  ['#uses', 'Uses'],
  ['#team', 'Team'],
  ['/blog/', 'Blog'],
];

export function Nav({ onRegister, onCatalogue }: { onRegister: () => void; onCatalogue: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const links = (className: string) => (
    <>
      {LINKS.slice(0, 2).map(([href, label]) => <a key={href} href={href} className={className} onClick={() => setOpen(false)}>{label}</a>)}
      <button type="button" className={`${className} cursor-pointer text-left`} onClick={() => { setOpen(false); onCatalogue(); }}>Sensors</button>
      {LINKS.slice(2).map(([href, label]) => <a key={href} href={href} className={className} onClick={() => setOpen(false)}>{label}</a>)}
    </>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-2.5 sm:px-5 sm:pt-3">
      <nav aria-label="Main" className="glass mx-auto flex h-12 max-w-5xl items-center gap-2 rounded-full pr-1.5 pl-4">
        <a href="/" className="mr-auto flex items-center gap-2 text-[1.0625rem] font-semibold tracking-tight">
          <img src="/logo.png" alt="" width={28} height={28} className="h-7 w-7" />
          VidyuthLabs
        </a>
        <div className="hidden items-center md:flex">
          {links('rounded-full px-3.5 py-1.5 text-sm text-white/80 transition-colors hover:text-white')}
        </div>
        <button type="button" onClick={onRegister} className="button button-gold button-small !gap-[0.25em]">Register <span className="hidden sm:inline">interest</span></button>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="Menu"
          className="grid h-9 w-9 cursor-pointer place-items-center rounded-full md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>
      {open && (
        <div className="glass glass-strong mt-2 flex flex-col rounded-3xl p-3 md:hidden">
          {links('rounded-2xl px-4 py-3 text-xl font-medium tracking-tight active:bg-white/10')}
        </div>
      )}
    </header>
  );
}
