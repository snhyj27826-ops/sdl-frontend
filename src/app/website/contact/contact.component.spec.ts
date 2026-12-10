import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject, throwError } from 'rxjs';

import { ContactComponent, OFFICE_LOCATION } from './contact.component';
import { HttpService } from '@src/app/services/http.service';

describe('ContactComponent', () => {
  let fixture: ComponentFixture<ContactComponent>;
  let component: any; // protected members are exercised directly
  let http: jasmine.SpyObj<HttpService>;

  const valid = {
    name: 'Ana',
    email: 'ana@example.com',
    subject: 'general',
    message: 'Hello',
    consent: true,
  };

  beforeEach(() => {
    http = jasmine.createSpyObj('HttpService', ['sendContactMessage']);
    TestBed.configureTestingModule({
      imports: [ContactComponent],
      providers: [
        provideTranslateService(),
        provideNoopAnimations(),
        { provide: HttpService, useValue: http },
      ],
    });
    fixture = TestBed.createComponent(ContactComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const submit = () => {
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    fixture.detectChanges();
  };

  it('shows a self-hosted map of the office that links to Google Maps', () => {
    const el: HTMLElement = fixture.nativeElement;
    const img = el.querySelector('.office-map img') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('assets/images/office-map.jpg');

    const link = el.querySelector('.office-map-link') as HTMLAnchorElement;
    expect(link.href).toBe(
      `https://www.google.com/maps/search/?api=1&query=${OFFICE_LOCATION.lat},${OFFICE_LOCATION.lon}`,
    );
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');

    // OpenStreetMap's licence requires visible attribution.
    expect(el.querySelector('.map-attribution')!.textContent).toContain('OpenStreetMap');
    // Nothing on the page loads from a map service.
    expect(el.querySelector('iframe')).toBeNull();
  });

  it('rejects whitespace-only fields and marks everything touched', () => {
    component.contactForm.setValue({ ...valid, name: '   ', message: ' ' });
    submit();

    expect(http.sendContactMessage).not.toHaveBeenCalled();
    expect(component.contactForm.controls.name.hasError('required')).toBeTrue();
    expect(component.contactForm.controls.message.hasError('required')).toBeTrue();
    expect(component.contactForm.touched).toBeTrue();
  });

  it('requires consent and a valid email', () => {
    component.contactForm.setValue({ ...valid, email: 'nope', consent: false });
    expect(component.contactForm.controls.email.hasError('email')).toBeTrue();
    expect(component.contactForm.controls.consent.hasError('required')).toBeTrue();
  });

  it('disables the form while sending, then resets on success', () => {
    const response = new Subject<unknown>();
    http.sendContactMessage.and.returnValue(response);
    component.contactForm.setValue(valid);
    submit();

    expect(http.sendContactMessage).toHaveBeenCalledWith(valid);
    expect(component.isSubmitting()).toBeTrue();
    expect(component.contactForm.disabled).toBeTrue();

    // A second submit while sending is ignored.
    submit();
    expect(http.sendContactMessage).toHaveBeenCalledTimes(1);

    response.next({});
    response.complete();
    fixture.detectChanges();

    expect(component.isSubmitting()).toBeFalse();
    expect(component.hasSubmitted()).toBeTrue();
    expect(component.contactForm.enabled).toBeTrue();
    expect(component.contactForm.getRawValue().name).toBe('');
    expect(fixture.nativeElement.querySelector('.form-feedback.success')).not.toBeNull();
  });

  it('keeps the input and shows an error when sending fails', () => {
    http.sendContactMessage.and.returnValue(throwError(() => new Error('500')));
    component.contactForm.setValue(valid);
    submit();

    expect(component.hasSubmitError()).toBeTrue();
    expect(component.isSubmitting()).toBeFalse();
    expect(component.contactForm.enabled).toBeTrue();
    expect(component.contactForm.getRawValue()).toEqual(valid);
  });
});
