import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { StatuteService } from './statute.service';
import { HttpService } from './http.service';
import { PublicDocument } from '@src/app/website/documents/documents.models';
import { env } from '@src/environment';

describe('StatuteService', () => {
  let service: StatuteService;
  let http: jasmine.SpyObj<HttpService>;
  let currentLang: string | null;
  let fallbackLang: string | null;
  let tab: { opener: unknown; location: { href: string }; close: jasmine.Spy };

  const doc = (overrides: Partial<PublicDocument>): PublicDocument => ({
    _id: 'x',
    path: 'uploads/doc.pdf',
    title: 'Doc',
    lastUpdated: '2025-01-01',
    format: 'PDF',
    category: 'statute',
    ...overrides,
  });

  beforeEach(() => {
    http = jasmine.createSpyObj('HttpService', ['getDocuments']);
    currentLang = 'mk';
    fallbackLang = null;
    const translate = {
      getCurrentLang: () => currentLang,
      getFallbackLang: () => fallbackLang,
    };
    tab = { opener: {}, location: { href: '' }, close: jasmine.createSpy('close') };
    spyOn(window, 'open').and.returnValue(tab as unknown as Window);

    TestBed.configureTestingModule({
      providers: [
        { provide: HttpService, useValue: http },
        { provide: TranslateService, useValue: translate },
      ],
    });
    service = TestBed.inject(StatuteService);
  });

  it('opens the newest statute file in the pre-opened tab', async () => {
    http.getDocuments.and.returnValue(
      of([
        doc({ path: '/uploads/statut-sdl-old.pdf', lastUpdated: '2020-01-01' }),
        doc({ path: '/uploads/statut-sdl.pdf', lastUpdated: '2025-01-01' }),
        doc({ path: '/uploads/rules.pdf', lastUpdated: '2026-01-01' }),
        doc({ path: '/uploads/law.pdf', category: 'laws' }),
      ]),
    );

    await service.openInNewTab();

    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(tab.opener).toBeNull();
    expect(http.getDocuments).toHaveBeenCalledWith('mk');
    expect(tab.location.href).toBe(`${env.backendUrl}/uploads/statut-sdl.pdf`);
  });

  it('falls back to the newest statute-category document and keeps absolute URLs', async () => {
    currentLang = null;
    fallbackLang = 'sr';
    http.getDocuments.and.returnValue(of([doc({ path: 'https://cdn.example.com/rules.pdf' })]));

    await service.openInNewTab();

    expect(http.getDocuments).toHaveBeenCalledWith('sr');
    expect(tab.location.href).toBe('https://cdn.example.com/rules.pdf');
  });

  it('defaults to English and opens directly when the popup was blocked', async () => {
    currentLang = null;
    (window.open as jasmine.Spy).and.returnValue(null);
    http.getDocuments.and.returnValue(of([doc({ path: 'statut.pdf' })]));

    await service.openInNewTab();

    expect(http.getDocuments).toHaveBeenCalledWith('en');
    expect(window.open).toHaveBeenCalledWith(`${env.backendUrl}/statut.pdf`, '_blank', 'noopener');
  });

  it('closes the tab when no statute exists', async () => {
    http.getDocuments.and.returnValue(of([doc({ category: 'laws' })]));
    await service.openInNewTab();
    expect(tab.close).toHaveBeenCalled();
  });

  it('closes the tab when the request fails', async () => {
    http.getDocuments.and.returnValue(throwError(() => new Error('down')));
    await service.openInNewTab();
    expect(tab.close).toHaveBeenCalled();
  });
});
