import 'server-only';
import { cache } from 'react';

import { repo } from './content';

/**
 * The archive behind `/tag/{slug}` and `/autor/{slug}`, one page of it.
 *
 * One read per render, shared by the metadata and the body (`cache()`), so both ask for the
 * same page: they cannot disagree about whether the archive exists.
 *
 * `null` is the CMS saying there is no such tag or author. A failure to answer is thrown, and
 * a page must let it through, metadata included: answered as "não encontrada", an outage of a
 * moment is a `noindex` for the crawler that came by (docs/migration/DECISIONS.md §7.38).
 */
export const readTag = cache((slug: string, page: number) => repo().getTag(slug, page));
export const readAuthor = cache((slug: string, page: number) => repo().getAuthor(slug, page));
