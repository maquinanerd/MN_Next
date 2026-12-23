import 'server-only';

import {
  EDITORIA_SLUGS,
  FIXTURE_NOW,
  isEditoriaSlug,
  slugify,
  type Article,
  type ArticleSummary,
  type Category,
  type Tag,
} from '@mn/content';
import { fetchCinerieTitles } from '@mn/content/cinerie/client';
import { isBrandUnsafe } from '@mn/content/kalel/mapper';
import type {
  Chamada,
  ContextoDoAnuncio,
  Editoria,
  FichaObra,
  Filtro,
  Materia,
  NestaEditoria,
  Paginacao,
  Patrocinado,
} from '@mn/ui';

import { seoContext } from '../seo-context';
import { CINERIE_URL, EDITORIAS, NOTICIAS } from './editorias';
import { toFicha } from './ficha';
import { PATROCINADOS_DEMO } from './fixtures/patrocinados';
import { adContext, assuntoOf, toChamadas, toMateria } from './map';
import { optional, repo } from './repo';

/**
 * Page loaders: one per template, each returning the view model its components consume.
 *
 * The composition rules — how many items an opening takes, where a section starts, which
 * stories are "Mais como este" — live here, identical for every content source.
 */

/** "Now" for relative times. Fixed in fixture mode so a screenshot never drifts. */
export function agora(): Date {
  return repo().source === 'fixture' ? FIXTURE_NOW : new Date();
}

/** The opening of the home and of an editoria: lead, three overlays, four side items. */
export const OPENING = 8;
/** "Mais do Máquina Nerd": nine rows (kit docs/03). */
export const FEED_PER_PAGE = 9;
/**
 * How far past those nine the home reads: the sections between the opening and the feed
 * show the newest story of each editoria, so the newest stories after the opening are
 * often already on the page. The most those sections take is 6 + 4 + 4 + 4 + 5
 * (Cinema, Séries e TV, Games, Quadrinhos, Vídeos).
 */
const FEED_FOLGA = 23;
/** "Todas as notícias de …" */
export const EDITORIA_PER_PAGE = 10;

export interface Abertura {
  manchete: Chamada | null;
  destaques: Chamada[];
  lateral: Chamada[];
}

function abertura(items: Chamada[]): Abertura {
  return { manchete: items[0] ?? null, destaques: items.slice(1, 4), lateral: items.slice(4, 8) };
}

function paginacao(page: { page: number; totalPages: number | null; hasNext: boolean }): Paginacao {
  return { atual: page.page, total: page.totalPages, temProxima: page.hasNext };
}

/** Takes up to `n` items not already used on the page, and marks them used. */
function take(items: Chamada[], used: Set<string>, n: number): Chamada[] {
  const out: Chamada[] = [];
  for (const item of items) {
    if (out.length >= n) break;
    if (used.has(item.id)) continue;
    used.add(item.id);
    out.push(item);
  }
  return out;
}

/**
 * The first page of "Mais do Máquina Nerd": the newest stories after the opening that the
 * home has not shown above it, nine at most, and how many stories of the stream it read to
 * find them — where page 2 begins.
 */
export function feedSemRepetir(
  janela: Chamada[],
  usadas: ReadonlySet<string>,
  n = FEED_PER_PAGE,
): { itens: Chamada[]; lidas: number } {
  const itens: Chamada[] = [];
  let lidas = 0;
  for (const item of janela) {
    if (itens.length >= n) break;
    lidas += 1;
    if (!usadas.has(item.id)) itens.push(item);
  }
  return { itens, lidas };
}

async function section(slug: string, perPage: number): Promise<Chamada[]> {
  const page = await optional(repo().listCategory(slug, 1, { perPage }), `home-${slug}`);
  return page ? toChamadas(page.items) : [];
}

// ------------------------------------------------------------------- home

export interface HomeView {
  abertura: Abertura;
  cinema: Chamada[];
  games: Chamada[];
  series: { manchete: Chamada | null; destaques: Chamada[] };
  quadrinhos: Chamada[];
  videos: { destaque: Chamada | null; clipes: Chamada[] };
  feed: Chamada[];
  paginacao: Paginacao;
  /** Stories after the opening the feed went through; `/page/2` starts after them. */
  feedLidas: number;
  /** For the JSON-LD collection. */
  itens: ArticleSummary[];
}

