import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';

import { UtilsService } from './utils.service';
import { env } from '@src/environment';

describe('UtilsService', () => {
  let service: UtilsService;
  let router: jasmine.SpyObj<Router>;
  let cookies: jasmine.SpyObj<CookieService>;

  beforeEach(() => {
    router = jasmine.createSpyObj('Router', ['navigate']);
    cookies = jasmine.createSpyObj('CookieService', ['set', 'get', 'delete']);
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: CookieService, useValue: cookies },
      ],
    });
    service = TestBed.inject(UtilsService);
  });

  it('navigates to an absolute route', () => {
    service.navigateTo('news');
    expect(router.navigate).toHaveBeenCalledWith(['/news']);
  });

  it('stores, reads and deletes the auth token cookie', () => {
    service.saveToken('tok');
    expect(cookies.set.calls.mostRecent().args).toEqual([
      env.authTokenName,
      'tok',
      env.cookiesExpiryDays,
    ] as unknown as Parameters<CookieService['set']>);

    cookies.get.and.returnValue('tok');
    expect(service.getToken()).toBe('tok');
    expect(service.isAuthenticated()).toBeTrue();

    service.deleteToken();
    expect(cookies.delete).toHaveBeenCalledWith(env.authTokenName);
  });

  it('treats an empty cookie as no token', () => {
    cookies.get.and.returnValue('');
    expect(service.getToken()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });
});
