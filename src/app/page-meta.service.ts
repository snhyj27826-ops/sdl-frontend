import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';

/** The site's one public address. www.sdl.org.mk and the IP serve the same pages. */
export const SITE_URL = 'https://sdl.org.mk';

/** Search engines show about this many characters of a description. */
const DESCRIPTION_LENGTH = 160;

// The page's search-engine tags: description, canonical address and whether
// it may be indexed. Page titles are set by LocalizedTitleStrategy.
@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  setDescription(text: string): void {
    const description = summarize(text);
    if (description) {
      this.meta.updateTag({ name: 'description', content: description });
    }
  }

  /** Points search engines at https://sdl.org.mk/<path>, without query or fragment. */
  setCanonical(url: string): void {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
    this.canonicalLink().setAttribute('href', `${SITE_URL}${path || '/'}`);
  }

  /** Keeps a page out of search results (sign-in pages, "not found", placeholders). */
  setIndexable(indexable: boolean): void {
    if (indexable) {
      this.meta.removeTag("name='robots'");
    } else {
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
      this.document.head.querySelector('link[rel="canonical"]')?.remove();
    }
  }

  private canonicalLink(): HTMLLinkElement {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    return link;
  }
}

/** Plain one-line text, cut at a word boundary to fit search results. */
export function summarize(text: string | null | undefined, max = DESCRIPTION_LENGTH): string {
  const plain = (text ?? '')
    .replace(/[#*_`>[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= max) {
    return plain;
  }
  const cut = plain.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}
