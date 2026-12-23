import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentError, type ContentRepository } from '@mn/content';
import { FixtureContentRepository } from '@mn/content/fixture/repository';
import { setContentRepository } from '@mn/content/provider';

import AuthorPage, { generateMetadata as authorMetadata } from '../../app/autor/[slug]/page';
import { generateMetadata as offersMetadata } from '../../app/ofertas/page';
import TagPage, { generateMetadata as tagMetadata } from '../../app/tag/[slug]/page';
import { legacyPath } from '../../lib/legacy-permalink';

/**
 * A tag, an author and a WordPress permalink leave the index only when the CMS says there is
 * no such thing. Until 2026-12-22 a CMS that failed for 200 ms made the tag and the author
 * "não encontrados", `noindex`, with a 200, and the old permalink a 404
 * (docs/migration/DECISIONS.md §7.38).
 */

const fixture = new FixtureContentRepository();
type Failure = () => Error;
let failure: Failure | null = null;
let authorIsNew = false;

const repo = new Proxy(fixture, {
  get(target, prop, receiver) {
    const value: unknown = Reflect.get(target, prop, receiver);
    if (typeof value !== 'function') return value;
    return async (...args: unknown[]) => {
      if (failure) throw failure();
      const result: unknown = await (value as (...a: unknown[]) => unknown).apply(target, args);
      return prop === 'getAuthor' && authorIsNew ? { ...(result as object), items: [], total: 0 } : result;
    };
  },
}) as ContentRepository;

beforeEach(() => {
  failure = null;
  authorIsNew = false;
  setContentRepository(repo);
});

afterEach(() => setContentRepository(null));

const props = (slug: string, page?: string) => ({
  params: Promise.resolve({ slug }),
  searchParams: Promise.resolve(page ? { page } : {}),
});

/** The first slug whose archive has stories enough to be indexed. */
async function slugWithStories(kind: 'tags' | 'authors'): Promise<string> {
  for (const { path } of (await fixture.listSitemap(kind)).entries) {
    const slug = path.split('/').pop() ?? '';
    const page = await (kind === 'tags' ? fixture.getTag(slug, 1) : fixture.getAuthor(slug, 1));
    if (page && page.items.length >= 5) return slug;
  }
  throw new Error(`the fixture has no such ${kind}`);
}

const outages: { name: string; failure: Failure }[] = [
  { name: 'is failing', failure: () => ContentError.unavailable('Kal El GET /articles failed with 503') },
  { name: 'broke its contract', failure: () => ContentError.contract('Kal El /articles: items is missing') },
  { name: 'is read by a bug of ours', failure: () => new TypeError('a mapper bug') },
];

const surfaces = [
  {
    name: 'a tag',
    kind: 'tags' as const,
    missing: 'Tag não encontrada',
    path: '/tag/',
    metadata: tagMetadata,
    page: TagPage,
  },
  {
    name: 'an author',
    kind: 'authors' as const,
    missing: 'Autor não encontrado',
    path: '/autor/',
    metadata: authorMetadata,
    page: AuthorPage,
  },
];

describe.each(surfaces)('$name', ({ kind, missing, path, metadata, page }) => {
  it('is indexed at its own address, page 1 only', async () => {
    const slug = await slugWithStories(kind);
    const first = await metadata(props(slug));
    expect(first.robots).toMatchObject({ index: true, follow: true });
    expect(first.alternates?.canonical).toBe(`https://www.maquinanerd.com.br${path}${slug}`);
    expect((await metadata(props(slug, '2'))).robots).toMatchObject({ index: false, follow: true });
  });

  it.each(outages)('has no metadata and no page when the CMS $name', async (outage) => {
    const slug = await slugWithStories(kind);
    failure = outage.failure;
    const { message } = outage.failure();
    await expect(metadata(props(slug))).rejects.toThrow(message);
    await expect(page(props(slug))).rejects.toThrow(message);
  });

  it('is "não encontrado" and a 404 when the CMS says it is not there', async () => {
    const meta = await metadata(props('nao-existe'));
    expect(meta.title).toBe(missing);
    expect(meta.robots).toMatchObject({ index: false });
    await expect(page(props('nao-existe'))).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
  });
});

describe('an author with no story yet', () => {
  it('is crawlable and not indexed', async () => {
    const slug = await slugWithStories('authors');
    authorIsNew = true;
    expect((await authorMetadata(props(slug))).robots).toEqual({ index: false, follow: true });
  });
});

describe('the numbered pages of the offers', () => {
  it('are crawlable and never indexed, canonical to themselves', async () => {
    const at = (page?: string) => offersMetadata({ searchParams: Promise.resolve(page ? { page } : {}) });
    expect((await at()).robots).toMatchObject({ index: true });
    const second = await at('2');
    expect(second.robots).toEqual({ index: false, follow: true });
    expect(second.alternates?.canonical).toBe('https://www.maquinanerd.com.br/ofertas?page=2');
  });
});

describe('a WordPress permalink', () => {
  it('is null — a 404 — only when the CMS knows neither a story nor a tag by that name', async () => {
    const [story] = (await fixture.listCategory('cinema', 1)).items;
    if (!story) throw new Error('the fixture has no story');
    expect(await legacyPath(story.slug)).toBe(`/cinema/${story.slug}`);
    expect(await legacyPath('nao-existe')).toBeNull();
  });

  it.each(outages)('is an error, not a 404, when the CMS $name', async (outage) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    failure = outage.failure;
    await expect(legacyPath('uma-materia-antiga')).rejects.toThrow(outage.failure().message);
    error.mockRestore();
  });
});
