import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getSupabaseClient } from '@stylevault/shared';

const supabase = getSupabaseClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'url_placeholder',
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'key_placeholder',
);

const cloudinaryCloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || 'ml_stylevault';
const cloudinaryUploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'ml_stylevault';

const categories = [
  { value: 'outerwear', label: 'Chaqueta' },
  { value: 'tops', label: 'Parte de arriba' },
  { value: 'bottoms', label: 'Parte de abajo' },
  { value: 'shoes', label: 'Zapatos' },
  { value: 'accessories', label: 'Accesorio' },
];

const questions = [
  { id: 'energy', text: '¿Cómo prefieres pasar un día libre?', options: [['active', 'En movimiento'], ['calm', 'Con calma']] },
  { id: 'social', text: '¿Qué plan te atrae más?', options: [['extrovert', 'Rodeado de gente'], ['reserved', 'Con pocas personas']] },
  { id: 'adventure', text: 'Cuando viajas, ¿qué haces?', options: [['adventurous', 'Improviso y exploro'], ['planner', 'Planeo la ruta']] },
] as const;

type ClosetItem = { id: string; name: string; image_url: string; category: string; attributes: Record<string, unknown> };
type ProfileData = { style_preferences?: unknown; personality_profile?: any; body_profile?: any; full_name?: string; avatar_url?: string; pronouns?: string; recovery_email?: string };

