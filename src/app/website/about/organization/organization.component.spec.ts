import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { OrganizationComponent } from './organization.component';
import { HttpService } from '@src/app/services/http.service';
import { OrganizationMember } from './organization.models';

describe('OrganizationComponent', () => {
  let component: OrganizationComponent;
  let fixture: ComponentFixture<OrganizationComponent>;
  let http: jasmine.SpyObj<HttpService>;

  const members = [
    { _id: '1', fullName: 'Ana', profession: 'Lawyer', photo: '/uploads/ana.jpg' },
    { _id: '2', fullName: 'Marko', profession: 'Doctor' },
  ] as OrganizationMember[];

  beforeEach(async () => {
    http = jasmine.createSpyObj('HttpService', ['getOrganization']);
    http.getOrganization.and.returnValue(of(members));
    spyOn(console, 'log');
    spyOn(console, 'error');

    await TestBed.configureTestingModule({
      imports: [OrganizationComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: HttpService, useValue: http },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OrganizationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads members in the current language and renders them', () => {
    expect(http.getOrganization).toHaveBeenCalledWith('en');
    expect(component.teamMembers()).toEqual(members);

    const images = fixture.nativeElement.querySelectorAll('img.member-image');
    expect(images.length).toBe(2);
    expect(images[0].getAttribute('src')).toContain('/uploads/ana.jpg');
    expect(images[1].getAttribute('src')).toBe('assets/images/organization/default-member.webp');
  });

  it('reloads on language change', () => {
    TestBed.inject(TranslateService).use('mk');
    expect(http.getOrganization).toHaveBeenCalledWith('mk');
  });

  it('logs load failures', () => {
    http.getOrganization.and.returnValue(throwError(() => new Error('down')));
    TestBed.inject(TranslateService).use('sr');
    expect(console.error).toHaveBeenCalled();
  });
});
