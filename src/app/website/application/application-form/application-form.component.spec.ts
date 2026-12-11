import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { HttpService } from '@src/app/services/http.service';
import { ApplicationFormComponent, CYRILLIC_FIELDS } from './application-form.component';

describe('ApplicationFormComponent Cyrillic names', () => {
  let component: ApplicationFormComponent;

  const lastName = CYRILLIC_FIELDS.find((field) => field.source === 'lastName')!;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ApplicationFormComponent],
      providers: [
        provideTranslateService(),
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { url: of([]) } },
        { provide: HttpService, useValue: { getMunicipalities: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(ApplicationFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const form = () => component.applicationForm;

  it('fills the Cyrillic names from the typed Latin names', () => {
    form().patchValue({ firstName: 'Bojan', lastName: 'Antic' });

    expect(form().value.firstNameCyrillic).toBe('Бојан');
    expect(form().value.lastNameCyrillic).toBe('Антиќ');
    expect(form().value.firstName).toBe('Bojan');
    expect(form().value.lastName).toBe('Antic');
    expect(component.showCyrillicPreview()).toBe(true);
  });

  it('offers the alternatives of a guess', () => {
    form().patchValue({ lastName: 'Antic' });

    expect(component.cyrillicState().lastNameCyrillic?.suggestions).toEqual(['Антиц']);
  });

  it('keeps a manual correction when the typed name changes', () => {
    form().patchValue({ lastName: 'Antic' });
    form().controls['lastNameCyrillic'].setValue('Антиц');
    form().patchValue({ lastName: 'Antica' });

    expect(form().value.lastNameCyrillic).toBe('Антиц');
    expect(component.cyrillicState().lastNameCyrillic?.manual).toBe(true);
  });

  it('applies a suggestion and can restore the automatic result', () => {
    form().patchValue({ lastName: 'Antic' });
    component.useCyrillicSuggestion(lastName, 'Антиц');

    expect(form().value.lastNameCyrillic).toBe('Антиц');
    expect(component.cyrillicState().lastNameCyrillic?.manual).toBe(true);

    component.resetCyrillic(lastName);

    expect(form().value.lastNameCyrillic).toBe('Антиќ');
    expect(component.cyrillicState().lastNameCyrillic?.manual).toBe(false);
  });

  it('converts the other free-text fields but not email or phone', () => {
    form().patchValue({
      address: 'Goce Delcev 12',
      profession: 'Vozac',
      email: 'bojan@example.com',
      phoneNumber: '070123456',
    });

    expect(form().value.addressCyrillic).toBe('Гоце Делчев 12');
    // The municipality is chosen from a list, not converted.
    expect('municipalityCyrillic' in form().value).toBe(false);
    expect(form().value.professionCyrillic).toBe('Возач');
    expect(form().value.email).toBe('bojan@example.com');
    expect('emailCyrillic' in form().value).toBe(false);
    expect('phoneNumberCyrillic' in form().value).toBe(false);
  });

  it('requires the Cyrillic value only where the typed value is required', () => {
    expect(form().controls['addressCyrillic'].hasError('required')).toBe(true);
    expect(form().controls['employerCyrillic'].hasError('required')).toBe(false);
  });

  it('needs no preview for names typed in Cyrillic', () => {
    form().patchValue({ firstName: 'Јован', lastName: 'Петровиќ' });

    expect(component.showCyrillicPreview()).toBe(false);
    expect(form().value.firstNameCyrillic).toBe('Јован');
    expect(form().value.lastNameCyrillic).toBe('Петровиќ');
  });
});
