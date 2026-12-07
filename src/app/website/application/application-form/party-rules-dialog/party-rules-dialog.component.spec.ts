import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject } from 'rxjs';

import { PartyRulesDialogComponent, PartyRulesDialogData } from './party-rules-dialog.component';
import { HttpService } from '@src/app/services/http.service';

describe('PartyRulesDialogComponent', () => {
  let http: jasmine.SpyObj<HttpService>;
  let response: Subject<Blob>;

  const create = (data: PartyRulesDialogData) => {
    response = new Subject();
    http = jasmine.createSpyObj('HttpService', ['previewPartyRules']);
    http.previewPartyRules.and.returnValue(response);
    TestBed.configureTestingModule({
      imports: [PartyRulesDialogComponent],
      providers: [
        provideTranslateService(),
        { provide: HttpService, useValue: http },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    });
    const fixture = TestBed.createComponent(PartyRulesDialogComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    spyOn(URL, 'createObjectURL').and.returnValue('blob:preview');
    spyOn(URL, 'revokeObjectURL');
  });

  it('requests a preview with the applicant names and signature', () => {
    const signature = { type: 'drawn' as const, dataUrl: 'data:x' };
    create({
      firstName: 'Jovan',
      lastName: 'Petrovic',
      firstNameCyrillic: 'Јован',
      handwrittenSignature: signature,
    });

    expect(http.previewPartyRules).toHaveBeenCalledWith(
      jasmine.objectContaining({
        firstName: 'Jovan',
        lastName: 'Petrovic',
        firstNameCyrillic: 'Јован',
        handwrittenSignature: signature,
      }),
    );
  });

  it('sends no signature when it is null', () => {
    create({ handwrittenSignature: null });
    expect(http.previewPartyRules.calls.mostRecent().args[0]).toEqual(
      jasmine.objectContaining({ handwrittenSignature: undefined }),
    );
  });

  it('shows the PDF and revokes the blob URL on close', () => {
    const fixture = create({});
    const component = fixture.componentInstance;
    expect(component.isLoading()).toBeTrue();

    response.next(new Blob(['%PDF']));
    expect(component.isLoading()).toBeFalse();
    expect(component.rawPdfUrl()).toBe('blob:preview');
    expect(component.pdfUrl()).not.toBeNull();

    fixture.destroy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });

  it('shows an error when the preview fails', () => {
    spyOn(console, 'error');
    const fixture = create({});
    response.error(new Error('400'));

    expect(fixture.componentInstance.hasError()).toBeTrue();
    expect(fixture.componentInstance.isLoading()).toBeFalse();
    fixture.destroy();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });
});