export default function DashboardScreen() {
  const [email, setEmail] = useState('');
  const [items, setItems] = useState<ClosetItem[]>([]);
  const [dailyItems, setDailyItems] = useState<ClosetItem[]>([]);
  const [detectedStyle, setDetectedStyle] = useState<string[]>([]);
  const [personalityProfile, setPersonalityProfile] = useState('');
  const [step, setStep] = useState(1);
  const [showItemForm, setShowItemForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [itemName, setItemName] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState('');
  const [itemColor, setItemColor] = useState('');
  const [itemCategory, setItemCategory] = useState('tops');
  const [profileName, setProfileName] = useState('');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState('');
  const [profileImageUri, setProfileImageUri] = useState('');
  const [profileRecoveryEmail, setProfileRecoveryEmail] = useState('');
  const [profilePronouns, setProfilePronouns] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // La carga inicial solo debe ocurrir una vez al montar el dashboard.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void loadDashboard(); }, []);

  async function loadDashboard() {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    setEmail(userData.user.email || '');
    const [itemsResult, profileResult] = await Promise.all([
      supabase.from('items').select('id, name, image_url, category, attributes').eq('user_id', userData.user.id),
      supabase.from('profiles').select('style_preferences, personality_profile, full_name, avatar_url, pronouns, recovery_email').eq('id', userData.user.id).maybeSingle(),
    ]);
    const loadedItems = (itemsResult.data || []) as ClosetItem[];
    setItems(loadedItems);
    setDailyItems(categories.flatMap((category) => {
      const matches = loadedItems.filter((item) => item.category === category.value);
      return matches.length ? [matches[Math.floor(Math.random() * matches.length)]] : [];
    }));
    setDetectedStyle(inferStyle(loadedItems));

    let profile = profileResult.data as ProfileData | null;
    if (profileResult.error && isMissingProfileColumn(profileResult.error)) {
      const fallback = await supabase.from('profiles').select('style_preferences, body_profile, full_name, avatar_url').eq('id', userData.user.id).maybeSingle();
      profile = fallback.data as ProfileData | null;
      if (profile?.body_profile) profile = { ...profile, ...profile.body_profile };
    }
    const savedStyles = Array.isArray(profile?.style_preferences) ? profile.style_preferences.filter((value): value is string => typeof value === 'string') : [];
    const savedPersonality = profile?.personality_profile;
    setProfileName(profile?.full_name || '');
    setProfileAvatarUrl(profile?.avatar_url || '');
    setProfilePronouns(profile?.pronouns || '');
    setProfileRecoveryEmail(profile?.recovery_email || '');
    if (savedPersonality?.type) setPersonalityProfile(savedPersonality.type);
    setStep(savedPersonality?.type ? 4 : savedStyles.length ? 3 : loadedItems.length ? 2 : 1);
  }

  function inferStyle(loadedItems: ClosetItem[]) {
    const text = loadedItems.map((item) => `${item.name} ${JSON.stringify(item.attributes || {})}`).join(' ').toLowerCase();
    const suggestions: string[] = [];
    if (text.includes('denim') || text.includes('jean') || text.includes('mezclilla')) suggestions.push('Urbano');
    if (text.includes('lino') || text.includes('blanco') || text.includes('beige')) suggestions.push('Natural');
    if (loadedItems.some((item) => item.category === 'outerwear')) suggestions.push('Versátil');
    if (loadedItems.some((item) => item.category === 'accessories')) suggestions.push('Expresivo');
    return [...new Set(suggestions.length ? suggestions : ['Casual', 'Versátil'])].slice(0, 3);
  }

  function isMissingProfileColumn(error: any) {
    const message = String(error?.message || '').toLowerCase();
    return ['personality_profile', 'pronouns', 'recovery_email'].some((column) => message.includes(column));
  }

  async function pickItemImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage('Necesitamos permiso para acceder a tus fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      setSelectedImageUri(result.assets[0].uri);
      setErrorMessage('');
    }
  }

  async function pickProfileImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage('Necesitamos permiso para acceder a tus fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!result.canceled && result.assets[0]) {
      setProfileImageUri(result.assets[0].uri);
      setErrorMessage('');
    }
  }

  async function uploadItemImage(uri: string) {
    const formData = new FormData();
    formData.append('file', { uri, name: 'stylevault-item.jpg', type: 'image/jpeg' } as any);
    formData.append('upload_preset', cloudinaryUploadPreset);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinaryCloudName)}/image/upload`, { method: 'POST', body: formData });
    const result = await response.json() as { secure_url?: string; error?: { message?: string } };
    if (!response.ok || !result.secure_url) throw new Error(result.error?.message || 'Cloudinary no pudo subir la imagen.');
    return result.secure_url;
  }

  async function saveItem() {
    if (!itemName.trim() || !selectedImageUri) { setErrorMessage('Completa el nombre y selecciona una imagen.'); return; }
    setLoading(true); setErrorMessage('');
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado.');
      const imageUrl = await uploadItemImage(selectedImageUri);
      const { error } = await supabase.from('items').insert({ user_id: userData.user.id, name: itemName.trim(), image_url: imageUrl, category: itemCategory, attributes: itemColor.trim() ? { color: itemColor.trim() } : {}, is_favorite: false, wear_count: 0 });
      if (error) throw error;
      setItemName(''); setSelectedImageUri(''); setItemColor(''); setShowItemForm(false);
      await loadDashboard();
    } catch (error: any) { setErrorMessage(error?.message || 'No se pudo guardar la prenda.'); }
    finally { setLoading(false); }
  }

  async function confirmStyle() {
    setLoading(true); setErrorMessage('');
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado.');
      const { error } = await supabase.from('profiles').update({ style_preferences: detectedStyle }).eq('id', userData.user.id);
      if (error) throw error;
      setStep(3);
    } catch (error: any) { setErrorMessage(error?.message || 'No se pudo registrar tu estilo.'); }
    finally { setLoading(false); }
  }

  async function completePsychometric() {
    if (questions.some((question) => !answers[question.id])) return;
    setLoading(true);
    const traits = [answers.energy === 'active' ? 'Activo' : 'Reflexivo', answers.social === 'extrovert' ? 'Extrovertido' : 'Reservado', answers.adventure === 'adventurous' ? 'Aventurero' : 'Organizado'];
    const profile = { type: traits.join(' · '), traits, answers };
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado.');
      let { error } = await supabase.from('profiles').update({ personality_profile: profile }).eq('id', userData.user.id);
      if (error && isMissingProfileColumn(error)) {
        const { data: currentProfile } = await supabase.from('profiles').select('body_profile').eq('id', userData.user.id).maybeSingle();
        const bodyProfile = currentProfile?.body_profile && typeof currentProfile.body_profile === 'object' ? currentProfile.body_profile : {};
        ({ error } = await supabase.from('profiles').update({ body_profile: { ...bodyProfile, personality_profile: profile } }).eq('id', userData.user.id));
      }
      if (error) throw error;
      setPersonalityProfile(profile.type); setStep(4);
    } catch (error: any) { setErrorMessage(error?.message || 'No se pudo guardar tu perfil.'); }
    finally { setLoading(false); }
  }

  async function saveProfile() {
    setLoading(true); setErrorMessage('');
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Tu sesión ha caducado.');
      const avatarUrl = profileImageUri ? await uploadItemImage(profileImageUri) : profileAvatarUrl.trim() || null;
      const profileData = { full_name: profileName.trim() || null, avatar_url: avatarUrl, pronouns: profilePronouns || null, recovery_email: profileRecoveryEmail.trim().toLowerCase() || null };
      let { error } = await supabase.from('profiles').update(profileData).eq('id', userData.user.id);
      if (error && isMissingProfileColumn(error)) {
        const { data: currentProfile } = await supabase.from('profiles').select('body_profile').eq('id', userData.user.id).maybeSingle();
        const bodyProfile = currentProfile?.body_profile && typeof currentProfile.body_profile === 'object' ? currentProfile.body_profile : {};
        ({ error } = await supabase.from('profiles').update({ full_name: profileData.full_name, avatar_url: profileData.avatar_url, body_profile: { ...bodyProfile, pronouns: profileData.pronouns, recovery_email: profileData.recovery_email } }).eq('id', userData.user.id));
      }
      if (error) throw error;
      setProfileAvatarUrl(avatarUrl || '');
      setProfileImageUri('');
    } catch (error: any) { setErrorMessage(error?.message || 'No se pudo guardar tu perfil.'); }
    finally { setLoading(false); }
  }

  async function signOut() {
    try { await supabase.auth.signOut(); } finally { router.replace('/(auth)/login'); }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.header}><View style={styles.brandRow}><View style={styles.brandMark}><Text style={styles.brandLetter}>S</Text></View><Text style={styles.brand}>StyleVault</Text></View><Pressable onPress={signOut} style={styles.logoutButton}><Text style={styles.logoutText}>Salir</Text></Pressable></View>
          {showItemForm ? <ItemForm itemName={itemName} setItemName={setItemName} selectedImageUri={selectedImageUri} onPickImage={pickItemImage} itemColor={itemColor} setItemColor={setItemColor} itemCategory={itemCategory} setItemCategory={setItemCategory} loading={loading} errorMessage={errorMessage} onCancel={() => { setShowItemForm(false); setSelectedImageUri(''); setErrorMessage(''); }} onSave={saveItem} /> : <>
            <Text style={styles.eyebrow}>TU CLOSET DIGITAL</Text><Text style={styles.title}>Viste mejor con lo que ya tienes.</Text><Text style={styles.subtitle}>Organiza tus prendas, crea combinaciones y haz de cada mañana una decisión sencilla.</Text>
            <View style={styles.statsRow}><Stat value={String(items.length)} label="Prendas" /><Stat value="0" label="Outfits" /><Stat value="0" label="Favoritos" /></View>
            <OnboardingCard step={step} detectedStyle={detectedStyle} answers={answers} profileName={profileName} setProfileName={setProfileName} profileAvatarUrl={profileAvatarUrl} profileImageUri={profileImageUri} onPickProfileImage={pickProfileImage} profileRecoveryEmail={profileRecoveryEmail} setProfileRecoveryEmail={setProfileRecoveryEmail} profilePronouns={profilePronouns} setProfilePronouns={setProfilePronouns} personalityProfile={personalityProfile} loading={loading} errorMessage={errorMessage} onAddItem={() => { setErrorMessage(''); setShowItemForm(true); }} onConfirmStyle={confirmStyle} onAnswer={(id: string, value: string) => setAnswers((current) => ({ ...current, [id]: value }))} onCompletePsychometric={completePsychometric} onSaveProfile={saveProfile} />
            <DailyIdea items={dailyItems} />{!!email && <Text style={styles.accountText}>Sesión iniciada como {email}</Text>}
          </>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ItemForm(props: any) {
  return <View style={styles.formCard}><Pressable onPress={props.onCancel}><Text style={styles.backLink}>‹ Volver</Text></Pressable><Text style={styles.formEyebrow}>NUEVA PRENDA</Text><Text style={styles.cardTitle}>Dale un lugar en tu closet.</Text><TextInput style={styles.input} placeholder="Nombre de la prenda" value={props.itemName} onChangeText={props.setItemName} /><Text style={styles.fieldLabel}>Categoría</Text><View style={styles.optionRow}>{categories.map((category) => <Pressable key={category.value} style={[styles.option, props.itemCategory === category.value && styles.optionSelected]} onPress={() => props.setItemCategory(category.value)}><Text style={[styles.optionText, props.itemCategory === category.value && styles.optionTextSelected]}>{category.label}</Text></Pressable>)}</View><Pressable style={styles.imagePicker} onPress={props.onPickImage}><Text style={styles.imagePickerText}>{props.selectedImageUri ? 'Cambiar imagen' : 'Seleccionar imagen'}</Text></Pressable>{props.selectedImageUri ? <Image source={{ uri: props.selectedImageUri }} style={styles.imagePreview} /> : <Text style={styles.imageHint}>Selecciona una foto desde tu dispositivo.</Text>}<TextInput style={styles.input} placeholder="Color principal" value={props.itemColor} onChangeText={props.setItemColor} />{!!props.errorMessage && <Text style={styles.errorText}>{props.errorMessage}</Text>}<Pressable style={styles.primaryButton} onPress={props.onSave} disabled={props.loading}><Text style={styles.primaryButtonText}>{props.loading ? 'Subiendo y guardando...' : 'Guardar prenda'}</Text></Pressable></View>;
}

function OnboardingCard(props: any) {
  const titles = ['Construye tu closet', 'Registra tu estilo', 'Conozcamos tu personalidad', 'Personaliza tu perfil'];
  return <View style={styles.onboardingCard}><Text style={styles.eyebrow}>PASO {props.step} DE 4</Text><Text style={styles.cardTitle}>{titles[props.step - 1]}</Text>{props.step === 1 && <><Text style={styles.cardText}>Sube una prenda, define su categoría y deja que tu colección tome forma.</Text><Pressable style={styles.primaryButton} onPress={props.onAddItem}><Text style={styles.primaryButtonText}>+ Añadir primera prenda</Text></Pressable></>}{props.step === 2 && <><Text style={styles.cardText}>Analizamos tus prendas para proponerte una dirección estética.</Text><View style={styles.chips}>{props.detectedStyle.map((style: string) => <Text key={style} style={styles.chip}>{style}</Text>)}</View><Pressable style={styles.primaryButton} onPress={props.onConfirmStyle} disabled={props.loading}><Text style={styles.primaryButtonText}>{props.loading ? 'Guardando...' : 'Registrar mi estilo'}</Text></Pressable></>}{props.step === 3 && <><Text style={styles.cardText}>Responde estas preguntas rápidas para adaptar el tono y las sugerencias.</Text>{questions.map((question) => <View key={question.id} style={styles.question}><Text style={styles.questionText}>{question.text}</Text><View style={styles.optionRow}>{question.options.map(([value, label]) => <Pressable key={value} style={[styles.option, props.answers[question.id] === value && styles.optionSelected]} onPress={() => props.onAnswer(question.id, value)}><Text style={[styles.optionText, props.answers[question.id] === value && styles.optionTextSelected]}>{label}</Text></Pressable>)}</View></View>)}<Pressable style={[styles.primaryButton, !questions.every((question) => props.answers[question.id]) && styles.disabledButton]} onPress={props.onCompletePsychometric} disabled={!questions.every((question) => props.answers[question.id]) || props.loading}><Text style={styles.primaryButtonText}>{props.loading ? 'Guardando...' : 'Guardar mi perfil'}</Text></Pressable></>}{props.step === 4 && <><Text style={styles.cardText}>Personaliza tu perfil para que StyleVault se sienta más cercano.</Text><TextInput style={styles.input} placeholder="Nombre o apodo" value={props.profileName} onChangeText={props.setProfileName} /><Pressable style={styles.imagePicker} onPress={props.onPickProfileImage}><Text style={styles.imagePickerText}>{props.profileImageUri || props.profileAvatarUrl ? 'Cambiar avatar' : 'Seleccionar avatar'}</Text></Pressable>{props.profileImageUri || props.profileAvatarUrl ? <Image source={{ uri: props.profileImageUri || props.profileAvatarUrl }} style={styles.avatarPreview} /> : <Text style={styles.imageHint}>Selecciona una foto desde tu dispositivo.</Text>}<Text style={styles.fieldLabel}>Pronombres</Text><View style={styles.optionRow}>{['el', 'ella', 'elle', 'ellx', 'otro'].map((pronoun) => <Pressable key={pronoun} style={[styles.option, props.profilePronouns === pronoun && styles.optionSelected]} onPress={() => props.setProfilePronouns(pronoun)}><Text style={[styles.optionText, props.profilePronouns === pronoun && styles.optionTextSelected]}>{pronoun}</Text></Pressable>)}</View><TextInput style={styles.input} placeholder="Correo alternativo" value={props.profileRecoveryEmail} onChangeText={props.setProfileRecoveryEmail} autoCapitalize="none" keyboardType="email-address" /><Pressable style={styles.primaryButton} onPress={props.onSaveProfile} disabled={props.loading}><Text style={styles.primaryButtonText}>{props.loading ? 'Subiendo y guardando...' : 'Guardar mi perfil'}</Text></Pressable>{!!props.personalityProfile && <Text style={styles.profileResult}>Perfil: {props.personalityProfile}</Text>}</>}{!!props.errorMessage && <Text style={styles.errorText}>{props.errorMessage}</Text>}</View>;
}

function DailyIdea({ items }: { items: ClosetItem[] }) {
  return <View style={styles.dailyCard}><Text style={styles.dailyEyebrow}>IDEA DEL DÍA</Text><Text style={styles.dailyTitle}>{items.length ? 'Tu combinación para hoy.' : 'Completa tu primera combinación.'}</Text><Text style={styles.dailyText}>{items.length ? 'Una prenda de cada categoría para empezar a construir tu outfit.' : 'Registra prendas de distintas categorías para generar una combinación.'}</Text>{items.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>{items.map((item) => <View key={item.id} style={styles.dailyItem}><Image source={{ uri: item.image_url }} style={styles.dailyImage} /><Text style={styles.dailyCategory}>{categoryLabel(item.category)}</Text><Text style={styles.dailyName} numberOfLines={1}>{item.name}</Text></View>)}</ScrollView> : null}</View>;
}

function categoryLabel(category: string) { return categories.find((item) => item.value === category)?.label || category; }
function Stat({ value, label }: { value: string; label: string }) { return <View style={styles.statCard}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f6f7f1' }, keyboardView: { flex: 1 }, container: { flexGrow: 1, padding: 24, paddingBottom: 48 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 48 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, brandMark: { alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 10, backgroundColor: '#2f7d68' }, brandLetter: { color: '#fff', fontSize: 21, fontFamily: 'Georgia' }, brand: { color: '#20352f', fontSize: 18, fontWeight: '700' }, logoutButton: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: '#b8c8bf', borderRadius: 8 }, logoutText: { color: '#315147', fontWeight: '600' },
  eyebrow: { marginBottom: 10, color: '#6d8179', fontSize: 11, fontWeight: '700', letterSpacing: 2 }, title: { color: '#20352f', fontSize: 38, lineHeight: 44, fontFamily: 'Georgia', marginBottom: 14 }, subtitle: { color: '#66766f', fontSize: 16, lineHeight: 25, marginBottom: 28 }, statsRow: { flexDirection: 'row', gap: 10, marginBottom: 22 }, statCard: { flex: 1, padding: 16, borderWidth: 1, borderColor: '#dbe4dd', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.7)' }, statValue: { color: '#2f7d68', fontSize: 28, fontFamily: 'Georgia', marginBottom: 5 }, statLabel: { color: '#71817a', fontSize: 12 },
  onboardingCard: { padding: 22, marginBottom: 22, borderWidth: 1, borderColor: '#dbe4dd', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.75)' }, formCard: { paddingBottom: 22 }, formEyebrow: { marginTop: 26, marginBottom: 10, color: '#6d8179', fontSize: 11, fontWeight: '700', letterSpacing: 2 }, backLink: { color: '#315147', fontSize: 16, fontWeight: '600' }, cardTitle: { color: '#20352f', fontSize: 22, fontWeight: '700', marginBottom: 10 }, cardText: { color: '#7a8983', lineHeight: 21, marginBottom: 20 }, input: { padding: 15, marginBottom: 12, borderWidth: 1, borderColor: '#d5dfd8', borderRadius: 8, backgroundColor: '#fff', color: '#20352f' }, fieldLabel: { marginBottom: 8, color: '#557066', fontSize: 13, fontWeight: '700' }, optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }, option: { paddingHorizontal: 11, paddingVertical: 9, borderWidth: 1, borderColor: '#d5dfd8', borderRadius: 8, backgroundColor: '#fff' }, optionSelected: { borderColor: '#2f7d68', backgroundColor: '#2f7d68' }, optionText: { color: '#557066', fontSize: 12 }, optionTextSelected: { color: '#fff', fontWeight: '700' }, imagePicker: { alignItems: 'center', padding: 16, marginBottom: 8, borderWidth: 1, borderColor: '#b8c8bf', borderRadius: 8 }, imagePickerText: { color: '#315147', fontWeight: '700' }, imageHint: { marginBottom: 12, color: '#7a8983', fontSize: 13 }, imagePreview: { width: '100%', height: 180, marginBottom: 12, borderRadius: 8 }, avatarPreview: { alignSelf: 'center', width: 120, height: 120, marginBottom: 12, borderRadius: 60 }, primaryButton: { alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderRadius: 8, backgroundColor: '#2f7d68' }, primaryButtonText: { color: '#fff', fontWeight: '700' }, disabledButton: { opacity: 0.45 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }, chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, color: '#315147', backgroundColor: '#e1f0e9', fontSize: 13, fontWeight: '700' }, question: { marginBottom: 14 }, questionText: { marginBottom: 8, color: '#315147', fontSize: 14, fontWeight: '700' }, profileResult: { marginTop: 14, color: '#557066', fontSize: 13 }, errorText: { marginBottom: 12, color: '#b33f46', lineHeight: 20 },
  dailyCard: { padding: 22, marginBottom: 22, borderRadius: 8, backgroundColor: '#315147' }, dailyEyebrow: { marginBottom: 10, color: '#bdd8cb', fontSize: 11, fontWeight: '700', letterSpacing: 2 }, dailyTitle: { color: '#fff', fontSize: 28, lineHeight: 32, fontFamily: 'Georgia', marginBottom: 12 }, dailyText: { color: '#d2e2da', lineHeight: 21, marginBottom: 18 }, carousel: { gap: 12, paddingBottom: 4 }, dailyItem: { width: 124, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.1)' }, dailyImage: { width: 124, height: 142, backgroundColor: '#dbe4dd' }, dailyCategory: { paddingTop: 9, paddingHorizontal: 10, color: '#bdd8cb', fontSize: 10, textTransform: 'uppercase' }, dailyName: { padding: 5, paddingHorizontal: 10, color: '#fff', fontSize: 13, fontWeight: '700' }, accountText: { marginTop: 4, color: '#8a9891', fontSize: 12, textAlign: 'center' },
});
