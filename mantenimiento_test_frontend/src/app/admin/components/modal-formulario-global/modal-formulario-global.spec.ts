import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalFormularioGlobal } from './modal-formulario-global';

describe('ModalFormularioGlobal', () => {
  let component: ModalFormularioGlobal;
  let fixture: ComponentFixture<ModalFormularioGlobal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalFormularioGlobal],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalFormularioGlobal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
