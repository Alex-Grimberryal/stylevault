import { Component, inject, signal } from '@angular/core';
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
    <main class="dashboard-shell" [class.item-flow-active]="showItemForm()">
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
              <p class="eyebrow">PRIMER PASO</p>
              <h2>Construye tu closet</h2>
            </div>
            <mat-icon>arrow_forward</mat-icon>
          </div>
          <div class="empty-closet">
            <div class="hanger-icon"><mat-icon>checkroom</mat-icon></div>
            <h3>Tu espacio empieza aquí</h3>
            <p>Sube una prenda, define su categoría y deja que tu colección tome forma.</p>
            <button mat-flat-button type="button" (click)="openItemForm()">
              <mat-icon>add</mat-icon>
              Añadir primera prenda
            </button>
          </div>
        </article>

        <aside class="suggestion-card">
          <div class="suggestion-orbit"><mat-icon>auto_awesome</mat-icon></div>
          <p class="eyebrow">IDEA DEL DÍA</p>
          <h2>Empieza por tus prendas más versátiles.</h2>
          <p>Una camiseta neutra, un pantalón favorito y una tercera capa pueden abrir muchas combinaciones.</p>
          <button mat-button type="button">Explorar inspiración <mat-icon>arrow_forward</mat-icon></button>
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

            <mat-form-field appearance="outline" class="form-step step-three">
              <mat-label>URL de imagen</mat-label>
              <input matInput type="url" [(ngModel)]="itemImageUrl" name="itemImageUrl" placeholder="https://..." required>
              <mat-hint>Usaremos Storage de Supabase en el siguiente paso.</mat-hint>
            </mat-form-field>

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
    .item-flow-active .topbar { opacity: .35; transition: opacity 300ms ease; }
    .item-form-stage { display: grid; place-items: center; min-height: calc(100vh - 150px); animation: form-stage-in 500ms ease both; }
    .item-form-shell { width: min(100%, 580px); }
    .form-heading { display: flex; align-items: flex-start; gap: 18px; margin-bottom: 48px; }
    .form-heading h2 { margin: 0; font-family: Georgia, serif; font-size: clamp(30px, 5vw, 48px); font-weight: 400; line-height: 1.05; }
    .form-heading button { margin-top: -8px; color: #315147; }
    .item-form { display: flex; flex-direction: column; gap: 4px; }
    .form-step { opacity: 0; animation: field-cascade 500ms ease forwards; }
    .step-one { animation-delay: 500ms; }
    .step-two { animation-delay: 1000ms; }
    .step-three { animation-delay: 1500ms; }
    .step-four { animation-delay: 2000ms; }
    .step-five { animation-delay: 2500ms; }
    .form-actions { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 14px; }
    .form-actions button mat-icon { margin-right: 5px; }
    .form-error { margin: 10px 0; color: #b33f46; }
    @keyframes content-fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes form-stage-in { from { opacity: 0; } to { opacity: 1; } }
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
    .suggestion-card { position: relative; overflow: hidden; color: #fff; border-color: #315147; background: #315147; }
    .suggestion-card .eyebrow { color: #bdd8cb; }
    .suggestion-card h2 { max-width: 300px; margin-bottom: 16px; font-size: 34px; line-height: 1.1; }
    .suggestion-card > p:not(.eyebrow) { max-width: 290px; color: #d2e2da; line-height: 1.6; }
    .suggestion-card button { padding: 0; color: #fff; }
    .suggestion-card button mat-icon { margin-left: 8px; font-size: 18px; vertical-align: middle; }
    .suggestion-orbit { position: absolute; top: 24px; right: 24px; display: grid; place-items: center; width: 52px; height: 52px; border: 1px solid rgba(255,255,255,.28); border-radius: 50%; color: #f4d7a7; }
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
export class DashboardComponent {
  private readonly supabase = getSupabaseClient(environment.supabaseUrl, environment.supabaseKey);
  private readonly router = inject(Router);
  readonly today = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' }).format(new Date());
  readonly userEmail = signal('');
  readonly itemCount = signal(0);
  readonly showItemForm = signal(false);
  readonly savingItem = signal(false);
  readonly formError = signal('');
  itemName = '';
  itemCategory = 'tops';
  itemImageUrl = '';
  itemColor = '';

  constructor() {
    this.supabase.auth.getUser().then(({ data }) => {
      this.userEmail.set(data.user?.email ?? '');
      if (data.user) this.loadItemCount(data.user.id);
    });
  }

  private async loadItemCount(userId: string) {
    const { count } = await this.supabase
      .from('items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);
    this.itemCount.set(count ?? 0);
  }

  openItemForm() {
    this.formError.set('');
    this.showItemForm.set(true);
  }

  closeItemForm() {
    if (this.savingItem()) return;
    this.showItemForm.set(false);
    this.formError.set('');
  }

  async saveItem() {
    this.formError.set('');
    if (!this.itemName.trim() || !this.itemImageUrl.trim()) {
      this.formError.set('Completa el nombre y la URL de imagen.');
      return;
    }

    this.savingItem.set(true);
    try {
      const { data: userData } = await this.supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado. Inicia sesión de nuevo.');

      const { error } = await this.supabase.from('items').insert({
        user_id: userData.user.id,
        name: this.itemName.trim(),
        image_url: this.itemImageUrl.trim(),
        category: this.itemCategory,
        attributes: this.itemColor.trim() ? { color: this.itemColor.trim() } : {},
        is_favorite: false,
        wear_count: 0,
      });
      if (error) throw error;

      this.itemCount.update((count) => count + 1);
      this.itemName = '';
      this.itemImageUrl = '';
      this.itemColor = '';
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
