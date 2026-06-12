import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Claims } from './claims';
import { AdminApiService } from '../services/admin.service';
import { of } from 'rxjs';
describe('Claims', () => {
  let component: Claims;
  let fixture: ComponentFixture<Claims>;
  let adminApiMock: any;

  beforeEach(async () => {
    adminApiMock = {
      getClaims: jasmine.createSpy().and.returnValue(of([])),
      getClaimsOfficers: jasmine.createSpy().and.returnValue(of([])),
      assignClaimsOfficer: jasmine.createSpy()
    };

    await TestBed.configureTestingModule({
      imports: [Claims],
      providers: [
        { provide: AdminApiService, useValue: adminApiMock }
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(Claims);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
