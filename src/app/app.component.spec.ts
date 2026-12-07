import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideTranslateService()],
    }).compileComponents();
  });

  afterEach(() => (document.documentElement.lang = 'mk'));

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it(`should have as title 'frontend'`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance.title).toEqual('frontend');
  });

  it('should render the router outlet', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });

  it('keeps <html lang> in step with the site language', () => {
    TestBed.createComponent(AppComponent);
    const translate = TestBed.inject(TranslateService);

    translate.setTranslation('sr', {});
    translate.use('sr');
    expect(document.documentElement.lang).toBe('sr');

    translate.setTranslation('en', {});
    translate.use('en');
    expect(document.documentElement.lang).toBe('en');
  });
});
