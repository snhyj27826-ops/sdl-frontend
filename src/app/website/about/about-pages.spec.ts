import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { HttpService } from '@src/app/services/http.service';
import { env } from '@src/environment';
import { AboutComponent } from './about.component';
import { CentralCommitteeComponent } from './central-committee/central-committee.component';
import { ExecutiveCommitteeComponent } from './executive-committee/executive-committee.component';
import { MemberBiographyComponent } from './member-biography/member-biography.component';
import { MembersGridComponent } from './members-grid/members-grid.component';
import { MissionVisionComponent } from './mission-vision/mission-vision.component';
import { OrganizationMember } from './organization/organization.models';
import { SdlComponent } from './sdl/sdl.component';

const member = (id: string, overrides: Partial<OrganizationMember> = {}): OrganizationMember => ({
  _id: id,
  fullName: `Member ${id}`,
  profession: 'Lawyer',
  biography: '**Bold** bio',
  category: ['central-committee'],
  sortOrder: 0,
  isPublished: true,
  ...overrides,
});

describe('static about pages', () => {
  const render = <T>(component: Type<T>) => {
    TestBed.configureTestingModule({
      imports: [component],
      providers: [provideTranslateService()],
    });
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('AboutComponent renders', () => {
    const fixture =
      (TestBed.configureTestingModule({ imports: [AboutComponent] }),
      TestBed.createComponent(AboutComponent));
    fixture.componentInstance.ngOnInit();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('SdlComponent shows the greeting and text', () => {
    const el = render(SdlComponent);
    expect(el.querySelector('.greeting')?.textContent).toBe('ABOUT_SDL_GREETING');
    expect(el.textContent).toContain('ABOUT_SDL_TEXT');
  });

  it('MissionVisionComponent lists two items and five paragraphs', () => {
    const el = render(MissionVisionComponent);
    expect(el.querySelector('h1')?.textContent).toBe('MISSION_VISION_TITLE');
    expect(el.querySelectorAll('li').length).toBe(2);
    expect(el.querySelectorAll('article > p').length).toBe(5);
  });
});

describe('MembersGridComponent', () => {
  let fixture: ComponentFixture<MembersGridComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MembersGridComponent],
      providers: [provideTranslateService(), provideRouter([])],
    });
    fixture = TestBed.createComponent(MembersGridComponent);
    el = fixture.nativeElement;
  });

  it('renders cards with photos, placeholders and biography links', () => {
    fixture.componentRef.setInput('members', [
      member('1', { photo: '/uploads/a.jpg' }),
      member('2'),
    ]);
    fixture.detectChanges();

    const images = el.querySelectorAll('img');
    expect(images[0].getAttribute('src')).toBe(`${env.backendUrl}/uploads/a.jpg`);
    expect(images[1].getAttribute('src')).toBe(
      `${env.backendUrl}/uploads/members/placeholder-image.jpg`,
    );
    expect(el.querySelector('.member-biography-btn')?.getAttribute('href')).toBe(
      '/organization/member/1',
    );
  });

  it('can hide biography links and shows a custom empty message', () => {
    fixture.componentRef.setInput('members', []);
    fixture.componentRef.setInput('emptyMessage', 'NOBODY');
    fixture.componentRef.setInput('showBiography', false);
    fixture.detectChanges();
    expect(el.textContent).toContain('NOBODY');

    fixture.componentRef.setInput('members', [member('1')]);
    fixture.detectChanges();
    expect(el.querySelector('.member-biography-btn')).toBeNull();
  });

  it('swaps broken photos for the placeholder once', () => {
    fixture.componentRef.setInput('members', [member('1', { photo: '/missing.jpg' })]);
    fixture.detectChanges();
    const img = el.querySelector('img') as HTMLImageElement;

    img.dispatchEvent(new Event('error'));
    expect(img.src).toContain('/uploads/members/placeholder-image.jpg');

    const src = img.src;
    img.dispatchEvent(new Event('error'));
    expect(img.src).toBe(src);
  });
});

