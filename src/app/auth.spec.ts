import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpHandler, HttpRequest, HttpResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';

import { AuthGuard } from './auth.guard';
import { AuthInterceptor } from './auth.interceptor';
import { UtilsService } from './services/utils.service';

describe('AuthGuard', () => {
  let utils: jasmine.SpyObj<UtilsService>;
  let guard: AuthGuard;

  beforeEach(() => {
    utils = jasmine.createSpyObj('UtilsService', ['isAuthenticated', 'navigateTo']);
    TestBed.configureTestingModule({ providers: [{ provide: UtilsService, useValue: utils }] });
    guard = TestBed.inject(AuthGuard);
  });

  it('lets authenticated users through', () => {
    utils.isAuthenticated.and.returnValue(true);
    expect(guard.canActivate()).toBeTrue();
    expect(utils.navigateTo).not.toHaveBeenCalled();
  });

  it('redirects anonymous users to login', () => {
    utils.isAuthenticated.and.returnValue(false);
    expect(guard.canActivate()).toBeTrue();
    expect(utils.navigateTo).toHaveBeenCalledWith('login');
  });
});

describe('AuthInterceptor', () => {
  let utils: jasmine.SpyObj<UtilsService>;
  let interceptor: AuthInterceptor;

  beforeEach(() => {
    utils = jasmine.createSpyObj('UtilsService', ['getToken', 'deleteToken']);
    utils.getToken.and.returnValue('tok');
    interceptor = new AuthInterceptor(utils);
  });

  const handler = (result: ReturnType<HttpHandler['handle']>) => {
    const next = { handle: jasmine.createSpy('handle').and.returnValue(result) };
    return next;
  };

  it('adds the bearer token', async () => {
    const next = handler(of(new HttpResponse({ status: 200 })));
    await firstValueFrom(interceptor.intercept(new HttpRequest('GET', '/x'), next));

    const sent: HttpRequest<unknown> = next.handle.calls.mostRecent().args[0];
    expect(sent.headers.get('Authorization')).toBe('Bearer tok');
  });

  it('drops the token on 401', async () => {
    const next = handler(throwError(() => new HttpErrorResponse({ status: 401 })));
    await expectAsync(
      firstValueFrom(interceptor.intercept(new HttpRequest('GET', '/x'), next)),
    ).toBeRejectedWith(jasmine.any(HttpErrorResponse));
    expect(utils.deleteToken).toHaveBeenCalled();
  });

  it('keeps the token on other errors', async () => {
    for (const status of [400, 500, 404]) {
      const next = handler(throwError(() => new HttpErrorResponse({ status })));
      await expectAsync(
        firstValueFrom(interceptor.intercept(new HttpRequest('GET', '/x'), next)),
      ).toBeRejected();
    }
    expect(utils.deleteToken).not.toHaveBeenCalled();
  });
});
