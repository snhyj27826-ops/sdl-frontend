import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { Subject, of, throwError } from 'rxjs';

import { DocumentsComponent } from './documents.component';
import { ProgramsComponent } from '../programs/programs.component';
import { PublicDocument } from './documents.models';
import { HttpService } from '@src/app/services/http.service';
import { env } from '@src/environment';

const doc = (id: string, overrides: Partial<PublicDocument> = {}): PublicDocument => ({
  _id: id,
  path: `/uploads/${id}.pdf`,
  title: `Doc ${id}`,
  lastUpdated: '2025-06-01',
  format: 'pdf',
  category: 'laws',
  ...overrides,
});

const documents = [
  doc('a', { title: 'Zakon', lastUpdated: '2024-03-01', category: 'laws' }),
  doc('b', { title: 'Alpha form', lastUpdated: '2025-01-01', category: 'forms' }),
  doc('c', { title: 'Statut', lastUpdated: '2023-01-01', category: 'statute' }),
];

describe('DocumentsComponent', () => {
  let fixture: ComponentFixture<DocumentsComponent>;
  let component: DocumentsComponent;
  let http: jasmine.SpyObj<HttpService>;

  const setup = (response = of(documents)) => {
    http = jasmine.createSpyObj('HttpService', ['getDocuments']);
    http.getDocuments.and.returnValue(response);
    TestBed.configureTestingModule({
      imports: [DocumentsComponent],
      providers: [
        provideTranslateService(),
        provideNoopAnimations(),
        { provide: HttpService, useValue: http },
      ],
    });
    fixture = TestBed.createComponent(DocumentsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  const ids = () => component.items().map((d) => d._id);

  it('loads documents, sorted newest first, with tab counts and years', () => {
    setup();
    expect(http.getDocuments).toHaveBeenCalledWith('en');
    expect(component.loading()).toBeFalse();
    expect(ids()).toEqual(['b', 'a', 'c']);
    expect(component.total()).toBe(3);
    expect(component.tabs()[0]).toEqual({ key: 'all', label: 'DOCS_ALL', count: 3 });
    expect(component.categories().find((c) => c.key === 'forms')?.count).toBe(1);
    expect(component.years()).toEqual([2025, 2024, 2023]);
    expect(fixture.nativeElement.querySelectorAll('article.doc').length).toBe(3);
  });

  it('filters by category, year and search query', () => {
    setup();
    component.category.set('laws');
    expect(ids()).toEqual(['a']);

    component.category.set('all');
    component.year.set('2023');
    expect(ids()).toEqual(['c']);

    component.year.set('all');
    component.query.set('  ALPHA ');
    expect(ids()).toEqual(['b']);
  });

  it('sorts oldest first and by name', () => {
    setup();
    component.sort.set('oldest');
    expect(ids()).toEqual(['c', 'a', 'b']);
    component.sort.set('name');
    expect(ids()).toEqual(['b', 'c', 'a']);
  });

  it('switches categories from the tabs', () => {
    setup();
    const buttons = fixture.nativeElement.querySelectorAll('app-tabs button');
    (buttons[1] as HTMLButtonElement).click(); // tabs: all, laws, statute, ...
    expect(component.category()).toBe('laws');
  });

  it('shows the empty state and flags errors', () => {
    setup(throwError(() => new Error('down')));
    fixture.detectChanges();
    expect(component.error()).toBeTrue();
    expect(component.items()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.empty')).not.toBeNull();
  });

  it('reloads when the language changes', () => {
    setup();
    TestBed.inject(TranslateService).use('mk');
    expect(http.getDocuments).toHaveBeenCalledWith('mk');
  });

  it('keeps showing the loader while a request is pending', () => {
    const pending = new Subject<PublicDocument[]>();
    setup(pending);
    expect(component.loading()).toBeTrue();
    expect(fixture.nativeElement.querySelector('.empty')).toBeNull();
  });

  it('builds file URLs', () => {
    setup();
    expect(component.fileUrl('https://x.com/a.pdf')).toBe('https://x.com/a.pdf');
    expect(component.fileUrl('//uploads/a.pdf')).toBe(`${env.backendUrl}/uploads/a.pdf`);
    expect(component.titleOf(documents[0])).toEqual({ text: 'Zakon' });
  });

  describe('download', () => {
    let anchor: HTMLAnchorElement;

    beforeEach(() => {
      setup();
      anchor = document.createElement('a');
      spyOn(anchor, 'click');
      const create = document.createElement.bind(document);
      spyOn(document, 'createElement').and.callFake((tag: string) =>
        tag === 'a' ? anchor : create(tag),
      );
      spyOn(URL, 'createObjectURL').and.returnValue('blob:1');
      spyOn(URL, 'revokeObjectURL');
      spyOn(window, 'open');
    });

    it('downloads the blob with an extension added to the title', async () => {
      spyOn(window, 'fetch').and.resolveTo(new Response(new Blob(['x'])));
      await component.download({ path: 'a.pdf', title: 'Report', format: 'PDF' });

      expect(anchor.download).toBe('Report.pdf');
      expect(anchor.click).toHaveBeenCalled();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    });

    it('keeps an existing extension and handles a missing format', async () => {
      spyOn(window, 'fetch').and.callFake(async () => new Response(new Blob(['x'])));
      await component.download({ path: 'a.pdf', title: 'report.docx', format: 'pdf' });
      expect(anchor.download).toBe('report.docx');

      await component.download({ path: 'a', title: 'plain', format: '' });
      expect(anchor.download).toBe('plain');
    });

    it('falls back to opening the file when fetching fails', async () => {
      spyOn(window, 'fetch').and.resolveTo(new Response(null, { status: 404 }));
      await component.download({ path: 'a.pdf', title: 'x', format: 'pdf' });
      expect(window.open).toHaveBeenCalledWith(`${env.backendUrl}/a.pdf`, '_blank', 'noopener');
      expect(anchor.click).not.toHaveBeenCalled();
    });
  });
});

describe('ProgramsComponent', () => {
  let component: ProgramsComponent;
  let fixture: ComponentFixture<ProgramsComponent>;

  beforeEach(() => {
    const http = jasmine.createSpyObj('HttpService', ['getDocuments']);
    http.getDocuments.and.returnValue(
      of([
        doc('p24', {
          path: '/uploads/programa-sdl-2024.pdf',
          category: 'program',
          lastUpdated: '2026-01-01',
        }),
        doc('p26', {
          path: '/uploads/programa-sdl-2026.pdf?v=2',
          category: 'program',
          lastUpdated: '2025-01-01',
        }),
        doc('other', {
          path: '/uploads/other.pdf',
          category: 'program',
          lastUpdated: '2022-05-01',
          title: 'Other',
        }),
        doc('law', { category: 'laws' }),
      ]),
    );
    TestBed.configureTestingModule({
      imports: [ProgramsComponent],
      providers: [
        provideTranslateService(),
        provideNoopAnimations(),
        { provide: HttpService, useValue: http },
      ],
    });
    fixture = TestBed.createComponent(ProgramsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows only programs, ordered by the year in the file name', () => {
    expect(component.simple).toBeTrue();
    expect(component.items().map((d) => d._id)).toEqual(['p26', 'p24', 'other']);
    // Note: years() is built from every document, not just programs, so the 2025 law
    // shows up in the programs year filter even though it matches no program.
    expect(component.years()).toEqual([2026, 2025, 2024, 2022]);
    expect(fixture.nativeElement.querySelector('app-tabs')).toBeNull();
  });

  it('titles programs by year and leaves other files alone', () => {
    const [p26, , other] = component.items();
    expect(component.titleOf(p26)).toEqual({
      text: p26.title,
      key: 'PROGRAMS_ITEM_TITLE',
      params: { year: 2026 },
    });
    expect(component.titleOf(other)).toEqual({ text: 'Other' });
  });

  it('filters by the program year', () => {
    component.year.set('2024');
    expect(component.items().map((d) => d._id)).toEqual(['p24']);
  });
});
