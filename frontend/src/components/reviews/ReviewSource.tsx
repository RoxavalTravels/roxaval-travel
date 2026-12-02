import { useTranslation } from 'react-i18next';
import { TripAdvisorIcon } from '../icons/BrandIcons';

const TRIPADVISOR_URL = 'https://www.tripadvisor.com/Attraction_Review-g293962-d27987234-Reviews-Roxaval_Travels-Colombo_Western_Province.html';

/** Where a review was written. Only Tripadvisor reviews get a source badge; it links to our Tripadvisor listing. */
export function ReviewSource({ source, className = '' }: { source?: string; className?: string }) {
  const { t } = useTranslation('reviews');
  if (source !== 'tripadvisor') return null;
  return (
    <a href={TRIPADVISOR_URL} target="_blank" rel="noopener noreferrer nofollow"
    aria-label={`${t('reviewSource')}: Tripadvisor`}
    className={`inline-flex items-center gap-1.5 rounded-full bg-[#34e0a1]/15 px-2.5 py-1 text-[11px] font-semibold text-[#00695c] ring-1 ring-[#34e0a1]/40 transition hover:bg-[#34e0a1]/25 ${className}`}>
      <TripAdvisorIcon className="h-4 w-4" />
      <span>{t('viaTripadvisor')}</span>
    </a>);
}
