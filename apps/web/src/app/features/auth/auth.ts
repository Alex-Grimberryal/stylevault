import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { getSupabaseClient } from '@stylevault/shared';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatInputModule,
    MatCardModule,
    MatIconModule,
    MatDividerModule
  ],
  template: `
    <div class="auth-container">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>Bienvenido a StyleVault</mat-card-title>
          <mat-card-subtitle>Tu closet digital inteligente</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <form (ngSubmit)="handleEmailAuth()" class="auth-form">
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput type="email" [(ngModel)]="email" name="email" required>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Contraseña</mat-label>
              <input matInput type="password" [(ngModel)]="password" name="password" required>
            </mat-form-field>

            <div class="auth-actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="loading()">
                {{ isLogin() ? 'Iniciar Sesión' : 'Registrarse' }}
              </button>
              <button mat-button type="button" (click)="toggleMode()">
                {{ isLogin() ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión' }}
              </button>
            </div>
          </form>

          <div class="divider">
            <mat-divider></mat-divider>
            <span>O ingresa con</span>
            <mat-divider></mat-divider>
          </div>

          <div class="social-auth">
            <button mat-stroked-button (click)="handleOAuth('google')" class="social-btn">
              <mat-icon>g_translate</mat-icon> Google
            </button>
            <button mat-stroked-button (click)="handleOAuth('apple')" class="social-btn">
              <mat-icon>apple</mat-icon> Apple
            </button>
          </div>

          <p class="error-msg" *ngIf="errorMessage()">{{ errorMessage() }}</p>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background-color: #f5f5f5;
    }
    .auth-card {
      width: 100%;
      max-width: 400px;
      padding: 24px;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-top: 24px;
    }
    .auth-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .divider {
      display: flex;
      align-items: center;
      margin: 24px 0;
      gap: 16px;
      color: #666;
    }
    .divider mat-divider {
      flex: 1;
    }
    .social-auth {
      display: flex;
      gap: 16px;
    }
    .social-btn {
      flex: 1;
    }
    .error-msg {
      color: #f44336;
      margin-top: 16px;
      text-align: center;
    }
  `]
})
export class AuthComponent {
  email = '';
  password = '';
  isLogin = signal(true);
  loading = signal(false);
  errorMessage = signal('');

  private supabase = getSupabaseClient(environment.supabaseUrl, environment.supabaseKey);

  toggleMode() {
    this.isLogin.update(v => !v);
    this.errorMessage.set('');
  }

  async handleEmailAuth() {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      if (this.isLogin()) {
        const { error } = await this.supabase.auth.signInWithPassword({
          email: this.email,
          password: this.password
        });
        if (error) throw error;
      } else {
        const { error } = await this.supabase.auth.signUp({
          email: this.email,
          password: this.password
        });
        if (error) throw error;
      }
    } catch (error: any) {
      this.errorMessage.set(error.message);
    } finally {
      this.loading.set(false);
    }
  }

  async handleOAuth(provider: 'google' | 'apple') {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const { error } = await this.supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      this.errorMessage.set(error.message);
    } finally {
      this.loading.set(false);
    }
  }
}
