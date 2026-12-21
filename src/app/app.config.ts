import { ApplicationConfig } from '@angular/core';
import { provideRouter, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './interceptors/auth.interceptor';
import { mockBackendInterceptor } from './interceptors/mock-backend.interceptor';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    // Hash URLs (/#/dashboard) so deep links and refreshes work on GitHub Pages
    provideRouter(routes, withHashLocation(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors(
      environment.demoMode ? [authInterceptor, mockBackendInterceptor] : [authInterceptor]
    )),
  ]
};
