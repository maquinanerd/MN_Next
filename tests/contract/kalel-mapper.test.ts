import { describe, expect, it } from 'vitest';

import type { Author, Category, Image, Tag } from '@mn/content';
import {
  editedAt,
  isBrandUnsafe,
  leadText,
  mapArticle,
  mapArticleSummary,
  mapAuthor,
  mapCategory,
  mapDocument,
  mapMedia,
  mapTag,
  resolveSchemaType,
  resolveTemplate,
  type MapperContext,
} from '../../packages/content/src/kalel/mapper';
import { kalelArticleSchema, type KalElDocumentNode } from '../../packages/content/src/kalel/dto';
import { toBlocos } from '../../lib/content/map';
import { AFFILIATE_TAG, ARTICLE, AUTHOR, CATEGORY, ENTITY_BRAND, HOSTILE_ARTICLE, MEDIA, TAG } from './kalel-fixtures';

/**
 * The mapper is the whole isolation boundary between the CMS and the site. These tests
 * assert both halves of its job: that valid CMS content becomes correct domain content,
 * and that hostile CMS content becomes *nothing* rather than an escape hatch.
 */

function context(overrides: Partial<MapperContext> = {}): MapperContext {
  const category: Category = mapCategory(CATEGORY);
  const tag: Tag = mapTag(TAG);
  const affiliate: Tag = mapTag(AFFILIATE_TAG);
  const author: Author = mapAuthor(AUTHOR);
  const image: Image = mapMedia(MEDIA);
  return {
    categories: new Map([[category.id, category]]),
    tags: new Map([
      [tag.id, tag],
      [affiliate.id, affiliate],
    ]),
    authors: new Map([[author.id, author]]),
    media: new Map([[MEDIA.id, image]]),
    entities: new Map([[ENTITY_BRAND.id, ENTITY_BRAND]]),
    ...overrides,
  };
}

describe('the fixtures satisfy the real Kal El schema', () => {
  it('parses the canonical article', () => {
    expect(kalelArticleSchema.safeParse(ARTICLE).success).toBe(true);
  });

  it('parses the hostile article - it is well-formed, just malicious', () => {
    expect(kalelArticleSchema.safeParse(HOSTILE_ARTICLE).success).toBe(true);
  });
});

describe('taxonomy mapping', () => {
  it('never invents a portrait: without an avatar in the CMS there is none', () => {
    // The kit forbids the initials disc (docs/04): no real portrait, name only.
    const author = mapAuthor({ ...AUTHOR, avatarMediaId: null });
    expect(author.avatar).toBeUndefined();
    expect(Object.keys(author)).not.toContain('initials');
  });

  it('uses the CMS portrait when there is one', () => {
    const media = new Map([[MEDIA.id, mapMedia(MEDIA)]]);
    expect(mapAuthor({ ...AUTHOR, avatarMediaId: MEDIA.id }, media).avatar?.url).toBe(`/media/${MEDIA.id}`);
  });

  it('substitutes an empty description rather than null', () => {
    expect(mapCategory({ ...CATEGORY, description: null }).description).toBe('');
  });

  it('assumes 16:9 when the CMS has no dimensions, so layout is still reserved', () => {
    const image = mapMedia({ ...MEDIA, width: null, height: null });
    expect(image.width).toBe(1200);
    expect(image.height).toBe(675);
  });

  it('routes media through the proxy path, never the CMS URL', () => {
    expect(mapMedia(MEDIA).url).toBe(`/media/${MEDIA.id}`);
  });
});

