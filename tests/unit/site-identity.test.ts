import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SOCIAL_LINKS } from '@mn/content';
import { baseMetadata } from '@mn/seo';

import { EndNotes } from '../../packages/ui/src/article/Extras';
import { seoContext } from '../../lib/seo-context';

/**
 * How the publication identifies itself to search engines: the icon next to every result
 * (and Google News' logo for the publication), and the profiles in the organization's
 * `sameAs`. Until 2026-12 both icons were declared and missing (404), the Instagram profile
 * did not exist and the Facebook page was unavailable (docs/migration/SEO-AVALIACAO-2026-12-14.md).
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const publicFile = (url: string) => path.join(root, 'public', url.replace(/^\//, ''));

type IconDescriptor = { url: string | URL; sizes?: string };

function declaredIcons(): IconDescriptor[] {
  const icons = baseMetadata(seoContext()).icons;
  if (!icons || typeof icons !== 'object' || Array.isArray(icons) || icons instanceof URL) {
    throw new Error('icons are declared as an object of icon and apple');
  }
  const list = (v: unknown): IconDescriptor[] => (Array.isArray(v) ? v : v ? [v] : []) as IconDescriptor[];
  return [...list(icons.icon), ...list(icons.apple)];
}

/** Width and height of a PNG, from its IHDR chunk. */
function pngSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('the site icon', () => {
  it('is a file in public/ for every icon the pages declare', () => {
    const icons = declaredIcons();
    expect(icons.length).toBeGreaterThanOrEqual(3);
    for (const icon of icons) expect(existsSync(publicFile(String(icon.url))), String(icon.url)).toBe(true);
  });

  it('is square, and the PNGs are the size they declare', () => {
    for (const icon of declaredIcons()) {
      const url = String(icon.url);
      if (!url.endsWith('.png')) continue;
      const { width, height } = pngSize(publicFile(url));
      expect(width).toBe(height);
      expect(icon.sizes).toBe(`${width}x${height}`);
    }
  });

  it('has a .ico with a 48 px image, the smallest size Google recommends', () => {
    const bytes = readFileSync(publicFile('/favicon.ico'));
    const count = bytes.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, i) => bytes[6 + i * 16] || 256);
    expect(sizes).toContain(48);
  });
});

describe('the organization profiles', () => {
  it('are only the publication’s own profiles', () => {
    const sameAs = seoContext().sameAs;
    expect(sameAs).toEqual(SOCIAL_LINKS.map((s) => s.href));
    expect(sameAs.some((url) => url.includes('cinerie.com'))).toBe(false);
  });

  it('point at the profiles checked on 2026-12-17, not the dead ones they replaced', () => {
    const hrefs = SOCIAL_LINKS.map((s) => s.href);
    expect(hrefs).toContain('https://www.instagram.com/maquina.nerd');
    expect(hrefs).not.toContain('https://www.instagram.com/maquinanerd');
    expect(hrefs.some((h) => h.includes('facebook.com/maquinanerd'))).toBe(false);
  });

  it("are where the story's closing note sends readers to comment", () => {
    const html = renderToStaticMarkup(
      createElement(EndNotes, {
        instagram: 'https://www.instagram.com/maquina.nerd',
        x: 'https://x.com/maquinanerd',
        newsletter: '/newsletter',
      }),
    );
    expect(html).toContain('href="https://www.instagram.com/maquina.nerd"');
    expect(html).toContain('>Instagram</a>');
    expect(html).not.toContain('Facebook');
  });
});
