import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthGuard } from './auth.guard';
import { AuthService } from '../auth.service/auth.service';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let authMock: { isAuthenticated: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  const routerMock = { navigate: vi.fn() };

  beforeEach(() => {
    authMock = { isAuthenticated: vi.fn(), logout: vi.fn() };
    routerMock.navigate.mockClear();

    TestBed.configureTestingModule({
      providers: [
        AuthGuard,
        { provide: AuthService, useValue: authMock },
        { provide: Router, useValue: routerMock }
      ]
    });
    guard = TestBed.inject(AuthGuard);
  });

  it('should return true when user is authenticated', () => {
    authMock.isAuthenticated.mockReturnValue(true);
    expect(guard.canActivate()).toBe(true);
  });

  it('should return false and navigate to login when not authenticated', () => {
    authMock.isAuthenticated.mockReturnValue(false);
    expect(guard.canActivate()).toBe(false);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });
});
