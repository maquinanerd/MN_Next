import { newsSitemap } from '@mn/seo';

import { repo } from '../../lib/content';
import { newsSitemapFile, serveDiscoveryFile } from '../../lib/discovery-files';
import { seoContext } from '../../lib/seo-context';

const WINDOW_MS = 48 * 60 * 60 * 1000;

// The copy is `lib/discovery-files.ts`, not Next: what Next keeps, it keeps through its mistakes.
export const dynamic = 'force-dynamic';

/**
 * Google News sitemap: last 48 hours, at most 1000 URLs, fresh for 5 minutes and read again
 * after every publication; kept through a CMS outage (`lib/discovery-files.ts`).
 *
 * The window is enforced twice - the query asks for recent items, and `newsSitemap()`
 * filters again on every request - because a copy serving day-old "news" is worse than an
 * empty file.
 */
export async function GET(): Promise<Response> {
  return serveDiscoveryFile(
    newsSitemapFile,
    () => repo().listRecentNews(new Date(Date.now() - WINDOW_MS), 1000, { fresh: true }),
    (items) => ({
      body: newsSitemap(seoContext(), items),
      headers: { 'content-type': 'application/xml; charset=utf-8' },
    }),
  );
}
