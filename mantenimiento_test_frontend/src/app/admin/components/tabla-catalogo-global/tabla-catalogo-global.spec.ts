import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TablaCatalogoGlobal } from './tabla-catalogo-global';

describe('TablaCatalogoGlobal', () => {
  let component: TablaCatalogoGlobal;
  let fixture: ComponentFixture<TablaCatalogoGlobal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TablaCatalogoGlobal],
    }).compileComponents();

    fixture = TestBed.createComponent(TablaCatalogoGlobal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
