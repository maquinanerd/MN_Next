import 'server-only';
import { cache } from 'react';
import type { Article } from '@mn/content';

import { repo } from './content';
import { previewAllows } from './preview';

/**
 * The story behind `/{editoria}/{slug}` and `/ofertas/{slug}` — in preview only when the
 * signed grant names this exact slug. `draftMode()` alone is a global switch and would turn
 * one token into a key to every unpublished slug a visitor can guess.
 *
 * One read per render, shared by the metadata and the body (`cache()`, keyed by the slug).
 * Reading apart, they could disagree: the metadata's read failed, the body's got through, and
 * the story went out whole under the metadata of one that does not exist.
 *
 * `article: null` is the CMS saying there is no such story. A failure to answer is thrown,
 * and a page must let it through, metadata included. For a story, which is cached, Next then
 * keeps the copy it had, or — none yet, or purged by a publication — answers a 500 it does
 * not cache; a `noindex` returned in its place would be cached with the page. An offer is
 * rendered on every request, and its error lasts that one request.
 */
export const readStory = cache(async (slug: string): Promise<{ article: Article | null; preview: boolean }> => {
  const preview = await previewAllows(slug);
  const article = await repo().getArticleBySlug(slug, preview ? { preview: true } : undefined);
  return { article, preview };
});
