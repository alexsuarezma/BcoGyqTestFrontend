import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, switchMap, tap } from 'rxjs';
import { CartService } from '@app/modules/sales/cart/cart.service';
import { readProblem } from '@shared/api/problem-details';
import { Paged } from '@shared/api/paged';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsEmptyStateComponent } from '@shared/design-system/empty-state/ds-empty-state.component';
import { DsFormFieldComponent } from '@shared/design-system/form-field/ds-form-field.component';
import { DsInputComponent } from '@shared/design-system/input/ds-input.component';
import { DsPaginationComponent } from '@shared/design-system/pagination/ds-pagination.component';
import { DsProductCardComponent } from '@shared/design-system/product-card/ds-product-card.component';
import { DsOption, DsSelectComponent } from '@shared/design-system/select/ds-select.component';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { CategoriesService } from '../../categories/categories.service';
import { Product } from '../product.models';
import { ProductsService } from '../products.service';
import { NO_FILTERS, PAGE_SIZE, ProductFilters, readFilters, toQueryParams } from './product-filters';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DsEmptyStateComponent,
    DsFormFieldComponent,
    DsInputComponent,
    DsPaginationComponent,
    DsProductCardComponent,
    DsSelectComponent
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductListComponent {
  private readonly products = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly cart = inject(CartService);
  private readonly notify = inject(DsNotifyService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly i18n = inject(DsLocalizer);

  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({
    search: [''],
    categoryId: new FormControl<number | null>(null),
    minPrice: new FormControl<number | null>(null, Validators.min(0)),
    maxPrice: new FormControl<number | null>(null, Validators.min(0)),
    inStock: [false]
  });

  readonly pageSize = PAGE_SIZE;
  readonly skeletons = Array.from({ length: 8 }, (_, i) => i);

  readonly page = signal(1);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly result = signal<Paged<Product> | null>(null);
  readonly items = computed(() => this.result()?.items ?? []);
  readonly categories = signal<DsOption[]>([]);
  readonly categoriesFailed = signal(false);
  /** Productos que se están agregando. */
  readonly adding = signal<ReadonlySet<number>>(new Set());
  /** En móvil los filtros van plegados, salvo que la URL ya traiga alguno. */
  readonly filtersOpen = signal(false);

  private readonly reload$ = new BehaviorSubject<void>(undefined);

  constructor() {
    const initial = readFilters(this.route.snapshot.queryParamMap);
    this.filtersOpen.set(initial.categoryId !== null || initial.minPrice !== null || initial.maxPrice !== null || initial.inStock);
    this.loadCategories();

    combineLatest([this.route.queryParamMap, this.reload$])
      .pipe(
        map(([params]) => readFilters(params)),
        tap(({ page, ...filters }) => {
          this.form.reset(filters);
          this.page.set(page);
          this.loading.set(true);
          this.failed.set(false);
        }),
        // switchMap cancela la petición anterior: una respuesta vieja no pisa a la nueva.
        switchMap((query) =>
          this.products.list({ ...query, pageSize: PAGE_SIZE }).pipe(catchError(() => of(null)))
        ),
        takeUntilDestroyed()
      )
      .subscribe((result) => this.show(result));
  }

  search(): void {
    const { minPrice, maxPrice } = this.form.controls;
    // Quita el error de rango de un intento anterior.
    minPrice.updateValueAndValidity();
    maxPrice.updateValueAndValidity();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.filtersOpen.set(true);
      return;
    }

    const filters: ProductFilters = this.form.getRawValue();
    if (filters.minPrice !== null && filters.maxPrice !== null && filters.minPrice > filters.maxPrice) {
      maxPrice.setErrors({ server: this.i18n.l('MinPriceGreaterThanMax') });
      this.filtersOpen.set(true);
      return;
    }
    this.apply(toQueryParams(filters));
  }

  clear(): void {
    this.form.reset(NO_FILTERS);
    this.apply({});
  }

  goTo(page: number): void {
    this.apply(toQueryParams(readFilters(this.route.snapshot.queryParamMap), page));
  }

  retry(): void {
    if (!this.categories().length) {
      this.loadCategories();
    }
    this.reload$.next();
  }

  add(product: Product): void {
    if (this.adding().has(product.id)) {
      return;
    }
    this.setAdding(product.id, true);
    this.cart.add(product.id).subscribe({
      next: () => this.notify.success(this.i18n.l('ProductAddedToCart', product.name)),
      error: (error) => {
        this.setAdding(product.id, false);
        const problem = readProblem(error);
        const message = problem.detail || this.i18n.l('UnexpectedError');
        if (problem.status !== 409) {
          void this.notify.error(message);
          return;
        }
        void this.notify.error(message, {
          title: problem.title || this.i18n.l('InsufficientStockTitle'),
          action: { label: this.i18n.l('ViewCart'), run: () => void this.router.navigateByUrl('/app/cart') }
        });
      },
      complete: () => this.setAdding(product.id, false)
    });
  }

  private apply(queryParams: Params): void {
    const current = this.route.snapshot.queryParamMap;
    const keys = Object.keys(queryParams);
    // Con la misma URL el router no avisa: se vuelve a pedir.
    if (keys.length === current.keys.length && keys.every((key) => current.get(key) === queryParams[key])) {
      this.reload$.next();
      return;
    }
    void this.router.navigate([], { relativeTo: this.route, queryParams });
  }

  private show(result: Paged<Product> | null): void {
    // Una página que ya no existe (enlace viejo) lleva a la última.
    if (result && !result.items.length && result.totalCount > 0 && this.page() > 1) {
      const filters = readFilters(this.route.snapshot.queryParamMap);
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: toQueryParams(filters, Math.ceil(result.totalCount / PAGE_SIZE)),
        replaceUrl: true
      });
      return;
    }
    this.result.set(result);
    this.failed.set(!result);
    this.loading.set(false);
  }

  loadCategories(): void {
    this.categoriesService.list().subscribe({
      next: (categories) => {
        this.categories.set(categories.map((c) => ({ value: c.id, label: c.name })));
        if (this.categoriesFailed()) {
          // El botón de reintentar desaparece: el foco pasa al filtro que ya se puede usar.
          this.categoriesFailed.set(false);
          document.getElementById('filter-category')?.focus();
        }
      },
      error: () => this.categoriesFailed.set(true)
    });
  }

  private setAdding(id: number, adding: boolean): void {
    this.adding.update((current) => {
      const next = new Set(current);
      if (adding) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }
}
