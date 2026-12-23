import { describe, expect, it } from 'vitest';

import { EDITORIA_SLUGS, RENAMED_DESKS, RESERVED_SEGMENTS } from '@mn/content';

import legacyTable from '../../data/legacy-redirects.json';
import {
  RENAMED_DESK_REDIRECTS,
  firstPageRedirect,
  legacyPermalinkCandidate,
  legacyRedirect,
  normalise,
  safeInternalPath,
} from '../../lib/redirects';

/**
 * The redirect table is operator data, so the destination validator is treated as a
 * security boundary rather than a formatting helper: an entry someone pastes in must not
 * be able to become an off-site redirect.
 */
describe('safeInternalPath', () => {
  it('accepts a rooted internal path', () => {
    expect(safeInternalPath('/series/algo')).toBe('/series/algo');
  });

  it('collapses repeated slashes', () => {
    expect(safeInternalPath('/series//algo')).toBe('/series/algo');
  });

  it.each([
    ['//evil.example/phish'],
    ['https://evil.example'],
    ['/\\evil.example'],
    ['/%5cevil.example'],
    ['relative/path'],
    ['/javascript:alert(1)'],
  ])('rejects %s', (value) => {
    expect(safeInternalPath(value)).toBeNull();
  });

  it('rejects a newline-smuggled absolute URL', () => {
    expect(safeInternalPath('/\nhttps://evil.example')).toBeNull();
  });

  it('rejects an over-long destination', () => {
    expect(safeInternalPath(`/${'a'.repeat(2100)}`)).toBeNull();
  });
});

describe('the table', () => {
  const table = legacyTable as { from: string; to: string; status: number }[];
  const noParams = new URLSearchParams();

  it('holds one rule per address, each to a final address of this site', () => {
    expect(new Set(table.map((r) => r.from)).size).toBe(table.length);
    for (const { from, to } of table) {
      expect(normalise(from), from).toBe(from);
      expect(safeInternalPath(to), to).toBe(to);
      // One hop: where it sends the visit answers for itself.
      expect(legacyRedirect(to, noParams), `${from} → ${to}`).toBeNull();
    }
  });

  it('answers for the addresses of the archive no rule can derive', () => {
    // A copy the import skipped, a headline past 120 characters, a stray escape.
    expect(legacyRedirect('/robert-patrick-debate-schwarzenegger-stallone-2/', noParams)?.to).toBe(
      '/cinema/robert-patrick-debate-schwarzenegger-stallone',
    );
    expect(
      legacyRedirect(
        '/crossover-e-possivel-supervisor-de-superman-aumenta-expectativas-para-encontro-de-robert-pattinson-batman-e-superman-do-dcu/',
        noParams,
      )?.to,
    ).toMatch(/-superman-do-$/);
    expect(legacyRedirect('/como-treinar-seu-%E0%AA%85-dragao-streaming/', noParams)?.to).toBe(
      '/cinema/como-treinar-seu-dragao-streaming',
    );
  });
});

describe('normalise', () => {
  it('ignores trailing slash and case', () => {
    expect(normalise('/Series/Algo/')).toBe('/series/algo');
    expect(normalise('/')).toBe('/');
    expect(normalise('')).toBe('/');
  });
});

