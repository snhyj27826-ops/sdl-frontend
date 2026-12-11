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
import { MatOption, MatSelect } from '@angular/material/select';
import { MunicipalityOptions } from '@src/app/shared/municipalities/municipality-options';
import {
  containsLatin,
  suggestAlternatives,
  TransliterationFieldType,
  transliterateMacedonian,
} from '@src/app/shared/utils/transliteration/macedonian-transliteration';

type CyrillicSourceField =
  | 'firstName'
  | 'fathersName'
  | 'lastName'
  | 'address'
  | 'education'
  | 'profession'
  | 'employer'
  | 'workPosition'
  | 'employerCompanyName'
  | 'nameDay';
type CyrillicTargetField = `${CyrillicSourceField}Cyrillic`;

export interface CyrillicField {
  source: CyrillicSourceField;
  target: CyrillicTargetField;
  fieldType: TransliterationFieldType;
  required: boolean;
  label: string;
}

export interface CyrillicFieldState {
  visible: boolean;
  manual: boolean;
  suggestions: string[];
}

const cyrillicField = (
  source: CyrillicSourceField,
  fieldType: TransliterationFieldType,
  label: string,
  required = false,
): CyrillicField => ({ source, target: `${source}Cyrillic`, fieldType, required, label });

// Every free-text field gets an editable Cyrillic counterpart, which is what
// the generated documents use; the typed values are submitted unchanged.
// The municipality is chosen from a list, and the server prints its name.
// Email, phone, EMBG and the ID card number are not converted.
// Mirrors CYRILLIC_FIELDS in sdl-backend (application-form/cyrillic-fields.ts).
export const CYRILLIC_FIELDS: readonly CyrillicField[] = [
  cyrillicField('firstName', 'firstName', 'APPLICATION_FORM_FIRST_NAME', true),
  cyrillicField('fathersName', 'firstName', 'APPLICATION_FORM_FATHERS_NAME'),
  cyrillicField('lastName', 'lastName', 'APPLICATION_FORM_LAST_NAME', true),
  cyrillicField('address', 'text', 'APPLICATION_FORM_ADDRESS', true),
  cyrillicField('education', 'text', 'APPLICATION_FORM_EDUCATION', true),
  cyrillicField('profession', 'text', 'APPLICATION_FORM_PROFESSION', true),
  cyrillicField('employer', 'text', 'APPLICATION_FORM_EMPLOYER_NAME'),
  cyrillicField('workPosition', 'text', 'APPLICATION_FORM_POSITION'),
  cyrillicField('employerCompanyName', 'text', 'APPLICATION_FORM_COMPANY_NAME', true),
  cyrillicField('nameDay', 'text', 'APPLICATION_FORM_NAME_DAY'),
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
    MatSelect,
    MatOption,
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

  public readonly cyrillicFields = CYRILLIC_FIELDS;
  protected readonly municipalities = inject(MunicipalityOptions);
  public readonly showCyrillicPreview = signal(false);
  public readonly cyrillicState = signal<Partial<Record<CyrillicTargetField, CyrillicFieldState>>>(
    {},
  );
  // Cyrillic fields the applicant edited; these no longer follow the typed value.
  private readonly manualCyrillic = new Set<CyrillicTargetField>();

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
      embg: ['', Validators.pattern('^[0-9]{13}$')],
      idCardNumber: ['', Validators.pattern('^[A-Za-z]\\d{7}$')],
      address: ['', Validators.required],
      municipalityCode: ['', Validators.required],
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
      ...Object.fromEntries(
        CYRILLIC_FIELDS.map((field) => [
          field.target,
          ['', field.required ? Validators.required : []],
        ]),
      ),
    });

    for (const field of CYRILLIC_FIELDS) {
      this.applicationForm.controls[field.source].valueChanges
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.syncCyrillic(field));
      this.applicationForm.controls[field.target].valueChanges
        .pipe(takeUntilDestroyed())
        .subscribe((value: string | null) => this.onCyrillicEdited(field, value ?? ''));
    }
  }

  public useCyrillicSuggestion(field: CyrillicField, suggestion: string): void {
    const control = this.applicationForm.controls[field.target];
    control.setValue(suggestion);
    control.markAsDirty();
  }

  public resetCyrillic(field: CyrillicField): void {
    this.manualCyrillic.delete(field.target);
    this.syncCyrillic(field);
  }

  private syncCyrillic(field: CyrillicField): void {
    if (!this.manualCyrillic.has(field.target)) {
      this.applicationForm.controls[field.target].setValue(this.autoCyrillic(field), {
        emitEvent: false,
      });
    }
    this.refreshCyrillicState();
  }

  private onCyrillicEdited(field: CyrillicField, value: string): void {
    // Clearing the field or typing exactly the automatic result hands it back
    // to the automatic conversion.
    if (value.trim() && value.trim() !== this.autoCyrillic(field)) {
      this.manualCyrillic.add(field.target);
    } else {
      this.manualCyrillic.delete(field.target);
    }
    this.refreshCyrillicState();
  }

  private autoCyrillic(field: CyrillicField): string {
    return transliterateMacedonian(this.applicationForm.controls[field.source].value, {
      fieldType: field.fieldType,
    }).trim();
  }

  private refreshCyrillicState(): void {
    const value = this.applicationForm.getRawValue();
    const state: Partial<Record<CyrillicTargetField, CyrillicFieldState>> = {};

    for (const field of CYRILLIC_FIELDS) {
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
    // Values typed in Cyrillic need no preview; their Cyrillic value is a copy.
    this.showCyrillicPreview.set(
      CYRILLIC_FIELDS.some(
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

    const value = this.applicationForm.getRawValue();
    this.http
      .createApplication({
        ...value,
        // The name the applicant saw; the PDF gets the official Macedonian one.
        municipality: this.municipalities.label(value.municipalityCode),
      })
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
