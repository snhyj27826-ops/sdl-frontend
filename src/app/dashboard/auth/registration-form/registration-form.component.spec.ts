import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideTranslateService } from '@ngx-translate/core';

import { RegistrationFormComponent } from './registration-form.component';

describe('RegistrationFormComponent', () => {
  it('re-emits submit, password toggle and login navigation', () => {
    TestBed.configureTestingModule({
      imports: [RegistrationFormComponent],
      providers: [provideTranslateService(), provideNoopAnimations()],
    });
    const fixture = TestBed.createComponent(RegistrationFormComponent);
    const component = fixture.componentInstance;
    component.registerForm = new FormGroup({
      firstName: new FormControl(''),
      lastName: new FormControl(''),
      nationality: new FormControl(''),
      email: new FormControl(''),
      password: new FormControl(''),
    });
    fixture.detectChanges();

    const submit = jasmine.createSpy('submit');
    const toggle = jasmine.createSpy('toggle');
    const login = jasmine.createSpy('login');
    component.submit.subscribe(submit);
    component.togglePassword.subscribe(toggle);
    component.navigateToLogin.subscribe(login);

    const el = fixture.nativeElement as HTMLElement;
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    (el.querySelector('button[matSuffix]') as HTMLButtonElement).click();
    (el.querySelector('.auth-link') as HTMLAnchorElement).click();

    expect(submit).toHaveBeenCalled();
    expect(toggle).toHaveBeenCalled();
    expect(login).toHaveBeenCalled();
  });
});
