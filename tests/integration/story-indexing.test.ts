import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentError, articlePath, type Article, type ContentRepository } from '@mn/content';
import { FixtureContentRepository } from '@mn/content/fixture/repository';
import { setContentRepository } from '@mn/content/provider';

import StoryPage, { generateMetadata as storyMetadata } from '../../app/[categoria]/[slug]/page';
import OfferPage, { generateMetadata as offerMetadata } from '../../app/ofertas/[slug]/page';

/**
 * A story and an offer leave the index only when the CMS says they are not there. A CMS that
 * failed to answer is an error, metadata included: until 2026-12-22 the metadata answered
 * "Matéria não encontrada", `noindex, nofollow`, and Next cached it for 300 s with a story
 * the body had read whole (docs/migration/DECISIONS.md §7.37).
 */

const preview = vi.hoisted(() => ({ allowed: false }));
// `draftMode()` needs a request, which a unit of a page does not have.
vi.mock('../../lib/preview', () => ({ previewAllows: async () => preview.allowed }));

const fixture = new FixtureContentRepository();
let answer: ((slug: string) => Promise<Article | null>) | null = null;

const repo = new Proxy(fixture, {
  get(target, prop, receiver) {
    if (prop === 'getArticleBySlug' && answer) return answer;
    const value: unknown = Reflect.get(target, prop, receiver);
    return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
  },
}) as ContentRepository;

beforeEach(() => {
  answer = null;
  preview.allowed = false;
  setContentRepository(repo);
});

afterEach(() => setContentRepository(null));

async function published(layout: 'offer' | 'story'): Promise<{ article: Article; path: string }> {
  const page = await (layout === 'offer' ? fixture.listOffers(1) : fixture.listCategory('cinema', 1));
  const summary = page.items.find((a) => (a.layout === 'offer') === (layout === 'offer'));
  const article = summary ? await fixture.getArticleBySlug(summary.slug) : null;
  const path = article ? articlePath(article) : null;
  if (!article || !path) throw new Error(`the fixture has no published ${layout}`);
  return { article, path };
}

const story = (slug: string) => ({ params: Promise.resolve({ categoria: 'cinema', slug }) });
const offer = (slug: string) => ({ params: Promise.resolve({ slug }) });

const surfaces = [
  {
    name: 'a story',
    layout: 'story' as const,
    missing: 'Matéria não encontrada',
    metadata: (slug: string) => storyMetadata(story(slug)),
    page: (slug: string) => StoryPage(story(slug)),
  },
  {
    name: 'an offer',
    layout: 'offer' as const,
    missing: 'Oferta não encontrada',
    metadata: (slug: string) => offerMetadata(offer(slug)),
    page: (slug: string) => OfferPage(offer(slug)),
  },
];

describe('an offer address of a story that is not an offer', () => {
  it('names the address of the story, instead of "não encontrada"', async () => {
    const { article, path } = await published('story');
    const meta = await offerMetadata(offer(article.slug));
    expect(meta.alternates?.canonical).toBe(`https://www.maquinanerd.com.br${path}`);
    expect(meta.robots).toMatchObject({ index: true });
  });
});

describe.each(surfaces)('$name', ({ layout, missing, metadata, page }) => {
  it('is indexed at its own address', async () => {
    const { article, path } = await published(layout);
    const meta = await metadata(article.slug);
    expect(meta.robots).toMatchObject({ index: true, follow: true });
    expect(meta.alternates?.canonical).toBe(`https://www.maquinanerd.com.br${path}`);
  });

  it('has no metadata and no page when the CMS failed to answer, rather than a cached `noindex`', async () => {
    const { article } = await published(layout);
    answer = () => Promise.reject(ContentError.unavailable('Kal El GET /articles failed'));
    await expect(metadata(article.slug)).rejects.toMatchObject({ kind: 'unavailable' });
    await expect(page(article.slug)).rejects.toMatchObject({ kind: 'unavailable' });

    answer = () => Promise.reject(new TypeError('a mapper bug'));
    await expect(metadata(article.slug)).rejects.toThrow('a mapper bug');
  });

  it('is "não encontrada" and a 404 when the CMS says it is not there', async () => {
    answer = () => Promise.resolve(null);
    const meta = await metadata('nao-existe');
    expect(meta.title).toBe(missing);
    expect(meta.robots).toEqual({ index: false, follow: false });
    await expect(page('nao-existe')).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
  });

  it('is never indexed in preview', async () => {
    const { article } = await published(layout);
    preview.allowed = true;
    expect((await metadata(article.slug)).robots).toEqual({ index: false, follow: false, nocache: true });
  });
});
