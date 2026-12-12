import { SITE_NAME, SITE_URL, SOCIAL_LINKS, COMPANY } from "@/lib/site";
import { bricolage, inter } from "@/lib/fonts";
import { UI, LANG_META, localizedCategories, type Lang } from "@/lib/i18n";
import LanguageSwitcher from "./LanguageSwitcher";
import "../../app/globals.css";

// Mise en page racine des versions étrangères (/en/, /it/, /de/, /es/) :
// mêmes styles, même en-tête et même pied de page que la version française
// (app/(fr)/layout.tsx), avec <html lang> et libellés de la langue. Les
// pages de service (à propos, contact, mentions légales…) n'existent qu'en
// français : le pied de page y renvoie, avec la mention de la langue.
export function localeMetadata(lang: Lang) {
  const t = UI[lang];
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_NAME, template: `%s — ${SITE_NAME}` },
    description: t.siteDescription,
    alternates: { canonical: `/${lang}/` },
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: "/apple-touch-icon.png",
    },
    openGraph: {
      type: "website" as const,
      siteName: SITE_NAME,
      locale: LANG_META[lang].ogLocale,
      url: `${SITE_URL}/${lang}/`,
      images: [{ url: "/covers/default.png", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image" as const, images: ["/covers/default.png"] },
  };
}

export default function LocaleShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = UI[lang];
  const categories = localizedCategories(lang);
  const infos = [
    { label: t.about, href: "/a-propos/" },
    { label: "FAQ", href: "/faq/" },
    { label: t.contact, href: "/contact/" },
    { label: t.legal, href: "/mentions-legales/" },
    { label: t.privacy, href: "/confidentialite/" },
  ];
  return (
    <html lang={lang} className={`${bricolage.variable} ${inter.variable}`}>
      <body>
        <header className="site-header">
          <div className="container">
            <a className="site-logo" href={`/${lang}/`} aria-label={`${SITE_NAME}, ${t.home}`}>
              <img src="/icon.svg" alt="" width={32} height={32} />
              <span>{SITE_NAME}</span>
            </a>
            <nav className="site-nav" aria-label={t.mainNav}>
              {categories
                .filter((c) => c.fr.slug !== "equipements-comparatifs")
                .map((c) => (
                  <a key={c.slug} href={c.url}>
                    {c.short}
                  </a>
                ))}
            </nav>
            <LanguageSwitcher current={lang} />
          </div>
        </header>

        <main>{children}</main>

        <footer className="site-footer">
          <div className="container">
            <div className="footer-grid">
              <div>
                <a className="site-logo site-logo--footer" href={`/${lang}/`} aria-label={`${SITE_NAME}, ${t.home}`}>
                  <img src="/icon.svg" alt="" width={28} height={28} />
                  <span>{SITE_NAME}</span>
                </a>
                <p className="footer-tagline">{t.siteTagline}</p>
              </div>
              <nav aria-label={t.themes}>
                <span className="footer-heading">{t.themes}</span>
                <div className="footer-links">
                  {categories.map((c) => (
                    <a key={c.slug} href={c.url}>
                      {c.title}
                    </a>
                  ))}
                </div>
              </nav>
              <nav aria-label={t.information}>
                <span className="footer-heading">{t.information}</span>
                <div className="footer-links">
                  {infos.map((link) => (
                    <a key={link.href} href={link.href} hrefLang="fr">
                      {link.label} <small>{t.frenchOnly}</small>
                    </a>
                  ))}
                </div>
              </nav>
              {SOCIAL_LINKS.length > 0 && (
                <nav aria-label={t.followUs}>
                  <span className="footer-heading">{t.followUs}</span>
                  <div className="footer-links">
                    {SOCIAL_LINKS.map((social) => (
                      <a key={social.url} href={social.url} target="_blank" rel="noreferrer me">
                        {social.label}
                      </a>
                    ))}
                  </div>
                </nav>
              )}
            </div>
            <p className="footer-bottom">
              © {new Date().getFullYear()} {SITE_NAME}, {t.publishedBy} {COMPANY.nom} ({COMPANY.adresse.ville},{" "}
              {COMPANY.adresse.pays}). {t.rights}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
