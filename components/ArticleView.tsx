import {
  AffiliateNotice,
  ArticleBody,
  ArticleLabel,
  ArticleTitleRow,
  AuthorRail,
  AuthorRow,
  Disclosure,
  EditoriaBand,
  EndNotes,
  FichaCinerie,
  FloatRelated,
  FullBleedCover,
  Lead,
  LeiaTambem,
  NextStory,
  OpaPrecoAd,
  RelatedGrid,
  ShareRow,
  SponsoredGrid,
  WideFigure,
} from '@mn/ui';
import { SOCIAL_LINKS } from '@mn/content';

import type { MateriaView } from '../lib/content';
import { Header } from './Chrome';

const instagram = SOCIAL_LINKS.find((s) => s.network === 'instagram')?.href ?? '/';
const x = SOCIAL_LINKS.find((s) => s.network === 'x')?.href ?? '/';

function PreviewNotice() {
  return (
    <div role="note" className="bg-mn-red-text text-white">
      <div className="wrap flex min-h-36 flex-wrap items-center gap-x-12 py-8 text-12">
        <strong className="font-bold">Pré-visualização.</strong>
        <span>Versão não publicada. Esta página não é indexada.</span>
        {/* A POST, not a link: a prefetched link to this route would end the session. */}
        <form method="post" action="/api/preview/disable">
          <button
            type="submit"
            className="cursor-pointer border-0 bg-transparent p-0 text-12 text-white underline underline-offset-3"
          >
            Sair da pré-visualização
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * The three article compositions (kit docs/03), one per `layout`:
 *
 *  - `padrao` (Máquina Nerd Notícias.dc.html): author rail · text · nothing at the right;
 *    the text column aligned to the header menu.
 *  - `overlay` (… Notícias Overlay.dc.html): the cover first, full width, with the header
 *    on it; a 760px column below with the byline row.
 *  - `oferta` (… Notícias Publi.dc.html): no rail; "Leia também" at the top, the product
 *    box, the floating related box, red section headings, the affiliate notice and the
 *    sponsored grid.
 *
 * Links in the text hover in the editoria's text colour, as the prototypes do.
 *
 * Every composition carries the same four OpaPreço slots, the most an article may have:
 * `article-top` under the lead (never above the title), the two inline slots the adapter
 * placed in the text, and `article-bottom` after the text, before the next story and the
 * related grid. A preview asks for none: an unpublished page is not an ad context.
 */
export function ArticleView({ view, preview = false }: { view: MateriaView; preview?: boolean }) {
  const { materia, nav } = view;
  const ativo = view.editoria?.nome;
  const hover = { '--mn-hover': materia.editoria.corTexto } as React.CSSProperties;
  const anuncio = preview ? null : view.anuncios;
  const top = anuncio ? <OpaPrecoAd slot="article-top" contexto={anuncio} className="mt-32" /> : null;
  const bottom = anuncio ? <OpaPrecoAd slot="article-bottom" contexto={anuncio} className="my-48" /> : null;
  // After the text, before the closing notes: the film or series the story is about.
  const fichas = view.fichas.map((ficha, i) => (
    <FichaCinerie key={`${i}-${ficha.url}`} ficha={ficha} id={`ficha-${i}`} />
  ));

  if (materia.layout === 'overlay') {
    return (
      <>
        {preview ? <PreviewNotice /> : null}
        <FullBleedCover materia={materia} header={<Header ativo={ativo} tema="over-image" />} />
        <main style={hover}>
          <div className="wrap pt-20 tab:pt-40">
            <div className="mx-auto max-w-760">
              <article>
                <AuthorRow materia={materia} share className="pb-24" />
                {materia.divulgacao ? <Disclosure divulgacao={materia.divulgacao} className="mb-8" /> : null}
                <Lead>{materia.lead}</Lead>
                {top}
                <ArticleBody
                  blocos={materia.blocos}
                  cor={materia.editoria.cor}
                  comercial={materia.comercial}
                  anuncio={anuncio}
                />
                {fichas}
                <EndNotes instagram={instagram} x={x} newsletter="/newsletter">
                  <ShareRow titulo={materia.titulo} url={materia.url} />
                </EndNotes>
              </article>
              {bottom}
              {materia.proxima ? <NextStory chamada={materia.proxima} /> : null}
              <RelatedGrid itens={materia.relacionadas} />
            </div>
          </div>
        </main>
      </>
    );
  }

  if (materia.layout === 'oferta') {
    const [first, ...rest] = materia.blocos;
    const leia = materia.leiaTambem ?? [];
    return (
      <>
        {preview ? <PreviewNotice /> : null}
        <Header ativo={ativo} />
        <main id="conteudo" style={{ '--mn-hover': 'var(--color-mn-red-text)' } as React.CSSProperties}>
          <div className="wrap pt-20 tab:pt-40">
            <div className="mn-col-offer">
              <article>
                <ArticleLabel materia={materia} color="var(--color-mn-red-text)" />
                <ArticleTitleRow materia={materia} />
                <AuthorRow materia={materia} por size={40} className="mt-20 pb-20" />
                {materia.divulgacao ? <Disclosure divulgacao={materia.divulgacao} /> : null}
                {leia[0] ? <LeiaTambem chamada={leia[0]} className="mt-24" /> : null}
                <Lead>{materia.lead}</Lead>
                {top}
                <div className="mt-32 flow-root">
                  {view.flutuante ? <FloatRelated chamada={view.flutuante} /> : null}
                  {first ? (
                    <ArticleBody blocos={[first]} cor={materia.editoria.cor} comercial anuncio={anuncio} />
                  ) : null}
                </div>
                <ArticleBody blocos={rest} cor={materia.editoria.cor} comercial anuncio={anuncio} />
                <div className="mt-40 border-t border-line pt-32">
                  {materia.afiliados ? <AffiliateNotice /> : null}
                  {leia[1] ? <LeiaTambem chamada={leia[1]} className="mt-20" /> : null}
                  <ShareRow titulo={materia.titulo} url={materia.url} />
                </div>
              </article>
              {bottom}
              <SponsoredGrid itens={view.patrocinados} />
              <RelatedGrid itens={materia.relacionadas} />
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      {preview ? <PreviewNotice /> : null}
      <Header ativo={ativo} />
      <EditoriaBand materia={materia} nav={nav} />
      <main id="conteudo" style={hover}>
        <div className="wrap grid grid-cols-1 pt-20 tab:pt-32 desk:grid-cols-[200px_minmax(0,1fr)]">
          <AuthorRail materia={materia} nav={nav} />
          <div className="min-w-0 desk:border-l desk:border-line desk:pl-68">
            <div className="mn-col">
              <article>
                <ArticleLabel materia={materia} />
                <ArticleTitleRow materia={materia} />
                {/* The rail carries the byline from 901px up; below that it would vanish. */}
                <AuthorRow materia={materia} size={40} className="mt-20 pb-20 desk:hidden" />
                {materia.divulgacao ? <Disclosure divulgacao={materia.divulgacao} className="mt-16" /> : null}
                {materia.imagem ? <WideFigure imagem={materia.imagem} capa priority className="mt-24" /> : null}
                <Lead>{materia.lead}</Lead>
                {top}
                <ArticleBody
                  blocos={materia.blocos}
                  cor={materia.editoria.cor}
                  comercial={materia.comercial}
                  anuncio={anuncio}
                />
                {fichas}
                <EndNotes instagram={instagram} x={x} newsletter="/newsletter">
                  <ShareRow titulo={materia.titulo} url={materia.url} />
                </EndNotes>
              </article>
              {bottom}
              {materia.proxima ? <NextStory chamada={materia.proxima} /> : null}
              <RelatedGrid itens={materia.relacionadas} />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
