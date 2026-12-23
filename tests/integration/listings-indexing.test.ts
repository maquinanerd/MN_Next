import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ContentError, type ContentRepository, type ListWindow } from '@mn/content';
import { FixtureContentRepository } from '@mn/content/fixture/repository';
import { setContentRepository } from '@mn/content/provider';

import { generateMetadata as editoriaFirstPageMetadata } from '../../app/[categoria]/page';
import { generateMetadata as editoriaPageMetadata } from '../../app/[categoria]/page/[n]/page';
import { editoriaMetadata, loadEditoria } from '../../app/[categoria]/view';
import { generateMetadata as latestPageMetadata } from '../../app/page/[n]/page';
import { GET as sitemapFile } from '../../app/sitemap/[kind]/route';
import { editoriaView, materiaView } from '../../lib/content';
import { markAuthorsStale, markCategoriesStale, sitemapFiles } from '../../lib/sitemap-cache';

/**
 * What the 2026-12-14 SEO review (docs/migration/SEO-AVALIACAO-2026-12-14.md) took out of the
 * index, and the cache it gave back to the story pages:
 *  - `/page/{n}` is `noindex, follow` — 748 impressions and no click in 90 days, and Google
 *    News carried "página 5148" as a story. `/{editoria}/page/{n}` follows since 2026-12-22,
 *    when "Cinema — notícias — página 2323" was in the News tab the same way;
 *  - an editoria with no story is `noindex, follow` and out of the categories sitemap
 *    (`/videos` was indexed and submitted empty), and comes back with its first story;
 *  - a story page reads its related and next stories with `cache: 'story'`.
 */

const fixture = new FixtureContentRepository();
let empty = new Set<string>();
let unwritten = new Set<string>();
let failing = new Set<string>();
let gone = new Set<string>();
let broken = new Set<string>();
let extraCategories: string[] = [];
const windows: { method: string; window: ListWindow | undefined }[] = [];

const repo = new Proxy(fixture, {
  get(target, prop, receiver) {
    if (prop === 'listCategory') {
      return async (...args: Parameters<ContentRepository['listCategory']>) => {
        const [slug, , window] = args;
        windows.push({ method: 'listCategory', window });
        if (failing.has(slug)) throw ContentError.unavailable(`Kal El GET /articles for ${slug} timed out`);
        if (gone.has(slug)) throw ContentError.notFound(`category ${slug}`);
        if (broken.has(slug)) throw new TypeError('a mapper bug');
        // The corpus has one page per editoria. Any later page answers with its first stories,
        // so a numbered page here is full: empty, it would be `noindex` for being empty.
        const [, number] = args;
        const page = await (number > 1 ? target.listCategory(slug, 1) : target.listCategory(...args));
        return empty.has(slug) ? { ...page, items: [], total: 0, totalPages: 0, hasNext: false } : page;
      };
    }
    if (prop === 'getAuthor') {
      return async (...args: Parameters<ContentRepository['getAuthor']>) => {
        if (failing.has(args[0])) throw ContentError.unavailable(`Kal El GET /articles for ${args[0]} timed out`);
        const page = await target.getAuthor(...args);
        return page && unwritten.has(args[0]) ? { ...page, items: [], total: 0, totalPages: 0, hasNext: false } : page;
      };
    }
    if (prop === 'listSitemap') {
      return async (...args: Parameters<ContentRepository['listSitemap']>) => {
        const listed = await target.listSitemap(...args);
        if (args[0] !== 'categories') return listed;
        return { ...listed, entries: [...listed.entries, ...extraCategories.map((slug) => ({ path: `/${slug}` }))] };
      };
    }
    if (prop === 'listLatest' || prop === 'listOffers') {
      return async (page: number, window?: ListWindow) => {
        windows.push({ method: prop, window });
        return target[prop](page, window);
      };
    }
    const value: unknown = Reflect.get(target, prop, receiver);
    return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
  },
}) as ContentRepository;

beforeEach(() => {
  sitemapFiles.clear();
  setContentRepository(repo);
  empty = new Set();
  unwritten = new Set();
  failing = new Set();
  gone = new Set();
  broken = new Set();
  extraCategories = [];
  windows.length = 0;
});

afterEach(async () => {
  await sitemapFiles.idle();
  setContentRepository(null);
});

async function categoriesFile(): Promise<Response> {
  return sitemapFile(new Request('https://www.maquinanerd.com.br/sitemap/categories.xml'), {
    params: Promise.resolve({ kind: 'categories.xml' }),
  });
}

describe('the numbered pages after the home', () => {
  it('are crawlable and never indexed', async () => {
    const meta = await latestPageMetadata({ params: Promise.resolve({ n: '5148' }) });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.canonical).toBe('https://www.maquinanerd.com.br/page/5148');
  });
});

describe('the numbered pages of an editoria', () => {
  it('are crawlable and never indexed, canonical to themselves', async () => {
    expect((await editoriaView('cinema', 2)).itens.length).toBeGreaterThan(0);
    const meta = await editoriaPageMetadata({ params: Promise.resolve({ categoria: 'cinema', n: '2' }) });
    expect(meta.title).toBe('Cinema — notícias — página 2');
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.canonical).toBe('https://www.maquinanerd.com.br/cinema/page/2');
  });

  it('leave the first page in the index', async () => {
    const meta = await editoriaFirstPageMetadata({ params: Promise.resolve({ categoria: 'cinema' }) });
    expect(meta.robots).toMatchObject({ index: true, follow: true });
    expect(meta.alternates?.canonical).toBe('https://www.maquinanerd.com.br/cinema');
  });
});

