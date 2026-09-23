import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthComponent } from './auth';
import { environment } from '../../../environments/environment';

describe('AuthComponent', () => {
  let component: AuthComponent;
  let fixture: ComponentFixture<AuthComponent>;

  beforeEach(async () => {
    environment.supabaseUrl = 'https://test-project.supabase.co';
    environment.supabaseKey = 'test-anon-key';

    await TestBed.configureTestingModule({
      imports: [AuthComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
