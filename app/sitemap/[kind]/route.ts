import { notFound } from 'next/navigation';
import { isEditoriaSlug, type SitemapEntry, type SitemapKind } from '@mn/content';
import { urlSet } from '@mn/seo';

import {
  authorHasArticles,
  discoveryCacheControl,
  editoriaHasArticles,
  isContentError,
  repo,
} from '../../../lib/content';
import { indexableHubTags } from '../../../lib/content/tags';
import { temporarilyUnavailable } from '../../../lib/discovery-files';
import { logger } from '../../../lib/logger';
import { seoContext } from '../../../lib/seo-context';
import { freshSeconds, sitemapFiles, sitemapKey, sitemapPolicy, type SitemapFile } from '../../../lib/sitemap-cache';

/**
 * Child sitemaps, named by the index at `/sitemap.xml`.
 *
 * Article files carry their page number in the filename (`articles-1.xml`,
 * `articles-2.xml`, …) so the index can enumerate them. Taxonomy files are single files.
 * The tag file lists the editorias' subject hubs only, and only those indexable
 * (`indexableHubTags`): the archive brought 37.150 tags, most on one or two stories, and a
 * tag page under the threshold is `noindex` — it must not be submitted as well.
 *
 * Every file is answered from `lib/sitemap-cache.ts`: rendered once, served from memory,
 * refreshed behind the answer, and kept when the CMS fails. Rendered per request, as it was,
 * an article file cost fifty CMS reads every time Googlebot asked for it, and one slow read
 * turned the whole file into a 500 (2026-11-27, `articles-2.xml`, after 29.6 s). With no copy
 * to fall back on, an outage is a 503 with `Retry-After` — "come back", not "broken".
 */

// No `revalidate` and no `generateStaticParams`: the route renders per request, and the
// cache is `sitemapFiles`. Next's ISR would put these files in the page LRU (see above).

const SIMPLE_KINDS = new Set<SitemapKind>(['categories', 'tags', 'authors']);

/** `articles-3` -> page 3; `categories` -> a single taxonomy file. */
function parseKind(raw: string): { kind: SitemapKind; page: number } | null {
  const name = raw.replace(/\.xml$/i, '');
  const articles = /^articles-(\d{1,4})$/.exec(name);
  if (articles) return { kind: 'articles', page: Number(articles[1]) };
  if (name === 'articles') return { kind: 'articles', page: 1 };
  if (SIMPLE_KINDS.has(name as SitemapKind)) return { kind: name as SitemapKind, page: 1 };
  return null;
}

export async function GET(_request: Request, ctx: { params: Promise<{ kind: string }> }): Promise<Response> {
  const { kind: raw } = await ctx.params;
  const parsed = parseKind(raw);
  if (!parsed || parsed.page < 1) notFound();
  const { kind, page } = parsed;
  const key = sitemapKey(kind, page);

  let file: SitemapFile | null;
  let state: string;
  try {
    ({ value: file, state } = await sitemapFiles.get(key, () => render(kind, page), sitemapPolicy(kind, page)));
  } catch (err) {
    if (!isContentError(err) || err.kind !== 'unavailable') throw err;
    logger.error('discovery.unavailable', { label: `sitemap-${key}`, correlationId: err.correlationId ?? null });
    return temporarilyUnavailable();
  }

  // A page past the end is a 404, not an empty file a crawler would keep re-fetching.
  if (!file) notFound();

  return new Response(file.body, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      // An hour (ten minutes for the newest file); a minute while degraded.
      'cache-control': discoveryCacheControl(file.degraded, freshSeconds(kind, page)),
      'x-sitemap-cache': state,
    },
  });
}

/** One file, from the CMS. Null for an article page past the end. */
async function render(kind: SitemapKind, page: number): Promise<SitemapFile | null> {
  if (kind === 'tags') {
    const { slugs, degraded } = await indexableHubTags();
    const entries = slugs.map((slug) => ({ path: `/tag/${slug}` }));
    return { body: urlSet(seoContext(), entries), entries: entries.length, degraded };
  }

  const listed = await repo().listSitemap(kind, String(page));
  if (kind === 'categories') {
    return withStories(listed.entries, async (path) => {
      const slug = path.replace(/^\//, '');
      return isEditoriaSlug(slug) && (await editoriaHasArticles(slug));
    });
  }
  if (kind === 'authors') {
    return withStories(listed.entries, (path) => authorHasArticles(path.replace(/^\/autor\//, '')));
  }
  if (kind === 'articles' && listed.entries.length === 0 && page > 1) return null;
  return { body: urlSet(seoContext(), listed.entries), entries: listed.entries.length, degraded: false };
}

/** Probes in flight at once, as the repository reads (the CMS allows 600 reads a minute). */
const PROBES_AT_ONCE = 5;

/**
 * The categories and the authors files list only what the page serves: an editoria (any other
 * CMS category is a 404 at `/{slug}`) or an author, with a story — an empty one is `noindex`
 * (`editoriaHasArticles`, `authorHasArticles`). A sitemap must not submit what the page refuses.
 *
 * A probe the CMS fails keeps its entry, as before this check, logs it and marks the file
 * degraded, so the next request tries again in a minute instead of an hour; a category the
 * CMS no longer has is left out, as its page is a 404. Anything else is a bug and fails the
 * file, which keeps the last good copy (`lib/sitemap-cache.ts`).
 */
async function withStories(
  entries: SitemapEntry[],
  hasStories: (path: string) => Promise<boolean>,
): Promise<SitemapFile> {
  let degraded = false;
  const probe = async (entry: SitemapEntry): Promise<SitemapEntry | null> => {
    try {
      return (await hasStories(entry.path)) ? entry : null;
    } catch (err) {
      if (isContentError(err) && err.kind === 'not_found') return null;
      if (!isContentError(err) || err.kind !== 'unavailable') throw err;
      degraded = true;
      logger.warn('sitemap.probe-failed', { path: entry.path, correlationId: err.correlationId ?? null });
      return entry;
    }
  };
  const kept: (SitemapEntry | null)[] = [];
  for (let i = 0; i < entries.length; i += PROBES_AT_ONCE) {
    kept.push(...(await Promise.all(entries.slice(i, i + PROBES_AT_ONCE).map(probe))));
  }
  const listed = kept.filter((e): e is SitemapEntry => e !== null);
  return { body: urlSet(seoContext(), listed), entries: listed.length, degraded };
}
