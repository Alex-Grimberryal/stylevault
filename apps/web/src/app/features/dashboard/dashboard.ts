import { Component, ElementRef, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { getSupabaseClient } from '@stylevault/shared';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    RouterLink,
  ],
  template: `
    <main class="dashboard-shell" [class.item-flow-active]="showItemForm() || isLeavingDashboard()">
      <header class="topbar">
        <a class="brand" routerLink="/dashboard" aria-label="StyleVault inicio">
          <span class="brand-mark">S</span>
          <span>StyleVault</span>
        </a>
        <button mat-stroked-button type="button" (click)="signOut()">
          <mat-icon>logout</mat-icon>
          Cerrar sesión
        </button>
      </header>

      <section class="welcome-section dashboard-content" *ngIf="!showItemForm()">
        <div>
          <p class="eyebrow">TU CLOSET DIGITAL</p>
          <h1>Viste mejor, empieza con lo que ya tienes.</h1>
          <p class="welcome-copy">
            Organiza tus prendas, crea combinaciones y convierte cada mañana en una decisión sencilla.
          </p>
        </div>
        <div class="date-card">
          <mat-icon>calendar_today</mat-icon>
          <span>{{ today }}</span>
        </div>
      </section>

      <section class="stats-grid dashboard-content" aria-label="Resumen del closet" *ngIf="!showItemForm()">
        <article class="stat-card featured-stat">
          <div class="stat-icon"><mat-icon>checkroom</mat-icon></div>
          <p>Prendas en tu closet</p>
          <strong>{{ itemCount() }}</strong>
          <span>{{ itemCount() ? 'Tu colección empieza a crecer' : 'Añade tu primera prenda' }}</span>
        </article>
        <article class="stat-card">
          <div class="stat-icon soft"><mat-icon>style</mat-icon></div>
          <p>Outfits guardados</p>
          <strong>0</strong>
          <span>Tu estilo, listo para repetir</span>
        </article>
        <article class="stat-card">
          <div class="stat-icon warm"><mat-icon>favorite_border</mat-icon></div>
          <p>Favoritos</p>
          <strong>0</strong>
          <span>Marca lo que más usas</span>
        </article>
      </section>

      <section class="content-grid dashboard-content" *ngIf="!showItemForm()">
        <article class="closet-card">
          <div class="section-heading">
            <div>
              <p class="eyebrow">PASO {{ onboardingStep() }} DE 3</p>
              <h2>{{ onboardingTitle() }}</h2>
            </div>
            <mat-icon>arrow_forward</mat-icon>
          </div>

          <div class="empty-closet" *ngIf="onboardingStep() === 1">
            <div class="hanger-icon"><mat-icon>checkroom</mat-icon></div>
            <h3>Tu espacio empieza aquí</h3>
            <p>Sube una prenda, define su categoría y deja que tu colección tome forma.</p>
            <button mat-flat-button type="button" (click)="openItemForm()">
              <mat-icon>add</mat-icon>
              Añadir primera prenda
            </button>
          </div>

          <div class="onboarding-step" *ngIf="onboardingStep() === 2">
            <div class="step-icon"><mat-icon>auto_awesome</mat-icon></div>
            <h3>Encontramos una dirección para tu estilo</h3>
            <p>
              Analizamos las categorías y características de tus prendas para proponerte una dirección estética.
              Tú decides si representa lo que buscas.
            </p>
            <div class="style-chips">
              <span *ngFor="let style of detectedStyle()">{{ style }}</span>
            </div>
            <button mat-flat-button type="button" [disabled]="savingOnboarding()" (click)="confirmStyle()">
              <mat-icon>{{ savingOnboarding() ? 'hourglass_top' : 'check' }}</mat-icon>
              {{ savingOnboarding() ? 'Guardando...' : 'Registrar mi estilo' }}
            </button>
            <p class="form-error" *ngIf="onboardingError()">{{ onboardingError() }}</p>
          </div>

          <div class="onboarding-step psychometric-step" *ngIf="onboardingStep() === 3">
            <div class="step-icon"><mat-icon>psychology</mat-icon></div>
            <h3>Conozcamos cómo quieres interactuar</h3>
            <p>Responde estas preguntas rápidas para adaptar el tono y las sugerencias de StyleVault.</p>
            <div class="psychometric-question" *ngFor="let question of psychometricQuestions">
              <strong>{{ question.text }}</strong>
              <div class="answer-options">
                <button
                  *ngFor="let option of question.options"
                  type="button"
                  [class.selected]="psychometricAnswers()[question.id] === option.value"
                  (click)="answerPsychometric(question.id, option.value)">
                  {{ option.label }}
                </button>
              </div>
            </div>
            <button mat-flat-button type="button" [disabled]="!canCompletePsychometric() || savingOnboarding()" (click)="completePsychometric()">
              <mat-icon>{{ savingOnboarding() ? 'hourglass_top' : 'check' }}</mat-icon>
              {{ savingOnboarding() ? 'Guardando...' : 'Guardar mi perfil' }}
            </button>
            <p class="personality-result" *ngIf="personalityProfile()">
              Tu perfil actual: <strong>{{ personalityProfile() }}</strong>
            </p>
            <p class="form-error" *ngIf="onboardingError()">{{ onboardingError() }}</p>
          </div>

          <div class="onboarding-step profile-step" *ngIf="onboardingStep() === 4">
            <div class="step-icon"><mat-icon>person</mat-icon></div>
            <h3>Hazlo tuyo</h3>
            <p>Personaliza tu perfil para que StyleVault se sienta más cercano.</p>
            <div class="profile-fields">
              <mat-form-field appearance="outline">
                <mat-label>Nombre o apodo</mat-label>
                <input matInput [(ngModel)]="profileName" name="profileName" placeholder="Ej. Alex">
              </mat-form-field>
              <div class="image-picker" tabindex="0" (dragover)="preventImageDrop($event)" (drop)="dropProfileImage($event)" (paste)="pasteProfileImage($event)">
                <label for="profile-image">Avatar o foto de perfil</label>
                <input id="profile-image" type="file" accept="image/*" (change)="selectProfileImage($event)">
                <span *ngIf="!profileAvatarPreviewUrl">Selecciona, arrastra o pega una imagen.</span>
                <img *ngIf="profileAvatarPreviewUrl" [src]="profileAvatarPreviewUrl" alt="Vista previa del avatar">
              </div>
              <mat-form-field appearance="outline">
                <mat-label>Pronombres</mat-label>
                <mat-select [(ngModel)]="profilePronouns" name="profilePronouns">
                  <mat-option value="el">Él</mat-option>
                  <mat-option value="ella">Ella</mat-option>
                  <mat-option value="elle">Elle</mat-option>
                  <mat-option value="ellx">Ellx</mat-option>
                  <mat-option value="otro">Otro</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Correo alternativo</mat-label>
                <input matInput type="email" [(ngModel)]="profileRecoveryEmail" name="profileRecoveryEmail" placeholder="tu-correo@ejemplo.com">
                <mat-hint>Contacto adicional para recuperación.</mat-hint>
              </mat-form-field>
            </div>
            <button mat-flat-button type="button" [disabled]="savingProfile()" (click)="saveProfile()">
              <mat-icon>{{ savingProfile() ? 'hourglass_top' : 'check' }}</mat-icon>
              {{ savingProfile() ? 'Guardando...' : 'Guardar mi perfil' }}
            </button>
            <p class="form-error" *ngIf="profileError()">{{ profileError() }}</p>
          </div>
        </article>

        <aside class="suggestion-card">
          <div class="suggestion-orbit"><mat-icon>auto_awesome</mat-icon></div>
          <p class="eyebrow">IDEA DEL DÍA</p>
          <h2 *ngIf="dailyItems().length; else dailyEmptyTitle">Tu combinación para hoy.</h2>
          <ng-template #dailyEmptyTitle><h2>Completa tu primera combinación.</h2></ng-template>
          <p *ngIf="dailyItems().length; else dailyEmptyText">
            Una prenda de cada categoría para empezar a construir tu outfit.
          </p>
          <ng-template #dailyEmptyText>
            <p>Registra prendas de distintas categorías para generar una combinación.</p>
          </ng-template>

          <div class="carousel-controls" *ngIf="dailyItems().length > 1">
            <button mat-icon-button type="button" aria-label="Prendas anteriores" (click)="scrollDailyItems(-1)">
              <mat-icon>arrow_back</mat-icon>
            </button>
            <button mat-icon-button type="button" aria-label="Prendas siguientes" (click)="scrollDailyItems(1)">
              <mat-icon>arrow_forward</mat-icon>
            </button>
          </div>

          <div class="daily-carousel" #dailyCarousel *ngIf="dailyItems().length">
            <article class="daily-item" *ngFor="let item of dailyItems()">
              <img [src]="item.image_url" [alt]="item.name">
              <div class="daily-item-info">
                <span>{{ categoryLabel(item.category) }}</span>
                <strong>{{ item.name }}</strong>
              </div>
            </article>
          </div>

          <div class="style-profile-summary">
            <p class="eyebrow">TU ESTILO</p>
            <h3>{{ stylePreferences().length ? stylePreferences().join(' · ') : 'Aún no definido' }}</h3>
            <p>{{ stylePreferences().length ? 'Usaremos estas preferencias para recomendarte outfits.' : 'Completa tu perfil para personalizar tus recomendaciones.' }}</p>
          </div>
          <button mat-button type="button" (click)="loadStyleProfile()">
            Actualizar estilo <mat-icon>refresh</mat-icon>
          </button>
        </aside>
      </section>

      <section class="item-form-stage" *ngIf="showItemForm()" aria-labelledby="item-form-title">
        <div class="item-form-shell">
          <div class="form-heading form-step">
            <button mat-icon-button type="button" aria-label="Volver al dashboard" (click)="closeItemForm()">
              <mat-icon>arrow_back</mat-icon>
            </button>
            <div>
              <p class="eyebrow">NUEVA PRENDA</p>
              <h2 id="item-form-title">Dale un lugar en tu closet.</h2>
            </div>
          </div>

          <form class="item-form" (ngSubmit)="saveItem()">
            <mat-form-field appearance="outline" class="form-step step-one">
              <mat-label>Nombre de la prenda</mat-label>
              <input matInput [(ngModel)]="itemName" name="itemName" placeholder="Ej. Camisa de lino blanca" required>
            </mat-form-field>

            <mat-form-field appearance="outline" class="form-step step-two">
              <mat-label>Categoría</mat-label>
              <mat-select [(ngModel)]="itemCategory" name="itemCategory" required>
                <mat-option value="tops">Parte de arriba</mat-option>
                <mat-option value="bottoms">Parte de abajo</mat-option>
                <mat-option value="shoes">Calzado</mat-option>
                <mat-option value="outerwear">Capa exterior</mat-option>
                <mat-option value="accessories">Accesorios</mat-option>
              </mat-select>
            </mat-form-field>

            <div class="image-picker form-step step-three" tabindex="0" (dragover)="preventImageDrop($event)" (drop)="dropItemImage($event)" (paste)="pasteItemImage($event)">
              <label for="item-image">Imagen de la prenda</label>
              <input id="item-image" type="file" accept="image/*" (change)="selectItemImage($event)">
              <span *ngIf="!selectedItemImage">Selecciona una foto desde tu dispositivo.</span>
              <img *ngIf="itemImagePreviewUrl" [src]="itemImagePreviewUrl" alt="Vista previa de la prenda">
            </div>

            <mat-form-field appearance="outline" class="form-step step-four">
              <mat-label>Color principal</mat-label>
              <input matInput [(ngModel)]="itemColor" name="itemColor" placeholder="Ej. blanco">
            </mat-form-field>

            <p class="form-error form-step" *ngIf="formError()">{{ formError() }}</p>
            <div class="form-actions form-step step-five">
              <button mat-button type="button" (click)="closeItemForm()">Cancelar</button>
              <button mat-flat-button color="primary" type="submit" [disabled]="savingItem()">
                <mat-icon>{{ savingItem() ? 'hourglass_top' : 'check' }}</mat-icon>
                {{ savingItem() ? 'Guardando...' : 'Guardar prenda' }}
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .dashboard-shell {
      min-height: 100vh;
      padding: 28px clamp(20px, 5vw, 72px) 64px;
      color: #20352f;
      background: linear-gradient(135deg, #f6f7f1 0%, #eef4ef 52%, #f8f2e9 100%);
    }
    .topbar, .welcome-section, .section-heading { display: flex; align-items: center; justify-content: space-between; }
    .dashboard-content { animation: content-fade-in 400ms ease both; }
    .item-flow-active .dashboard-content, .item-flow-active .topbar { animation: dashboard-exit 100ms ease forwards; }
    .item-form-stage { display: grid; place-items: center; min-height: calc(100vh - 150px); animation: form-stage-in 500ms ease both; }
    .item-form-shell { width: min(100%, 580px); }
    .form-heading { display: flex; align-items: flex-start; gap: 18px; margin-bottom: 48px; }
    .form-heading h2 { margin: 0; font-family: Georgia, serif; font-size: clamp(30px, 5vw, 48px); font-weight: 400; line-height: 1.05; }
    .form-heading button { margin-top: -8px; color: #315147; }
    .item-form { display: flex; flex-direction: column; gap: 4px; }
    .form-heading { opacity: 0; animation: title-appear 200ms ease forwards; }
    .form-step { opacity: 0; animation: field-cascade 200ms ease forwards; }
    .step-one { animation-delay: 200ms; }
    .step-two { animation-delay: 500ms; }
    .step-three { animation-delay: 800ms; }
    .step-four { animation-delay: 1100ms; }
    .form-error { animation-delay: 1400ms; }
    .step-five { animation-delay: 1700ms; }
    .form-actions { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 14px; }
    .form-actions button mat-icon { margin-right: 5px; }
    .form-error { margin: 10px 0; color: #b33f46; }
    @keyframes dashboard-exit { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(-8px); } }
    @keyframes content-fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes form-stage-in { from { opacity: 0; } to { opacity: 1; } }
    @keyframes title-appear { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes field-cascade { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
    .topbar { max-width: 1240px; margin: 0 auto 74px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; color: inherit; font-size: 18px; font-weight: 700; text-decoration: none; letter-spacing: .02em; }
    .brand-mark { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; color: #fff; background: #2f7d68; font-family: Georgia, serif; font-size: 21px; }
    .topbar button { border-color: #b8c8bf; color: #315147; }
    .topbar mat-icon { margin-right: 5px; }
    .welcome-section, .stats-grid, .content-grid { max-width: 1240px; margin-left: auto; margin-right: auto; }
    .welcome-section { align-items: flex-end; gap: 24px; margin-bottom: 36px; }
    .eyebrow { margin: 0 0 10px; color: #6d8179; font-size: 11px; font-weight: 700; letter-spacing: .14em; }
    h1, h2, h3, p { margin-top: 0; }
    h1 { max-width: 680px; margin-bottom: 14px; font-family: Georgia, serif; font-size: clamp(34px, 5vw, 64px); font-weight: 400; line-height: 1.04; letter-spacing: 0; }
    .welcome-copy { max-width: 560px; margin-bottom: 0; color: #66766f; font-size: 16px; line-height: 1.6; }
    .date-card { display: flex; align-items: center; gap: 10px; padding: 13px 16px; border: 1px solid #d5dfd8; border-radius: 12px; color: #557066; background: rgba(255,255,255,.48); white-space: nowrap; }
    .date-card mat-icon { color: #2f7d68; }
    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
    .stat-card { padding: 24px; border: 1px solid #dbe4dd; border-radius: 8px; background: rgba(255,255,255,.65); }
    .featured-stat { color: #fff; border-color: #2f7d68; background: #2f7d68; }
    .stat-icon { display: grid; place-items: center; width: 38px; height: 38px; margin-bottom: 24px; border-radius: 11px; color: #2f7d68; background: #d9eee6; }
    .stat-icon.soft { color: #8a6745; background: #f1e5d4; }
    .stat-icon.warm { color: #9b5b58; background: #f4dddd; }
    .featured-stat .stat-icon { color: #fff; background: rgba(255,255,255,.18); }
    .stat-card p { margin-bottom: 8px; color: #6d8179; font-size: 14px; }
    .featured-stat p { color: #d9eee6; }
    .stat-card strong { display: block; margin-bottom: 7px; font-family: Georgia, serif; font-size: 38px; font-weight: 400; }
    .stat-card span { color: #87948f; font-size: 13px; }
    .featured-stat span { color: #c9e4da; }
    .content-grid { display: grid; grid-template-columns: 1.45fr .8fr; gap: 24px; }
    .closet-card, .suggestion-card { min-height: 360px; padding: 28px; border: 1px solid #dbe4dd; border-radius: 8px; background: rgba(255,255,255,.73); }
    .section-heading { align-items: flex-start; }
    .section-heading h2, .suggestion-card h2 { margin-bottom: 0; font-family: Georgia, serif; font-size: 28px; font-weight: 400; }
    .section-heading > mat-icon { color: #9baba3; }
    .empty-closet { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 250px; text-align: center; }
    .hanger-icon { display: grid; place-items: center; width: 58px; height: 58px; margin-bottom: 16px; border-radius: 50%; color: #2f7d68; background: #e1f0e9; }
    .empty-closet h3 { margin-bottom: 8px; font-size: 18px; }
    .empty-closet p { max-width: 340px; margin-bottom: 20px; color: #7a8983; line-height: 1.5; }
    .empty-closet button { background: #2f7d68; }
    .onboarding-step { display: flex; flex-direction: column; align-items: flex-start; min-height: 250px; padding-top: 28px; }
    .step-icon { display: grid; place-items: center; width: 58px; height: 58px; margin-bottom: 16px; border-radius: 50%; color: #2f7d68; background: #e1f0e9; }
    .onboarding-step h3 { margin-bottom: 8px; font-size: 18px; }
    .onboarding-step > p { max-width: 460px; margin-bottom: 20px; color: #7a8983; line-height: 1.5; }
    .style-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
    .style-chips span { padding: 8px 12px; border-radius: 999px; color: #315147; background: #e1f0e9; font-size: 13px; font-weight: 700; }
    .psychometric-question strong { display: block; margin-bottom: 8px; color: #315147; font-size: 14px; }
    .answer-options { display: flex; flex-wrap: wrap; gap: 8px; }
    .answer-options button { padding: 9px 12px; border: 1px solid #d5dfd8; border-radius: 8px; color: #557066; background: #fff; cursor: pointer; }
    .answer-options button.selected { border-color: #2f7d68; color: #fff; background: #2f7d68; }
    .suggestion-card { position: relative; overflow: hidden; color: #fff; border-color: #315147; background: #315147; }
    .suggestion-card .eyebrow { color: #bdd8cb; }
    .suggestion-card h2 { max-width: 300px; margin-bottom: 16px; font-size: 34px; line-height: 1.1; }
    .suggestion-card > p:not(.eyebrow) { max-width: 290px; color: #d2e2da; line-height: 1.6; }
    .suggestion-card button { padding: 0; color: #fff; }
    .suggestion-card button mat-icon { margin-left: 8px; font-size: 18px; vertical-align: middle; }
    .suggestion-orbit { position: absolute; top: 24px; right: 24px; display: grid; place-items: center; width: 52px; height: 52px; border: 1px solid rgba(255,255,255,.28); border-radius: 50%; color: #f4d7a7; }
    .carousel-controls { position: absolute; top: 88px; right: 24px; display: flex; gap: 4px; }
    .carousel-controls button { width: 34px; height: 34px; padding: 0; border: 1px solid rgba(255,255,255,.28); border-radius: 50%; }
    .carousel-controls button mat-icon { margin: 0; font-size: 18px; }
    .daily-carousel { display: flex; gap: 12px; margin: 28px 0 24px; padding-bottom: 8px; overflow-x: auto; scroll-behavior: smooth; scroll-snap-type: x mandatory; scrollbar-width: thin; }
    .daily-item { flex: 0 0 124px; overflow: hidden; border: 1px solid rgba(255,255,255,.2); border-radius: 8px; background: rgba(255,255,255,.1); scroll-snap-align: start; }
    .daily-item img { display: block; width: 100%; height: 142px; object-fit: cover; background: #dbe4dd; }
    .daily-item-info { display: flex; flex-direction: column; gap: 4px; padding: 10px; }
    .daily-item-info span { color: #bdd8cb; font-size: 10px; text-transform: uppercase; letter-spacing: .08em; }
    .daily-item-info strong { overflow: hidden; color: #fff; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
    .style-profile-summary { margin-top: 24px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,.2); }
    .style-profile-summary .eyebrow { margin-bottom: 6px; }
    .style-profile-summary h3 { margin-bottom: 8px; color: #f4d7a7; font-family: Georgia, serif; font-size: 24px; font-weight: 400; }
    .style-profile-summary p:not(.eyebrow) { margin-bottom: 0; }
    @media (max-width: 760px) {
      .dashboard-shell { padding: 20px 18px 42px; }
      .topbar { margin-bottom: 52px; }
      .topbar button { min-width: 0; padding: 0 10px; }
      .topbar button mat-icon { margin: 0; }
      .topbar button { font-size: 0; }
      .topbar button mat-icon { font-size: 21px; }
      .welcome-section { display: block; }
      .date-card { display: inline-flex; margin-top: 24px; }
      .stats-grid, .content-grid { grid-template-columns: 1fr; }
      .content-grid { gap: 16px; }
      .closet-card, .suggestion-card { min-height: auto; padding: 22px; }
      .item-form-stage { min-height: calc(100vh - 110px); place-items: start center; padding-top: 28px; }
    }
  `]
})
export class DashboardComponent implements OnDestroy {
  @ViewChild('dailyCarousel') private dailyCarousel?: ElementRef<HTMLDivElement>;
  private readonly supabase = getSupabaseClient(environment.supabaseUrl, environment.supabaseKey);
  private readonly router = inject(Router);
  readonly today = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' }).format(new Date());
  readonly userEmail = signal('');
  readonly itemCount = signal(0);
  readonly showItemForm = signal(false);
  readonly isLeavingDashboard = signal(false);
  readonly savingItem = signal(false);
  readonly formError = signal('');
  readonly dailyItems = signal<ClosetItem[]>([]);
  readonly stylePreferences = signal<string[]>([]);
  readonly onboardingStep = signal<1 | 2 | 3 | 4>(1);
  readonly detectedStyle = signal<string[]>([]);
  readonly psychometricAnswers = signal<Record<string, string>>({});
  readonly personalityProfile = signal('');
  readonly savingOnboarding = signal(false);
  readonly onboardingError = signal('');
  readonly savingProfile = signal(false);
  readonly profileError = signal('');
  profileName = '';
  profileAvatarUrl = '';
  selectedProfileAvatar: File | null = null;
  profileAvatarPreviewUrl = '';
  profileRecoveryEmail = '';
  profilePronouns = '';
  readonly psychometricQuestions = [
    {
      id: 'energy',
      text: '¿Cómo prefieres pasar un día libre?',
      options: [
        { value: 'active', label: 'En movimiento' },
        { value: 'calm', label: 'Con calma' },
      ],
    },
    {
      id: 'social',
      text: '¿Qué plan te atrae más?',
      options: [
        { value: 'extrovert', label: 'Rodeado de gente' },
        { value: 'reserved', label: 'Con pocas personas' },
      ],
    },
    {
      id: 'adventure',
      text: 'Cuando viajas, ¿qué haces?',
      options: [
        { value: 'adventurous', label: 'Improviso y exploro' },
        { value: 'planner', label: 'Planeo la ruta' },
      ],
    },
  ];
  itemName = '';
  itemCategory = 'tops';
  itemColor = '';
  selectedItemImage: File | null = null;
  itemImagePreviewUrl = '';
  private itemFormTransitionTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.supabase.auth.getUser().then(({ data }) => {
      this.userEmail.set(data.user?.email ?? '');
      if (data.user) {
        this.loadItemCount(data.user.id);
        this.loadDailyItems(data.user.id);
        this.loadStyleProfile(data.user.id);
      }
    });
  }

  private async loadItemCount(userId: string) {
    const { count } = await this.supabase
      .from('items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);
    this.itemCount.set(count ?? 0);
  }

  private async loadDailyItems(userId: string) {
    const { data, error } = await this.supabase
      .from('items')
      .select('id, name, image_url, category, attributes')
      .eq('user_id', userId);
    if (error) return;

    const categories = ['outerwear', 'tops', 'bottoms', 'shoes', 'accessories'];
    const selected = categories.flatMap((category) => {
      const matches = (data ?? []).filter((item) => item.category === category);
      return matches.length ? [matches[Math.floor(Math.random() * matches.length)]] : [];
    });
    this.dailyItems.set(selected);
    this.detectedStyle.set(this.inferStyle(data ?? []));
    if (data?.length && !this.stylePreferences().length) this.onboardingStep.set(2);
  }

  loadStyleProfile(userId = '') {
    if (!userId) {
      this.supabase.auth.getUser().then(({ data }) => {
        if (data.user) this.loadStyleProfile(data.user.id);
      });
      return;
    }

    this.supabase
      .from('profiles')
      .select('style_preferences, personality_profile, full_name, avatar_url, pronouns, recovery_email')
      .eq('id', userId)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (error && this.isMissingProfileColumn(error)) {
          const fallback = await this.supabase
            .from('profiles')
            .select('style_preferences, body_profile, full_name, avatar_url')
            .eq('id', userId)
            .maybeSingle();
          this.applyProfileData(fallback.data);
          return;
        }
        this.applyProfileData(data);
      });
  }

  private applyProfileData(data: any) {
    const preferences = data?.style_preferences;
    const profile = data?.personality_profile || data?.body_profile?.personality_profile;
    const stylePreferences = Array.isArray(preferences)
      ? preferences.filter((value): value is string => typeof value === 'string')
      : [];
    this.stylePreferences.set(stylePreferences);
    this.profileName = data?.full_name || '';
    this.profileAvatarUrl = data?.avatar_url || '';
    this.profileAvatarPreviewUrl = data?.avatar_url || '';
    this.profilePronouns = data?.pronouns || data?.body_profile?.pronouns || '';
    this.profileRecoveryEmail = data?.recovery_email || data?.body_profile?.recovery_email || '';
    if (stylePreferences.length) this.onboardingStep.set(3);
    if (profile && typeof profile === 'object' && typeof profile.type === 'string') {
      this.personalityProfile.set(profile.type);
      this.onboardingStep.set(4);
    }
  }

  private isMissingPersonalityColumn(error: any) {
    return String(error?.message || '').toLowerCase().includes('personality_profile');
  }

  private isMissingProfileColumn(error: any) {
    const message = String(error?.message || '').toLowerCase();
    return ['personality_profile', 'pronouns', 'recovery_email'].some((column) => message.includes(column));
  }

  onboardingTitle() {
    return {
      1: 'Construye tu closet',
      2: 'Registra tu estilo',
      3: 'Conozcamos tu personalidad',
      4: 'Personaliza tu perfil',
    }[this.onboardingStep()];
  }

  private inferStyle(items: ClosetItem[]) {
    const searchableText = items
      .map((item) => `${item.name} ${JSON.stringify(item.attributes || {})}`.toLowerCase())
      .join(' ');
    const suggestions: string[] = [];

    if (searchableText.includes('denim') || searchableText.includes('jean') || searchableText.includes('mezclilla')) {
      suggestions.push('Urbano');
    }
    if (searchableText.includes('lino') || searchableText.includes('blanco') || searchableText.includes('beige')) {
      suggestions.push('Natural');
    }
    if (items.some((item) => item.category === 'outerwear')) suggestions.push('Versátil');
    if (items.some((item) => item.category === 'accessories')) suggestions.push('Expresivo');
    if (!suggestions.length) suggestions.push('Casual', 'Versátil');

    return [...new Set(suggestions)].slice(0, 3);
  }

  async confirmStyle() {
    this.onboardingError.set('');
    this.savingOnboarding.set(true);
    try {
      const { data: userData } = await this.supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado.');

      const { error } = await this.supabase
        .from('profiles')
        .update({ style_preferences: this.detectedStyle() })
        .eq('id', userData.user.id);
      if (error) throw error;

      this.stylePreferences.set(this.detectedStyle());
      this.onboardingStep.set(3);
    } catch (error: any) {
      this.onboardingError.set(error?.message || 'No se pudo registrar tu estilo.');
    } finally {
      this.savingOnboarding.set(false);
    }
  }

  answerPsychometric(questionId: string, answer: string) {
    this.psychometricAnswers.update((answers) => ({ ...answers, [questionId]: answer }));
  }

  canCompletePsychometric() {
    return this.psychometricQuestions.every((question) => Boolean(this.psychometricAnswers()[question.id]));
  }

  async completePsychometric() {
    if (!this.canCompletePsychometric()) return;
    this.onboardingError.set('');
    this.savingOnboarding.set(true);
    const answers = this.psychometricAnswers();
    const traits = [
      answers['energy'] === 'active' ? 'Activo' : 'Reflexivo',
      answers['social'] === 'extrovert' ? 'Extrovertido' : 'Reservado',
      answers['adventure'] === 'adventurous' ? 'Aventurero' : 'Organizado',
    ];
    const profileType = traits.join(' · ');

    try {
      const { data: userData } = await this.supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado.');

      const profile = { type: profileType, traits, answers };
      let { error } = await this.supabase
        .from('profiles')
        .update({ personality_profile: profile })
        .eq('id', userData.user.id);
      if (error && this.isMissingPersonalityColumn(error)) {
        const { data: currentProfile } = await this.supabase
          .from('profiles')
          .select('body_profile')
          .eq('id', userData.user.id)
          .maybeSingle();
        const bodyProfile = currentProfile?.body_profile && typeof currentProfile.body_profile === 'object'
          ? currentProfile.body_profile
          : {};
        ({ error } = await this.supabase
          .from('profiles')
          .update({ body_profile: { ...bodyProfile, personality_profile: profile } })
          .eq('id', userData.user.id));
      }
      if (error) throw error;

      this.personalityProfile.set(profileType);
      this.onboardingStep.set(4);
    } catch (error: any) {
      this.onboardingError.set(error?.message || 'No se pudo guardar tu perfil.');
    } finally {
      this.savingOnboarding.set(false);
    }
  }

  async saveProfile() {
    this.profileError.set('');
    this.savingProfile.set(true);
    try {
      const { data: userData } = await this.supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado.');
      const avatarUrl = this.selectedProfileAvatar
        ? await this.uploadItemImage(this.selectedProfileAvatar)
        : this.profileAvatarUrl.trim() || null;

      const profileData = {
        full_name: this.profileName.trim() || null,
        avatar_url: avatarUrl,
        pronouns: this.profilePronouns || null,
        recovery_email: this.profileRecoveryEmail.trim().toLowerCase() || null,
      };
      let { error } = await this.supabase
        .from('profiles')
        .update(profileData)
        .eq('id', userData.user.id);

      if (error && this.isMissingProfileColumn(error)) {
        const { data: currentProfile } = await this.supabase
          .from('profiles')
          .select('body_profile')
          .eq('id', userData.user.id)
          .maybeSingle();
        const bodyProfile = currentProfile?.body_profile && typeof currentProfile.body_profile === 'object'
          ? currentProfile.body_profile
          : {};
        ({ error } = await this.supabase
          .from('profiles')
          .update({
            full_name: profileData.full_name,
            avatar_url: profileData.avatar_url,
            body_profile: { ...bodyProfile, pronouns: profileData.pronouns, recovery_email: profileData.recovery_email },
          })
          .eq('id', userData.user.id));
      }
      if (error) throw error;
      this.profileAvatarUrl = avatarUrl || '';
      this.selectedProfileAvatar = null;
      this.clearProfileAvatarPreview();
      this.profileAvatarPreviewUrl = this.profileAvatarUrl;
    } catch (error: any) {
      this.profileError.set(error?.message || 'No se pudo guardar tu perfil.');
    } finally {
      this.savingProfile.set(false);
    }
  }

  scrollDailyItems(direction: number) {
    this.dailyCarousel?.nativeElement.scrollBy({ left: direction * 160, behavior: 'smooth' });
  }

  categoryLabel(category: string) {
    return {
      outerwear: 'Chaqueta',
      tops: 'Parte de arriba',
      bottoms: 'Parte de abajo',
      shoes: 'Zapatos',
      accessories: 'Accesorio',
    }[category] ?? category;
  }

  openItemForm() {
    this.formError.set('');
    this.isLeavingDashboard.set(true);
    this.itemFormTransitionTimer = setTimeout(() => {
      this.isLeavingDashboard.set(false);
      this.showItemForm.set(true);
      this.itemFormTransitionTimer = undefined;
    }, 100);
  }

  closeItemForm() {
    if (this.savingItem()) return;
    if (this.itemFormTransitionTimer) {
      clearTimeout(this.itemFormTransitionTimer);
      this.itemFormTransitionTimer = undefined;
    }
    this.isLeavingDashboard.set(false);
    this.showItemForm.set(false);
    this.formError.set('');
    this.selectedItemImage = null;
    this.clearItemImagePreview();
  }

  ngOnDestroy() {
    if (this.itemFormTransitionTimer) clearTimeout(this.itemFormTransitionTimer);
    this.clearItemImagePreview();
    this.clearProfileAvatarPreview();
  }

  selectItemImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.setItemImage(file);
    input.value = '';
  }

  preventImageDrop(event: DragEvent) {
    event.preventDefault();
  }

  dropItemImage(event: DragEvent) {
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file) this.setItemImage(file);
  }

  pasteItemImage(event: ClipboardEvent) {
    const file = Array.from(event.clipboardData?.items || [])
      .find((item) => item.type.startsWith('image/'))
      ?.getAsFile();
    if (file) {
      event.preventDefault();
      this.setItemImage(file);
    }
  }

  private setItemImage(file: File) {
    if (!file.type.startsWith('image/')) {
      this.formError.set('Selecciona un archivo de imagen válido.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.formError.set('La imagen no puede superar 10 MB.');
      return;
    }
    this.clearItemImagePreview();
    this.selectedItemImage = file;
    this.itemImagePreviewUrl = URL.createObjectURL(file);
    this.formError.set('');
  }

  selectProfileImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.setProfileImage(file);
    input.value = '';
  }

  dropProfileImage(event: DragEvent) {
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file) this.setProfileImage(file);
  }

  pasteProfileImage(event: ClipboardEvent) {
    const file = Array.from(event.clipboardData?.items || [])
      .find((item) => item.type.startsWith('image/'))
      ?.getAsFile();
    if (file) {
      event.preventDefault();
      this.setProfileImage(file);
    }
  }

  private setProfileImage(file: File) {
    if (!file.type.startsWith('image/')) {
      this.profileError.set('Selecciona un archivo de imagen válido.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.profileError.set('La imagen no puede superar 10 MB.');
      return;
    }
    this.clearProfileAvatarPreview();
    this.selectedProfileAvatar = file;
    this.profileAvatarPreviewUrl = URL.createObjectURL(file);
    this.profileError.set('');
  }

  private clearProfileAvatarPreview() {
    if (this.profileAvatarPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(this.profileAvatarPreviewUrl);
    this.profileAvatarPreviewUrl = '';
  }

  private clearItemImagePreview() {
    if (this.itemImagePreviewUrl) URL.revokeObjectURL(this.itemImagePreviewUrl);
    this.itemImagePreviewUrl = '';
  }

  private async uploadItemImage(file: File) {
    const { cloudinaryCloudName, cloudinaryUploadPreset } = environment;
    if (!cloudinaryCloudName || !cloudinaryUploadPreset) {
      throw new Error('Configura cloudinaryCloudName y cloudinaryUploadPreset en el entorno web.');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', cloudinaryUploadPreset);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinaryCloudName)}/image/upload`, {
      method: 'POST',
      body: formData,
    });
    const result = await response.json() as { secure_url?: string; error?: { message?: string } };
    if (!response.ok || !result.secure_url) {
      throw new Error(result.error?.message || 'Cloudinary no pudo subir la imagen.');
    }
    return result.secure_url;
  }

  async saveItem() {
    this.formError.set('');
    if (!this.itemName.trim() || !this.selectedItemImage) {
      this.formError.set('Completa el nombre y selecciona una imagen.');
      return;
    }

    this.savingItem.set(true);
    try {
      const { data: userData } = await this.supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado. Inicia sesión de nuevo.');
      const imageUrl = await this.uploadItemImage(this.selectedItemImage);

      const { error } = await this.supabase.from('items').insert({
        user_id: userData.user.id,
        name: this.itemName.trim(),
        image_url: imageUrl,
        category: this.itemCategory,
        attributes: this.itemColor.trim() ? { color: this.itemColor.trim() } : {},
        is_favorite: false,
        wear_count: 0,
      });
      if (error) throw error;

      this.itemCount.update((count) => count + 1);
      this.loadDailyItems(userData.user.id);
      this.itemName = '';
      this.itemColor = '';
      this.selectedItemImage = null;
      this.clearItemImagePreview();
      this.showItemForm.set(false);
      this.formError.set('');
    } catch (error: any) {
      this.formError.set(error?.message || 'No se pudo guardar la prenda.');
    } finally {
      this.savingItem.set(false);
    }
  }

  async signOut() {
    await this.supabase.auth.signOut();
    await this.router.navigate(['/']);
  }
}

type ClosetItem = {
  id: string;
  name: string;
  image_url: string;
  category: string;
  attributes: Record<string, unknown>;
};
