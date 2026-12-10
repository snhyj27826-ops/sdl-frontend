import { ChangeDetectionStrategy, Component, inject, signal, ViewChild } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroupDirective,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import {
  HttpService,
  VOLUNTEER_INTERESTS,
  VolunteerInterest,
} from '@src/app/services/http.service';

// Same rules as the backend.
export const PHONE_PATTERN = /^\+?[0-9][0-9 ()/-]{5,38}$/;

function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value?.trim() ? null : { required: true };
}

// Surrounding spaces are fine; the backend trims them too.
function phone(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value?.trim();
  return !value || PHONE_PATTERN.test(value) ? null : { pattern: true };
}

@Component({
  selector: 'app-volunteer',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './volunteer.component.html',
  styleUrls: ['../contact/contact.component.scss', './volunteer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VolunteerComponent {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpService);
  private readonly translate = inject(TranslateService);

  @ViewChild(FormGroupDirective) private formDirective!: FormGroupDirective;

  protected readonly interestOptions = VOLUNTEER_INTERESTS;
  protected readonly isSubmitting = signal(false);
  protected readonly hasSubmitted = signal(false);
  protected readonly hasSubmitError = signal(false);
  protected readonly interests = signal<VolunteerInterest[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [notBlank, Validators.maxLength(100)]],
    municipality: ['', [notBlank, Validators.maxLength(100)]],
    phone: ['', [notBlank, phone]],
    email: ['', [notBlank, Validators.email, Validators.maxLength(254)]],
    message: ['', [Validators.maxLength(2000)]],
    consent: [false, [Validators.requiredTrue]],
  });

  protected toggleInterest(interest: VolunteerInterest, checked: boolean): void {
    this.interests.update((list) =>
      checked ? [...list, interest] : list.filter((item) => item !== interest),
    );
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const lang = this.translate.getCurrentLang() || this.translate.getFallbackLang() || 'mk';

    this.isSubmitting.set(true);
    this.hasSubmitted.set(false);
    this.hasSubmitError.set(false);
    this.form.disable();

    this.http
      .signUpVolunteer({
        ...value,
        phone: value.phone.trim(),
        interests: this.interests(),
        locale: ['mk', 'sr', 'en'].includes(lang) ? lang : 'mk',
      })
      .subscribe({
        next: () => {
          this.form.enable();
          this.formDirective.resetForm();
          this.interests.set([]);
          this.isSubmitting.set(false);
          this.hasSubmitted.set(true);
        },
        error: () => {
          this.form.enable();
          this.isSubmitting.set(false);
          this.hasSubmitError.set(true);
        },
      });
  }
}
