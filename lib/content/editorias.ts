import { EDITORIA_NAMES, SITE, SOCIAL_LINKS, slugify, type EditoriaSlug } from '@mn/content';
import type { Editoria, EditoriaRef, FooterLink, NavItem, SiteFooterProps } from '@mn/ui';

/**
 * Presentation config: the editorias' colours and subjects, the nav, the footer.
 *
 * Colours are CSS values pointing at the tokens (`packages/tokens/src/tokens.css`); no hex
 * lives outside that file. `textoSobreCor` and `corFundoTexto` are where the kit's own
 * table was corrected for contrast — see `docs/migration/DECISIONS.md` §7:
 *
 *  - Séries e TV and Quadrinhos take ink on their fill (white was 3.97:1 and 2.50:1);
 *  - Cinema's fill fails with both white (4.31:1) and ink (4.38:1), so wherever text sits
 *    on it the fill becomes its own text variant `#7A21DB` (white on it: 6.84:1). The
 *    4px strip, the quote rule and every fill without text keep `#A248FC`.
 *
 * Subjects are the prototype's (Máquina Nerd Categorias.dc.html, `subsMap`). They are
 * labels; `lib/content/pages.ts` links each one to the tag of the same name and drops any
 * that has no tag, so a filter never leads to a 404.
 */

const v = (token: string) => `var(--color-${token})`;

export const EDITORIAS: Record<EditoriaSlug, Editoria> = {
  cinema: {
    slug: 'cinema',
    nome: EDITORIA_NAMES.cinema,
    href: '/cinema',
    cor: v('ed-cinema'),
    corTexto: v('ed-cinema-text'),
    textoSobreCor: 'light',
    corFundoTexto: v('ed-cinema-text'),
    assuntos: ['Todos', 'Marvel', 'DC', 'Star Wars', 'Terror', 'Trailers'],
  },
  'series-e-tv': {
    slug: 'series-e-tv',
    nome: EDITORIA_NAMES['series-e-tv'],
    href: '/series-e-tv',
    cor: v('ed-series'),
    corTexto: v('ed-series-text'),
    textoSobreCor: 'dark',
    corFundoTexto: v('ed-series'),
    assuntos: ['Todos', 'Streaming', 'HBO', 'Netflix', 'Cult', 'Trailers'],
  },
  games: {
    slug: 'games',
    nome: EDITORIA_NAMES.games,
    href: '/games',
    cor: v('ed-games'),
    corTexto: v('ed-games-text'),
    textoSobreCor: 'dark',
    corFundoTexto: v('ed-games'),
    assuntos: ['Todos', 'PS5', 'Xbox', 'Nintendo', 'PC', 'Mobile'],
  },
  quadrinhos: {
    slug: 'quadrinhos',
    nome: EDITORIA_NAMES.quadrinhos,
    href: '/quadrinhos',
    cor: v('ed-quadrinhos'),
    corTexto: v('ed-quadrinhos-text'),
    textoSobreCor: 'dark',
    corFundoTexto: v('ed-quadrinhos'),
    assuntos: ['Todos', 'DC Comics', 'Marvel Comics', 'Mangá', 'Independentes'],
  },
  animes: {
    slug: 'animes',
    nome: EDITORIA_NAMES.animes,
    href: '/animes',
    cor: v('ed-animes'),
    corTexto: v('ed-animes-text'),
    textoSobreCor: 'dark',
    corFundoTexto: v('ed-animes'),
    assuntos: ['Todos', 'Lançamentos', 'Shonen', 'Filmes', 'Animação'],
  },
  videos: {
    slug: 'videos',
    nome: EDITORIA_NAMES.videos,
    href: '/videos',
    cor: v('ed-videos'),
    corTexto: v('ed-videos-text'),
    textoSobreCor: 'dark',
    corFundoTexto: v('ed-videos'),
    assuntos: ['Todos', 'Trailers', 'Entrevistas', 'Clipes'],
  },
  especiais: {
    slug: 'especiais',
    nome: EDITORIA_NAMES.especiais,
    href: '/especiais',
    cor: v('ed-especiais'),
    corTexto: v('ed-especiais-text'),
    textoSobreCor: 'light',
    corFundoTexto: v('ed-especiais'),
    assuntos: ['Todos', 'Reportagem', 'Crítica', 'Lista'],
  },
};

/**
 * What each editoria covers, for the results page: used while the CMS has no description of its
 * own for the category. "Tudo sobre Cinema no Máquina Nerd." said nothing a title did not.
 */
export const EDITORIA_DESCRICOES: Record<EditoriaSlug, string> = {
  cinema:
    'Notícias de cinema no Máquina Nerd: estreias, trailers, elencos, bilheteria e bastidores dos filmes da Marvel, da DC, de Star Wars e de todos os gêneros.',
  'series-e-tv':
    'Notícias de séries e TV no Máquina Nerd: estreias, novas temporadas, renovações, cancelamentos e o que chega à Netflix, à HBO, ao Prime Video e ao Disney+.',
  games:
    'Notícias de games no Máquina Nerd: lançamentos, trailers, atualizações e novidades de PlayStation, Xbox, Nintendo e PC.',
  quadrinhos:
    'Notícias de quadrinhos no Máquina Nerd: DC Comics, Marvel Comics, mangás e editoras independentes, dos lançamentos às grandes sagas.',
  animes: 'Notícias de animes no Máquina Nerd: lançamentos, novas temporadas, filmes, shonen e adaptações de mangás.',
  videos: 'Vídeos de cultura pop no Máquina Nerd: trailers, entrevistas e clipes de cinema, séries, games e animes.',
  especiais:
    'Especiais do Máquina Nerd: reportagens, críticas e listas sobre cinema, séries, games, quadrinhos e animes.',
};