describe('mapDocument', () => {
  const ctx = context();

  it('preserves inline marks instead of flattening to text', () => {
    const { blocks } = mapDocument(ARTICLE.document.nodes, { media: ctx.media });
    const paragraph = blocks.find((b) => b.type === 'paragraph');
    expect(paragraph).toBeDefined();
    if (paragraph?.type !== 'paragraph') throw new Error('expected a paragraph');
    expect(paragraph.content.some((n) => n.type === 'text' && n.marks.some((m) => m.type === 'bold'))).toBe(true);
  });

  it('gives every heading a stable anchor id', () => {
    const { blocks } = mapDocument(ARTICLE.document.nodes, { media: ctx.media });
    const heading = blocks.find((b) => b.type === 'heading');
    if (heading?.type !== 'heading') throw new Error('expected a heading');
    expect(heading.id).toBe('o-que-muda-em-relacao-aos-jogos');
  });

  it('keeps a two-column table as a table, cell for cell', () => {
    const { blocks } = mapDocument(ARTICLE.document.nodes, { media: ctx.media });
    const table = blocks.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('expected a table');
    const text = table.rows.map((row) =>
      row.map((cell) => cell.map((n) => (n.type === 'text' ? n.text : '')).join('')),
    );
    expect(text).toEqual([
      ['Páginas', '2.000'],
      ['Editora', 'Panini'],
    ]);
  });

  it('resolves an image node against the media index', () => {
    const { blocks } = mapDocument(ARTICLE.document.nodes, { media: ctx.media });
    const image = blocks.find((b) => b.type === 'image');
    if (image?.type !== 'image') throw new Error('expected an image');
    expect(image.image.url).toBe(`/media/${MEDIA.id}`);
    expect(image.image.credit).toBe('Netflix');
  });

  it('normalises a known embed provider', () => {
    const { blocks } = mapDocument(ARTICLE.document.nodes, { media: ctx.media });
    const embed = blocks.find((b) => b.type === 'embed');
    if (embed?.type !== 'embed') throw new Error('expected an embed');
    expect(embed.provider).toBe('youtube');
  });

  it('counts words so reading time is derived, not typed', () => {
    const { wordCount } = mapDocument(ARTICLE.document.nodes, { media: ctx.media });
    expect(wordCount).toBeGreaterThan(10);
  });

  describe('a paragraph that is only a YouTube URL', () => {
    const paragraph = (text: string): KalElDocumentNode =>
      ({ type: 'paragraph', attrs: {}, content: [{ type: 'text', text, marks: [] }] }) as unknown as KalElDocumentNode;
    const map = (...nodes: KalElDocumentNode[]) => mapDocument(nodes, { media: ctx.media });

    it('becomes the video, not a bare link in the text (clayface-...-dcu-2)', () => {
      const { blocks, wordCount } = map(
        paragraph('Clayface estreia em 2026.'),
        paragraph('https://www.youtube.com/watch?v=KCR-rz0YfD4'),
        paragraph('A trama acompanha Matt Hagen.'),
      );
      expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'embed', 'paragraph']);
      expect(blocks[1]).toEqual({
        type: 'embed',
        provider: 'youtube',
        url: 'https://www.youtube.com/watch?v=KCR-rz0YfD4',
      });
      expect(wordCount).toBe(9);
      const [video] = toBlocos([blocks[1]!], 'Clayface');
      expect(video).toMatchObject({ tipo: 'video', provedor: 'youtube', id: 'KCR-rz0YfD4' });
    });

    it.each([
      ' https://youtu.be/dQw4w9WgXcQ ',
      'https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10',
      'https://www.youtube.com/shorts/dQw4w9WgXcQ',
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    ])('recognises %s', (url) => {
      const { blocks } = map(paragraph(url));
      expect(blocks.map((b) => b.type)).toEqual(['embed']);
    });

    it('also when the URL carries a link mark to itself', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      const linked = {
        type: 'paragraph',
        content: [{ type: 'text', text: url, marks: [{ type: 'link', attrs: { href: url } }] }],
      } as unknown as KalElDocumentNode;
      expect(map(linked).blocks.map((b) => b.type)).toEqual(['embed']);
    });

    it.each([
      'Veja o trailer em https://www.youtube.com/watch?v=dQw4w9WgXcQ agora.',
      'https://www.youtube.com/watch?v=curto',
      'https://www.youtube.com/@maquinanerd',
      'https://evil.example/watch?v=dQw4w9WgXcQ',
      'javascript:alert(1)//youtube.com/watch?v=dQw4w9WgXcQ',
    ])('keeps %s as text', (text) => {
      expect(map(paragraph(text)).blocks.map((b) => b.type)).toEqual(['paragraph']);
    });
  });

  describe('hostile input', () => {
    const { blocks, unknown } = mapDocument(HOSTILE_ARTICLE.document.nodes, { media: ctx.media });
    const serialised = JSON.stringify(blocks);

    it('drops a javascript: link mark but keeps the words', () => {
      expect(serialised).not.toContain('javascript:');
      expect(serialised).toContain('clique aqui');
    });

    it('drops a protocol-relative link', () => {
      expect(serialised).not.toContain('//evil.example');
      expect(serialised).toContain('link protocolo-relativo');
    });

    it('drops an embed from an unknown provider and counts it', () => {
      expect(serialised).not.toContain('evil.example/widget');
      expect(unknown['embed:evil']).toBe(1);
    });

    it('drops a data: source URL', () => {
      expect(serialised).not.toContain('data:text/html');
    });

    it('counts a missing media reference instead of rendering a broken image', () => {
      expect(unknown['image:missing-media']).toBe(1);
    });

    it('never loses a node silently - everything dropped is counted', () => {
      expect(Object.values(unknown).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    });
  });
});

