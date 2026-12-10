import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroupDirective, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { GenericDialogComponent, GenericDialogData } from './components/dialog/dialog.component';
import { FieldErrorComponent } from './components/form-field-error/form-field-error.component';
import { FooterComponent } from './components/footer/footer.component';
import { TabsComponent } from './components/tabs/tabs.component';
import { TextPageComponent } from './components/text-page/text-page.component';
import { UnderConstructionComponent } from './components/under-construction/under-construction.component';
import { AtmosphericCardDirective } from './directives/atmospheric-card.directive';
import { MarkdownPipe } from './pipes/markdown.pipe';
import { OnSubmitErrorStateMatcher } from './onSubmitErrorStateMatcher';

const translateProviders = [provideTranslateService()];

describe('GenericDialogComponent', () => {
  const render = (data: GenericDialogData) => {
    TestBed.configureTestingModule({
      imports: [GenericDialogComponent],
      providers: [
        ...translateProviders,
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close: jasmine.createSpy('close') } },
      ],
    });
    const fixture = TestBed.createComponent(GenericDialogComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('renders plain text in alert mode', () => {
    const el = render({ title: 'Hi', content: '<b>x</b>' });
    expect(el.querySelector('h2')?.textContent).toContain('Hi');
    expect(el.querySelector('p')?.textContent).toBe('<b>x</b>');
    const buttons = el.querySelectorAll('button');
    expect(buttons.length).toBe(1);
    expect(buttons[0].textContent).toContain('OK');
  });

  it('renders HTML content and a cancel button', () => {
    const el = render({
      title: 'Terms',
      content: '<b>bold</b>',
      isHtml: true,
      confirmText: 'Accept',
      cancelText: 'Decline',
      confirmColor: 'warn',
    });
    expect(el.querySelector('b')?.textContent).toBe('bold');
    const labels = Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim());
    expect(labels).toEqual(['Decline', 'Accept']);
  });
});

@Component({
  standalone: true,
  imports: [FieldErrorComponent],
  template: `<app-field-error [control]="control" />`,
})
class FieldErrorHost {
  control: FormControl | null = new FormControl('', [
    Validators.required,
    Validators.email,
    Validators.minLength(5),
  ]);
}

describe('FieldErrorComponent', () => {
  let fixture: ComponentFixture<FieldErrorHost>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [FieldErrorHost], providers: translateProviders });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      ERRORS: { REQUIRED: 'required', EMAIL: 'bad email', MINLENGTH: 'min {{requiredLength}}' },
    });
    translate.use('en');
    fixture = TestBed.createComponent(FieldErrorHost);
  });

  const text = () => (fixture.nativeElement as HTMLElement).textContent?.trim();

  // Each state gets a fresh render: the component is OnPush (Angular 22 default), so it
  // does not re-render when the same control's errors change.
  const renderWith = (value: string) => {
    fixture.componentInstance.control!.setValue(value);
    fixture.detectChanges();
    return text();
  };

  it('shows "required" for an empty value', () => {
    expect(renderWith('')).toBe('required');
  });

  it('shows email and minlength errors', () => {
    const shown = renderWith('ab');
    expect(shown).toContain('bad email');
    expect(shown).toContain('min 5');
    expect(shown).not.toContain('required');
  });

  it('renders nothing for a valid value', () => {
    expect(renderWith('a@b.co')).toBe('');
  });

  it('renders nothing without a control', () => {
    fixture.componentInstance.control = null;
    fixture.detectChanges();
    expect(text()).toBe('');
  });
});

describe('FooterComponent', () => {
  it('renders links to volunteering, local organisations, contact, the privacy policy and the terms', () => {
    TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [...translateProviders, provideRouter([])],
    });
    const fixture = TestBed.createComponent(FooterComponent);
    fixture.detectChanges();
    const links = [...fixture.nativeElement.querySelectorAll('a[href]')].map(
      (a: HTMLAnchorElement) => a.getAttribute('href'),
    );
    expect(links).toEqual(
      jasmine.arrayContaining([
        '/volunteer',
        '/organization/branches',
        '/contact',
        '/privacy',
        '/terms',
      ]),
    );
  });
});

