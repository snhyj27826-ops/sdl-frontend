import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { Subject, of, throwError } from 'rxjs';

import { HistoryComponent } from './history.component';
import { HistoryService, TimelineEntry, TimelineResponse } from './history.service';
import { HttpService } from '@src/app/services/http.service';
import { env } from '@src/environment';

/** Captures the IntersectionObserver callback so tests can simulate scrolling. */
class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  observed: Element[] = [];
  disconnected = false;
  constructor(public callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.instances.push(this);
  }
  observe(el: Element) {
    this.observed.push(el);
  }
  disconnect() {
    this.disconnected = true;
  }
  fire(isIntersecting = true) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

const entry = (year: number, image?: string): TimelineEntry => ({
  year,
  title: `Event ${year}`,
  description: 'Description',
  image,
});

describe('HistoryComponent loading', () => {
  let fixture: ComponentFixture<HistoryComponent>;
  let component: HistoryComponent;
  let history: jasmine.SpyObj<HistoryService>;
  let originalObserver: typeof IntersectionObserver;

  const latestObserver = () =>
    FakeIntersectionObserver.instances[FakeIntersectionObserver.instances.length - 1];

  beforeEach(() => {
    originalObserver = window.IntersectionObserver;
    FakeIntersectionObserver.instances = [];
    (window as any).IntersectionObserver = FakeIntersectionObserver;
    spyOn(console, 'error');

    history = jasmine.createSpyObj('HistoryService', ['getTimeline']);
    TestBed.configureTestingModule({
      imports: [HistoryComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: HistoryService, useValue: history },
        { provide: MatDialog, useValue: jasmine.createSpyObj('MatDialog', ['open']) },
      ],
    });
    fixture = TestBed.createComponent(HistoryComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => ((window as any).IntersectionObserver = originalObserver));

  it('resolves relative, absolute, protocol-relative and data image URLs', () => {
    history.getTimeline.and.returnValue(
      of({
        data: [
          entry(1, '/uploads/a.jpg'),
          entry(2, 'https://cdn.example.com/b.jpg'),
          entry(3, '//cdn.example.com/c.jpg'),
          entry(4, 'data:image/png;base64,AAA'),
        ],
        hasMore: false,
      }),
    );
    fixture.detectChanges();

    expect(component.timelineEntries.map((e) => e.image)).toEqual([
      `${env.backendUrl.replace(/\/+$/, '')}/uploads/a.jpg`,
      'https://cdn.example.com/b.jpg',
      '//cdn.example.com/c.jpg',
      'data:image/png;base64,AAA',
    ]);
  });

  it('shows an error when the first page fails', () => {
    history.getTimeline.and.returnValue(throwError(() => new Error('down')));
    fixture.detectChanges();
    expect(component.error).toBe('Failed to load timeline.');
    expect(component.loading).toBeFalse();
  });

  it('treats a missing data array as empty', () => {
    history.getTimeline.and.returnValue(of({ hasMore: false } as TimelineResponse));
    fixture.detectChanges();
    expect(component.timelineEntries).toEqual([]);
  });

  describe('infinite scroll', () => {
    let nextPage: Subject<TimelineResponse>;

    beforeEach(() => {
      nextPage = new Subject();
      history.getTimeline.and.callFake((page = 1) =>
        page === 1 ? of({ data: [entry(1)], hasMore: true }) : nextPage,
      );
      fixture.detectChanges();
      fixture.detectChanges();
    });

    it('observes the trigger and loads the next page once while in flight', () => {
      expect(latestObserver().observed.length).toBe(1);

      latestObserver().fire();
      latestObserver().fire();
      expect(history.getTimeline.calls.allArgs()).toEqual([[1], [2]]);
      expect(component.loadingMore).toBeTrue();

      nextPage.next({ data: [entry(2)], hasMore: false });
      expect(component.timelineEntries.map((e) => e.year)).toEqual([1, 2]);
      // Entries without an image get the default timeline picture.
      expect(component.timelineEntries[1].image).toContain('uploads/timeline/maricka-bitka.jpg');
      expect(component.loadingMore).toBeFalse();

      latestObserver().fire();
      expect(history.getTimeline).toHaveBeenCalledTimes(2);
    });

    it('ignores the trigger while it is not visible', () => {
      latestObserver().fire(false);
      expect(history.getTimeline).toHaveBeenCalledTimes(1);
    });

    it('retries the same page after a failure', () => {
      latestObserver().fire();
      nextPage.error(new Error('down'));
      expect(component.loadingMore).toBeFalse();

      nextPage = new Subject();
      latestObserver().fire();
      expect(history.getTimeline.calls.mostRecent().args).toEqual([2]);
    });

    it('starts over on language change and disconnects on destroy', () => {
      TestBed.inject(TranslateService).use('mk');
      expect(history.getTimeline.calls.mostRecent().args).toEqual([1]);

      const observer = latestObserver();
      fixture.destroy();
      expect(observer.disconnected).toBeTrue();
    });
  });
});

describe('HistoryService', () => {
  it('requests three entries per page in the current language', () => {
    const http = jasmine.createSpyObj<HttpService>('HttpService', ['getHistory']);
    http.getHistory.and.returnValue(of({ data: [], total: 0, hasMore: false }));
    const translate = { getCurrentLang: jasmine.createSpy().and.returnValue('sr') };
    TestBed.configureTestingModule({
      providers: [
        { provide: HttpService, useValue: http },
        { provide: TranslateService, useValue: translate },
      ],
    });
    const service = TestBed.inject(HistoryService);

    service.getTimeline().subscribe();
    expect(http.getHistory).toHaveBeenCalledWith(1, 3, 'sr');

    translate.getCurrentLang.and.returnValue(undefined);
    service.getTimeline(4).subscribe();
    expect(http.getHistory).toHaveBeenCalledWith(4, 3, 'en');
  });
});
