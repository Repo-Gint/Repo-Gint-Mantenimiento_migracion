import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginadorTabla } from './paginador-tabla';

describe('PaginadorTabla', () => {
  let component: PaginadorTabla;
  let fixture: ComponentFixture<PaginadorTabla>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaginadorTabla],
    }).compileComponents();

    fixture = TestBed.createComponent(PaginadorTabla);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