describe('TabsComponent', () => {
  it('marks the active tab, shows counts and emits clicks', () => {
    TestBed.configureTestingModule({ imports: [TabsComponent], providers: translateProviders });
    const fixture = TestBed.createComponent(TabsComponent);
    fixture.componentRef.setInput('tabs', [
      { key: 'all', label: 'All', count: 3 },
      { key: 'news', label: 'News' },
    ]);
    fixture.componentRef.setInput('activeTab', 'all');
    fixture.componentRef.setInput('appearance', 'soft');
    fixture.componentRef.setInput('ariaLabel', 'Filter');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const emitted = jasmine.createSpy('emitted');
    fixture.componentInstance.activeTabChange.subscribe(emitted);
    const buttons = el.querySelectorAll('button');

    expect(el.querySelector('.tabs')?.classList).toContain('soft');
    expect(el.querySelector('.tabs')?.getAttribute('aria-label')).toBe('Filter');
    expect(buttons[0].textContent).toContain('(3)');
    expect(buttons[1].textContent).not.toContain('(');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].classList).not.toContain('active');

    buttons[1].click();
    expect(emitted).toHaveBeenCalledWith('news');
  });
});

describe('TextPageComponent', () => {
  it('renders only the provided sections', () => {
    TestBed.configureTestingModule({ imports: [TextPageComponent], providers: translateProviders });
    const fixture = TestBed.createComponent(TextPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')).toBeNull();
    expect(el.querySelector('ol')).toBeNull();

    fixture.componentRef.setInput('titleKey', 'T');
    fixture.componentRef.setInput('greetingKey', 'G');
    fixture.componentRef.setInput('listKeys', ['L1', 'L2']);
    fixture.componentRef.setInput('paragraphKeys', ['P1']);
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toBe('T');
    expect(el.querySelector('.greeting')?.textContent).toBe('G');
    expect(el.querySelectorAll('li').length).toBe(2);
    expect(el.querySelectorAll('article > p').length).toBe(2);
  });
});

describe('UnderConstructionComponent', () => {
  afterEach(() => localStorage.removeItem('language'));

  const create = () => {
    TestBed.configureTestingModule({
      imports: [UnderConstructionComponent],
      providers: translateProviders,
    });
    const fixture = TestBed.createComponent(UnderConstructionComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('starts in the language the app chose from the address', () => {
    TestBed.configureTestingModule({
      imports: [UnderConstructionComponent],
      providers: translateProviders,
    });
    TestBed.inject(TranslateService).use('en');
    const fixture = TestBed.createComponent(UnderConstructionComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.currentLanguage).toBe('en');
  });

  it('falls back to Macedonian and switches languages', () => {
    const component = create();
    expect(component.currentLanguage).toBe('mk');

    component.setLanguage('sr');
    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('sr');
    expect(component.currentLanguage).toBe('sr');
  });
});

@Component({
  standalone: true,
  imports: [AtmosphericCardDirective],
  template: `<div
    appAtmosphericCard
    style="position:fixed;left:10px;top:20px;width:100px;height:100px"
  ></div>`,
})
class CardHost {}

describe('AtmosphericCardDirective', () => {
  it('exposes the pointer position as CSS variables', () => {
    TestBed.configureTestingModule({ imports: [CardHost] });
    const fixture = TestBed.createComponent(CardHost);
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('div') as HTMLElement;
    const rect = card.getBoundingClientRect();

    card.dispatchEvent(
      new MouseEvent('mousemove', { clientX: rect.left + 15, clientY: rect.top + 25 }),
    );

    expect(card.style.getPropertyValue('--mouse-x')).toBe('15px');
    expect(card.style.getPropertyValue('--mouse-y')).toBe('25px');
  });
});

describe('MarkdownPipe', () => {
  const pipe = new MarkdownPipe();

  it('converts markdown with GFM line breaks', () => {
    const html = pipe.transform('**bold**\nline');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<br>');
  });

  it('returns an empty string for empty input', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('')).toBe('');
  });
});

describe('OnSubmitErrorStateMatcher', () => {
  const matcher = new OnSubmitErrorStateMatcher();
  const form = (submitted: boolean) => ({ submitted }) as FormGroupDirective;

  it('only reports invalid controls that were touched, edited or submitted', () => {
    const control = new FormControl('', Validators.required);
    expect(matcher.isErrorState(control, null)).toBeFalse();
    expect(matcher.isErrorState(control, form(true))).toBeTrue();

    control.markAsTouched();
    expect(matcher.isErrorState(control, form(false))).toBeTrue();

    control.setValue('ok');
    expect(matcher.isErrorState(control, form(true))).toBeFalse();
    expect(matcher.isErrorState(null, form(true))).toBeFalse();
  });
});
