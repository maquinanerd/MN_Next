import { sitemapIndex } from '@mn/seo';

import { repo } from '../../lib/content';
import { serveDiscoveryFile, sitemapIndexFile } from '../../lib/discovery-files';
import { seoContext } from '../../lib/seo-context';

// Declared: Next prerenders a route of this name unless told not to, and would keep its answer.
export const dynamic = 'force-dynamic';

/**
 * Sitemap index.
 *
 * It must name **every** child file. An earlier version listed a single
 * `/sitemap/articles.xml` and relied on an HTTP `Link: rel="next"` header to continue —
 * which no crawler follows for sitemaps, so only the first page of the archive was ever
 * discoverable. The article count now decides how many numbered files to declare.
 *
 * Fresh for an hour and kept through a CMS outage (`lib/discovery-files.ts`). It used to name
 * one article file when the count failed, on the grounds that a partial index is crawlable;
 * it is, and it also tells Google the other nine are gone.
 */
export async function GET(): Promise<Response> {
  return serveDiscoveryFile(
    sitemapIndexFile,
    () => repo().countSitemapPages({ fresh: true }),
    (articlePages) => ({
      body: sitemapIndex(seoContext(), [
        ...Array.from({ length: articlePages }, (_, i) => `/sitemap/articles-${i + 1}.xml`),
        '/sitemap/categories.xml',
        '/sitemap/tags.xml',
        '/sitemap/authors.xml',
        '/news-sitemap.xml',
      ]),
      headers: { 'content-type': 'application/xml; charset=utf-8' },
    }),
  );
}
