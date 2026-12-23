import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { BehaviorSubject, catchError, combineLatest, debounceTime, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { readProblem } from '@shared/api/problem-details';
import { Paged } from '@shared/api/paged';
import { DsBadgeComponent } from '@shared/design-system/badge/ds-badge.component';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsDataGridComponent } from '@shared/design-system/data-grid/ds-data-grid.component';
import { DsCellDirective, DsColumn, DsRowActionsDirective } from '@shared/design-system/data-grid/ds-data-grid.models';
import { DsMoneyPipe } from '@shared/design-system/format/ds-format.pipes';
import { DsInputComponent } from '@shared/design-system/input/ds-input.component';
import { DsConfirmService } from '@shared/design-system/services/ds-confirm.service';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { CategoriesService } from '../../categories/categories.service';
import { ProductFormModalComponent } from '../product-form-modal/product-form-modal.component';
import { Product } from '../product.models';
import { ProductsService } from '../products.service';

const PAGE_SIZE = 12;

const COLUMNS: DsColumn[] = [
  { field: 'name', header: 'Product' },
  { field: 'code', header: 'Code' },
  { field: 'category', header: 'Category' },
  { field: 'price', header: 'Price', align: 'end' },
  { field: 'stock', header: 'Stock' }
];

@Component({
  selector: 'app-product-admin',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DsBadgeComponent,
    DsCellDirective,
    DsDataGridComponent,
    DsInputComponent,
    DsMoneyPipe,
    DsRowActionsDirective
  ],
  templateUrl: './product-admin.component.html',
  styleUrl: './product-admin.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductAdminComponent {
  private readonly products = inject(ProductsService);
  private readonly categories = inject(CategoriesService);
  private readonly modals = inject(BsModalService);
  private readonly confirmService = inject(DsConfirmService);
  private readonly notify = inject(DsNotifyService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  readonly i18n = inject(DsLocalizer);

  readonly columns = COLUMNS;
  readonly pageSize = PAGE_SIZE;
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly page = signal(1);
  readonly term = signal('');
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly result = signal<Paged<Product> | null>(null);
  readonly items = computed(() => this.result()?.items ?? []);

  private readonly reload$ = new BehaviorSubject<void>(undefined);
  private readonly newButton = viewChild.required<ElementRef<HTMLButtonElement>>('newButton');
  private opening = false;
  private deleted = false;
  private modal?: BsModalRef;

  constructor() {
    combineLatest([this.route.queryParamMap, this.reload$])
      .pipe(
        map(([params]) => {
          const page = Number(params.get('page'));
          return { search: params.get('search') ?? '', page: Number.isInteger(page) && page > 0 ? page : 1 };
        }),
        tap(({ search, page }) => {
          // Sin pisar lo que se está escribiendo (un espacio final, p. ej.).
          if (this.searchControl.value.trim() !== search) {
            this.searchControl.setValue(search, { emitEvent: false });
          }
          this.term.set(search);
          this.page.set(page);
          this.loading.set(true);
          this.failed.set(false);
        }),
        switchMap((query) => this.products.list({ ...query, pageSize: PAGE_SIZE }).pipe(catchError(() => of(null)))),
        takeUntilDestroyed()
      )
      .subscribe((result) => this.show(result));

    this.searchControl.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((value) => this.search(value));

    // Si se sale de la pantalla con el formulario abierto, se cierra.
    this.destroyRef.onDestroy(() => this.modal?.hide());
  }

  search(value: string): void {
    const search = value.trim();
    if (search !== this.term()) {
      this.navigate(search, 1, true);
    }
  }

  goTo(page: number): void {
    this.navigate(this.term(), page);
  }

  reload(): void {
    this.reload$.next();
  }

  /** Abre el formulario; al editar pide el producto para no partir de un stock viejo. */
  open(row?: Product): void {
    if (this.opening) {
      return;
    }
    this.opening = true;
    const trigger = document.activeElement as HTMLElement | null;
    forkJoin({
      categories: this.categories.list(),
      product: row ? this.products.get(row.id) : of(null)
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (initialState) => {
          this.opening = false;
          this.openForm(initialState, trigger);
        },
        error: (error) => {
          this.opening = false;
          this.report(error);
        }
      });
  }

  async remove(product: Product): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: this.i18n.l('DeleteProductTitle', product.name),
      message: this.i18n.l('DeleteProductMessage'),
      confirmText: this.i18n.l('DeleteProduct'),
      danger: true
    });
    if (!confirmed) {
      return;
    }
    this.products.delete(product.id).subscribe({
      next: () => {
        this.notify.success(this.i18n.l('ProductDeleted', product.name));
        this.deleted = true;
        this.reload();
      },
      error: (error) => this.report(error)
    });
  }

  private openForm(initialState: Pick<ProductFormModalComponent, 'categories' | 'product'>, trigger: HTMLElement | null): void {
    const modal = this.modals.show(ProductFormModalComponent, {
      initialState,
      class: 'mw-600px',
      ariaLabelledBy: 'product-form-title',
      // Cierra el propio formulario (no mientras guarda).
      ignoreBackdropClick: true,
      keyboard: false
    });
    this.modal = modal;
    const form = modal.content!;
    form.saved.subscribe((product) => {
      this.notify.success(this.i18n.l('ProductSaved', product.name));
      this.reload();
    });
    form.missing.subscribe((message) => {
      void this.notify.error(message);
      this.reload();
    });
    modal.onHidden?.subscribe(() => trigger?.isConnected && trigger.focus());
  }

  private report(error: unknown): void {
    const problem = readProblem(error);
    void this.notify.error(problem.detail || this.i18n.l('UnexpectedError'));
    // Alguien lo eliminó antes: la tabla está desactualizada.
    if (problem.status === 404) {
      this.reload();
    }
  }

  private navigate(search: string, page: number, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...(search && { search }), ...(page > 1 && { page }) },
      replaceUrl
    });
  }

  private show(result: Paged<Product> | null): void {
    // Página que ya no existe (se eliminó su último producto): se muestra la última.
    if (result && !result.items.length && result.totalCount > 0 && this.page() > 1) {
      this.navigate(this.term(), Math.ceil(result.totalCount / PAGE_SIZE), true);
      return;
    }
    this.result.set(result);
    this.failed.set(!result);
    this.loading.set(false);
    if (this.deleted) {
      this.deleted = false;
      this.focusNewButton();
    }
  }

  /** La fila eliminada se lleva el foco de teclado: pasa a "Nuevo producto" si el usuario no está en otro control. */
  private focusNewButton(): void {
    afterNextRender(
      () => {
        const active = document.activeElement;
        if (active === document.body || active?.closest('.swal2-container')) {
          this.newButton().nativeElement.focus();
        }
      },
      { injector: this.injector }
    );
  }
}
