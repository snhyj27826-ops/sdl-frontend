import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';
import { HttpService } from '@src/app/services/http.service';
import { ApplicationFormComponent, CYRILLIC_NAME_FIELDS } from './application-form.component';

describe('ApplicationFormComponent Cyrillic names', () => {
  let component: ApplicationFormComponent;

  const lastName = CYRILLIC_NAME_FIELDS.find((field) => field.source === 'lastName')!;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ApplicationFormComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { url: of([]) } },
        { provide: HttpService, useValue: {} },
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

  it('needs no preview for names typed in Cyrillic', () => {
    form().patchValue({ firstName: 'Јован', lastName: 'Петровиќ' });

    expect(component.showCyrillicPreview()).toBe(false);
    expect(form().value.firstNameCyrillic).toBe('Јован');
    expect(form().value.lastNameCyrillic).toBe('Петровиќ');
  });
});
