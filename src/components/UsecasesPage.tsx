import { lazy, Suspense, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, ArrowRight } from 'lucide-react';
import { CATALOGUE } from '../data/catalogue';
import { ErrorBoundary } from './ErrorBoundary';
import { SiteFooter } from './SiteFooter';

const SpeViewer = lazy(() =>
  import('./three/SpeViewer').then((m) => ({ default: m.SpeViewer })),
);

export function UsecasesPage({ onBack, onPreorder }: { onBack: () => void; onPreorder: () => void }) {
  // Escape closes the catalogue, unless the pre-order dialog is open on top of it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black overflow-y-auto overscroll-contain"
      role="dialog"
      aria-label="Sensor catalogue"
    >
      <div className="section !pt-6">
        <button
          onClick={onBack}
          autoFocus
          className="glass sticky top-4 z-10 flex min-h-11 cursor-pointer items-center gap-2 rounded-full pr-5 pl-4 text-[0.9375rem] font-medium"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="mt-12 md:mt-16">
          <h1 className="headline">One reader. Many tests.</h1>
          <p className="lede">
            Every test has its own sensor strip. All of them are in development: the methods are built on published lab work
            and simulated, not yet lab-validated. Drag any strip to turn it.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {CATALOGUE.map((item, index) => (
            <motion.article
              key={item.id}
              id={item.slug}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="card flex flex-col overflow-hidden"
            >
              <div className="relative h-60 bg-[radial-gradient(90%_90%_at_50%_40%,#26262a,transparent_75%)]">
                <ErrorBoundary>
                  <Suspense fallback={<div className="h-full w-full" />}>
                    <SpeViewer coating={item.coating} />
                  </Suspense>
                </ErrorBoundary>
              </div>

              <div className="flex grow flex-col p-6 sm:p-8">
                <h2 className="text-3xl font-semibold tracking-tight">{item.title}</h2>
                <p className="mt-1.5 text-lg leading-snug font-medium text-gold-400">{item.tagline}</p>
                <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">{item.description}</p>

                <ul className="mt-5 flex flex-col gap-2.5">
                  {item.whyBuy.map((reason) => (
                    <li key={reason} className="flex gap-3 text-[0.9375rem] text-white/90">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-gold-400" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>

                <dl className="mt-6 grid gap-1.5 text-sm">
                  {[
                    ['Tests for', item.analytes],
                    ['Method', item.techniques],
                    ['For', item.forWho],
                    ['Code', item.code],
                  ].map(([label, value]) => (
                    <div key={label} className="flex gap-3">
                      <dt className="w-20 shrink-0 text-dim">{label}</dt>
                      <dd className="text-white/85">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto pt-7">
                  <button onClick={onPreorder} className="button glass">
                    Register interest <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <div className="pt-24 text-center">
          <h2 className="headline">Be first to know.</h2>
          <p className="lede mx-auto">Register your interest and we will write when the sensor kits are ready.</p>
          <button onClick={onPreorder} className="button button-gold mt-8">Register interest</button>
        </div>
      </div>
      <SiteFooter />
    </motion.div>
  );
}