/**
 * The home, in the prototype's order (Máquina Nerd Template.dc.html): the opening, then
 * Cinema, Games, Séries e TV with "Últimas de Quadrinhos", the video band and "Mais do
 * Máquina Nerd". The prototype's Animes band is not on the home (DECISIONS §7.31): an
 * anime story shows in the opening or the feed like any other. A story is never shown
 * twice on the home: the feed skips what the sections above it already show.
 */
export async function homeView(): Promise<HomeView> {
  const [latest, cinema, series, games, quadrinhos, videos, janela] = await Promise.all([
    repo().listLatest(1, { perPage: OPENING }),
    section('cinema', 14),
    section('series-e-tv', 12),
    section('games', 10),
    section('quadrinhos', 10),
    section('videos', 10),
    repo().listLatest(1, { skip: OPENING, perPage: FEED_PER_PAGE + FEED_FOLGA }),
  ]);

  const used = new Set<string>();
  const opening = take(toChamadas(latest.items), used, OPENING);
  const seriesItems = take(series, used, 4);
  const cinemaItems = take(cinema, used, 6);
  const gamesItems = take(games, used, 4);
  const quadrinhosItems = take(quadrinhos, used, 4);
  const videoItems = take(videos, used, 5);
  const feed = feedSemRepetir(toChamadas(janela.items), used);

  // `total` counts the stories after the opening; the home's page holds the ones it read.
  const restantes = janela.total === null ? null : Math.max(0, janela.total - feed.lidas);
  return {
    abertura: abertura(opening),
    cinema: cinemaItems,
    games: gamesItems,
    series: { manchete: seriesItems[0] ?? null, destaques: seriesItems.slice(1, 4) },
    quadrinhos: quadrinhosItems,
    videos: { destaque: videoItems[0] ?? null, clipes: videoItems.slice(1, 5) },
    feed: feed.itens,
    paginacao: {
      atual: 1,
      total: restantes === null ? null : 1 + Math.ceil(restantes / FEED_PER_PAGE),
      temProxima: restantes === null ? janela.hasNext || janela.items.length > feed.lidas : restantes > 0,
    },
    feedLidas: feed.lidas,
    itens: latest.items,
  };
}

/**
 * `/page/{n}`: the home feed, continued from the story after the last one the home's feed
 * read, so the pages neither repeat nor drop a story. Where that is comes from the home
 * itself (its reads are cached).
 *
 * The boundary is approximate, and the stories the home's feed shows are dropped here so
 * an error in it can never repeat them: `feedLidas` counts mapped stories while `skip`
 * counts the CMS's rows (a row with no public URL shifts it back by one), the two pages
 * revalidate apart, and a section that failed to load changes what the home skipped.
 */
export async function latestView(
  page: number,
): Promise<{ feed: Chamada[]; paginacao: Paginacao; itens: ArticleSummary[] }> {
  const home = await homeView();
  const naHome = new Set(home.feed.map((c) => c.id));
  const result = await repo().listLatest(page - 1, { skip: OPENING + home.feedLidas, perPage: FEED_PER_PAGE });
  return {
    feed: toChamadas(result.items).filter((c) => !naHome.has(c.id)),
    paginacao: {
      atual: page,
      total: result.totalPages === null ? null : 1 + result.totalPages,
      temProxima: result.hasNext,
    },
    itens: result.items,
  };
}

// ---------------------------------------------------------------- editoria

/** The editoria for a slug; a CMS category outside the seven renders in Notícias colours. */
export function editoriaFor(category: Category): Editoria {
  if (isEditoriaSlug(category.slug)) return EDITORIAS[category.slug];
  return {
    slug: 'especiais',
    nome: category.name,
    href: `/${category.slug}`,
    cor: NOTICIAS.cor,
    corTexto: NOTICIAS.corTexto,
    textoSobreCor: NOTICIAS.textoSobreCor,
    corFundoTexto: NOTICIAS.corFundoTexto,
    assuntos: ['Todos'],
  };
}

/** Subject labels to tag pages. A label without a tag is dropped, so a filter never 404s. */
function filtrosFor(editoria: Editoria, href: string, tags: Tag[] | null, ativo?: string): Filtro[] {
  const byName = new Map((tags ?? []).map((t) => [t.name.toLowerCase(), t]));
  const bySlug = new Map((tags ?? []).map((t) => [t.slug, t]));
  const subjects = editoria.assuntos
    .slice(1)
    .map((label) => {
      const tag = byName.get(label.toLowerCase()) ?? bySlug.get(slugify(label));
      return tag ? { rotulo: label, href: `/tag/${tag.slug}`, ativo: label === ativo } : null;
    })
    .filter((f): f is Filtro => f !== null);
  return [{ rotulo: editoria.assuntos[0] ?? 'Todos', href, ativo: ativo === undefined }, ...subjects];
}