/**
 * The tags that are topic hubs: every editoria's subjects, the filters under its title.
 *
 * Only these go in the tag sitemap, and only those indexable (lib/content/tags.ts). The
 * other 37 thousand tags stay reachable by link and indexable from five articles up; a
 * sitemap listing each of them presented one-story pages as destinations.
 */
export function hubTagSlugs(): Set<string> {
  return new Set(Object.values(EDITORIAS).flatMap((e) => e.assuntos.slice(1).map((label) => slugify(label))));
}

/** Notícias is the home, in brand red. Also the fallback for a category outside the seven. */
export const NOTICIAS: EditoriaRef = {
  slug: 'noticias',
  nome: 'Notícias',
  cor: v('ed-noticias'),
  corTexto: v('ed-noticias-text'),
  textoSobreCor: 'light',
  corFundoTexto: v('ed-noticias'),
};

export function refOf(editoria: Editoria): EditoriaRef {
  return {
    slug: editoria.slug,
    nome: editoria.nome,
    cor: editoria.cor,
    corTexto: editoria.corTexto,
    textoSobreCor: editoria.textoSobreCor,
    corFundoTexto: editoria.corFundoTexto,
  };
}

const ORDER: EditoriaSlug[] = ['cinema', 'series-e-tv', 'games', 'quadrinhos', 'animes', 'videos', 'especiais'];

/**
 * The nine nav items (kit docs/02): Notícias, the seven editorias, and "Mais", which
 * leads to the footer's "Explore o Máquina Nerd" — the prototype points it at a design
 * index that does not exist on the site. It is neutral: its hover fill is grey and its
 * label stays ink (white on `#B8B8B8` would be 1.98:1).
 */
export const NAV: NavItem[] = [
  {
    rotulo: NOTICIAS.nome,
    href: '/',
    cor: NOTICIAS.cor,
    corFundoTexto: NOTICIAS.corFundoTexto,
    textoSobreCor: 'light',
  },
  ...ORDER.map((slug) => {
    const e = EDITORIAS[slug];
    return { rotulo: e.nome, href: e.href, cor: e.cor, corFundoTexto: e.corFundoTexto, textoSobreCor: e.textoSobreCor };
  }),
  {
    rotulo: 'Mais',
    href: '#explore',
    cor: v('ed-mais'),
    corFundoTexto: v('ed-mais'),
    textoSobreCor: 'dark',
    neutro: true,
  },
];

export const CINERIE_URL = 'https://cinerie.com/';

/**
 * Footer links, in the prototype's order. Podcast is left out: there is no podcast page.
 * Each editoria carries its text colour, which the footer uses for the reader's section.
 */
export function footerProps(): SiteFooterProps {
  const ed = (slug: EditoriaSlug): FooterLink => ({
    rotulo: EDITORIAS[slug].nome,
    href: EDITORIAS[slug].href,
    cor: EDITORIAS[slug].corTexto,
  });
  const explorar: FooterLink[] = [
    ed('games'),
    ed('animes'),
    ed('especiais'),
    ed('videos'),
    { rotulo: 'Cinerie', href: CINERIE_URL, externo: true },
    { rotulo: NOTICIAS.nome, href: '/', cor: NOTICIAS.corTexto },
    ed('cinema'),
    ed('series-e-tv'),
    ed('quadrinhos'),
    { rotulo: 'Reviews', href: '/tag/reviews' },
    { rotulo: 'Newsletter', href: '/newsletter' },
  ];

  const social = (network: 'x' | 'instagram') => {
    const link = SOCIAL_LINKS.find((s) => s.network === network);
    return link ? [{ tipo: network, href: link.href, rotulo: link.label }] : [];
  };

  return {
    explorar,
    colunas: [
      [
        { rotulo: 'Termos de uso', href: '/termos-de-uso' },
        { rotulo: 'Sobre o Máquina Nerd', href: '/sobre' },
        { rotulo: 'Política de privacidade', href: '/politica-de-privacidade' },
      ],
      [
        { rotulo: 'Cookies', href: '/cookies' },
        { rotulo: 'Acessibilidade', href: '/acessibilidade' },
        { rotulo: 'Política de afiliados', href: '/politica-de-afiliados' },
      ],
      [
        { rotulo: 'Fale com a redação', href: `mailto:${SITE.contactEmail}` },
        { rotulo: 'Newsletter', href: '/newsletter' },
        { rotulo: 'Anuncie', href: '/anuncie' },
      ],
    ],
    redes: [...social('x'), ...social('instagram')],
    aviso: `© ${new Date().getFullYear()} Máquina Nerd. O Máquina Nerd não se responsabiliza pelo conteúdo de sites externos. Parte da mesma rede do Cinerie.`,
  };
}

export const LOGO = {
  light: '/brand/mn-logo-on-light.png',
  dark: '/brand/mn-logo-on-dark.png',
  width: 267,
  height: 65,
} as const;
