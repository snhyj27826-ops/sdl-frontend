import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, UrlSegment } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject, of } from 'rxjs';

import { ApplicationFormComponent } from './application-form.component';
import { PartyRulesDialogComponent } from './party-rules-dialog/party-rules-dialog.component';
import { HttpService } from '@src/app/services/http.service';

describe('ApplicationFormComponent submission', () => {
  let component: ApplicationFormComponent;
  let http: jasmine.SpyObj<HttpService>;
  let dialog: jasmine.SpyObj<MatDialog>;
  let afterClosed: Subject<boolean>;

  const signature = { type: 'drawn' as const, dataUrl: 'data:image/png;base64,AAAA' };
  const fillValid = () =>
    component.applicationForm.patchValue({
      firstName: 'Јован',
      lastName: 'Петровиќ',
      embg: '0101990450001',
      idCardNumber: 'A1234567',
      address: 'Илинденска 1',
      municipalityCode: 'centar',
      phoneNumber: '070123456',
      email: 'jovan@example.com',
      education: 'Факултет',
      profession: 'Инженер',
      employerCompanyName: 'Фирма',
      handwrittenSignature: signature,
      consent: true,
    });

  beforeEach(() => {
    http = jasmine.createSpyObj('HttpService', ['createApplication', 'getMunicipalities']);
    http.getMunicipalities.and.returnValue(
      of([
        { code: 'centar', mk: 'Центар', sr: 'Центар', en: 'Centar' },
        { code: 'kumanovo', mk: 'Куманово', sr: 'Куманово', en: 'Kumanovo' },
      ]),
    );
    afterClosed = new Subject();
    dialog = jasmine.createSpyObj('MatDialog', ['open']);
    dialog.open.and.returnValue({ afterClosed: () => afterClosed } as never);

    TestBed.configureTestingModule({
      imports: [ApplicationFormComponent],
      providers: [
        provideTranslateService(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { url: of([new UrlSegment('login', {})]) } },
        { provide: HttpService, useValue: http },
      ],
    }).overrideProvider(MatDialog, { useValue: dialog });

    const fixture = TestBed.createComponent(ApplicationFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('needs a municipality from the list', () => {
    fillValid();
    component.applicationForm.patchValue({ municipalityCode: '' });
    expect(component.applicationForm.controls['municipalityCode'].hasError('required')).toBeTrue();
    component.onSubmit();
    expect(http.createApplication).not.toHaveBeenCalled();
  });

  it('reads the page type from the URL', () => {
    expect(component.isLoginPage).toBeTrue();
  });

  it('validates EMБГ and ID card formats', () => {
    fillValid();
    expect(component.applicationForm.valid).toBeTrue();

    component.applicationForm.patchValue({ embg: '123' });
    expect(component.applicationForm.controls['embg'].hasError('pattern')).toBeTrue();

    component.applicationForm.patchValue({ embg: '', idCardNumber: '12345678' });
    expect(component.applicationForm.controls['idCardNumber'].hasError('pattern')).toBeTrue();
  });

  it('does not submit an invalid form', () => {
    component.onSubmit();
    expect(http.createApplication).not.toHaveBeenCalled();
  });

  it('submits once and marks the application as sent', () => {
    const response = new Subject<unknown>();
    http.createApplication.and.returnValue(response);
    fillValid();

    component.onSubmit();
    component.onSubmit();
    expect(http.createApplication).toHaveBeenCalledTimes(1);
    expect(http.createApplication.calls.mostRecent().args[0]).toEqual(
      jasmine.objectContaining({
        firstName: 'Јован',
        firstNameCyrillic: 'Јован',
        municipalityCode: 'centar',
        municipality: 'Центар',
      }),
    );
    expect(component.isSubmitted()).toBeTrue();

    response.next({});
    response.complete();
    expect(component.isSubmitted()).toBeFalse();
    expect(component.hasSubmitted()).toBeTrue();

    component.onSubmit();
    expect(http.createApplication).toHaveBeenCalledTimes(1);
  });

  it('allows a retry after a failed submission', () => {
    spyOn(console, 'error');
    const response = new Subject<unknown>();
    http.createApplication.and.returnValue(response);
    fillValid();

    component.onSubmit();
    response.error(new Error('500'));
    expect(component.hasSubmitError()).toBeTrue();
    expect(component.isSubmitted()).toBeFalse();

    http.createApplication.and.returnValue(of({}));
    component.onSubmit();
    expect(component.hasSubmitError()).toBeFalse();
    expect(component.hasSubmitted()).toBeTrue();
  });

  describe('party rules dialog', () => {
    it('opens with the names and signature', () => {
      fillValid();
      component.applicationForm.patchValue({ consent: false });
      component.openTermsDialog();

      expect(dialog.open).toHaveBeenCalledWith(
        PartyRulesDialogComponent,
        jasmine.objectContaining({
          data: jasmine.objectContaining({
            firstName: 'Јован',
            lastNameCyrillic: 'Петровиќ',
            handwrittenSignature: signature,
          }),
        }),
      );
    });

    it('ticks consent when accepted', () => {
      component.openTermsDialog();
      afterClosed.next(true);
      const consent = component.applicationForm.controls['consent'];
      expect(consent.value).toBeTrue();
      expect(consent.dirty).toBeTrue();
      expect(consent.touched).toBeTrue();
    });

    it('leaves consent alone when dismissed', () => {
      component.openTermsDialog();
      afterClosed.next(false);
      expect(component.applicationForm.controls['consent'].value).toBeFalse();
    });
  });
});
