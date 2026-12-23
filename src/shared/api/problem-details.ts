import { HttpErrorResponse } from '@angular/common/http';

export interface StockIssue {
  productId: number;
  name: string;
  requested: number;
  available: number;
}

export interface ProblemDetails {
  /** `0` si no hubo respuesta del servidor. */
  status: number;
  title: string;
  /** Vacío si el servidor no envió detalle: la pantalla pone su mensaje genérico. */
  detail: string;
  /** Errores por campo (400 de validación). */
  errors: Record<string, string[]>;
  /** Líneas sin stock suficiente (409). */
  stockIssues: StockIssue[];
}

/** Lee el `application/problem+json` de cualquier error de una petición. */
export function readProblem(error: unknown): ProblemDetails {
  const response = error instanceof HttpErrorResponse ? error : null;
  const body: Partial<ProblemDetails> = response?.error && typeof response.error === 'object' ? response.error : {};

  return {
    status: response?.status ?? 0,
    title: body.title ?? '',
    detail: body.detail ?? '',
    errors: body.errors ?? {},
    stockIssues: body.stockIssues ?? []
  };
}
