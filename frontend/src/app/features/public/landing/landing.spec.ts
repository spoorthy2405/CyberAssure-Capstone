import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { Landing } from './landing';
import { provideRouter } from '@angular/router';

describe('Landing Component', () => {
  let component: Landing;
  let fixture: ComponentFixture<Landing>;

  beforeEach(async () => {
    // Mock IntersectionObserver
    (window as any).IntersectionObserver = jasmine.createSpy('IntersectionObserver').and.callFake(() => ({
      observe: jasmine.createSpy('observe'),
      unobserve: jasmine.createSpy('unobserve'),
      disconnect: jasmine.createSpy('disconnect')
    }));

    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Landing);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    if (component && component.ngOnDestroy) {
      component.ngOnDestroy();
    }
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should increment attackCount over time', () => {
    jasmine.clock().install();
    fixture.detectChanges(); // Starts interval
    const initialCount = component.attackCount;
    
    jasmine.clock().tick(3100);
    fixture.detectChanges();
    
    expect(component.attackCount).toBeGreaterThan(initialCount);
    jasmine.clock().uninstall();
  });

  it('should set active industry', () => {
    fixture.detectChanges();
    component.setIndustry('finance');
    expect(component.activeIndustry).toBe('finance');
    expect(component.currentIndustry.title).toBe('Finance & BFSI');
  });

  it('should toggle FAQ', () => {
    fixture.detectChanges();
    const initialStatus = component.faqs[0].open;
    component.toggleFaq(0);
    expect(component.faqs[0].open).toBe(!initialStatus);
  });
});
