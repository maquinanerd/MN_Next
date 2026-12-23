import type {
  Article,
  ArticleSummary,
  Author,
  Category,
  LegacyRedirect,
  Page,
  ReadOptions,
  SearchResult,
  SitemapKind,
  SitemapPage,
  Tag,
} from './domain/types';

/**
 * A read answered by the CMS itself, past Next's data cache: for a caller with a cache of its
 * own, where one more underneath only makes the answer older.
 */
export interface FreshRead {
  fresh?: boolean;
}

/**
 * The contract every route consumes.
 *
 * Shaped like the site's URLs, not like the CMS: a page asks for "the article at
 * /cinema/slug" or "the newest page of Games", never for "article by uuid with these
 * joins". Swapping the backing CMS is writing one more implementation of this.
 *
 * Every listing is **newest first by publication date**. That is the order a news site
 * reads in, and it is not the order a CMS stores in: an imported archive is written in a
 * single afternoon, so "most recently updated" would put a migration batch on the front
 * page. The Kal El implementation asks the CMS for publication order explicitly.
 */
export interface ContentRepository {
  readonly source: 'kalel' | 'fixture';

  getArticle(categorySlug: string, slug: string, options?: ReadOptions): Promise<Article | null>;
  /** Slug-only lookup, for routes that are not editoria-scoped (offers, legacy URLs). */
  getArticleBySlug(slug: string, options?: ReadOptions): Promise<Article | null>;
  getArticleById(id: string, options?: ReadOptions): Promise<Article | null>;

  /** Everything, across every editoria — the home feed and `/page/{n}`. */
  listLatest(page: number, window?: ListWindow): Promise<Page<ArticleSummary>>;
  listCategory(slug: string, page: number, window?: ListWindow): Promise<Page<ArticleSummary> & { category: Category }>;
  listCategories(): Promise<Category[]>;
  listOffers(page: number, window?: ListWindow): Promise<Page<ArticleSummary>>;
  /**
   * The tags with these exact slugs, the ones that exist. Never the whole vocabulary: an
   * imported archive has tens of thousands of tags, and no page shows more than a handful.
   */
  findTags(slugs: readonly string[]): Promise<Tag[]>;

  search(query: string, page: number): Promise<Page<SearchResult>>;

  getAuthor(slug: string, page: number): Promise<(Page<ArticleSummary> & { author: Author }) | null>;
  getTag(slug: string, page: number): Promise<(Page<ArticleSummary> & { tag: Tag }) | null>;

  /**
   * One sitemap file. For `articles`, `cursor` is the 1-based page number — an opaque
   * cursor cannot be enumerated, and a sitemap index has to name every child file.
   */
  listSitemap(kind: SitemapKind, cursor?: string): Promise<SitemapPage>;
  /** How many article sitemap files exist, so the index can declare all of them. */
  countSitemapPages(options?: FreshRead): Promise<number>;
  listRecentNews(since: Date, limit: number, options?: FreshRead): Promise<ArticleSummary[]>;

  listRedirects(): Promise<LegacyRedirect[]>;

  /**
   * The taxonomy an article belongs to, for targeted cache invalidation. The publication
   * webhook carries only an article id, so the archives it appears in have to be resolved
   * before their cache tags can be purged.
   */
  relationsFor(articleId: string): Promise<ArticleRelations>;
}

export interface ArticleRelations {
  categories: string[];
  tags: string[];
  authors: string[];
  /**
   * The article names a desk or author the cached taxonomy does not know yet — one
   * created in the CMS after the list was cached. The webhook then purges the taxonomy
   * too; otherwise the page would drop that byline or desk for up to the taxonomy's own
   * window (an hour).
   */
  staleTaxonomy?: boolean;
}

/**
 * Which slice of a listing a page shows.
 *
 * `skip` exists because the editoria and the home spend their first items on the opening
 * (lead, three overlays, four side items) and then paginate what remains; without it,
 * page 2 would begin with stories the reader already saw at the top of page 1.
 */
export interface ListWindow {
  perPage?: number;
  skip?: number;
  /**
   * `story`: a list a story page carries beside itself — the related stories, the next
   * story. Read under no listing's tag and cached as long as the story (`REVALIDATE.article`).
   * Read as the listing itself, as it was until 2026-12, every publication purged every
   * story page of its desk (the publication webhook purges `home` and the desk's tag), and
   * the home's 60 s became every story page's window: `s-maxage=60` at the CDN, so most
   * visits to a story found it expired. The price: a new story, or one taken down, reaches
   * these lists within two windows — the list's and the page's, about ten minutes — instead
   * of at the next publication.
   */
  cache?: 'listing' | 'story';
}

export function windowOffsets(
  page: number,
  window: ListWindow = {},
): { perPage: number; skip: number; offset: number } {
  const perPage = window.perPage ?? DEFAULT_PER_PAGE;
  const skip = window.skip ?? 0;
  return { perPage, skip, offset: skip + (Math.max(1, page) - 1) * perPage };
}

export const DEFAULT_PER_PAGE = 12;
export const SEARCH_PER_PAGE = 12;

export function emptyPage<T>(page: number, perPage = DEFAULT_PER_PAGE): Page<T> {
  return { items: [], page, perPage, total: 0, totalPages: 0, hasNext: false };
}

/** Newest publication first; an unpublished item (preview only) sorts last. */
export function byPublishedDesc(
  a: Pick<ArticleSummary, 'publishedAt' | 'id'>,
  b: Pick<ArticleSummary, 'publishedAt' | 'id'>,
): number {
  const pa = a.publishedAt ? Date.parse(a.publishedAt) : -Infinity;
  const pb = b.publishedAt ? Date.parse(b.publishedAt) : -Infinity;
  if (pa !== pb) return pb - pa;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}
