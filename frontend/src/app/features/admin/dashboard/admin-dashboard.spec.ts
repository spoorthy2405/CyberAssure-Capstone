import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminDashboard } from './admin-dashboard';
import { AdminApiService } from '../services/admin.service';
import { of } from 'rxjs';

describe('AdminDashboard', () => {
  let component: AdminDashboard;
  let fixture: ComponentFixture<AdminDashboard>;
  let adminApiMock: any;

  beforeEach(async () => {
    adminApiMock = {
      getDashboardStats: jasmine.createSpy().and.returnValue(of({
        totalCustomers: 10,
        totalPolicies: 5
      })),
      getClaims: jasmine.createSpy().and.returnValue(of([])),
      getPolicies: jasmine.createSpy().and.returnValue(of([]))
    };

    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: [
        { provide: AdminApiService, useValue: adminApiMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboard);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should calculate stats from raw data', () => {
    fixture.detectChanges();
    expect(component.stats().totalCustomers).toBe(10);
    expect(component.stats().totalPolicies).toBe(5);
  });
});
