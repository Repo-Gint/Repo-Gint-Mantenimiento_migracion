import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BuscadorGlobal } from './buscador-global';

describe('BuscadorGlobal', () => {
  let component: BuscadorGlobal;
  let fixture: ComponentFixture<BuscadorGlobal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BuscadorGlobal],
    }).compileComponents();

    fixture = TestBed.createComponent(BuscadorGlobal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
