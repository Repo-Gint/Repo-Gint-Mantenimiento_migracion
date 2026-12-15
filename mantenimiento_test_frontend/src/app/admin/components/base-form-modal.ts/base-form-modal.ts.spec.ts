import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BaseFormModalTs } from './base-form-modal.ts';

describe('BaseFormModalTs', () => {
  let component: BaseFormModalTs;
  let fixture: ComponentFixture<BaseFormModalTs>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BaseFormModalTs],
    }).compileComponents();

    fixture = TestBed.createComponent(BaseFormModalTs);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
