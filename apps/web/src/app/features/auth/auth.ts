import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { Router } from '@angular/router';
import { getSupabaseClient } from '@stylevault/shared';
import { environment } from '../../../environments/environment';
import { authLog, downloadAuthLog } from '../../shared/auth-debug.logger';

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
          <div class="success-state" *ngIf="registrationSuccess()">
            <div class="success-icon" aria-hidden="true">
              <mat-icon>check</mat-icon>
            </div>
            <h2>Revisa tu correo</h2>
            <p>Te enviamos un enlace para confirmar tu cuenta de StyleVault.</p>
            <button mat-stroked-button type="button" (click)="backToLogin()">
              Volver al inicio de sesión
            </button>
          </div>

          <form *ngIf="!registrationSuccess()" (ngSubmit)="handleEmailAuth()" class="auth-form">
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput type="email" [(ngModel)]="email" name="email" required>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Contraseña</mat-label>
              <input matInput type="password" [(ngModel)]="password" name="password" required>
            </mat-form-field>

            <p class="mode-hint" *ngIf="!isLogin()">
              Usa al menos 6 caracteres. Te enviaremos un correo para confirmar tu cuenta.
            </p>

            <div class="auth-actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="loading()">
                {{ isLogin() ? 'Iniciar Sesión' : 'Registrarse' }}
              </button>
              <button mat-button type="button" (click)="toggleMode()">
                {{ isLogin() ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión' }}
              </button>
            </div>
          </form>

          <div class="divider" *ngIf="!registrationSuccess()">
            <mat-divider></mat-divider>
            <span>O ingresa con</span>
            <mat-divider></mat-divider>
          </div>

          <div class="social-auth" *ngIf="!registrationSuccess()">
            <button mat-stroked-button (click)="handleOAuth('google')" class="social-btn">
              <mat-icon>g_translate</mat-icon> Google
            </button>
            <button mat-stroked-button (click)="handleOAuth('apple')" class="social-btn">
              <mat-icon>apple</mat-icon> Apple
            </button>
          </div>

          <p class="error-msg" *ngIf="errorMessage()">{{ errorMessage() }}</p>
          <button mat-button type="button" class="diagnostic-btn" (click)="downloadLogs()">
            Descargar diagnóstico de registro
          </button>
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
    .diagnostic-btn {
      display: block;
      margin: 18px auto 0;
      color: #71817a;
      font-size: 12px;
    }
    .success-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 24px 8px 8px;
      text-align: center;
    }
    .success-icon {
      display: grid;
      place-items: center;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      color: #fff;
      background: #2f7d68;
      box-shadow: 0 10px 24px rgba(47, 125, 104, 0.25);
      animation: success-pop 500ms ease-out both;
    }
    .success-icon mat-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      animation: success-check 500ms 150ms ease-out both;
    }
    .success-state h2 {
      margin: 8px 0 0;
      color: #20352f;
    }
    .success-state p {
      max-width: 280px;
      margin: 0 0 12px;
      color: #63716d;
      line-height: 1.5;
    }
    @keyframes success-pop {
      from { opacity: 0; transform: scale(0.7); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes success-check {
      from { opacity: 0; transform: scale(0.4) rotate(-20deg); }
      to { opacity: 1; transform: scale(1) rotate(0); }
    }
  `]
})
export class AuthComponent {
  email = '';
  password = '';
  isLogin = signal(true);
  loading = signal(false);
  errorMessage = signal('');
  registrationSuccess = signal(false);

  private supabase = getSupabaseClient(environment.supabaseUrl, environment.supabaseKey);
  private router = inject(Router);

  constructor() {
    authLog('info', 'auth_component_loaded', {
      supabaseUrl: environment.supabaseUrl,
      pageUrl: window.location.href,
    });
    this.supabase.auth.getSession().then(({ data }) => {
      authLog('info', 'initial_session_checked', { hasSession: Boolean(data.session) });
      if (data.session) this.router.navigate(['/dashboard']);
    }).catch((error) => authLog('error', 'initial_session_failed', {
      message: error?.message,
    }));
  }

  toggleMode() {
    this.isLogin.update(v => !v);
    this.errorMessage.set('');
  }

  backToLogin() {
    this.registrationSuccess.set(false);
    this.isLogin.set(true);
    this.errorMessage.set('');
  }

  async handleEmailAuth() {
    authLog('info', 'auth_submit_started', { mode: this.isLogin() ? 'login' : 'register' });
    this.errorMessage.set('');

    const email = this.email.trim().toLowerCase();
    if (!email || !this.password) {
      authLog('warn', 'validation_failed', { reason: 'missing_email_or_password' });
      this.errorMessage.set('Introduce tu email y contraseña.');
      return;
    }
    if (!this.isLogin() && this.password.length < 6) {
      authLog('warn', 'validation_failed', { reason: 'password_too_short' });
      this.errorMessage.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    this.loading.set(true);
    authLog('info', 'supabase_request_started', {
      operation: this.isLogin() ? 'signInWithPassword' : 'signUp',
      email,
    });

    try {
      if (this.isLogin()) {
        const { error } = await this.supabase.auth.signInWithPassword({
          email,
          password: this.password
        });
        if (error) throw error;
        authLog('info', 'login_succeeded');
        await this.router.navigate(['/dashboard']);
      } else {
        const { data, error } = await this.supabase.auth.signUp({
          email,
          password: this.password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        authLog('info', 'signup_response_received', {
          hasUser: Boolean(data.user),
          hasSession: Boolean(data.session),
          identityCount: data.user?.identities?.length ?? null,
        });
        if (error) throw error;
        if (data.user?.identities?.length === 0) {
          throw new Error('Ese email ya tiene una cuenta. Inicia sesión o usa otro email.');
        }
        if (data.session) {
          authLog('info', 'signup_succeeded_with_session');
          await this.router.navigate(['/dashboard']);
        } else {
          authLog('info', 'signup_created_pending_confirmation');
          this.registrationSuccess.set(true);
          this.email = '';
          this.password = '';
        }
      }
    } catch (error: any) {
      const message = this.getAuthErrorMessage(error);
      authLog('error', 'auth_request_failed', {
        message,
        status: error?.status,
        code: error?.code,
      });
      this.errorMessage.set(message);
    } finally {
      authLog('info', 'auth_submit_finished');
      this.loading.set(false);
    }
  }

  downloadLogs() {
    authLog('info', 'auth_log_download_requested');
    downloadAuthLog();
  }

  private getAuthErrorMessage(error: any) {
    const message = String(error?.message || 'No se pudo completar la operación.');
    if (message.toLowerCase().includes('database error saving new user')) {
      return 'Supabase no pudo crear tu perfil. Revisa el trigger de profiles en la base de datos.';
    }
    if (message.toLowerCase().includes('email not confirmed')) {
      return 'Confirma tu email desde el correo que te enviamos antes de iniciar sesión.';
    }
    return message;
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
