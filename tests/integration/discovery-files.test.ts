import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentError, type ContentRepository } from '@mn/content';
import { FixtureContentRepository } from '@mn/content/fixture/repository';
import { setContentRepository } from '@mn/content/provider';

import * as feedRoute from '../../app/feed.xml/route';
import * as newsRoute from '../../app/news-sitemap.xml/route';
import * as indexRoute from '../../app/sitemap.xml/route';
import { expireDiscoveryFiles, feedFile, newsSitemapFile, sitemapIndexFile } from '../../lib/discovery-files';

/**
 * The sitemap index, the news sitemap and the feed through their routes, with the CMS behind a
 * switch. Until 2026-12-22 a CMS that failed the one read after a publication emptied the last
 * two and cut the index to one article file, a 200 each, for as long as Next kept them
 * (docs/migration/DECISIONS.md §7.38).
 */

const { GET: feed } = feedRoute;
const { GET: news } = newsRoute;
const { GET: index } = indexRoute;

const fixture = new FixtureContentRepository();
let failure: Error | null = null;
let articleFiles = 10;
let reads = 0;
let options: unknown[] = [];

const repo = new Proxy(fixture, {
  get(target, prop, receiver) {
    if (prop === 'listRecentNews' || prop === 'countSitemapPages') {
      return async (...args: Parameters<ContentRepository['listRecentNews']>) => {
        reads += 1;
        options.push(args.at(-1));
        if (failure) throw failure;
        return prop === 'countSitemapPages' ? articleFiles : (target as ContentRepository).listRecentNews(...args);
      };
    }
    const value: unknown = Reflect.get(target, prop, receiver);
    return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
  },
}) as ContentRepository;

const outage = () => ContentError.unavailable('Kal El GET /articles failed with 503');
const MINUTE = 60 * 1000;
let started = 0;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // Just after the newest story of the corpus, so that the 48-hour window has some in it.
  const [newest] = await fixture.listRecentNews(new Date(0), 1);
  started = Date.parse(newest?.publishedAt ?? '') + MINUTE;
  vi.setSystemTime(started);
  for (const file of [feedFile, newsSitemapFile, sitemapIndexFile]) file.cache.clear();
  failure = null;
  articleFiles = 10;
  reads = 0;
  options = [];
  setContentRepository(repo);
});

afterEach(() => {
  setContentRepository(null);
  vi.useRealTimers();
});

const count = (body: string, tag: string) => body.split(`<${tag}>`).length - 1;

const files = [
  { name: 'the sitemap index', get: index, item: 'sitemap', seconds: 3600, type: 'application/xml' },
  { name: 'the news sitemap', get: news, item: 'url', seconds: 300, type: 'application/xml' },
  { name: 'the feed', get: feed, item: 'item', seconds: 900, type: 'application/rss+xml' },
];

describe.each(files)('$name', ({ get, item, seconds, type }) => {
  it('is read once and then answered from memory until it is old', async () => {
    const first = await get();
    expect(first.status).toBe(200);
    expect(first.headers.get('content-type')).toContain(type);
    expect(first.headers.get('cache-control')).toContain(`s-maxage=${seconds}`);
    expect(count(await first.text(), item)).toBeGreaterThan(0);
    expect((await get()).headers.get('x-discovery-cache')).toBe('fresh');
    expect(reads).toBe(1);
    vi.setSystemTime(started + seconds * 1000);
    expect((await get()).headers.get('x-discovery-cache')).toBe('miss');
    expect(reads).toBe(2);
  });

  it('keeps its last good copy through an outage, and recovers when the CMS does', async () => {
    const good = await (await get()).text();
    failure = outage();
    expireDiscoveryFiles(); // a publication, and the CMS fails the read it causes
    const during = await get();
    expect(during.status).toBe(200);
    expect(during.headers.get('x-discovery-cache')).toBe('fallback');
    expect(during.headers.get('cache-control')).toBe('public, s-maxage=60, stale-while-revalidate=60');
    expect(await during.text()).toBe(good);
    // The next requests do not ask a CMS that has just failed.
    const asked = reads;
    expect(await (await get()).text()).toBe(good);
    expect(reads).toBe(asked);

    failure = null;
    vi.setSystemTime(started + MINUTE);
    const after = await get();
    expect(after.headers.get('x-discovery-cache')).toBe('miss');
    expect(after.headers.get('cache-control')).toContain(`s-maxage=${seconds}`);
  });

  it('is a 503 to come back to, never an empty 200, with the CMS out and no copy', async () => {
    failure = outage();
    const res = await get();
    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('120');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('does not hide a bug of our own', async () => {
    failure = new TypeError('a mapper bug');
    await expect(get()).rejects.toThrow('a mapper bug');
  });
});

describe('the three routes', () => {
  it('are left to this cache: Next keeps no answer of theirs', () => {
    // `next build` prerendered `/sitemap.xml` for its name alone, and kept it for an hour.
    for (const route of [feedRoute, newsRoute, indexRoute]) {
      expect(route.dynamic).toBe('force-dynamic');
      expect(route).not.toHaveProperty('revalidate');
    }
  });

  it('read the CMS itself, not the list Next has kept past its time', async () => {
    for (const { get } of files) await get();
    expect(options).toEqual([{ fresh: true }, { fresh: true }, { fresh: true }]);
  });
});

describe('after a publication', () => {
  it('the next request waits for the new list', async () => {
    await index();
    articleFiles = 11;
    expect(await (await index()).text()).not.toContain('articles-11.xml');
    expireDiscoveryFiles();
    expect(await (await index()).text()).toContain('/sitemap/articles-11.xml</loc>');
  });
});

describe('a news sitemap kept through a long outage', () => {
  it('drops each story when it turns 48 hours old, copy or not', async () => {
    expect(count(await (await news()).text(), 'url')).toBeGreaterThan(0);
    failure = outage();
    vi.setSystemTime(started + 48 * 60 * MINUTE);
    const res = await news();
    expect(res.status).toBe(200);
    expect(count(await res.text(), 'url')).toBe(0);
  });
});
