import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import { resolveCoverImage } from "@/lib/posts";
import { resolveAuthor, authorUrl } from "@/lib/authors";
import { blogPostingSchema, faqSchema } from "@/lib/schema";
import {
  UI,
  LANG_META,
  formatDateLang,
  localizedCategory,
  localizedCategoryBySlug,
  localizedCategories,
  type Lang,
} from "@/lib/i18n";
import { getTranslatedPost, getTranslatedPosts, versionsOf, hreflangOf } from "@/lib/translations";
import JsonLd from "@/components/JsonLd";
import Breadcrumbs from "@/components/Breadcrumbs";
import { AuthorAvatar } from "@/components/AuthorBox";
import LocaleArticleCard from "./LocaleArticleCard";
import ArticleLanguages from "./ArticleLanguages";

// Segment /<langue>/<slug>/ : un article traduit, ou un thème traduit
// (même logique que app/(fr)/[slug]/page.tsx pour le français).

function extraireFaq(html: string): { question: string; answer: string }[] {
  const bloc = html.match(
    /<h2[^>]*>\s*(?:FAQ|Frequently asked questions|Domande frequenti|Häufige Fragen|Häufig gestellte Fragen|Preguntas frecuentes)[^<]*<\/h2>([\s\S]*?)(?=<h2|$)/i
  );
  if (!bloc) return [];
  const texte = (x: string) =>
    x.replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
  return [...bloc[1].matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => ({
    question: texte(m[1]),
    answer: texte(m[2]),
  }));
}

export function localeSlugParams(lang: Lang) {
  const posts = getTranslatedPosts(lang).map((p) => p.slug);
  const themes = localizedCategories(lang).map((c) => c.slug);
  const clash = posts.filter((s) => themes.includes(s));
  if (clash.length) throw new Error(`[${lang}] slug d'article identique à un thème : ${clash.join(", ")}`);
  return [...posts, ...themes].map((slug) => ({ slug }));
}

export function localeSlugMetadata(lang: Lang, slug: string): Metadata {
  const theme = localizedCategoryBySlug(lang, slug);
  if (theme) {
    return {
      title: theme.title,
      description: theme.description,
      alternates: { canonical: theme.url },
      robots: { index: false, follow: true },
    };
  }
  const post = getTranslatedPost(lang, slug);
  if (!post) return {};
  const author = resolveAuthor(post.author);
  const cover = resolveCoverImage(post);
  const image = { url: cover.src, width: 1200, height: 630, alt: post.imageAlt || post.title };
  const seoTitle = post.seoTitle || post.title;
  return {
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title,
    description: post.description,
    authors: [{ name: author.name, url: `${SITE_URL}${authorUrl(author)}` }],
    alternates: { canonical: post.url, languages: hreflangOf(versionsOf(post.frSlug)) },
    openGraph: {
      type: "article",
      locale: LANG_META[lang].ogLocale,
      title: seoTitle,
      description: post.description,
      url: `${SITE_URL}${post.url}`,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: seoTitle, description: post.description, images: [image.url] },
  };
}

