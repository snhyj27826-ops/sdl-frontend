import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, UrlSegment, convertToParamMap } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { AuthComponent } from './auth.component';
import { HttpService } from '@src/app/services/http.service';
import { UtilsService } from '@src/app/services/utils.service';

describe('AuthComponent', () => {
  let component: AuthComponent;
  let fixture: ComponentFixture<AuthComponent>;
  let http: jasmine.SpyObj<HttpService>;
  let utils: jasmine.SpyObj<UtilsService>;
  let url$: BehaviorSubject<UrlSegment[]>;
  let params$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const setup = (
    path = 'login',
    params: Record<string, string> = {},
    authenticated = false,
    verifyResult: ReturnType<HttpService['verifyAccount']> = of({}),
  ) => {
    url$ = new BehaviorSubject([new UrlSegment(path, {})]);
    params$ = new BehaviorSubject(convertToParamMap(params));
    http = jasmine.createSpyObj('HttpService', ['login', 'register', 'verifyAccount']);
    utils = jasmine.createSpyObj('UtilsService', ['isAuthenticated', 'navigateTo', 'saveToken']);
    utils.isAuthenticated.and.returnValue(authenticated);
    http.verifyAccount.and.returnValue(verifyResult);

    TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        provideTranslateService(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { url: url$, paramMap: params$ } },
        { provide: HttpService, useValue: http },
        { provide: UtilsService, useValue: utils },
      ],
    });

    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(() => {
    spyOn(window, 'alert');
    spyOn(console, 'log');
  });

  it('detects the login page from the URL', () => {
    setup('login');
    expect(component.isLoginPage).toBeTrue();
  });

  it('detects the register page from the URL', () => {
    setup('register');
    expect(component.isLoginPage).toBeFalse();
  });

  it('redirects authenticated users without a token to the dashboard', () => {
    setup('login', {}, true);
    expect(utils.navigateTo).toHaveBeenCalledWith('dashboard');
  });

  it('toggles password visibility', () => {
    setup();
    component.togglePasswordVisibility();
    expect(component.passwordVisible).toBeTrue();
    component.togglePasswordVisibility();
    expect(component.passwordVisible).toBeFalse();
  });

  describe('login', () => {
    beforeEach(() => setup('login'));

    it('rejects an invalid form', () => {
      component.onLoginSubmit();
      expect(window.alert).toHaveBeenCalledWith('Invalid login form');
      expect(http.login).not.toHaveBeenCalled();
    });

    it('saves the token and navigates on success', () => {
      http.login.and.returnValue(of({ accessToken: 'tok' }));
      component.loginForm.setValue({ email: 'a@b.co', password: 'secret' });
      component.onLoginSubmit();

      expect(utils.saveToken).toHaveBeenCalledWith('tok');
      expect(utils.navigateTo).toHaveBeenCalledWith('board');
    });

    it('alerts on 401 and on other errors', () => {
      component.loginForm.setValue({ email: 'a@b.co', password: 'secret' });

      http.login.and.returnValue(throwError(() => ({ status: 401 })));
      component.onLoginSubmit();
      expect(window.alert).toHaveBeenCalledWith('Unauthorized!');

      http.login.and.returnValue(throwError(() => ({ status: 500 })));
      component.onLoginSubmit();
      expect(window.alert).toHaveBeenCalledWith('Error during login');
    });
  });

  describe('register', () => {
    const valid = {
      firstName: 'Ana',
      lastName: 'Ivanova',
      nationality: 'MK',
      email: 'a@b.co',
      password: 'secret',
    };

    beforeEach(() => setup('register'));

    it('rejects an invalid form', () => {
      component.onRegisterSubmit();
      expect(window.alert).toHaveBeenCalledWith('Invalid registration form');
    });

    it('logs in directly when a token is returned', () => {
      http.register.and.returnValue(of({ accessToken: 'tok' }));
      component.registerForm.setValue(valid);
      component.onRegisterSubmit();
      expect(utils.saveToken).toHaveBeenCalledWith('tok');
      expect(utils.navigateTo).toHaveBeenCalledWith('board');
    });

    it('shows verification when no token is returned', () => {
      http.register.and.returnValue(of({}));
      component.registerForm.setValue(valid);
      component.onRegisterSubmit();
      expect(component.showVerification).toBeTrue();
    });

    it('alerts on conflicts and other errors', () => {
      component.registerForm.setValue(valid);

      http.register.and.returnValue(throwError(() => ({ status: 409 })));
      component.onRegisterSubmit();
      expect(window.alert).toHaveBeenCalledWith('Already Registered !');

      http.register.and.returnValue(throwError(() => ({ status: 500 })));
      component.onRegisterSubmit();
      expect(window.alert).toHaveBeenCalledWith('Error during registration');
    });
  });

  describe('account verification', () => {
    it('navigates to login after a successful verification', fakeAsync(() => {
      setup('verify', { token: 't1' });

      expect(http.verifyAccount).toHaveBeenCalledWith('t1');
      expect(component.showVerification).toBeTrue();
      expect(component.verifyPageContent).toContain('Account Verified');
      tick(3500);
      expect(utils.navigateTo).toHaveBeenCalledWith('login');
    }));

    it('navigates to register when the token is expired', fakeAsync(() => {
      setup(
        'verify',
        { token: 't1' },
        true,
        throwError(() => ({ status: 400 })),
      );

      // A token in the URL wins over the authenticated redirect.
      expect(utils.navigateTo).not.toHaveBeenCalledWith('dashboard');
      expect(component.verifyPageContent).toContain('Token Expired');
      tick(3500);
      expect(utils.navigateTo).toHaveBeenCalledWith('register');
    }));

    it('does nothing without a token', () => {
      setup('login');
      component.verifyAccount();
      expect(http.verifyAccount).not.toHaveBeenCalled();
    });
  });
});