for (const [name, component, category] of [
  ['CentralCommitteeComponent', CentralCommitteeComponent, 'central-committee'],
  ['ExecutiveCommitteeComponent', ExecutiveCommitteeComponent, 'executive-committee'],
] as const) {
  describe(name, () => {
    let http: jasmine.SpyObj<HttpService>;
    let fixture: ComponentFixture<{ teamMembers: CentralCommitteeComponent['teamMembers'] }>;

    beforeEach(() => {
      http = jasmine.createSpyObj('HttpService', ['getOrganization']);
      http.getOrganization.and.returnValue(of([member('1'), member('2')]));
      spyOn(console, 'error');
      TestBed.configureTestingModule({
        imports: [component],
        providers: [
          provideTranslateService(),
          provideRouter([]),
          { provide: HttpService, useValue: http },
        ],
      });
      fixture = TestBed.createComponent(component as Type<CentralCommitteeComponent>);
      fixture.detectChanges();
    });

    it(`loads ${category} members and renders them`, () => {
      expect(http.getOrganization).toHaveBeenCalledWith('en', category);
      expect(fixture.componentInstance.teamMembers().length).toBe(2);
      expect(fixture.nativeElement.querySelectorAll('.team-card').length).toBe(2);
    });

    it('reloads on language change and logs failures', () => {
      http.getOrganization.and.returnValue(throwError(() => new Error('down')));
      TestBed.inject(TranslateService).use('mk');
      expect(http.getOrganization).toHaveBeenCalledWith('mk', category);
      expect(console.error).toHaveBeenCalled();
    });
  });
}

describe('MemberBiographyComponent', () => {
  let http: jasmine.SpyObj<HttpService>;

  const create = (route: { data?: Record<string, unknown>; id?: string }) => {
    http = jasmine.createSpyObj('HttpService', [
      'getOrganizationMember',
      'getOrganizationMemberById',
    ]);
    http.getOrganizationMember.and.returnValue(of(member('p', { photo: '/p.jpg' })));
    http.getOrganizationMemberById.and.returnValue(of(member('x')));
    TestBed.configureTestingModule({
      imports: [MemberBiographyComponent],
      providers: [
        provideTranslateService(),
        { provide: HttpService, useValue: http },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: route.data ?? {},
              paramMap: convertToParamMap(route.id ? { id: route.id } : {}),
            },
          },
        },
      ],
    });
    return TestBed.createComponent(MemberBiographyComponent);
  };

  it('loads a member by category with the route title', () => {
    const fixture = create({ data: { category: 'president', titleKey: 'PRESIDENT' } });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(http.getOrganizationMember).toHaveBeenCalledWith('president', 'en');
    expect(el.querySelector('.badge')?.textContent).toBe('PRESIDENT');
    expect(el.querySelector('.member-photo')?.getAttribute('src')).toBe(`${env.backendUrl}/p.jpg`);
    expect(el.querySelector('.biography-text strong')?.textContent).toBe('Bold');
  });

  it('prefers the id from the URL and defaults the title', () => {
    const fixture = create({ data: { category: 'president' }, id: 'x' });
    fixture.detectChanges();

    expect(http.getOrganizationMemberById).toHaveBeenCalledWith('x', 'en');
    expect(http.getOrganizationMember).not.toHaveBeenCalled();
    expect(fixture.componentInstance.titleKey).toBe('BIOGRAPHY');
    expect(fixture.nativeElement.querySelector('.member-photo').getAttribute('src')).toBe(
      'assets/images/organization/default-member.webp',
    );
  });

  it('shows "not found" when loading fails', () => {
    spyOn(console, 'error');
    const fixture = create({ id: 'x' });
    http.getOrganizationMemberById.and.returnValue(throwError(() => new Error('404')));
    fixture.detectChanges();

    expect(fixture.componentInstance.member()).toBeNull();
    expect(fixture.componentInstance.loaded()).toBeTrue();
    expect(fixture.nativeElement.querySelector('.member-empty')).not.toBeNull();
  });

  it('reloads on language change', () => {
    const fixture = create({ id: 'x' });
    fixture.detectChanges();
    TestBed.inject(TranslateService).use('sr');
    expect(http.getOrganizationMemberById).toHaveBeenCalledWith('x', 'sr');
  });

  it('requires an id or a category', () => {
    const fixture = create({});
    expect(() => fixture.detectChanges()).toThrowError(/requires a member ID or category/);
  });
});
