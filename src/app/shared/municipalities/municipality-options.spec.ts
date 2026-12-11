import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { HttpService } from '@src/app/services/http.service';
import { MunicipalityOptions } from './municipality-options';

describe('MunicipalityOptions', () => {
  const list = [
    { code: 'stip', mk: 'Штип', sr: 'Штип', en: 'Štip' },
    { code: 'gevgelija', mk: 'Гевгелија', sr: 'Ђевђелија', en: 'Gevgelija' },
    { code: 'aerodrom', mk: 'Аеродром', sr: 'Аеродром', en: 'Aerodrom' },
  ];

  function create(response = of(list)) {
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService(),
        { provide: HttpService, useValue: { getMunicipalities: () => response } },
      ],
    });
    return {
      options: TestBed.inject(MunicipalityOptions),
      translate: TestBed.inject(TranslateService),
    };
  }

  it('names and sorts the municipalities in the page language', () => {
    const { options, translate } = create();
    translate.use('mk');
    expect(options.options().map((o) => o.label)).toEqual(['Аеродром', 'Гевгелија', 'Штип']);
    translate.use('sr');
    expect(options.label('gevgelija')).toBe('Ђевђелија');
    translate.use('en');
    expect(options.options().map((o) => o.code)).toEqual(['aerodrom', 'gevgelija', 'stip']);
    expect(options.label('nope')).toBe('');
  });

  it('offers nothing when the list cannot be loaded', () => {
    const { options } = create(throwError(() => new Error('down')));
    expect(options.options()).toEqual([]);
  });
});
