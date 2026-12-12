import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { UI, LANG_META, localizedCategories, localizedCategory, type Lang } from "@/lib/i18n";
import { getTranslatedPosts } from "@/lib/translations";
import JsonLd from "@/components/JsonLd";
import LocaleArticleCard from "./LocaleArticleCard";

export function localeHomeMetadata(lang: Lang): Metadata {
  const t = UI[lang];
  return {
    title: { absolute: `${SITE_NAME} — ${t.heroTitle}` },
    description: t.siteDescription,
    alternates: {
      canonical: `/${lang}/`,
      languages: { fr: "/", en: "/en/", it: "/it/", de: "/de/", es: "/es/", "x-default": "/" },
    },
  };
}

// Accueil d'une version étrangère : présentation, thèmes, puis tous les
// articles traduits (les plus récents d'abord) — chaque nouvel article
// traduit par l'autopilote y apparaît au build suivant.
export default function LocaleHome({ lang }: { lang: Lang }) {
  const t = UI[lang];
  const posts = getTranslatedPosts(lang);
  const categories = localizedCategories(lang).filter((c) => posts.some((p) => localizedCategory(lang, p.category)?.slug === c.slug));
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: `${SITE_URL}/${lang}/`,
          inLanguage: LANG_META[lang].intl,
          description: t.siteDescription,
        }}
      />
      <section className="container hero">
        <div className="hero__text">
          <div className="hero-eyebrow">
            <span className="dot" aria-hidden="true" />
            <span className="brand">{SITE_NAME}</span>
          </div>
          <h1>{t.heroTitle}</h1>
          <p className="lead">{t.heroLead}</p>
        </div>
      </section>

      {categories.length > 0 ? (
        <section className="home-section" aria-labelledby="themes-titre">
          <div className="container">
            <h2 id="themes-titre">{t.themes}</h2>
            <ul className="locale-themes">
              {categories.map((c) => (
                <li key={c.slug}>
                  <a className="btn btn--secondary" href={c.url}>
                    {c.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section id="latest" className="home-section" aria-labelledby="latest-titre">
        <div className="container">
          <h2 id="latest-titre">{t.latest}</h2>
          <p className="section-intro">{t.latestIntro}</p>
          {posts.length === 0 ? (
            <p className="empty-state">{t.emptyCategory}</p>
          ) : (
            <div className="article-grid">
              {posts.map((post) => (
                <LocaleArticleCard key={post.slug} post={post} lang={lang} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
