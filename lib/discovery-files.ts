import 'server-only';

import type { ArticleSummary } from '@mn/content';

import { discoveryCacheControl, isContentError } from './content';
import { logger } from './logger';
import { createStaleCache, type StaleCache } from './stale-cache';

/**
 * The three documents Google and the feed readers poll: the sitemap index, the Google News
 * sitemap and the RSS feed, each kept in memory with its last good copy.
 *
 * They were ISR routes, and an outage wrote its own answer over the good one. A publication
 * purges their tags, so the next request rendered them again; if Kal El failed that one read,
 * the news sitemap and the feed went out empty and the index with one article file of ten, a
 * 200 each, and Next kept them for the route's whole `revalidate` — the short `s-maxage` of a
 * degraded answer never reached that cache. Measured on 2026-12-22: 900 ms without the CMS
 * emptied both files eight times in eight, and they were still empty after it came back
 * (docs/migration/DECISIONS.md §7.38).
 *
 * What is kept is what the CMS answered, not the file: the news sitemap applies its 48-hour
 * window on every request, so a copy that outlives an outage never presents old news as new.
 *
 * Rendered on request (`dynamic = 'force-dynamic'` in each route), not at build time, so a build
 * no longer needs the CMS for them. The story list is read past Next's data cache
 * (`FreshRead`): in a route rendered on request that cache answers an expired list with the
 * old one and renews it behind the answer, so a story unpublished without a webhook stayed in
 * the feed for one more window, or for as long as nobody asked. This cache is the only one.
 */

/** After a failed read, how long the copy — or, with none, the 503 — answers before the next try. */
const RETRY_MS = 30 * 1000;

function store<T>(): StaleCache<T> {
  return createStaleCache<T>({
    maxEntries: 1,
    // Never served while it refreshes: past its window a request waits for the new answer,
    // and gets the copy only if the CMS fails.
    staleWhileRevalidateMs: 0,
    retryAfterFailureMs: RETRY_MS,
    onBackgroundError: (label, err) => {
      logger.error('discovery.kept-copy', {
        label,
        error: String(err),
        correlationId: (isContentError(err) ? err.correlationId : undefined) ?? null,
      });
    },
  });
}

export interface DiscoveryFile<T> {
  label: string;
  /** How long an answer is fresh, and the `s-maxage` it is sent with. */
  seconds: number;
  cache: StaleCache<T>;
}

/** How many article files the index names. */
export const sitemapIndexFile: DiscoveryFile<number> = { label: 'sitemap-index', seconds: 3600, cache: store() };
export const newsSitemapFile: DiscoveryFile<ArticleSummary[]> = { label: 'news-sitemap', seconds: 300, cache: store() };
export const feedFile: DiscoveryFile<ArticleSummary[]> = { label: 'feed', seconds: 900, cache: store() };

/**
 * The document, from the CMS or from the copy. With the CMS out and no copy — the first
 * minutes after a deploy — the answer is a 503 with `Retry-After`: a crawler keeps what it had
 * and comes back, where an empty file with a 200 tells it there is nothing.
 */
export async function serveDiscoveryFile<T>(
  file: DiscoveryFile<T>,
  read: () => Promise<T>,
  render: (value: T) => { body: string; headers: Record<string, string> },
): Promise<Response> {
  let answer: Awaited<ReturnType<StaleCache<T>['get']>>;
  try {
    answer = await file.cache.get(file.label, read, { freshFor: () => file.seconds * 1000 });
  } catch (err) {
    // Only an outage. With no copy, a contract violation or a bug of our own is a 500, as on a
    // page; with one, the copy goes out and `discovery.kept-copy` is what says so.
    if (!isContentError(err) || err.kind !== 'unavailable') throw err;
    logger.error('discovery.unavailable', { label: file.label, correlationId: err.correlationId ?? null });
    return temporarilyUnavailable();
  }
  const { body, headers } = render(answer.value);
  const keptThroughAFailure = answer.state === 'stale' || answer.state === 'fallback';
  return new Response(body, {
    headers: {
      ...headers,
      'cache-control': discoveryCacheControl(keptThroughAFailure, file.seconds),
      'x-discovery-cache': answer.state,
    },
  });
}

/** "Come back", not "broken" and not "empty". */
export function temporarilyUnavailable(): Response {
  return new Response('Temporarily unavailable', {
    status: 503,
    headers: { 'retry-after': '120', 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' },
  });
}

/**
 * A story was published or changed (`/api/revalidate`): the next request asks the CMS again,
 * and waits for it. The copies stay, for the case in which it fails.
 */
export function expireDiscoveryFiles(): void {
  for (const { label, cache } of [sitemapIndexFile, newsSitemapFile, feedFile]) cache.expire(label);
}
