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
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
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
      console.log('Cloud name:', cloudinaryCloudName);
    console.log('Upload preset:', cloudinaryUploadPreset);
    console.log('File:', file.name, file.size, file.type);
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
