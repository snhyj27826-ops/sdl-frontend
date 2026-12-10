import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';

import { CURRENT_LANGUAGE } from './language';
import { PageMetaService, SITE_URL, summarize } from './page-meta.service';

describe('PageMetaService', () => {
  let service: PageMetaService;
  let meta: Meta;
  const canonical = () =>
    document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null;

  beforeEach(() => {
    service = TestBed.inject(PageMetaService);
    meta = TestBed.inject(Meta);
  });

  afterEach(() => {
    document.head
      .querySelectorAll('link[rel="canonical"], link[hreflang]')
      .forEach((link) => link.remove());
    meta.removeTag("name='robots'");
  });

  it('sets the description, and ignores empty text', () => {
    service.setDescription('  Вести   од\nСДЛ ');
    expect(meta.getTag("name='description'")?.content).toBe('Вести од СДЛ');
    service.setDescription('');
    expect(meta.getTag("name='description'")?.content).toBe('Вести од СДЛ');
  });

  it('points the canonical link at sdl.org.mk without query, fragment or trailing slash', () => {
    service.setCanonical('/news/prv-kongres/?utm_source=fb#top');
    expect(canonical()).toBe(`${SITE_URL}/news/prv-kongres`);
    service.setCanonical('/');
    expect(canonical()).toBe(`${SITE_URL}/`);
    expect(document.head.querySelectorAll('link[rel="canonical"]').length).toBe(1);
  });

  it('lists the page in every language, from the page language', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: CURRENT_LANGUAGE, useValue: 'sr' }] });
    TestBed.inject(PageMetaService).setCanonical('/news/prv-kongres');
    const href = (selector: string) => document.head.querySelector(selector)?.getAttribute('href');
    expect(href('link[rel="canonical"]')).toBe(`${SITE_URL}/sr/news/prv-kongres`);
    expect(href('link[hreflang="mk"]')).toBe(`${SITE_URL}/news/prv-kongres`);
    expect(href('link[hreflang="sr"]')).toBe(`${SITE_URL}/sr/news/prv-kongres`);
    expect(href('link[hreflang="en"]')).toBe(`${SITE_URL}/en/news/prv-kongres`);
    expect(href('link[hreflang="x-default"]')).toBe(`${SITE_URL}/news/prv-kongres`);

    TestBed.inject(PageMetaService).setIndexable(false);
    expect(document.head.querySelectorAll('link[hreflang]').length).toBe(0);
  });

  it('marks pages noindex and drops their canonical link', () => {
    service.setCanonical('/agenda');
    service.setIndexable(false);
    expect(meta.getTag("name='robots'")?.content).toBe('noindex');
    expect(canonical()).toBeNull();

    service.setIndexable(true);
    expect(meta.getTag("name='robots'")).toBeNull();
  });

  it('summarizes long or Markdown text at a word boundary', () => {
    expect(summarize('**Прв** конгрес')).toBe('Прв конгрес');
    expect(summarize(null)).toBe('');
    const long = summarize('збор '.repeat(60));
    expect(long.length).toBeLessThanOrEqual(160);
    expect(long.endsWith('збор…')).toBeTrue();
    expect(summarize('a'.repeat(200), 20)).toBe(`${'a'.repeat(19)}…`);
  });
});
