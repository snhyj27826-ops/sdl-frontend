import { Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { DomSanitizer } from '@angular/platform-browser';

import { WebsiteLayoutComponent } from './website-layout.component';
import { DashboardLayoutComponent } from '@src/app/dashboard/dashboard-layout.component';
import { StatuteService } from '@src/app/services/statute.service';
import { UtilsService } from '@src/app/services/utils.service';
import { VideosComponent } from './videos/videos.component';
import { createWebsiteVideos } from './videos/video-list';

@Component({ standalone: true, template: 'page' })
class DummyPage {}

const setup = <T>(component: Type<T>) => {
  TestBed.configureTestingModule({
    imports: [component, TranslateModule.forRoot()],
    providers: [
      provideNoopAnimations(),
      provideRouter([{ path: 'next', component: DummyPage }]),
      { provide: UtilsService, useValue: jasmine.createSpyObj('UtilsService', ['navigateTo']) },
      { provide: StatuteService, useValue: {} },
    ],
  });
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return fixture;
};

describe('WebsiteLayoutComponent', () => {
  it('builds the menu and rebuilds it after navigation', async () => {
    const fixture = setup(WebsiteLayoutComponent);
    const first = fixture.componentInstance.headerMenuItems;
    expect(first.length).toBe(5);

    await TestBed.inject(Router).navigateByUrl('/next');
    expect(fixture.componentInstance.headerMenuItems).not.toBe(first);
    expect(fixture.nativeElement.querySelector('app-header')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-footer')).not.toBeNull();
  });
});

describe('DashboardLayoutComponent', () => {
  it('shows the dashboard menu and refreshes it after navigation', async () => {
    const fixture = setup(DashboardLayoutComponent);
    const first = fixture.componentInstance.headerMenuItems;
    expect(first.map((i) => i.route)).toEqual([
      '/support',
      '/dashboard/register',
      '/dashboard/login',
    ]);

    await TestBed.inject(Router).navigateByUrl('/next');
    expect(fixture.componentInstance.headerMenuItems).not.toBe(first);
  });
});

describe('videos', () => {
  it('builds privacy-friendly YouTube embeds', () => {
    const sanitizer = jasmine.createSpyObj<DomSanitizer>('DomSanitizer', [
      'bypassSecurityTrustResourceUrl',
    ]);
    sanitizer.bypassSecurityTrustResourceUrl.and.callFake((url: string) => url);

    const videos = createWebsiteVideos(sanitizer);

    expect(videos.length).toBe(7);
    expect(new Set(videos.map((v) => v.id)).size).toBe(7);
    expect(videos[0].embedUrl as unknown as string).toBe(
      `https://www.youtube-nocookie.com/embed/${videos[0].id}?`,
    );
  });

  it('VideosComponent renders an iframe per video', () => {
    TestBed.configureTestingModule({ imports: [VideosComponent, TranslateModule.forRoot()] });
    const fixture = TestBed.createComponent(VideosComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('iframe').length).toBe(7);
  });
});
