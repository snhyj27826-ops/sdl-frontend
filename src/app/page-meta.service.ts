import { DOCUMENT } from '@angular/common';
import { Injectable, RESPONSE_INIT, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';

import { CURRENT_LANGUAGE, DEFAULT_LANGUAGE, LANGUAGES, localizePath } from './language';

/** The site's one public address. www.sdl.org.mk and the IP serve the same pages. */
export const SITE_URL = 'https://sdl.org.mk';

/** Search engines show about this many characters of a description. */
const DESCRIPTION_LENGTH = 160;

const OG_LOCALES = { mk: 'mk_MK', sr: 'sr_RS', en: 'en_US' } as const;

/** A picture for link previews (WhatsApp, Facebook…). */
export interface ShareImage {
  url: string;
  width: number;
  height: number;
  alt: string;
}

/** The logo card, as in index.html. */
export const DEFAULT_SHARE_IMAGE: ShareImage = {
  url: `${SITE_URL}/assets/share/sdl-share.jpg`,
  width: 1200,
  height: 630,
  alt: 'Лого на Српската демократска лига',
};

// The page's tags for search engines and link previews: description,
// canonical address, its other language versions, whether it may be indexed,
// and the Open Graph tags (og:*) that WhatsApp, Facebook and others read.
// Page titles are set by LocalizedTitleStrategy.
@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  /** The HTTP response being rendered on the server; null in the browser. */
  private readonly response = inject(RESPONSE_INIT, { optional: true });
  private readonly language = inject(CURRENT_LANGUAGE);

  setDescription(text: string): void {
    const description = summarize(text);
    if (description) {
      this.meta.updateTag({ name: 'description', content: description });
      this.meta.updateTag({ property: 'og:description', content: description });
    }
  }

  /** The title link previews show (the page's <title> is set separately). */
  setShareTitle(title: string): void {
    this.meta.updateTag({ property: 'og:title', content: title });
  }

  /** The preview picture and page type: an article's cover, or the logo card. */
  setShareImage(
    image: ShareImage = DEFAULT_SHARE_IMAGE,
    type: 'website' | 'article' = 'website',
  ): void {
    const url = image.url.startsWith('/') ? `${SITE_URL}${image.url}` : image.url;
    this.meta.updateTag({ property: 'og:type', content: type });
    this.meta.updateTag({ property: 'og:image', content: url });
    this.meta.updateTag({ property: 'og:image:width', content: String(image.width) });
    this.meta.updateTag({ property: 'og:image:height', content: String(image.height) });
    this.meta.updateTag({ property: 'og:image:alt', content: image.alt });
  }

  /**
   * Points search engines at this page's address in the current language
   * (https://sdl.org.mk/sr/news), without query or fragment, and lists the
   * same page in the other languages. `url` is the router's URL: /news.
   */
  setCanonical(url: string): void {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    const address = (lang: (typeof LANGUAGES)[number]) => `${SITE_URL}${localizePath(path, lang)}`;
    this.link('canonical').setAttribute('href', address(this.language));
    this.meta.updateTag({ property: 'og:url', content: address(this.language) });
    this.meta.updateTag({ property: 'og:locale', content: OG_LOCALES[this.language] });
    for (const lang of LANGUAGES) {
      this.link('alternate', lang).setAttribute('href', address(lang));
    }
    this.link('alternate', 'x-default').setAttribute('href', address(DEFAULT_LANGUAGE));
  }

  /** Keeps a page out of search results (sign-in pages, "not found", placeholders). */
  setIndexable(indexable: boolean): void {
    if (indexable) {
      this.meta.removeTag("name='robots'");
    } else {
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
      this.document.head
        .querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]')
        .forEach((link) => link.remove());
    }
  }

  /** A page that doesn't exist: 404 for search engines, and out of the index. */
  markNotFound(): void {
    this.setIndexable(false);
    if (this.response) {
      this.response.status = 404;
    }
  }

  private link(rel: string, hreflang?: string): HTMLLinkElement {
    const selector = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]`;
    let link = this.document.head.querySelector<HTMLLinkElement>(selector);
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', rel);
      if (hreflang) {
        link.setAttribute('hreflang', hreflang);
      }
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
