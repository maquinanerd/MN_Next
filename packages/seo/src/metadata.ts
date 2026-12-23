import type { Metadata } from 'next';
import type { Article, ArticleSummary, Image } from '@mn/content';

import { coverVariant, socialVariant } from './cover';
import { absolute, articleUrl, type SeoContext } from './graph';

/**
 * `generateMetadata` builders.
 *
 * Never client-side tags. Two rules the news templates live or die by:
 *  - a paginated archive is canonical to *itself*; page 2 must never point at page 1, which
 *    is a different list;
 *  - search and the numbered pages of every listing - the home, an editoria, a tag, an author,
 *    the offers - are `noindex, follow`: crawlable, not indexable. The route says so (`noindex`).
 */

const OG_FALLBACK: Image = {
  url: '/brand/og-default.jpg',
  width: 1200,
  height: 630,
  alt: 'Máquina Nerd',
};

/**
 * The feed, announced on every page. Next replaces `alternates` whole, so a page that sets
 * its own canonical drops the one the layout declared unless it repeats it — which is how
 * every article and listing lost its RSS link.
 */
export function feedAlternate(ctx: SeoContext) {
  return { 'application/rss+xml': `${ctx.siteUrl}/feed.xml` };
}

/**
 * The share image. A cover goes out as its 16:9 JPEG crop; an image the newsroom made for
 * sharing (`social`) as a JPEG in its own proportions, because it was composed for the card
 * and a crop would cut into it. Never the original: an upload in AVIF left Facebook and
 * WhatsApp with no preview at all, and an original of 3200 px is a heavy card for every share.
 */
function ogImage(ctx: SeoContext, image: Image | null | undefined, kind: 'cover' | 'social' = 'cover') {
  const resolved = image ?? OG_FALLBACK;
  const alt = resolved.alt || 'Máquina Nerd';
  const crop = kind === 'social' ? socialVariant(resolved) : coverVariant(resolved, '16x9');
  if (crop) return [{ url: absolute(ctx, crop.url), width: crop.width, height: crop.height, type: 'image/jpeg', alt }];
  return [{ url: absolute(ctx, resolved.url), width: resolved.width, height: resolved.height, alt }];
}

/** The social image the newsroom picked, when it is not simply the cover; else the cover. */
function shareImage(ctx: SeoContext, article: Article) {
  const picked = article.seo.ogImage;
  if (picked && picked.url !== article.cover?.url) return ogImage(ctx, picked, 'social');
  return ogImage(ctx, article.cover);
}

/**
 * The kit's "Favicon / avatar": a white square with the "M" in Montserrat Black, `#B00710`.
 *
 * Google Search and Google News show this icon next to every result and use it as the
 * publication's logo; until 2026-12 both files were declared here and neither existed, so
 * the results carried a blank globe. Google asks for a square and recommends more than 48 px,
 * hence the 192 px PNG beside the `.ico` (16, 32 and 48 px). The Apple icon
 * is opaque because iOS paints transparency black. All three live in `public/` and are
 * outside the middleware matcher.
 */
const SITE_ICONS: NonNullable<Metadata['icons']> = {
  icon: [
    { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
    { url: '/brand/icon-192.png', type: 'image/png', sizes: '192x192' },
  ],
  apple: { url: '/brand/apple-touch-icon.png', sizes: '180x180' },
};

export function baseMetadata(ctx: SeoContext): Metadata {
  return {
    metadataBase: new URL(ctx.siteUrl),
    title: {
      default: 'Máquina Nerd — cinema, séries, quadrinhos, games e animes',
      template: '%s | Máquina Nerd',
    },
    description:
      'Notícias, análises e especiais de cultura pop: cinema, séries, quadrinhos, games e animes, todo dia no Máquina Nerd.',
    applicationName: ctx.siteName,
    alternates: {
      canonical: '/',
      types: feedAlternate(ctx),
    },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: ctx.siteName,
      url: `${ctx.siteUrl}/`,
      images: ogImage(ctx, null),
    },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    icons: SITE_ICONS,
  };
}

export function articleMetadata(ctx: SeoContext, article: Article): Metadata {
  const url = article.seo.canonical ?? articleUrl(ctx, article);
  return {
    title: article.seo.title ?? article.title,
    description: article.seo.description ?? article.excerpt,
    alternates: { canonical: url, types: feedAlternate(ctx) },
    openGraph: {
      type: 'article',
      locale: 'pt_BR',
      siteName: ctx.siteName,
      url,
      title: article.seo.title ?? article.title,
      description: article.seo.description ?? article.excerpt,
      publishedTime: article.publishedAt ?? article.updatedAt,
      modifiedTime: article.editedAt ?? article.publishedAt ?? article.updatedAt,
      authors: article.authors.map((a) => absolute(ctx, `/autor/${a.slug}`)),
      section: article.category?.name,
      tags: article.tags.map((t) => t.name),
      images: shareImage(ctx, article),
    },
    twitter: {
      card: 'summary_large_image',
      title: article.seo.title ?? article.title,
      description: article.seo.description ?? article.excerpt,
    },
    robots: {
      index: !article.seo.noindex,
      follow: !article.seo.nofollow,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  };
}

export function listingMetadata(
  ctx: SeoContext,
  opts: {
    title: string;
    description: string;
    path: string;
    page?: number;
    noindex?: boolean;
    image?: Image | null;
    /**
     * How the route spells page 2.
     *
     * `segment` for `/series/page/2`, `query` for `/reviews?page=2`. Getting this wrong
     * points the canonical at a URL that does not exist, which is worse than having no
     * canonical at all — so the caller has to say, and the default matches the desk
     * archives, which are the pages that carry the traffic.
     */
    pagination?: 'segment' | 'query';
  },
): Metadata {
  const page = opts.page ?? 1;
  const shape = opts.pagination ?? 'segment';
  // Page 2 is canonical to page 2, indexed or not: page 1 is a different list.
  const canonical =
    page > 1 ? (shape === 'query' ? `${opts.path}?page=${page}` : `${opts.path}/page/${page}`) : opts.path;
  const title = page > 1 ? `${opts.title} — página ${page}` : opts.title;
  return {
    title,
    description: opts.description,
    alternates: { canonical: absolute(ctx, canonical), types: feedAlternate(ctx) },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: ctx.siteName,
      url: absolute(ctx, canonical),
      title,
      description: opts.description,
      images: ogImage(ctx, opts.image ?? null),
    },
    twitter: { card: 'summary_large_image' },
    robots: opts.noindex ? { index: false, follow: true } : { index: true, follow: true, 'max-image-preview': 'large' },
  };
}

/** Search and any parameterised surface: crawlable, never indexable. */
export function noindexMetadata(ctx: SeoContext, title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: absolute(ctx, path), types: feedAlternate(ctx) },
    robots: { index: false, follow: true, nocache: true },
  };
}

export function summaryToOg(ctx: SeoContext, item: ArticleSummary) {
  return ogImage(ctx, item.cover);
}
