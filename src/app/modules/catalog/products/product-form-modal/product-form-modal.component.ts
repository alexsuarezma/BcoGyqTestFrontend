import { ChangeDetectionStrategy, Component, OnInit, inject, output, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators, FormControl } from '@angular/forms';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { readProblem } from '@shared/api/problem-details';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsFormFieldComponent } from '@shared/design-system/form-field/ds-form-field.component';
import { DsInputComponent } from '@shared/design-system/input/ds-input.component';
import { DsModalFooterComponent } from '@shared/design-system/modal/ds-modal-footer.component';
import { DsModalHeaderComponent } from '@shared/design-system/modal/ds-modal-header.component';
import { DsOption, DsSelectComponent } from '@shared/design-system/select/ds-select.component';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { Category } from '../../categories/category.models';
import { Product, ProductInput } from '../product.models';
import { ProductsService } from '../products.service';

const notBlank = ({ value }: AbstractControl): ValidationErrors | null => (value.trim() ? null : { required: true });

/** El importe no puede tener más de 2 decimales. */
const twoDecimals = ({ value }: AbstractControl): ValidationErrors | null =>
  value === null || Number(value.toFixed(2)) === value ? null : { decimals: true };

const wholeNumber = ({ value }: AbstractControl): ValidationErrors | null =>
  value === null || Number.isInteger(value) ? null : { integer: true };

/** Crear (`product` en `null`) o editar un producto. */
@Component({
  selector: 'app-product-form-modal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DsFormFieldComponent,
    DsInputComponent,
    DsModalFooterComponent,
    DsModalHeaderComponent,
    DsSelectComponent
  ],
  templateUrl: './product-form-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'close()' }
})
export class ProductFormModalComponent implements OnInit {
  private readonly products = inject(ProductsService);
  private readonly notify = inject(DsNotifyService);
  private readonly modal = inject(BsModalRef);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly i18n = inject(DsLocalizer);

  /** Los pone quien abre el modal (`initialState`). */
  product: Product | null = null;
  categories: Category[] = [];

  readonly saved = output<Product>();
  /** El producto ya no existe; lleva el mensaje a mostrar. */
  readonly missing = output<string>();

  readonly saving = signal(false);
  options: DsOption[] = [];

  readonly form = this.fb.group({
    code: ['', [notBlank, Validators.maxLength(20)]],
    categoryId: new FormControl<number | null>(null, Validators.required),
    name: ['', [notBlank, Validators.maxLength(120)]],
    description: ['', Validators.maxLength(500)],
    price: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01), Validators.max(999999.99), twoDecimals]),
    stock: new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(999999), wholeNumber])
  });

  ngOnInit(): void {
    this.options = this.categories.map((c) => ({ value: c.id, label: c.name }));
    if (this.product) {
      const { code, name, description, price, stock, category } = this.product;
      this.form.setValue({ code, name, description: description ?? '', price, stock, categoryId: category.id });
    }
  }

  close(): void {
    if (!this.saving()) {
      this.modal.hide();
    }
  }

  save(): void {
    if (this.saving()) {
      return;
    }
    // Quita los errores del servidor de un intento anterior.
    Object.values(this.form.controls).forEach((control) => control.updateValueAndValidity());
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const input: ProductInput = {
      code: value.code.trim(),
      name: value.name.trim(),
      description: value.description.trim() || null,
      price: value.price!,
      stock: value.stock!,
      categoryId: value.categoryId!
    };
    this.saving.set(true);
    const request = this.product ? this.products.update(this.product.id, input) : this.products.create(input);
    request.subscribe({
      next: (product) => {
        this.saved.emit(product);
        this.modal.hide();
      },
      error: (error) => {
        this.saving.set(false);
        this.handle(error);
      }
    });
  }

  private handle(error: unknown): void {
    const { status, detail, errors } = readProblem(error);
    const message = detail || this.i18n.l('UnexpectedError');

    if (status === 404) {
      this.missing.emit(message);
      this.modal.hide();
      return;
    }
    // 409: el código ya lo tiene otro producto.
    const fieldErrors: Record<string, string[]> = status === 409 ? { code: [message] } : errors;
    let shown = false;
    for (const [field, control] of Object.entries(this.form.controls)) {
      if (fieldErrors[field]?.length) {
        control.setErrors({ server: fieldErrors[field][0] });
        shown = true;
      }
    }
    if (!shown) {
      void this.notify.error(message);
    }
  }
}
