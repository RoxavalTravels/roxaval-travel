import { InitialPublicPage, isInitialPublicRoute } from '../components/seo/InitialPublicContent';
import { copy } from '../i18n';
import { LocalizedHeading } from '../components/seo/LocalizedHeading';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { SparklesIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Seo } from '../components/seo/Seo';
import { breadcrumbSchema } from '../lib/seo';
// The custom-tour form sits far below the package list and loads ~55 KB of destination/activity data. It is only
// loaded (code and data) once the visitor scrolls close to it, so the package list and the first-visit popup render first.
const CustomTourWizard = lazy(() => import('../components/packages/CustomTourWizard').then((m) => ({ default: m.CustomTourWizard })));

function WhenNearViewport({ children, minHeight }: { children: React.ReactNode; minHeight: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (near || !ref.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setNear(true); observer.disconnect(); }
    }, { rootMargin: '700px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near]);
  return <div ref={ref} style={near ? undefined : { minHeight }}>{near ? children : null}</div>;
}
import { useApiList } from '../hooks/useApiList';
import { PackageCard } from '../components/packages/PackageCard';
import { PackageGuide } from '../components/packages/PackageGuide';
import { BreadcrumbBackRow } from '../components/layout/BreadcrumbBackRow';
import { FilterBar } from '../components/ui/FilterBar';
import { Pagination } from '../components/ui/Pagination';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StatusState';
import type { TourPackage } from '../types/tourPackage';

const CATEGORY_OPTIONS = ['Best Seller', 'Scenic', 'Adventure', 'Relax', 'Luxury', 'Signature', 'Honeymoon', 'Family', 'Wildlife'].map((v) => ({ label: v, value: v }));
const TOUR_TYPE_OPTIONS = ['Private', 'Group'].map((v) => ({ label: v, value: v }));

export function TourPackages() {
  const { t } = useTranslation('packages');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [tourType, setTourType] = useState('');
  const [sort, setSort] = useState('-createdAt');

  const SORT_OPTIONS = [
    { label: t('sort.newest'), value: '-createdAt' },
    { label: t('sort.priceLowToHigh'), value: 'price' },
    { label: t('sort.priceHighToLow'), value: '-price' },
    { label: t('sort.highestRated'), value: '-rating' },
    { label: t('sort.durationShortToLong'), value: 'durationDays' },
  ];

  const { items, meta, loading, error, hasMore, loadMore } = useApiList<TourPackage>('/packages', {
    view: 'card',
    q: search || undefined,
    category: category || undefined,
    tourType: tourType || undefined,
    sort
  });

  if (loading && !error && items.length === 0 && isInitialPublicRoute()) return <InitialPublicPage />;

  return (
    <main className="min-h-screen bg-cream pt-24">
      <Seo
        title="Sri Lanka Tour Packages | Private & Honeymoon | Roxaval Travels"
        description="Browse Sri Lanka tour packages built for every kind of traveller — private tours, honeymoon escapes, wildlife safaris and beach holidays, or build a fully custom Sri Lanka tour."
        keywords="Sri Lanka tour packages, private tours Sri Lanka, honeymoon tours Sri Lanka, wildlife tours Sri Lanka, beach holidays Sri Lanka, custom Sri Lanka tours"
        jsonLd={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Tour Packages', path: '/packages' }])} />

      {/* Hero Banner */}
      <section className="relative bg-forest py-20 text-center text-white overflow-hidden">
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald/30 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 text-left sm:px-6 lg:px-8">
          <BreadcrumbBackRow breadcrumbs={[{ label: t('breadcrumb.home'), href: '/' }, { label: t('breadcrumb.packages') }]} />
        </div>
        <motion.div
          initial={isInitialPublicRoute() ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 mx-auto max-w-2xl px-4">

          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-gold-light">
            <span className="h-px w-8 bg-gold" />
            {t('eyebrow')}
          </span>
          <LocalizedHeading className="font-display mt-4 text-4xl font-semibold sm:text-6xl">{t('title')}</LocalizedHeading>
          <p className="mt-4 text-cream/95">{t('subtitle')}</p>
        </motion.div>
      </section>

      {/* Package Catalog */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="mb-6 font-display text-2xl font-semibold text-forest">{copy('Explore our tour packages')}</h2>
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder={t('searchPlaceholder')}
          filters={[
          { key: 'category', label: t('filters.categories'), options: CATEGORY_OPTIONS.map(option => ({ ...option, label: copy(option.label) })) },
          { key: 'tourType', label: t('filters.types'), options: TOUR_TYPE_OPTIONS.map(option => ({ ...option, label: copy(option.label) })) }]}

          values={{ category, tourType }}
          onFilterChange={(key, value) => {
            if (key === 'category') setCategory(value);
            if (key === 'tourType') setTourType(value);
          }}
          sortOptions={SORT_OPTIONS}
          sort={sort}
          onSortChange={setSort} />


        {loading && items.length === 0 && <LoadingState title={t('loading')} />}
        {error && <ErrorState title={t('loadError')} message={error} />}
        {!loading && !error && items.length === 0 &&
        <EmptyState title={t('noResults')} message={t('noResultsHint')} />
        }

        {items.length > 0 &&
        <>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((pkg, i) => <PackageCard key={pkg._id} pkg={pkg} index={i} />)}
            </div>
            <Pagination meta={meta} shown={items.length} hasMore={hasMore} loading={loading} onLoadMore={loadMore} />
          </>
        }
      </section>

      <PackageGuide />

      {/* Colorful CTA & Wizard Section */}
      <section id="custom-tour" className="relative py-24 overflow-hidden">
        {/* Vibrant Gradient Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald via-forest to-emerald-light" />
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-gold via-transparent to-transparent" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-white backdrop-blur-md">
              <SparklesIcon className="h-4 w-4 text-gold" /> {t('customTour.badge')}
            </span>
            <h2 className="font-display mt-6 text-4xl sm:text-6xl font-bold text-white">{t('customTour.title')}</h2>
            <p className="mt-4 text-lg text-cream/90 max-w-2xl mx-auto">{t('customTour.subtitle')}</p>
          </div>

          <WhenNearViewport minHeight={640}>
            <Suspense fallback={<div style={{ minHeight: 640 }} />}>
              <CustomTourWizard />
            </Suspense>
          </WhenNearViewport>
        </div>
      </section>
    </main>);

}