describe('legacyRedirect', () => {
  const noParams = new URLSearchParams();

  it('resolves an exact table entry, straight to the renamed editoria', () => {
    expect(legacyRedirect('/categoria/series', noParams)).toEqual({ to: '/series-e-tv', status: 301 });
  });

  it('is insensitive to a trailing slash', () => {
    expect(legacyRedirect('/categoria/series/', noParams)).toEqual({ to: '/series-e-tv', status: 301 });
  });

  it('sends the renamed desks to their new editorias, in one hop', () => {
    expect(legacyRedirect('/filmes', noParams)).toEqual({ to: '/cinema', status: 301 });
    expect(legacyRedirect('/series', noParams)).toEqual({ to: '/series-e-tv', status: 301 });
    expect(legacyRedirect('/noticias', noParams)).toEqual({ to: '/', status: 301 });
    expect(legacyRedirect('/reviews', noParams)).toEqual({ to: '/tag/reviews', status: 301 });
  });

  it('keeps the page and the slug under a renamed desk', () => {
    expect(legacyRedirect('/filmes/page/3', noParams)).toEqual({ to: '/cinema/page/3', status: 301 });
    expect(legacyRedirect('/series/uma-materia', noParams)).toEqual({ to: '/series-e-tv/uma-materia', status: 301 });
    expect(legacyRedirect('/noticias/page/2', noParams)).toEqual({ to: '/page/2', status: 301 });
  });

  it('agrees with the site policy on which desks were renamed', () => {
    // The edge copy exists to keep the content package out of the middleware bundle.
    expect(RENAMED_DESK_REDIRECTS).toEqual(RENAMED_DESKS);
  });

  it('sends the old advertising page to its new address', () => {
    expect(legacyRedirect('/publicidade', noParams)).toEqual({ to: '/anuncie', status: 301 });
  });

  it('sends every WordPress feed shape to the RSS route', () => {
    expect(legacyRedirect('/feed', noParams)?.to).toBe('/feed.xml');
    expect(legacyRedirect('/series/feed', noParams)?.to).toBe('/feed.xml');
    expect(legacyRedirect('/comments/feed', noParams)?.to).toBe('/feed.xml');
  });

  it('answers 410 for WordPress endpoints that are deliberately gone', () => {
    expect(legacyRedirect('/wp-json/wp/v2/posts', noParams)?.status).toBe(410);
    expect(legacyRedirect('/xmlrpc.php', noParams)?.status).toBe(410);
    expect(legacyRedirect('/wp-login.php', noParams)?.status).toBe(410);
  });

  it('maps the legacy author archive', () => {
    expect(legacyRedirect('/author/rafael-lima', noParams)).toEqual({ to: '/autor/rafael-lima', status: 301 });
  });

  it('handles the `?p=` default permalink without losing the visit', () => {
    const match = legacyRedirect('/', new URLSearchParams('p=123'));
    expect(match).toEqual({ to: '/', status: 301, dropQuery: true });
  });

  it('returns null for a path it does not own, so the route can render', () => {
    expect(legacyRedirect('/series-e-tv/uma-materia-atual', noParams)).toBeNull();
    expect(legacyRedirect('/ofertas/uma-oferta', noParams)).toBeNull();
  });

  it('sends the category archive of a renamed desk straight to the new desk, in one hop', () => {
    expect(legacyRedirect('/category/filmes', noParams)).toEqual({ to: '/cinema', status: 301 });
    expect(legacyRedirect('/categoria/series', noParams)).toEqual({ to: '/series-e-tv', status: 301 });
    expect(legacyRedirect('/category/games', noParams)).toEqual({ to: '/games', status: 301 });
  });

  it('sends page N and the feed of an old archive to the archive and to the RSS feed', () => {
    expect(legacyRedirect('/category/filmes/page/7', noParams)).toEqual({ to: '/cinema', status: 301 });
    expect(legacyRedirect('/category/games/page/2', noParams)).toEqual({ to: '/games', status: 301 });
    expect(legacyRedirect('/category/cinema/marvel/feed', noParams)?.to).toBe('/feed.xml');
    expect(legacyRedirect('/tag/marvel/page/3', noParams)).toEqual({ to: '/tag/marvel', status: 301 });
    expect(legacyRedirect('/tag/marvel/feed', noParams)?.to).toBe('/feed.xml');
    expect(legacyRedirect('/author/rafael-lima/page/4', noParams)).toEqual({ to: '/autor/rafael-lima', status: 301 });
    expect(legacyRedirect('/author/rafael-lima/feed', noParams)?.to).toBe('/feed.xml');
    // The pages of this site are not old archives.
    expect(legacyRedirect('/tag/marvel', noParams)).toBeNull();
    expect(legacyRedirect('/cinema/page/2', noParams)).toBeNull();
    expect(legacyRedirect('/page/2', noParams)).toBeNull();
  });

  it('leaves a category that is no editoria to the CMS, and knows the sections of the site', () => {
    expect(legacyRedirect('/category/netflix', noParams)).toBeNull();
    expect(legacyRedirect('/category/filmes/marvel', noParams)).toBeNull();
    expect(legacyRedirect('/category/ofertas', noParams)).toEqual({ to: '/ofertas', status: 301 });
    expect(legacyRedirect('/category/reviews', noParams)).toEqual({ to: '/tag/reviews', status: 301 });
  });

  it('sends a dated permalink to its slug, and leaves the archive of a day alone', () => {
    expect(legacyRedirect('/2024/05/uma-materia', noParams)).toEqual({ to: '/uma-materia', status: 301 });
    expect(legacyRedirect('/2024/05/17/uma-materia', noParams)).toEqual({ to: '/uma-materia', status: 301 });
    // Not a post named "19": read as one, it went to /19 and a 404.
    expect(legacyRedirect('/2026/08/19', noParams)).toBeNull();
  });

  it('never produces an off-site destination', () => {
    for (const path of ['/feed', '/categoria/series', '/author/x', '/wp-sitemap.xml']) {
      const match = legacyRedirect(path, noParams);
      if (match && match.status !== 410) expect(match.to.startsWith('/')).toBe(true);
      if (match && match.status !== 410) expect(match.to.startsWith('//')).toBe(false);
    }
  });
});