describe('template and schema resolution', () => {
  it('maps the CMS type when no presentation tag is present', () => {
    expect(resolveTemplate({ ...ARTICLE, type: 'video' }, [])).toBe('video');
    expect(resolveTemplate({ ...ARTICLE, type: 'list' }, [])).toBe('list');
    expect(resolveTemplate({ ...ARTICLE, type: 'article' }, [])).toBe('standard');
  });

  it('honours the reserved longform and live tags the CMS cannot express', () => {
    expect(resolveTemplate(ARTICLE, [{ id: '1', slug: 'longform', name: 'Longform' }])).toBe('longform');
    expect(resolveTemplate(ARTICLE, [{ id: '2', slug: 'ao-vivo', name: 'Ao vivo' }])).toBe('urgent');
  });

  it('picks the schema type each template needs', () => {
    expect(resolveSchemaType('standard', 'article')).toBe('NewsArticle');
    expect(resolveSchemaType('longform', 'article')).toBe('Article');
    expect(resolveSchemaType('urgent', 'article')).toBe('LiveBlogPosting');
    // An article about its items: a bare `ItemList` carried none.
    expect(resolveSchemaType('list', 'list')).toBe('NewsArticle');
    expect(resolveSchemaType('standard', 'review')).toBe('Review');
  });
});

describe('mapArticleSummary', () => {
  it('produces a linkable summary with resolved taxonomy', () => {
    const summary = mapArticleSummary(ARTICLE, context());
    expect(summary).not.toBeNull();
    expect(summary?.category?.slug).toBe('series');
    expect(summary?.authors[0]?.name).toBe('Rafael Lima');
    expect(summary?.cover?.url).toBe(`/media/${MEDIA.id}`);
    expect(summary?.layout).toBe('standard');
  });

  it('reads the page layout from the reserved tags the CMS has no field for', () => {
    const overlay = { ...TAG, id: '99999999-0000-4000-8000-000000000001', slug: 'capa-em-tela-cheia', name: 'Capa' };
    const ctx = context();
    ctx.tags.set(overlay.id, mapTag(overlay));
    expect(mapArticleSummary({ ...ARTICLE, tags: [overlay.id] }, ctx)?.layout).toBe('overlay');
    // An affiliate article is an offer page, whatever else it carries.
    expect(mapArticleSummary({ ...ARTICLE, tags: [overlay.id, AFFILIATE_TAG.id] }, ctx)?.layout).toBe('offer');
  });

  it('returns null when the article has no slug, so no card can 404', () => {
    expect(mapArticleSummary({ ...ARTICLE, slug: null }, context())).toBeNull();
  });

  it('tolerates taxonomy ids the index does not contain', () => {
    const summary = mapArticleSummary({ ...ARTICLE, tags: ['99999999-2222-4333-8444-555566667777'] }, context());
    expect(summary?.tags).toEqual([]);
  });
});

