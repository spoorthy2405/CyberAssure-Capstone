import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

describe('authGuard', () => {
  let authServiceMock: any;
  let routerMock: any;

  beforeEach(() => {
    authServiceMock = {
      isLoggedIn: jasmine.createSpy('isLoggedIn'),
      getRole: jasmine.createSpy('getRole'),
    };
    routerMock = {
      navigate: jasmine.createSpy('navigate'),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });
  });

  const runGuard = (route: Partial<ActivatedRouteSnapshot> = {}, state: Partial<RouterStateSnapshot> = {}) => {
    return TestBed.runInInjectionContext(() => authGuard(route as ActivatedRouteSnapshot, state as RouterStateSnapshot));
  };

  it('should return true if user is logged in and no roles required', () => {
    authServiceMock.isLoggedIn.and.returnValue(true);
    const result = runGuard({ data: {} });
    expect(result).toBe(true);
  });

  it('should navigate to /login and return false if user is not logged in', () => {
    authServiceMock.isLoggedIn.and.returnValue(false);
    const result = runGuard();
    expect(result).toBe(false);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should return true if user has required role', () => {
    authServiceMock.isLoggedIn.and.returnValue(true);
    authServiceMock.getRole.and.returnValue('ROLE_ADMIN');
    const result = runGuard({ data: { roles: ['ROLE_ADMIN'] } });
    expect(result).toBe(true);
  });

  it('should navigate to / and return false if user does not have required role', () => {
    authServiceMock.isLoggedIn.and.returnValue(true);
    authServiceMock.getRole.and.returnValue('ROLE_CUSTOMER');
    const result = runGuard({ data: { roles: ['ROLE_ADMIN'] } });
    expect(result).toBe(false);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/']);
  });
});
