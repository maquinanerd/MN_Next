import { describe, expect, it, vi } from 'vitest';

import { REVALIDATE, TAG, categoryTag, tagTag } from '@mn/content';
import { KalElContentRepository } from '../../packages/content/src/kalel/repository';
import { KalElTransport } from '../../packages/content/src/kalel/transport';
import { CATEGORY, SITE_ID, TAG as TAG_ROW } from '../contract/kalel-fixtures';

/**
 * The lists a story page carries beside itself — related stories, the next story — are
 * cached as the story is, not as the listings they come from.
 *
 * Until 2026-12 they were read under the home's and the desk's tags, which the publication
 * webhook purges on every story: each publication invalidated every story page of its desk,
 * and the home's 60 s window became every story page's `s-maxage`. Pinned here: with
 * `cache: 'story'` the read carries no listing tag and the story's window; without it, the
 * listing keeps its own.
 */

type NextInit = { next?: { tags?: string[]; revalidate?: number } };

function json(data: unknown): Response {
  return new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } });
}

/**
 * A CMS with the contract's desk, and offer tags under `offerSlugs`. `withTotal: false` is an
 * instance without the offset change: it answers no `total`, and the repository walks the cursor.
 */
function repository({ offerSlugs = [] as string[], withTotal = true } = {}) {
  const articleReads: NonNullable<NextInit['next']>[] = [];
  const fetchImpl = vi.fn(async (input: string | URL | Request, init?: NextInit) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/categories')) return json([CATEGORY]);
    if (url.pathname.endsWith('/tags')) {
      const slug = url.searchParams.get('slug') ?? '';
      const n = offerSlugs.indexOf(slug);
      return json(n < 0 ? [] : [{ ...TAG_ROW, id: TAG_ROW.id.replace(/7$/, String(n)), slug, name: slug }]);
    }
    if (url.pathname.endsWith('/articles')) {
      articleReads.push(init?.next ?? {});
      return json({ items: [], nextCursor: null, ...(withTotal ? { total: 0 } : {}) });
    }
    return json([]);
  });
  const transport = new KalElTransport({
    baseUrl: 'https://cms.example.com',
    token: 'ke_st.testtokenvalue000000000',
    siteId: SITE_ID,
    timeoutMs: 500,
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
  return { repo: new KalElContentRepository({ transport }), articleReads };
}

describe("a story page's own lists", () => {
  it('read the latest stories under no tag, for as long as the story is cached', async () => {
    const { repo, articleReads } = repository();
    await repo.listLatest(1, { perPage: 10, cache: 'story' });
    expect(articleReads).toEqual([{ tags: [], revalidate: REVALIDATE.article }]);
  });

  it("read the desk's stories under no tag, for as long as the story is cached", async () => {
    const { repo, articleReads } = repository();
    await repo.listCategory(CATEGORY.slug, 1, { perPage: 14, cache: 'story' });
    expect(articleReads).toEqual([{ tags: [], revalidate: REVALIDATE.article }]);
  });

  it('leave the listings themselves on their own tags and windows', async () => {
    const { repo, articleReads } = repository();
    await repo.listLatest(1, { perPage: 10 });
    await repo.listCategory(CATEGORY.slug, 1, { perPage: 14 });
    expect(articleReads).toEqual([
      { tags: [TAG.home], revalidate: REVALIDATE.home },
      { tags: [categoryTag(CATEGORY.slug)], revalidate: REVALIDATE.category },
    ]);
  });

  it('read the offers under no tag, through one offer tag or several', async () => {
    const one = repository({ offerSlugs: ['oferta'] });
    await one.repo.listOffers(1, { perPage: 6, cache: 'story' });
    expect(one.articleReads).toEqual([{ tags: [], revalidate: REVALIDATE.article }]);

    const several = repository({ offerSlugs: ['oferta', 'afiliado'] });
    await several.repo.listOffers(1, { perPage: 6, cache: 'story' });
    expect(several.articleReads.length).toBe(2);
    for (const read of several.articleReads) expect(read).toEqual({ tags: [], revalidate: REVALIDATE.article });
  });

  it('keep the story cache when the CMS answers no total and the cursor is walked', async () => {
    const { repo, articleReads } = repository({ withTotal: false });
    await repo.listLatest(1, { perPage: 10, cache: 'story' });
    expect(articleReads.length).toBeGreaterThan(1);
    for (const read of articleReads) expect(read).toEqual({ tags: [], revalidate: REVALIDATE.article });
  });

  it('leave the offers listing on its own tag', async () => {
    const { repo, articleReads } = repository({ offerSlugs: ['oferta'] });
    await repo.listOffers(1, { perPage: 6 });
    expect(articleReads).toEqual([{ tags: [tagTag('oferta')], revalidate: REVALIDATE.category }]);
  });
});
