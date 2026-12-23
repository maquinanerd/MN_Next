import type { MetadataRoute } from 'next';

import { siteUrl } from '../lib/seo-context';

/**
 * robots.txt.
 *
 * `/_next/image` and `/_next/static` stay crawlable - blocking them is a classic way to
 * make Google render the site without its own images and CSS (docs/06 checklist).
 *
 * A non-production deployment disallows everything: a staging deployment that gets
 * indexed competes with the real site for its own content.
 *
 * The deciding signal is `APP_ENV`, not `NODE_ENV` — a staging build *is* a production
 * build, so `NODE_ENV` reads "production" there too. The hostname patterns stay as a
 * second net for a deployment that forgot to set `APP_ENV`, but they cannot be the
 * primary test: a staging host named `homolog.` or `hml.` matches none of them and
 * would have been handed a fully crawlable robots.txt.
 */
// Rendered per request. Prerendered, it would answer with the environment of the build,
// which need not be the one the container runs with: an image built once and started as
// staging, then as production, would keep telling crawlers whatever the build saw.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  const appEnv = process.env.APP_ENV ?? process.env.NODE_ENV;
  const isProduction =
    appEnv === 'production' && !/localhost|127\.0\.0\.1|staging|preview|homolog|hml\.|vercel\.app/i.test(base);

  if (!isProduction) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
      host: base,
    };
  }

  // `/media/` stays crawlable: it is where every cover lives — the `og:image`, the image of
  // the article's structured data. Disallowed until 2026-09-21, it kept Google from every
  // one of them: no large image in Discover, nothing in Google Images, and an Article
  // whose image the crawler was not allowed to fetch.
  //
  // `/busca` is not here either, since 2026-12-22. It answers `noindex, follow`, which a
  // crawler told not to fetch it never reads: Google had a search address indexed by its URL
  // alone, "indexed, though blocked by robots.txt". Nothing on the site links to a query, and
  // what each one costs the CMS is bounded in `lib/search.ts`.
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/_next/image', '/_next/static', '/media/'],
        disallow: ['/api/', '/preview/'],
      },
    ],
    sitemap: [`${base}/sitemap.xml`, `${base}/news-sitemap.xml`],
    host: base,
  };
}