export interface EditoriaView {
  editoria: Editoria;
  category: Category;
  filtros: Filtro[];
  abertura: Abertura | null;
  lista: Chamada[];
  paginacao: Paginacao;
  itens: ArticleSummary[];
}

/**
 * An editoria (Máquina Nerd Categorias.dc.html): the header with its subject filters, the
 * opening on page 1, then "Todas as notícias de …" — which starts *after* the opening, so
 * page 2 never repeats what page 1 led with.
 */
export async function editoriaView(slug: string, page: number): Promise<EditoriaView> {
  // Only the tags the subject filters can link to: the editoria's own subjects, by slug.
  const subjectSlugs = isEditoriaSlug(slug) ? EDITORIAS[slug].assuntos.slice(1).map((label) => slugify(label)) : [];
  const [top, list, tags] = await Promise.all([
    page === 1 ? repo().listCategory(slug, 1, { perPage: OPENING }) : Promise.resolve(null),
    repo().listCategory(slug, page, { skip: OPENING, perPage: EDITORIA_PER_PAGE }),
    subjectSlugs.length > 0 ? optional(repo().findTags(subjectSlugs), 'editoria-tags') : Promise.resolve(null),
  ]);
  const editoria = editoriaFor(list.category);
  return {
    editoria,
    category: list.category,
    filtros: filtrosFor(editoria, `/${list.category.slug}`, tags),
    abertura: top ? abertura(toChamadas(top.items)) : null,
    lista: toChamadas(list.items),
    paginacao: paginacao(list),
    itens: [...(top?.items ?? []), ...list.items],
  };
}

/**
 * Whether an editoria has one published story. An empty editoria is `noindex, follow` and
 * stays out of the categories sitemap: in 2026-12 `/videos` was indexed and submitted with
 * nothing in it, one of the menu pages Google could pick for a sitelink. The page decides on
 * its own list (`editoriaMetadata`), the sitemap on this; both ask the same question, and the
 * first story brings the editoria back to both.
 */
export async function editoriaHasArticles(slug: string): Promise<boolean> {
  const first = await repo().listCategory(slug, 1, { perPage: 1 });
  return first.items.length > 0;
}

/**
 * The same question for an author's archive: with no story it is `noindex, follow` and out of
 * the authors sitemap. `/autor/ferreira` was submitted and indexable with nothing in it.
 * The page's own first read, so a probe costs the CMS nothing the page would not.
 */
export async function authorHasArticles(slug: string): Promise<boolean> {
  const first = await repo().getAuthor(slug, 1);
  return first !== null && first.items.length > 0;
}

// ---------------------------------------------------------------- materia

const TODOS: Record<string, string> = {
  cinema: 'Todo o Cinema',
  'series-e-tv': 'Todas as Séries e TV',
  games: 'Todos os Games',
  quadrinhos: 'Todos os Quadrinhos',
  animes: 'Todos os Animes',
  videos: 'Todos os Vídeos',
  especiais: 'Todos os Especiais',
};

export interface MateriaView {
  materia: Materia;
  article: Article;
  editoria: Editoria | null;
  nav: NestaEditoria;
  patrocinados: Patrocinado[];
  flutuante?: Chamada;
  /** The page context of the article's OpaPreço slots; null when brand safety keeps ads off. */
  anuncios: ContextoDoAnuncio | null;
  /** The fichas of the works the article is about, from Cinerie; empty when there are none or Cinerie is out. */
  fichas: FichaObra[];
}

/**
 * An article page. The secondary reads — related stories, the next story, the other
 * offers — are optional: any failure there leaves the article itself at 200, with the
 * modules that could not be filled simply absent.
 */
