import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageBanner } from '../components/layout/PageBanner';
import { Seo } from '../components/seo/Seo';
import { breadcrumbSchema } from '../lib/seo';

interface PolicySection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

// Section ids are stable DOM anchors; all wording lives in locales/<lng>/privacy.json.
export function PrivacyPolicy() {
  const { t } = useTranslation('privacy');
  const { t: tc } = useTranslation('common');
  const sections = t('sections', { returnObjects: true }) as unknown as PolicySection[];
  const list = Array.isArray(sections) ? sections : [];
  const [active, setActive] = useState<string>(list[0]?.id ?? '');

  const scrollTo = (id: string) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="min-h-screen bg-cream pt-16">
      <Seo
        title="Privacy Policy | Roxaval Travels"
        description="How Roxaval Travels collects, uses and protects your personal data, including Facebook and Instagram lead forms and WhatsApp, and how to request deletion."
        jsonLd={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Privacy Policy', path: '/privacy-policy' }])} />

      <PageBanner
        eyebrow={t('eyebrow')}
        title={t('pageTitle')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tc('nav.home'), href: '/' }, { label: t('pageTitle') }]} />

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[260px_1fr] lg:px-8">
        <aside className="hidden lg:block">
          <nav className="sticky top-28 space-y-1 rounded-2xl bg-white p-4 shadow-soft">
            {list.map((s) =>
            <button
              key={s.id}
              onClick={() => scrollTo(s.id)}
              className={`block w-full rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${active === s.id ? 'bg-emerald/10 font-semibold text-emerald-dark' : 'text-forest/75 hover:bg-cream'}`}>
                {s.title}
              </button>
            )}
          </nav>
        </aside>

        <div className="space-y-10 rounded-3xl bg-white p-6 shadow-soft sm:p-10">
          <p className="text-sm text-forest/70">{t('lastUpdated')}</p>
          {list.map((s, i) =>
          <section key={s.id} id={s.id} className="scroll-mt-28 border-t border-forest/10 pt-8 first:border-0 first:pt-0">
              <h2 className="font-display text-xl font-semibold text-forest">{i + 1}. {s.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-forest/70">
                {s.paragraphs?.map((p, k) => <p key={k}>{p}</p>)}
                {s.bullets && s.bullets.length > 0 &&
                <ul className="list-disc space-y-1.5 pl-5">
                    {s.bullets.map((b, k) => <li key={k}>{b}</li>)}
                  </ul>
                }
              </div>
            </section>
          )}
        </div>
      </section>
    </main>);
}
