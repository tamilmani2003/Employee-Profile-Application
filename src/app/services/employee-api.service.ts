import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError, shareReplay, tap, map } from 'rxjs';
import { Employee, CreateEmployeePayload, UpdateEmployeePayload } from './employee.model';
import { environment } from '../../environments/environment';

const API_BASE = `${environment.apiUrl}/employees`;

type PagedResponse = { items?: Employee[]; data?: Employee[]; value?: Employee[] };

@Injectable({ providedIn: 'root' })
export class EmployeeApiService {

  private readonly http = inject(HttpClient);

  // Cache the GET-all result — navigating away and back is instant
  private cache$: Observable<Employee[]> | null = null;

  getAll(): Observable<Employee[]> {
    if (!this.cache$) {
      this.cache$ = this.http.get<Employee[] | PagedResponse>(API_BASE).pipe(
        map(res => Array.isArray(res) ? res : (res.items ?? res.data ?? res.value ?? [])),
        tap({ error: () => { this.cache$ = null; } }),
        shareReplay(1),
        catchError(this.handleError)
      );
    }
    return this.cache$;
  }

  getById(id: number): Observable<Employee> {
    return this.http.get<Employee>(`${API_BASE}/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  search(query: string): Observable<Employee[]> {
    const params = new HttpParams().set('q', query);
    return this.http.get<Employee[]>(`${API_BASE}/search`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  create(payload: CreateEmployeePayload): Observable<Employee> {
    return this.http.post<Employee>(API_BASE, payload).pipe(
      tap(() => this.invalidateCache()),
      catchError(this.handleError)
    );
  }

  update(id: number, payload: UpdateEmployeePayload): Observable<Employee> {
    return this.http.put<Employee>(`${API_BASE}/${id}`, payload).pipe(
      tap(() => this.invalidateCache()),
      catchError(this.handleError)
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE}/${id}`).pipe(
      tap(() => this.invalidateCache()),
      catchError(this.handleError)
    );
  }

  uploadPhoto(id: number, file: File): Observable<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('photo', file);
    return this.http.post<{ imageUrl: string }>(`${API_BASE}/${id}/photo`, formData).pipe(
      catchError(this.handleError)
    );
  }

  // Force a fresh DB call next time getAll() is invoked
  invalidateCache(): void {
    this.cache$ = null;
  }

  private handleError(error: any): Observable<never> {
    const apiErrors = error?.error?.errors;
    let msg: string;
    if (apiErrors && typeof apiErrors === 'object') {
      msg = Object.values(apiErrors).flat().join('; ');
    } else {
      msg = error?.error?.message ?? error?.error?.title ?? error?.message ?? 'Unknown API error';
    }
    console.error('[EmployeeApiService]', msg, error);
    return throwError(() => new Error(msg));
  }
}
