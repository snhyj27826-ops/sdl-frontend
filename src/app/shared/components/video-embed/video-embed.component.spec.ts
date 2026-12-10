import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { VideoEmbedComponent, VideoPlatform } from './video-embed.component';

describe('VideoEmbedComponent', () => {
  function render(src: string, platform?: VideoPlatform) {
    TestBed.configureTestingModule({
      imports: [VideoEmbedComponent],
      providers: [provideTranslateService()],
    });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('mk', { VIDEO_LOADS_FROM: 'Се вчитува од {{platform}}' });
    translate.use('mk');
    const fixture = TestBed.createComponent(VideoEmbedComponent);
    fixture.componentRef.setInput('src', src);
    fixture.componentRef.setInput('title', 'Прес-конференција');
    if (platform) {
      fixture.componentRef.setInput('platform', platform);
    }
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const play = () => {
      el.querySelector('button')!.click();
      fixture.detectChanges();
      return el.querySelector('iframe')!;
    };
    return { el, play };
  }

  it('requests nothing from YouTube until the visitor clicks play', () => {
    const { el, play } = render('https://www.youtube-nocookie.com/embed/abc');
    expect(el.querySelector('iframe')).toBeNull();
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('button')!.textContent).toContain('Прес-конференција');
    expect(el.querySelector('.note')!.textContent).toBe('Се вчитува од YouTube');

    const iframe = play();
    expect(iframe.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/abc?autoplay=1',
    );
    expect(iframe.getAttribute('title')).toBe('Прес-конференција');
    expect(el.querySelector('button')).toBeNull();
  });

  it('keeps existing query parameters', () => {
    const { play } = render('https://www.youtube-nocookie.com/embed/abc?start=30');
    expect(play().getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/abc?start=30&autoplay=1',
    );
  });

  it('turns TikTok videos upright once they play and leaves their address as it is', () => {
    const { el, play } = render('https://www.tiktok.com/embed/v2/123', 'tiktok');
    // Same size as the other cards until it plays.
    expect(el.classList).not.toContain('vertical');
    expect(el.querySelector('.note')!.textContent).toBe('Се вчитува од TikTok');
    expect(play().getAttribute('src')).toBe('https://www.tiktok.com/embed/v2/123');
    expect(el.classList).toContain('vertical');
  });
});
