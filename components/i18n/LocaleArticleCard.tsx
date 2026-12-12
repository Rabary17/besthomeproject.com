import { resolveCoverImage } from "@/lib/posts";
import { resolveAuthor, authorUrl } from "@/lib/authors";
import { UI, formatDateLang, localizedCategory, type Lang } from "@/lib/i18n";
import type { LocalizedPost } from "@/lib/translations";

// Carte d'article traduit (accueil et pages de thème des versions étrangères).
export default function LocaleArticleCard({ post, lang }: { post: LocalizedPost; lang: Lang }) {
  const cover = resolveCoverImage(post);
  const category = localizedCategory(lang, post.category);
  const author = resolveAuthor(post.author);
  return (
    <article className="card article-card">
      {/* eslint-disable-next-line @next/next/no-img-element -- export statique */}
      <img className="article-card__image" src={cover.src} alt={post.imageAlt || post.title} width={1200} height={630} loading="lazy" />
      <div className="article-card__body">
        {category ? <span className="tag">{category.title}</span> : null}
        <h3>
          <a href={post.url}>{post.title}</a>
        </h3>
        <p className="article-card__excerpt">{post.description}</p>
        <div className="article-card__meta">
          <span>
            {UI[lang].by} <a href={authorUrl(author)}>{author.name}</a>
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.date}>{formatDateLang(post.date, lang)}</time>
        </div>
      </div>
    </article>
  );
}