describe('mapArticle', () => {
  it('builds SEO defaults from the article when the CMS leaves them empty', () => {
    const result = mapArticle(ARTICLE, context());
    expect(result?.article.seo.title).toBe(ARTICLE.title);
    expect(result?.article.seo.description).toBe(ARTICLE.excerpt);
    expect(result?.article.seo.noindex).toBe(false);
  });

  // `/cinema/superman-2025-todos-os-21-personagens…`, importada sem resumo, saía com
  // `<meta name="description">` ausente e `"description": ""` no JSON-LD.
  it('describes a story with no excerpt by its opening paragraph, cut to fit a result', () => {
    const result = mapArticle({ ...ARTICLE, excerpt: null, dek: null }, context());
    const description = result?.article.seo.description ?? '';
    expect(description.length).toBeGreaterThan(20);
    expect(description.length).toBeLessThanOrEqual(160);
    const firstParagraph = result?.article.body.find((b) => b.type === 'paragraph');
    const text =
      firstParagraph?.type === 'paragraph'
        ? firstParagraph.content.map((n) => (n.type === 'text' ? n.text : ' ')).join('')
        : '';
    expect(text.replace(/\s+/g, ' ').trim().startsWith(description.replace(/…$/, ''))).toBe(true);
  });

  it('cuts a long opening paragraph on a word, with an ellipsis', () => {
    const long = `${'palavra '.repeat(40)}fim`;
    const lead = leadText([{ type: 'paragraph', content: [{ type: 'text', text: long, marks: [] }] }]);
    expect(lead.length).toBeLessThanOrEqual(160);
    expect(lead.endsWith('palavra…')).toBe(true);
    expect(leadText([{ type: 'heading', level: 2, text: 'Só título', id: 'so-titulo' }])).toBe('');
  });

  it('honours an explicit noindex from the CMS', () => {
    const result = mapArticle({ ...ARTICLE, seo: { ...ARTICLE.seo, robotsIndex: 'noindex' as const } }, context());
    expect(result?.article.seo.noindex).toBe(true);
  });

  it('derives commercial metadata from the reserved tag and brand entity', () => {
    const result = mapArticle({ ...ARTICLE, tags: [AFFILIATE_TAG.id], entities: [ENTITY_BRAND.id] }, context());
    expect(result?.article.commercial?.kind).toBe('affiliate');
    expect(result?.article.commercial?.brandName).toBe('Panini');
    expect(result?.article.commercial?.disclosure).toContain('afiliados');
  });

  it('recomputes reading time from the document', () => {
    const result = mapArticle(ARTICLE, context());
    expect(result?.article.readingMinutes).toBeGreaterThanOrEqual(1);
  });
});

describe('what the archive left in a story that is not the story', () => {
  const pixel = { ...MEDIA, id: 'd9b430fc-0c38-4178-95f4-ce3e0c85cf00', width: 1, height: 1 };
  const picture = { ...MEDIA, id: '28d4d43b-ca8e-4772-bc32-a497d1aa7349', width: 1650, height: 928 };
  const icon = { ...MEDIA, id: '559c1928-06ad-4f57-8662-1e8d1e5e2bd3', width: 150, height: 150 };
  const ctx = context({ media: new Map([MEDIA, pixel, picture, icon].map((m) => [m.id, mapMedia(m)])) });
  const paragraph = (text: string): KalElDocumentNode => ({
    type: 'paragraph',
    attrs: {},
    content: [{ type: 'text', text, marks: [] }],
  });
  const image = (mediaId: string): KalElDocumentNode => ({ type: 'image', attrs: { mediaId } });
  const story = (nodes: KalElDocumentNode[], overrides: Record<string, unknown> = {}) => {
    const dto = kalelArticleSchema.parse({ ...ARTICLE, document: { ...ARTICLE.document, nodes }, ...overrides });
    const mapped = mapArticle(dto, ctx);
    if (!mapped) throw new Error('the story did not map');
    return mapped.article;
  };

  it('drops the code fence a story was pasted in, from the text and from its description', () => {
    const fenced = [paragraph('```html'), paragraph('A ordem dos filmes de Star Wars.'), paragraph('```')];
    const summary = { excerpt: '```html', seo: { ...ARTICLE.seo, metaDescription: '```html' } };
    const { body, seo } = story(fenced, { ...summary, dek: null });
    expect(body).toHaveLength(1);
    expect(seo.description).toBe('A ordem dos filmes de Star Wars.');
    // The dek, when the story has one, before its first paragraph — on the card too.
    const withDek = story(fenced, { ...summary, dek: 'Da República ao Império.' });
    expect([withDek.seo.description, withDek.excerpt]).toEqual([
      'Da República ao Império.',
      'Da República ao Império.',
    ]);
    // A fence inside a sentence is the writer's.
    expect(story([paragraph('Use ```html no começo.')]).body).toHaveLength(1);
  });

  it('drops the one-pixel image of the old lazy load, not a small picture', () => {
    const { body } = story([paragraph('Texto.'), image(pixel.id), image(icon.id)]);
    expect(body.map((block) => block.type)).toEqual(['paragraph', 'image']);
  });

  it('shares a story with no cover by its first real picture', () => {
    const nodes = [paragraph('Texto.'), image(icon.id), image(picture.id)];
    const uncovered = { featuredMediaId: null };
    expect(story(nodes, uncovered).seo.ogImage?.url).toBe(`/media/${picture.id}`);
    expect(story([paragraph('Texto.'), image(icon.id)], uncovered).seo.ogImage).toBeUndefined();
    // With a cover, the cover.
    expect(story(nodes).seo.ogImage?.url).toBe(`/media/${MEDIA.id}`);
  });
});

