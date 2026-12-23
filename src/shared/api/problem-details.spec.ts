import { HttpErrorResponse } from '@angular/common/http';
import { readProblem } from './problem-details';

describe('readProblem', () => {
  it('lee detail, errors y stockIssues', () => {
    const problem = readProblem(
      new HttpErrorResponse({
        status: 409,
        error: {
          title: 'Stock insuficiente',
          detail: 'Teclado mecánico: pediste 5 y quedan 2.',
          stockIssues: [{ productId: 7, name: 'Teclado mecánico', requested: 5, available: 2 }]
        }
      })
    );
    expect(problem.status).toBe(409);
    expect(problem.title).toBe('Stock insuficiente');
    expect(problem.detail).toContain('quedan 2');
    expect(problem.stockIssues[0].available).toBe(2);
    expect(problem.errors).toEqual({});
  });

  it('lee los errores de validación', () => {
    const problem = readProblem(new HttpErrorResponse({ status: 400, error: { errors: { quantity: ['Mínimo 1'] } } }));
    expect(problem.errors['quantity']).toEqual(['Mínimo 1']);
  });

  it('devuelve campos vacíos sin cuerpo o ante un error que no es HTTP', () => {
    const empty = { title: '', detail: '', errors: {}, stockIssues: [] };
    expect(readProblem(new HttpErrorResponse({ status: 500, error: 'fallo' }))).toEqual({ status: 500, ...empty });
    expect(readProblem(new Error('x'))).toEqual({ status: 0, ...empty });
  });
});
