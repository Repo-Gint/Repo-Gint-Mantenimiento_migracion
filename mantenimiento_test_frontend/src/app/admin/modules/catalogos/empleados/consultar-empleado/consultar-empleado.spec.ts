import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConsultarEmpleado } from './consultar-empleado';

describe('ConsultarEmpleado', () => {
  let component: ConsultarEmpleado;
  let fixture: ComponentFixture<ConsultarEmpleado>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsultarEmpleado],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsultarEmpleado);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
