import { COMPANY, CONTACT_EMAIL, DPIIT } from '../config';

/** Legal footer: registered entity, office address, contact and policy links. */
export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-black text-sm text-muted">
      <div className="mx-auto max-w-[80rem] px-5 py-14 sm:px-8 lg:px-10">
      <div className="grid gap-10 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" width={36} height={36} loading="lazy" className="w-9 h-9" />
            <span className="text-xl font-semibold tracking-tight text-white">VidyuthLabs</span>
          </div>
          <p className="mt-4 font-medium text-white/90">{COMPANY.legalName}</p>
          <p className="mt-1">CIN: {COMPANY.cin}</p>
          <p className="mt-1">
            DPIIT-recognised startup ·{' '}
            <a href={DPIIT.verifyUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-white/20 underline-offset-4 hover:text-gold-400">
              Certificate No. {DPIIT.certificateNo}
            </a>
          </p>
        </div>

        <div>
          <h3 className="mb-3 font-medium text-white/90">Registered office</h3>
          <address className="not-italic leading-relaxed">
            {COMPANY.address.map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </address>
        </div>

        <div>
          <h3 className="mb-3 font-medium text-white/90">Contact</h3>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-gold-400 transition-colors">
            {CONTACT_EMAIL}
          </a>
          <ul className="mt-5 space-y-2">
            <li><a href="/blog/" className="hover:text-gold-400 transition-colors">Blog</a></li>
            <li><a href="/privacy/" className="hover:text-gold-400 transition-colors">Privacy policy</a></li>
            <li><a href="/terms/" className="hover:text-gold-400 transition-colors">Terms of use</a></li>
          </ul>
        </div>
      </div>

      <p className="mt-12 border-t border-white/10 pt-6 text-xs text-dim">
        © {new Date().getFullYear()} {COMPANY.legalName}. All rights reserved.
      </p>
      </div>
    </footer>
  );
}