/*
 * What `middleware.ts` answers before a cached page can.
 *
 * From 2026-09-16 to 2026-09-21 every WordPress permalink went to the cached `/[categoria]`
 * page, whose redirects came back from Next's cache as a 308 with no `Location`. A path
 * that may be a permalink is now rewritten to `/legado/[slug]`, rendered on request.
 */
describe('legacyPermalinkCandidate', () => {
  it('takes a single segment that is neither an editoria nor a route of the site', () => {
    expect(legacyPermalinkCandidate('/marvel-confirma-estreia-ghost-rider-2028')).toBe(
      'marvel-confirma-estreia-ghost-rider-2028',
    );
    expect(legacyPermalinkCandidate('/netflix')).toBe('netflix');
  });

  it('leaves the editorias, which are cached pages of their own', () => {
    for (const slug of EDITORIA_SLUGS) expect(legacyPermalinkCandidate(`/${slug}`), slug).toBeNull();
  });

  it('leaves every route of the site, and itself', () => {
    for (const segment of RESERVED_SEGMENTS) expect(legacyPermalinkCandidate(`/${segment}`), segment).toBeNull();
    expect(legacyPermalinkCandidate('/legado')).toBeNull();
  });

  it('resolves the AMP copy of a post like the post itself', () => {
    expect(legacyPermalinkCandidate('/a-man-on-the-inside-final-2-temporada/amp')).toBe(
      'a-man-on-the-inside-final-2-temporada',
    );
    // An editoria or a route of the site followed by `amp` is not a WordPress post.
    expect(legacyPermalinkCandidate('/cinema/amp')).toBeNull();
    expect(legacyPermalinkCandidate('/tag/amp')).toBeNull();
  });

  it('resolves an old category, with or without the base, a parent or a page, by its last segment', () => {
    for (const path of [
      '/category/netflix',
      '/category/netflix/page/2',
      '/category/streaming/netflix',
      '/Category/Streaming/Netflix/page/9',
      '/netflix/page/2',
    ]) {
      expect(legacyPermalinkCandidate(path), path).toBe('netflix');
    }
    // Page 2 of an editoria is a page of this site.
    expect(legacyPermalinkCandidate('/cinema/page/2')).toBeNull();
    expect(legacyPermalinkCandidate('/category/tag')).toBeNull();
  });

  it('leaves the home, nested paths and files', () => {
    expect(legacyPermalinkCandidate('/')).toBeNull();
    expect(legacyPermalinkCandidate('/cinema/uma-materia')).toBeNull();
    expect(legacyPermalinkCandidate('/tag/marvel')).toBeNull();
    expect(legacyPermalinkCandidate('/ads.txt')).toBeNull();
    expect(legacyPermalinkCandidate('/favicon.ico')).toBeNull();
  });
});

describe('firstPageRedirect', () => {
  it('sends page 1 of a listing to the listing itself', () => {
    expect(firstPageRedirect('/page/1')).toBe('/');
    expect(firstPageRedirect('/cinema/page/1')).toBe('/cinema');
    expect(firstPageRedirect('/ofertas/page/1')).toBe('/ofertas');
  });

  it('leaves page 1 of an old category to the permalink, for one hop to its tag', () => {
    expect(firstPageRedirect('/netflix/page/1')).toBeNull();
    expect(legacyPermalinkCandidate('/netflix/page/1')).toBe('netflix');
    expect(legacyRedirect('/filmes/page/1', new URLSearchParams())).toEqual({ to: '/cinema', status: 301 });
  });

  it('answers from the table for the AMP copy and the pages of a permalink that is in it', () => {
    const { from, to } = {
      from: '/10-anos-depois-por-que-o-cameo-do-falcao-em-homem-formiga-e-o-melhor-do-mcu-2',
      to: '/cinema/10-anos-depois-por-que-o-cameo-do-falcao-em-homem-formiga-e-o-melhor-do-mcu',
    };
    for (const path of [from, `${from}/amp`, `${from}/page/1`, `${from}/page/2`]) {
      expect(legacyRedirect(path, new URLSearchParams()), path).toEqual({ to, status: 301 });
    }
  });

  it('sends no category to a segment that is not a page', () => {
    for (const segment of ['preview', 'media', 'api', 'tag', 'page', 'autor']) {
      expect(legacyRedirect(`/category/${segment}`, new URLSearchParams()), segment).toBeNull();
    }
    expect(legacyRedirect('/category/ofertas', new URLSearchParams())).toEqual({ to: '/ofertas', status: 301 });
  });

  it('leaves every other page alone', () => {
    expect(firstPageRedirect('/page/2')).toBeNull();
    expect(firstPageRedirect('/cinema/page/12')).toBeNull();
    expect(firstPageRedirect('/cinema')).toBeNull();
  });
});