export default function LocaleSlug({ lang, slug }: { lang: Lang; slug: string }) {
  const t = UI[lang];
  const home = { name: t.home, href: `/${lang}/` };

  const theme = localizedCategoryBySlug(lang, slug);
  if (theme) {
    const posts = getTranslatedPosts(lang).filter((p) => localizedCategory(lang, p.category)?.slug === theme.slug);
    return (
      <div className="container hub">
        <Breadcrumbs items={[home, { name: theme.title, href: theme.url }]} />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: theme.title,
            description: theme.description,
            url: `${SITE_URL}${theme.url}`,
            inLanguage: LANG_META[lang].intl,
            isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/${lang}/` },
          }}
        />
        <header className="hub-header">
          <h1>{theme.title}</h1>
          <p className="lead">{theme.description}</p>
        </header>
        {posts.length > 0 ? (
          <div className="article-grid">
            {posts.map((p) => (
              <LocaleArticleCard key={p.slug} post={p} lang={lang} />
            ))}
          </div>
        ) : (
          <p className="empty-state">{t.emptyCategory}</p>
        )}
      </div>
    );
  }

  const post = getTranslatedPost(lang, slug);
  if (!post) notFound();

  const cover = resolveCoverImage(post);
  const category = localizedCategory(lang, post.category);
  const author = resolveAuthor(post.author);
  const crumbs = [home];
  if (category) crumbs.push({ name: category.title, href: category.url });
  crumbs.push({ name: post.title, href: post.url });

  const autres = getTranslatedPosts(lang).filter((p) => p.slug !== post.slug);
  const related = category ? autres.filter((p) => localizedCategory(lang, p.category)?.slug === category.slug).slice(0, 3) : [];
  const faq = extraireFaq(post.contentHtml);
  const pageUrl = `${SITE_URL}${post.url}`;

  return (
    <div className="page">
      <Breadcrumbs items={crumbs} />
          <article className="post-content">
            <JsonLd
              data={{
                ...blogPostingSchema(post),
                "@id": `${pageUrl}#article`,
                url: pageUrl,
                mainEntityOfPage: { "@id": pageUrl },
                ...(category ? { articleSection: category.title } : {}),
                inLanguage: LANG_META[lang].intl,
                translationOfWork: { "@id": `${SITE_URL}/${post.frSlug}/#article` },
              }}
            />
            {faq.length > 0 ? <JsonLd data={faqSchema(faq)} /> : null}
            {category ? (
              <a className="tag" href={category.url}>
                {category.title}
              </a>
            ) : null}
            <h1>{post.title}</h1>
            <p className="post-meta">
              {t.by} <a href={authorUrl(author)}>{author.name}</a>
              <span aria-hidden="true"> · </span>
              <time dateTime={post.date}>{formatDateLang(post.date, lang)}</time>
              {post.updated && post.updated !== post.date ? (
                <>
                  <span aria-hidden="true"> · </span>
                  {t.updatedOn} <time dateTime={post.updated}>{formatDateLang(post.updated, lang)}</time>
                </>
              ) : null}
            </p>
            <ArticleLanguages current={lang} versions={versionsOf(post.frSlug)} />
            {/* eslint-disable-next-line @next/next/no-img-element -- export statique */}
            <img
              className="post-hero-image"
              src={cover.src}
              alt={post.imageAlt || post.title}
              width={1200}
              height={630}
              fetchPriority="high"
            />
            <div dangerouslySetInnerHTML={{ __html: post.contentHtml }} />
            <p className="translation-note">{t.translationNote}</p>
          </article>

          {post.sourcesOfficielles && post.sourcesOfficielles.length > 0 ? (
            <aside className="post-sources" aria-label={t.sources}>
              <h2>{t.officialSources}</h2>
              <ul>
                {post.sourcesOfficielles.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.nom}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}

          {post.sources && post.sources.length > 0 ? (
            <aside className="post-sources" aria-label={t.sources}>
              <h2>{t.sources}</h2>
              <ul>
                {post.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.titre}
                    </a>
                  </li>
                ))}
              </ul>
              {post.sourcesConsultees ? (
                <p>
                  {t.consultedOn} {formatDateLang(post.sourcesConsultees, lang)}.
                </p>
              ) : null}
            </aside>
          ) : null}

          <aside className="author-box" aria-label={t.aboutAuthor}>
            <AuthorAvatar author={author} size={72} />
            <div className="author-box__body">
              <span className="author-box__eyebrow">{t.aboutAuthor}</span>
              <h2 className="author-box__name">
                <a href={authorUrl(author)}>{author.name}</a>
              </h2>
              <p className="author-box__role">{SITE_NAME}</p>
            </div>
          </aside>

          {related.length > 0 ? (
            <section className="related">
              <h2>{t.readAlso}</h2>
              <div className="article-grid">
                {related.map((p) => (
                  <LocaleArticleCard key={p.slug} post={p} lang={lang} />
                ))}
              </div>
            </section>
          ) : null}
    </div>
  );
}
