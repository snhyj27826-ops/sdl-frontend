import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { of, Subject, throwError } from 'rxjs';

import { HttpService } from '@src/app/services/http.service';
import { VolunteerComponent } from './volunteer.component';

describe('VolunteerComponent', () => {
  let fixture: ComponentFixture<VolunteerComponent>;
  let component: any; // protected members are exercised directly
  let http: jasmine.SpyObj<HttpService>;

  const valid = {
    fullName: 'Марко Јовановић',
    municipalityCode: 'kumanovo',
    phone: '+389 70 123 456',
    email: 'marko@example.com',
    message: '',
    consent: true,
  };

  beforeEach(() => {
    http = jasmine.createSpyObj('HttpService', ['signUpVolunteer', 'getMunicipalities']);
    http.getMunicipalities.and.returnValue(
      of([
        { code: 'centar', mk: 'Центар', sr: 'Центар', en: 'Centar' },
        { code: 'kumanovo', mk: 'Куманово', sr: 'Куманово', en: 'Kumanovo' },
      ]),
    );
    TestBed.configureTestingModule({
      imports: [VolunteerComponent],
      providers: [
        provideTranslateService(),
        provideNoopAnimations(),
        provideRouter([]),
        { provide: HttpService, useValue: http },
      ],
    });
    TestBed.inject(TranslateService).use('sr');
    fixture = TestBed.createComponent(VolunteerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const submit = () => {
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    fixture.detectChanges();
  };

  it('needs name, municipality, a valid phone and email, and consent', () => {
    component.form.setValue({ ...valid, fullName: ' ', phone: 'call me', consent: false });
    submit();
    expect(http.signUpVolunteer).not.toHaveBeenCalled();
    expect(component.form.controls.fullName.hasError('required')).toBeTrue();
    component.form.patchValue({ municipalityCode: '' });
    expect(component.form.controls.municipalityCode.hasError('required')).toBeTrue();
    expect(component.form.controls.phone.hasError('pattern')).toBeTrue();
    expect(component.form.controls.consent.hasError('required')).toBeTrue();
    expect(fixture.nativeElement.querySelector('.form-feedback.error')).not.toBeNull();
  });

  it('sends the chosen interests and the page language, then resets', () => {
    const response = new Subject<unknown>();
    http.signUpVolunteer.and.returnValue(response);
    component.toggleInterest('field', true);
    component.toggleInterest('it', true);
    component.toggleInterest('field', false);
    component.form.setValue({ ...valid, phone: ' 070 123 456 ' });
    submit();

    expect(http.signUpVolunteer).toHaveBeenCalledWith({
      ...valid,
      municipality: 'Куманово',
      phone: '070 123 456',
      interests: ['it'],
      locale: 'sr',
    });
    expect(component.form.disabled).toBeTrue();
    submit();
    expect(http.signUpVolunteer).toHaveBeenCalledTimes(1);

    response.next({});
    response.complete();
    fixture.detectChanges();
    expect(component.hasSubmitted()).toBeTrue();
    expect(component.interests()).toEqual([]);
    expect(component.form.getRawValue().fullName).toBe('');
    expect(fixture.nativeElement.querySelector('.form-feedback.success')).not.toBeNull();
  });

  it('keeps the input and shows an error when sending fails', () => {
    http.signUpVolunteer.and.returnValue(throwError(() => new Error('500')));
    component.form.setValue(valid);
    submit();
    expect(component.hasSubmitError()).toBeTrue();
    expect(component.form.enabled).toBeTrue();
    expect(component.form.getRawValue()).toEqual(valid);
  });

  it('falls back to Macedonian for an unknown language', () => {
    http.signUpVolunteer.and.returnValue(throwError(() => new Error('500')));
    TestBed.inject(TranslateService).use('de');
    component.form.setValue(valid);
    submit();
    expect(http.signUpVolunteer.calls.mostRecent().args[0].locale).toBe('mk');
  });
});
