import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { MatError, MatFormField, MatInput } from '@angular/material/input';
import { MatCard } from '@angular/material/card';
import { MatCheckbox } from '@angular/material/checkbox';
import { ActivatedRoute } from '@angular/router';
import { UtilsService } from '@src/app/services/utils.service';
import { MatButton } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { SignatureFieldComponent } from './signature-field/signature-field.component';
import { email } from '@angular/forms/signals';
import { FieldErrorComponent } from '@src/app/shared/components/form-field-error/form-field-error.component';
import { ErrorStateMatcher } from '@angular/material/core';
import { OnSubmitErrorStateMatcher } from '@src/app/shared/onSubmitErrorStateMatcher';
import { MatDialog } from '@angular/material/dialog';
import { PartyRulesDialogComponent } from './party-rules-dialog/party-rules-dialog.component';
import { HttpService } from '@src/app/services/http.service';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatSuffix } from '@angular/material/form-field';
import { MatTooltip } from '@angular/material/tooltip';
import {
  containsLatin,
  suggestAlternatives,
  transliterateMacedonian,
} from '@src/app/shared/utils/transliteration/macedonian-transliteration';

type NameField = 'firstName' | 'fathersName' | 'lastName';
type CyrillicNameTarget = `${NameField}Cyrillic`;

export interface CyrillicNameField {
  source: NameField;
  target: CyrillicNameTarget;
  fieldType: 'firstName' | 'lastName';
  label: string;
}

export interface CyrillicNameState {
  visible: boolean;
  manual: boolean;
  suggestions: string[];
}

// Each typed name gets an editable Cyrillic counterpart, which is what the
// generated documents use. The typed names are submitted unchanged.
export const CYRILLIC_NAME_FIELDS: readonly CyrillicNameField[] = [
  {
    source: 'firstName',
    target: 'firstNameCyrillic',
    fieldType: 'firstName',
    label: 'APPLICATION_FORM_FIRST_NAME_CYRILLIC',
  },
  {
    source: 'fathersName',
    target: 'fathersNameCyrillic',
    fieldType: 'firstName',
    label: 'APPLICATION_FORM_FATHERS_NAME_CYRILLIC',
  },
  {
    source: 'lastName',
    target: 'lastNameCyrillic',
    fieldType: 'lastName',
    label: 'APPLICATION_FORM_LAST_NAME_CYRILLIC',
  },
];

@Component({
  selector: 'app-application-form',
  templateUrl: './application-form.component.html',
  styleUrls: ['./application-form.component.scss'],
  standalone: true,
  providers: [{ provide: ErrorStateMatcher, useClass: OnSubmitErrorStateMatcher }],
  imports: [
    MatIcon,
    ReactiveFormsModule,
    MatFormField,
    MatCard,
    MatCheckbox,
    MatInput,
    MatButton,
    MatIconButton,
    MatSuffix,
    MatTooltip,
    SignatureFieldComponent,
    TranslatePipe,
    MatError,
    FieldErrorComponent,
  ],
})
export class ApplicationFormComponent implements OnInit {
  private dialog = inject(MatDialog);
  public isLoginPage = false;
  public applicationForm: FormGroup;
  public readonly isSubmitted = signal(false);
  public readonly hasSubmitted = signal(false);
  public readonly hasSubmitError = signal(false);

