import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SelectorFlipGlobal } from './selector-flip-global';

describe('SelectorFlipGlobal', () => {
  let component: SelectorFlipGlobal;
  let fixture: ComponentFixture<SelectorFlipGlobal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectorFlipGlobal],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectorFlipGlobal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
