// Sitemaps séparés façon Yoast SEO : un index (sitemap.xml) qui pointe
// vers un sitemap par type de contenu.
//
//   /sitemap.xml       → index
//   /post-sitemap.xml    → articles
//   /page-sitemap.xml    → pages (accueil, parcours, kits, à propos, FAQ, contact)
//   /author-sitemap.xml  → auteurs ayant au moins un article publié
//
// Les rubriques et sous-catégories n'ont volontairement PAS de sitemap : ce
// sont des pages de navigation, servies en `noindex, follow` (voir
// app/[slug]/page.tsx et app/[slug]/[sub]/page.tsx). Le site n'a pas de tags.
// Les routes sont en export statique (force-static) : chaque sitemap devient
// un fichier XML dans out/.
import { getAllPosts } from "@/lib/posts";
import { AUTHORS, authorUrl, resolveAuthor } from "@/lib/authors";
import { SITE_URL } from "@/lib/site";
import { LANGS } from "@/lib/i18n";
import { getTranslatedPosts } from "@/lib/translations";

export interface SitemapEntry {
  url: string;
  lastModified?: string;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const lastmod = (d?: string) => (d ? `<lastmod>${esc(d)}</lastmod>` : "");

export const SITEMAPS = [
  { file: "post-sitemap.xml", entries: postEntries },
  { file: "page-sitemap.xml", entries: pageEntries },
  { file: "author-sitemap.xml", entries: authorEntries },
] as const;

export function postEntries(): SitemapEntry[] {
  const francais = getAllPosts().map((post) => ({
    url: `${SITE_URL}/${post.slug}/`,
    lastModified: post.updated ?? post.date,
  }));
  // Traductions (EN / IT / DE / ES — voir lib/translations.ts).
  const traductions = LANGS.flatMap((lang) =>
    getTranslatedPosts(lang).map((post) => ({ url: `${SITE_URL}${post.url}`, lastModified: post.updated ?? post.date }))
  );
  return [...francais, ...traductions];
}

export function pageEntries(): SitemapEntry[] {
  const pages = ["/", "/parcours/", "/kits/", "/a-propos/", "/methodologie/", "/faq/", "/contact/"].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));
  // Accueils des versions étrangères (seulement si elles ont des articles).
  const accueils = LANGS.filter((lang) => getTranslatedPosts(lang).length > 0).map((lang) => ({
    url: `${SITE_URL}/${lang}/`,
  }));
  return [...pages, ...accueils];
}

export function authorEntries(): SitemapEntry[] {
  const posts = getAllPosts();
  return AUTHORS.flatMap((author) => {
    const authored = posts.filter((p) => resolveAuthor(p.author).slug === author.slug);
    // Auteur sans article publié : page en noindex, donc hors sitemap.
    if (authored.length === 0) return [];
    const latest = authored.map((p) => p.updated ?? p.date).sort().at(-1);
    return [{ url: `${SITE_URL}${authorUrl(author)}`, lastModified: latest }];
  });
}

export function urlsetXml(entries: SitemapEntry[]): string {
  const body = entries
    .map((e) => `  <url><loc>${esc(e.url)}</loc>${lastmod(e.lastModified)}</url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function sitemapIndexXml(): string {
  const body = SITEMAPS.map(({ file, entries }) => {
    const dates = entries()
      .map((e) => e.lastModified)
      .filter((d): d is string => Boolean(d))
      .sort();
    return `  <sitemap><loc>${SITE_URL}/${file}</loc>${lastmod(dates.at(-1))}</sitemap>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
