interface Use {
  id: string;
  title: string;
  text: string;
  status: string;
  alt: string;
}

const USES: Use[] = [
  {
    id: 'water',
    title: 'Water',
    text: 'Lead and cadmium in drinking water, read against the BIS IS 10500 limits.',
    status: 'In development',
    alt: 'AnalyteX beside a glass of water on a kitchen counter',
  },
  {
    id: 'soil',
    title: 'Soil',
    text: 'Lead and salinity in soil and compost, on the plot itself.',
    status: 'In development',
    alt: 'AnalyteX on farm soil beside seedlings and a trowel',
  },
  {
    id: 'food',
    title: 'Food',
    text: 'Lead in turmeric and chilli powder, before a batch goes out.',
    status: 'In development',
    alt: 'AnalyteX among bowls of turmeric and chilli powder',
  },
  {
    id: 'fish',
    title: 'Fish',
    text: 'Lead and cadmium in fish and seafood, where the catch comes in.',
    status: 'In development',
    alt: 'AnalyteX on a crate of fish on ice at the pier',
  },
];

/** The four sample types, each a rendered scene with its text below the picture. */
export function Uses() {
  return (
    <section id="uses" aria-labelledby="uses-heading" className="section">
      <h2 id="uses-heading" className="headline">Made for the real world.</h2>
      <p className="lede">One reader goes where the question is. Each test has its own strip.</p>
      <ul className="mt-12 grid gap-5 md:grid-cols-2">
        {USES.map(({ id, title, text, status, alt }) => (
          <li key={id} className="card overflow-hidden">
            <img
              src={`/uses/${id}-1600.webp`}
              srcSet={`/uses/${id}-800.webp 800w, /uses/${id}-1600.webp 1600w`}
              sizes="(min-width: 48rem) min(50vw, 38rem), 100vw"
              alt={alt}
              width={1600}
              height={1200}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] h-auto w-full object-cover"
            />
            <div className="p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-3xl font-semibold tracking-tight">{title}</h3>
                <span className="glass rounded-full px-3 py-1 text-xs font-medium text-white/80">{status}</span>
              </div>
              <p className="mt-2 text-lg leading-snug text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-dim">
        AnalyteX is designed to screen; a laboratory confirms. Lab validation is still to come. Blood tests are for research use only.
      </p>
    </section>
  );
}