export async function materiaView(article: Article): Promise<MateriaView | null> {
  const categorySlug = article.category?.slug ?? null;
  const subjectSlugs =
    categorySlug && isEditoriaSlug(categorySlug)
      ? EDITORIAS[categorySlug].assuntos.slice(1).map((label) => slugify(label))
      : [];
  const [categoryItems, latest, offers, tags, cinerie] = await Promise.all([
    // `cache: 'story'`: these lists are cached as the story is, not as the listings they
    // come from, so a publication elsewhere does not purge this page (`ListWindow.cache`).
    categorySlug
      ? optional(repo().listCategory(categorySlug, 1, { perPage: 14, cache: 'story' }), 'related')
      : Promise.resolve(null),
    optional(repo().listLatest(1, { perPage: 10, cache: 'story' }), 'next-story'),
    article.layout === 'offer'
      ? optional(repo().listOffers(1, { perPage: 6, cache: 'story' }), 'offers')
      : Promise.resolve(null),
    subjectSlugs.length > 0 ? optional(repo().findTags(subjectSlugs), 'article-tags') : Promise.resolve(null),
    // The ficha is a module, never the page: Cinerie out or slow leaves the article at 200.
    article.cinerie && article.layout !== 'offer'
      ? optional(fetchCinerieTitles(article.cinerie), 'cinerie-ficha')
      : Promise.resolve(null),
  ]);

  const others = toChamadas((categoryItems?.items ?? []).filter((a) => a.id !== article.id));
  const assunto = assuntoOf(article);
  const sameSubject = assunto ? others.filter((c) => c.assunto === assunto) : [];
  const maisComoEste = [...sameSubject, ...others.filter((c) => !sameSubject.includes(c))].slice(0, 3);
  const relacionadas = others.filter((c) => !maisComoEste.includes(c)).slice(0, 6);
  const shown = new Set([article.id, ...maisComoEste.map((c) => c.id), ...relacionadas.map((c) => c.id)]);
  const proxima = toChamadas(latest?.items ?? []).find((c) => !shown.has(c.id));

  const otherOffers = toChamadas((offers?.items ?? []).filter((a) => a.id !== article.id));
  // The subject is the name of one of the article's own tags, so the tag is already here.
  const assuntoTag = assunto ? article.tags.find((t) => t.name === assunto) : undefined;
  const editoria = article.category ? editoriaFor(article.category) : null;

  const adsPermitidos = !isBrandUnsafe(article.tags);
  const materia = toMateria(article, {
    siteUrl: seoContext().siteUrl,
    adsPermitidos,
    maisComoEste,
    ...(assuntoTag
      ? { maisLink: { rotulo: `Tudo sobre ${assunto}`, href: `/tag/${assuntoTag.slug}` } }
      : editoria
        ? { maisLink: { rotulo: TODOS[editoria.slug] ?? `Tudo em ${editoria.nome}`, href: editoria.href } }
        : {}),
    relacionadas,
    ...(proxima ? { proxima } : {}),
    leiaTambem: otherOffers.slice(0, 2),
  });
  if (!materia) return null;

  const nav: NestaEditoria = {
    editoria: {
      nome: editoria?.nome ?? NOTICIAS.nome,
      href: editoria?.href ?? '/',
      corTexto: editoria?.corTexto ?? NOTICIAS.corTexto,
    },
    assuntos: editoria ? filtrosFor(editoria, editoria.href, tags, assunto) : [],
    outras: [
      ...EDITORIA_SLUGS.filter((s) => s !== editoria?.slug).map((s) => ({
        rotulo: EDITORIAS[s].nome,
        href: EDITORIAS[s].href,
      })),
      { rotulo: 'Reviews', href: '/tag/reviews' },
      { rotulo: 'Cinerie', href: CINERIE_URL, externo: true },
    ],
    todos: { rotulo: (editoria && TODOS[editoria.slug]) ?? 'Todas as notícias', href: editoria?.href ?? '/' },
  };

  return {
    materia,
    article,
    editoria,
    nav,
    // No partner feed exists yet; the demonstration items render in fixture mode only.
    patrocinados: repo().source === 'fixture' && article.layout === 'offer' ? PATROCINADOS_DEMO : [],
    ...(article.layout === 'offer' && (otherOffers[2] ?? others[0]) ? { flutuante: otherOffers[2] ?? others[0] } : {}),
    anuncios: adContext(article, adsPermitidos),
    fichas: (cinerie ?? []).map((title) => toFicha(title, article)),
  };
}

// ---------------------------------------------------------------- listings

export interface ListView {
  lista: Chamada[];
  paginacao: Paginacao;
  itens: ArticleSummary[];
}

export function listView(page: {
  items: ArticleSummary[];
  page: number;
  totalPages: number | null;
  hasNext: boolean;
}): ListView {
  return { lista: toChamadas(page.items), paginacao: paginacao(page), itens: page.items };
}
