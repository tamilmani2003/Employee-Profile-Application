import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';

const AUTH_BASE = `${environment.apiUrl}/auth`;
const DEV_TOKEN = 'dev-bypass-token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(email: string, password: string): Observable<{ token: string }> {
    if (environment.devBypassAuth) {
      localStorage.setItem('token', DEV_TOKEN);
      return of({ token: DEV_TOKEN });
    }

    return this.http
      .post<{ token: string }>(`${AUTH_BASE}/login`, { email, password })
      .pipe(tap(res => localStorage.setItem('token', res.token)));
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    if (token === DEV_TOKEN) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const now = Math.floor(Date.now() / 1000);
      return !(payload.exp && payload.exp < now);
    } catch {
      return false;
    }
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('id_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_name');
    localStorage.removeItem('ea_auth');
    localStorage.removeItem('selectedEmployee');
  }
}
