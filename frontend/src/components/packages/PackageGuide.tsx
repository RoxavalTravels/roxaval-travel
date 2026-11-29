import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

type Group = { title: string; text: string; links: { slug: string; label: string }[] };

/** Plain-text guide to the ready-made tours by length. Same wording is rendered in the first HTML by the backend. */
export function PackageGuide() {
  const { t } = useTranslation('packages');
  const groups = t('guide.groups', { returnObjects: true }) as Group[];
  if (!Array.isArray(groups) || groups.length === 0) return null;
  return <section aria-labelledby="package-guide-title" className="bg-white py-14">
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <h2 id="package-guide-title" className="font-display text-3xl font-semibold text-forest">{t('guide.title')}</h2>
      <p className="mt-5 max-w-4xl leading-relaxed text-forest/70">{t('guide.intro')}</p>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        {groups.map((group) => <div key={group.title}>
          <h3 className="font-display text-xl font-semibold text-forest">{group.title}</h3>
          <p className="mt-3 leading-relaxed text-forest/70">{group.text}</p>
          <ul className="mt-3 space-y-1.5">
            {group.links.map((link) => <li key={link.slug}><Link to={`/packages/${link.slug}`} className="font-semibold text-emerald underline">{link.label}</Link></li>)}
          </ul>
        </div>)}
      </div>
      <p className="mt-8 max-w-4xl leading-relaxed text-forest/70">{t('guide.outro')}</p>
    </div>
  </section>;
}
