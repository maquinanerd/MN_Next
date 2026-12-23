import { TAG } from '@mn/content';
import { rssFeed } from '@mn/seo';

import { repo } from '../../lib/content';
import { feedFile, serveDiscoveryFile } from '../../lib/discovery-files';
import { seoContext } from '../../lib/seo-context';

const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

// The copy is `lib/discovery-files.ts`, not Next: what Next keeps, it keeps through its mistakes.
export const dynamic = 'force-dynamic';

/**
 * RSS: the 30 most recent items, fresh for 15 minutes (docs/06) and read again after every
 * publication; kept through a CMS outage (`lib/discovery-files.ts`).
 */
export async function GET(): Promise<Response> {
  return serveDiscoveryFile(
    feedFile,
    () => repo().listRecentNews(new Date(Date.now() - WINDOW_MS), 30, { fresh: true }),
    (items) => ({
      body: rssFeed(seoContext(), items),
      headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'x-cache-tag': TAG.news },
    }),
  );
}