describe('editedAt — "Atualizado em" only for a real edit', () => {
  const WP = 'wp:post:48213';

  it('is null for an article imported years after it was published', () => {
    // Imported: created and last written at import time, published in 2019.
    expect(
      editedAt({
        publishedAt: '2019-03-01T10:00:00Z',
        createdAt: '2026-09-01T12:00:00Z',
        updatedAt: '2026-09-01T12:00:03Z',
        externalKey: WP,
      }),
    ).toBeNull();
  });

  it('is null for the write that publishes the article', () => {
    expect(
      editedAt({
        publishedAt: '2026-09-10T10:00:00Z',
        createdAt: '2026-09-10T09:00:00Z',
        updatedAt: '2026-09-10T10:02:00Z',
        externalKey: null,
      }),
    ).toBeNull();
  });

  it('is the update time for an edit after publication', () => {
    expect(
      editedAt({
        publishedAt: '2026-09-10T10:00:00Z',
        createdAt: '2026-09-10T09:00:00Z',
        updatedAt: '2026-09-11T08:30:00Z',
        externalKey: null,
      }),
    ).toBe('2026-09-11T08:30:00Z');
  });

  it('is the update time for an imported article edited after the import', () => {
    expect(
      editedAt({
        publishedAt: '2019-03-01T10:00:00Z',
        createdAt: '2026-09-01T12:00:00Z',
        updatedAt: '2026-09-05T15:00:00Z',
        externalKey: WP,
      }),
    ).toBe('2026-09-05T15:00:00Z');
  });

  it('is null when a later import session rewrote the article, not an editor', () => {
    // Created by the first session (17/09), rewritten by the second (21/09): the second
    // alone would read as 40.907 edits and "Atualizado em" under every one.
    expect(
      editedAt({
        publishedAt: '2026-08-19T15:04:54Z',
        createdAt: '2026-09-17T21:45:07Z',
        updatedAt: '2026-09-21T22:10:00Z',
        externalKey: WP,
      }),
    ).toBeNull();
  });

  it('is null for a post WordPress published on the day of the first session, rewritten by the second', () => {
    expect(
      editedAt({
        publishedAt: '2026-09-16T14:00:00Z',
        createdAt: '2026-09-17T21:45:07Z',
        updatedAt: '2026-09-22T03:00:00Z',
        externalKey: WP,
      }),
    ).toBeNull();
  });

  it('counts every edit to a story the newsroom published in Kal El, windows or not', () => {
    // Published before the second window opened, corrected inside it.
    expect(
      editedAt({
        publishedAt: '2026-09-19T09:00:00Z',
        createdAt: '2026-09-19T08:50:00Z',
        updatedAt: '2026-09-23T11:00:00Z',
        externalKey: null,
      }),
    ).toBe('2026-09-23T11:00:00Z');
  });

  it('counts an edit to an imported article once the import windows are over', () => {
    expect(
      editedAt({
        publishedAt: '2026-08-19T15:04:54Z',
        createdAt: '2026-09-17T21:45:07Z',
        updatedAt: '2026-11-02T14:00:00Z',
        externalKey: WP,
      }),
    ).toBe('2026-11-02T14:00:00Z');
  });
});

describe('isBrandUnsafe', () => {
  it('flags an article tagged for a sensitive subject', () => {
    expect(isBrandUnsafe([{ id: '1', slug: 'tragedia', name: 'Tragédia' }])).toBe(true);
  });

  it('leaves ordinary articles monetisable', () => {
    expect(isBrandUnsafe([mapTag(TAG)])).toBe(false);
  });
});
