import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DropzoneEvidenciasGlobal } from './dropzone-evidencias-global';

describe('DropzoneEvidenciasGlobal', () => {
  let component: DropzoneEvidenciasGlobal;
  let fixture: ComponentFixture<DropzoneEvidenciasGlobal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DropzoneEvidenciasGlobal],
    }).compileComponents();

    fixture = TestBed.createComponent(DropzoneEvidenciasGlobal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
