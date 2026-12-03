import { useTranslation } from 'react-i18next';
import type { TourPackage } from '../../types/tourPackage';

const list = (items: string[], sep: string) => items.filter(Boolean).slice(0, 4).join(sep);

/**
 * "At a glance" summary and common questions for one tour, written from the package's own data
 * (days, places, included services). The backend renders the same wording in the first HTML.
 */
export function PackageFaq({ pkg }: { pkg: TourPackage }) {
  const { t } = useTranslation('packages');
  const places = list(pkg.destinations.map((d) => d.name), ', ');
  const included = list(pkg.includedServices, '; ');
  const excluded = list(pkg.excludedServices, '; ');
  const isPrivate = pkg.tourType === 'Private';
  const v = { name: pkg.name, days: pkg.durationDays, nights: pkg.durationNights, places, min: pkg.minTravelers, max: pkg.maxTravelers, included, excluded };
  const f = (key: string) => t(`detail.facts.${key}`, v);

  const faq: { q: string; a: string }[] = [
    { q: f('q1'), a: f('a1') },
    ...(places ? [{ q: f('q2'), a: f('a2') }] : []),
    ...(isPrivate ? [{ q: f('q3'), a: f('a3') }] : []),
    ...(included ? [{ q: f('q4'), a: f('a4') }] : []),
    { q: f('q5'), a: f('a5') },
    { q: f('q6'), a: f('a6') }];

  return <section className="mt-10" aria-labelledby="package-facts-title">
    {places && <>
      <h2 id="package-facts-title" className="font-display text-2xl font-semibold text-forest">{f('factsTitle')}</h2>
      <p className="mt-4 leading-relaxed text-forest/70">{f('factsText')}{isPrivate ? ` ${f('factsPrivate')}` : ''}</p>
    </>}
    <h2 className="mt-8 font-display text-2xl font-semibold text-forest">{f('faqTitle')}</h2>
    <dl className="mt-4 space-y-5">
      {faq.map((item) => <div key={item.q}>
        <dt className="font-semibold text-forest">{item.q}</dt>
        <dd className="mt-1 leading-relaxed text-forest/70">{item.a}</dd>
      </div>)}
    </dl>
  </section>;
}
