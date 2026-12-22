import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { listingMetadata } from '@mn/seo';

import { Header } from '../../../components/Chrome';
import { FeedSection } from '../../../components/Feed';
import { agora, latestView, parsePage } from '../../../lib/content';
import { seoContext } from '../../../lib/seo-context';

/**
 * `/page/{n}`: "Mais do Máquina Nerd", continued past the home. Self-canonical, like every
 * paginated archive; page 1 is the home itself.
 *
 * `noindex, follow`: crawled for the links, never a result. In the 90 days to 2026-12-13 the
 * numbered listings (these and the editorias' together) had 748 impressions and no click, and
 * Google News carried "página 5148" as if it were a story: a page whose headlines shift with
 * every story published answers no search. The editorias' numbered pages follow the same rule
 * (`../../[categoria]/view.tsx`); the stories stay reachable from both and from the sitemaps.
 */
export const revalidate = 120;

type Params = { n: string };

/**
 * None at build time, every page on its first request — and then cached like the home.
 * Without this function a dynamic segment is rendered on every request whatever
 * `revalidate` says: until 2026-11-27 every `/page/{n}` answered `private, no-store`, so
 * each crawl of the archive's 5 000 pages was a full render and a round of CMS reads.
 */
export function generateStaticParams(): Params[] {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const page = parsePage((await params).n);
  return listingMetadata(seoContext(), {
    title: 'Mais do Máquina Nerd',
    description: 'Todas as notícias do Máquina Nerd, da mais recente para a mais antiga.',
    path: '',
    page,
    noindex: true,
  });
}

export default async function LatestPage({ params }: { params: Promise<Params> }) {
  const page = parsePage((await params).n);
  // Page 1 is `/`, and `middleware.ts` sends it there: redirected from this cached page,
  // the answer would come back from the cache with no `Location`.
  if (page === 1) notFound();
  const view = await latestView(page);
  if (view.feed.length === 0) notFound();
  const now = agora();

  return (
    <>
      <Header ativo="Notícias" />
      <main id="conteudo" className="wrap pt-20 tab:pt-32">
        <FeedSection
          as="h1"
          titulo={{ forte: 'Mais', fraco: `do Máquina Nerd — página ${page}` }}
          itens={view.feed}
          paginacao={view.paginacao}
          hrefPara={(n) => (n === 1 ? '/' : `/page/${n}`)}
          now={now}
        />
      </main>
    </>
  );
}
