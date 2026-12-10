import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Observable, of, Subject, throwError } from 'rxjs';
import { HttpService } from '@src/app/services/http.service';
import { VideoCardComponent } from './video-card.component';
import { VIDEOS_PAGE_SIZE, VideosComponent } from './videos.component';
import { embedUrl, PublicVideo, VideoPage } from './videos.models';

const video = (id: string, overrides: Partial<PublicVideo> = {}): PublicVideo => ({
  _id: id,
  title: `Video ${id}`,
  url: `https://youtu.be/${id}`,
  source: 'youtube',
  externalId: id.padEnd(11, 'x'),
  category: 'interview',
  createdAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

const page = (ids: string[], hasMore = false): VideoPage => ({
  data: ids.map((id) => video(id)),
  total: ids.length,
  hasMore,
});

describe('embedUrl', () => {
  it('uses the no-cookie YouTube player and the TikTok embed player', () => {
    expect(embedUrl({ source: 'youtube', externalId: 'ytaNI_ASp8Q' })).toBe(
      'https://www.youtube-nocookie.com/embed/ytaNI_ASp8Q',
    );
    expect(embedUrl({ source: 'tiktok', externalId: '7234567890123456789' })).toBe(
      'https://www.tiktok.com/embed/v2/7234567890123456789',
    );
  });
});

describe('VideoCardComponent', () => {
  it('shows the title and loads the player only after a click', () => {
    TestBed.configureTestingModule({
      imports: [VideoCardComponent],
      providers: [provideTranslateService()],
    });
    const fixture = TestBed.createComponent(VideoCardComponent);
    fixture.componentRef.setInput('video', video('abc', { title: 'Интервју' }));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('iframe')).toBeNull();
    expect(el.querySelector('h3')?.textContent).toBe('Интервју');

    el.querySelector<HTMLButtonElement>('app-video-embed button')!.click();
    fixture.detectChanges();
    const iframe = el.querySelector('iframe')!;
    expect(iframe.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/abcxxxxxxxx?autoplay=1',
    );
    expect(iframe.getAttribute('title')).toBe('Интервју');

    fixture.componentRef.setInput(
      'video',
      video('t', { source: 'tiktok', externalId: '123456789' }),
    );
    fixture.detectChanges();
    // A new video starts at the play button again, at the usual size.
    expect(el.querySelector('iframe')).toBeNull();
    expect(el.querySelector('app-video-embed.vertical')).toBeNull();
  });
});

describe('VideosComponent', () => {
  let http: jasmine.SpyObj<HttpService>;

  const setup = (...responses: Observable<VideoPage>[]) => {
    http = jasmine.createSpyObj('HttpService', ['getVideos']);
    http.getVideos.and.returnValues(...responses);
    TestBed.configureTestingModule({
      imports: [VideosComponent],
      providers: [provideTranslateService(), { provide: HttpService, useValue: http }],
    });
    const fixture = TestBed.createComponent(VideosComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const titles = () => fixture.componentInstance.videos().map((v) => v.title);
    return { fixture, component: fixture.componentInstance, el, titles };
  };

  it('shows the first page of all videos', () => {
    const { el, component } = setup(of(page(['a', 'b'])));
    expect(http.getVideos).toHaveBeenCalledWith({
      page: 1,
      limit: VIDEOS_PAGE_SIZE,
      category: undefined,
    });
    expect(el.querySelectorAll('app-video-card').length).toBe(2);
    expect(component.loading()).toBeFalse();
    expect(el.querySelector('.action-button')).toBeNull();
  });

  it('loads more videos onto the end of the list', () => {
    const { fixture, component, el, titles } = setup(
      of(page(['a', 'b'], true)),
      of(page(['c'], false)),
    );
    expect(el.querySelector('.action-button')).not.toBeNull();

    component.loadMore();
    fixture.detectChanges();

    expect(http.getVideos.calls.mostRecent().args[0]).toEqual({
      page: 2,
      limit: VIDEOS_PAGE_SIZE,
      category: undefined,
    });
    expect(titles()).toEqual(['Video a', 'Video b', 'Video c']);
    expect(el.querySelector('.action-button')).toBeNull();
  });

  it('starts over when the visitor picks a category', () => {
    const { component, titles } = setup(of(page(['a', 'b'])), of(page(['e'])));

    component.selectCategory('event');

    expect(http.getVideos.calls.mostRecent().args[0]).toEqual({
      page: 1,
      limit: VIDEOS_PAGE_SIZE,
      category: 'event',
    });
    expect(titles()).toEqual(['Video e']);

    component.selectCategory('event');
    expect(http.getVideos).toHaveBeenCalledTimes(2);
  });

  it('ignores an older answer that arrives after the tab changed', () => {
    const slow = new Subject<VideoPage>();
    const { component, titles } = setup(slow, of(page(['e'])));

    component.selectCategory('event');
    slow.next(page(['old']));

    expect(titles()).toEqual(['Video e']);
  });

  it('says so when there are no videos, and offers a retry when loading fails', () => {
    const empty = setup(of(page([])));
    expect(empty.el.textContent).toContain('VIDEOS_EMPTY');

    TestBed.resetTestingModule();
    const failed = setup(
      throwError(() => new Error('offline')),
      of(page(['a'])),
    );
    expect(failed.component.error()).toBeTrue();
    expect(failed.el.textContent).toContain('VIDEOS_ERROR');

    failed.component.retry();
    failed.fixture.detectChanges();
    expect(failed.component.error()).toBeFalse();
    expect(failed.titles()).toEqual(['Video a']);
  });
});