  public readonly cyrillicFields = CYRILLIC_NAME_FIELDS;
  public readonly showCyrillicPreview = signal(false);
  public readonly cyrillicState = signal<Partial<Record<CyrillicNameTarget, CyrillicNameState>>>(
    {},
  );
  // Cyrillic fields the applicant edited; these no longer follow the typed name.
  private readonly manualCyrillic = new Set<CyrillicNameTarget>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private utils: UtilsService,
    private http: HttpService,
  ) {
    this.applicationForm = this.fb.group({
      firstName: ['', Validators.required],
      fathersName: [''],
      lastName: ['', Validators.required],
      firstNameCyrillic: ['', Validators.required],
      fathersNameCyrillic: [''],
      lastNameCyrillic: ['', Validators.required],
      embg: ['', Validators.pattern('^[0-9]{13}$')],
      idCardNumber: ['', Validators.pattern('^[A-Za-z]\\d{7}$')],
      address: ['', Validators.required],
      municipality: ['', Validators.required],
      phoneNumber: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      education: ['', Validators.required],
      profession: ['', Validators.required],
      employer: [''],
      workPosition: [''],
      employerCompanyName: ['', Validators.required],
      nameDay: [''],
      handwrittenSignature: [null, Validators.required],
      consent: [false, Validators.requiredTrue],
    });

    for (const field of CYRILLIC_NAME_FIELDS) {
      this.applicationForm.controls[field.source].valueChanges
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.syncCyrillic(field));
      this.applicationForm.controls[field.target].valueChanges
        .pipe(takeUntilDestroyed())
        .subscribe((value: string | null) => this.onCyrillicEdited(field, value ?? ''));
    }
  }

  public useCyrillicSuggestion(field: CyrillicNameField, suggestion: string): void {
    const control = this.applicationForm.controls[field.target];
    control.setValue(suggestion);
    control.markAsDirty();
  }

  public resetCyrillic(field: CyrillicNameField): void {
    this.manualCyrillic.delete(field.target);
    this.syncCyrillic(field);
  }

  private syncCyrillic(field: CyrillicNameField): void {
    if (!this.manualCyrillic.has(field.target)) {
      this.applicationForm.controls[field.target].setValue(this.autoCyrillic(field), {
        emitEvent: false,
      });
    }
    this.refreshCyrillicState();
  }

  private onCyrillicEdited(field: CyrillicNameField, value: string): void {
    // Clearing the field or typing exactly the automatic result hands it back
    // to the automatic conversion.
    if (value.trim() && value.trim() !== this.autoCyrillic(field)) {
      this.manualCyrillic.add(field.target);
    } else {
      this.manualCyrillic.delete(field.target);
    }
    this.refreshCyrillicState();
  }

  private autoCyrillic(field: CyrillicNameField): string {
    return transliterateMacedonian(this.applicationForm.controls[field.source].value, {
      fieldType: field.fieldType,
    }).trim();
  }

  private refreshCyrillicState(): void {
    const value = this.applicationForm.getRawValue();
    const state: Partial<Record<CyrillicNameTarget, CyrillicNameState>> = {};

    for (const field of CYRILLIC_NAME_FIELDS) {
      const source: string = value[field.source] ?? '';
      const manual = this.manualCyrillic.has(field.target);
      state[field.target] = {
        visible: !!source.trim() || !!(value[field.target] ?? '').trim(),
        manual,
        suggestions: manual
          ? []
          : suggestAlternatives(source, { fieldType: field.fieldType }).map((s) => s.trim()),
      };
    }

    this.cyrillicState.set(state);
    // Names typed in Cyrillic need no preview; their Cyrillic value is a copy.
    this.showCyrillicPreview.set(
      CYRILLIC_NAME_FIELDS.some(
        (field) => containsLatin(value[field.source]) || this.manualCyrillic.has(field.target),
      ),
    );
  }

  ngOnInit(): void {
    this.route.url.subscribe((urlSegment) => {
      this.isLoginPage = urlSegment[0]?.path === 'login';
    });
  }

  public openTermsDialog(): void {
    const {
      firstName,
      fathersName,
      lastName,
      firstNameCyrillic,
      fathersNameCyrillic,
      lastNameCyrillic,
      handwrittenSignature,
    } = this.applicationForm.getRawValue();

    const dialogRef = this.dialog.open(PartyRulesDialogComponent, {
      width: '900px',
      maxWidth: '95vw',
      disableClose: false,
      data: {
        firstName,
        fathersName,
        lastName,
        firstNameCyrillic,
        fathersNameCyrillic,
        lastNameCyrillic,
        handwrittenSignature,
      },
    });

    dialogRef.afterClosed().subscribe((accepted: boolean) => {
      if (accepted) {
        // Set the form control value to true and mark as dirty/touched
        const consentControl = this.applicationForm.get('consent');
        consentControl?.setValue(true);
        consentControl?.markAsDirty();
        consentControl?.markAsTouched();
      }
    });
  }

  public onSubmit(): void {
    if (this.applicationForm.invalid || this.isSubmitted() || this.hasSubmitted()) {
      return;
    }

    this.isSubmitted.set(true);
    this.hasSubmitError.set(false);

    this.http
      .createApplication(this.applicationForm.getRawValue())
      .pipe(finalize(() => this.isSubmitted.set(false)))
      .subscribe({
        next: () => this.hasSubmitted.set(true),
        error: (error) => {
          console.error('Application submission failed', error);
          this.hasSubmitError.set(true);
        },
      });
  }

  protected readonly email = email;
}