describe('an editoria the CMS failed to answer for', () => {
  const first = () => editoriaFirstPageMetadata({ params: Promise.resolve({ categoria: 'cinema' }) });
  const second = () => editoriaPageMetadata({ params: Promise.resolve({ categoria: 'cinema', n: '2' }) });

  it('has no metadata and no page, rather than a `noindex` cached with one', async () => {
    failing = new Set(['cinema']);
    await expect(first()).rejects.toMatchObject({ kind: 'unavailable' });
    await expect(second()).rejects.toMatchObject({ kind: 'unavailable' });
    await expect(loadEditoria('cinema', 1)).rejects.toMatchObject({ kind: 'unavailable' });

    failing = new Set();
    broken = new Set(['cinema']);
    await expect(first()).rejects.toThrow('a mapper bug');
  });

  it('is "não encontrada" only when the CMS says it does not exist', async () => {
    gone = new Set(['cinema']);
    const meta = await first();
    expect(meta.title).toBe('Editoria não encontrada');
    expect(meta.robots).toEqual({ index: false, follow: true });
  });
});

describe('an editoria with no story', () => {
  it('is crawlable and not indexed, while one with stories is indexed', async () => {
    empty = new Set(['videos']);
    expect((await editoriaMetadata('videos', 1)).robots).toEqual({ index: false, follow: true });
    expect((await editoriaMetadata('cinema', 1)).robots).toMatchObject({ index: true, follow: true });
  });

  it('stays out of the categories sitemap, and returns with its first story', async () => {
    empty = new Set(['videos']);
    const without = await (await categoriesFile()).text();
    expect(without).not.toContain('/videos</loc>');
    expect(without).toContain('/cinema</loc>');

    sitemapFiles.clear();
    empty = new Set();
    expect(await (await categoriesFile()).text()).toContain('/videos</loc>');
  });

  it('is kept when the CMS fails the check, and the file is cached briefly', async () => {
    failing = new Set(['videos']);
    const res = await categoriesFile();
    expect(await res.text()).toContain('/videos</loc>');
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=60, stale-while-revalidate=60');
  });

  it('is left out when the CMS no longer has it, and a bug fails the file', async () => {
    gone = new Set(['videos']);
    const res = await categoriesFile();
    expect(await res.text()).not.toContain('/videos</loc>');
    expect(res.headers.get('cache-control')).toContain('s-maxage=3600');

    sitemapFiles.clear();
    gone = new Set();
    broken = new Set(['videos']);
    await expect(categoriesFile()).rejects.toThrow('a mapper bug');
  });

  it('comes back with its first story once a publication marks the file stale', async () => {
    empty = new Set(['videos']);
    expect(await (await categoriesFile()).text()).not.toContain('/videos</loc>');

    empty = new Set();
    markCategoriesStale();
    await categoriesFile(); // answered from the copy, refreshed behind the answer
    await sitemapFiles.idle();
    expect(await (await categoriesFile()).text()).toContain('/videos</loc>');
  });
});

describe('an author with no story', () => {
  const file = async () =>
    sitemapFile(new Request('https://www.maquinanerd.com.br/sitemap/authors.xml'), {
      params: Promise.resolve({ kind: 'authors.xml' }),
    });
  const slugs = async () => {
    const paths = (await fixture.listSitemap('authors')).entries.map((e) => e.path.replace('/autor/', ''));
    const written = await Promise.all(paths.map(async (s) => ((await fixture.getAuthor(s, 1))?.items.length ?? 0) > 0));
    const [slug] = paths.filter((_, i) => written[i]);
    if (!slug) throw new Error('the fixture has no author with a story');
    return slug;
  };

  it('stays out of the authors sitemap, and returns with the first one', async () => {
    const slug = await slugs();
    unwritten = new Set([slug]);
    expect(await (await file()).text()).not.toContain(`/autor/${slug}</loc>`);

    unwritten = new Set();
    markAuthorsStale();
    await file(); // answered from the copy, refreshed behind the answer
    await sitemapFiles.idle();
    expect(await (await file()).text()).toContain(`/autor/${slug}</loc>`);
  });

  it('is kept when the CMS fails the check, and the file is cached briefly', async () => {
    const slug = await slugs();
    failing = new Set([slug]);
    const res = await file();
    expect(await res.text()).toContain(`/autor/${slug}</loc>`);
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=60, stale-while-revalidate=60');
  });
});

describe('the categories sitemap', () => {
  it('lists only editorias: any other CMS category is a 404 at its address', async () => {
    extraCategories = ['noticias-antigas'];
    const body = await (await categoriesFile()).text();
    expect(body).not.toContain('/noticias-antigas</loc>');
    expect(body).toContain('/cinema</loc>');
  });
});

describe("a story page's related and next stories", () => {
  it('are read with the story cache, not the listings', async () => {
    const [first] = (await fixture.listLatest(1)).items;
    const article = first ? await fixture.getArticleBySlug(first.slug) : null;
    if (!article) throw new Error('the fixture has no published story');
    windows.length = 0;

    await materiaView(article);

    expect(windows.length).toBeGreaterThanOrEqual(2);
    for (const { window } of windows) expect(window?.cache).toBe('story');
  });
});
