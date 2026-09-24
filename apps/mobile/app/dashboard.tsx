import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getSupabaseClient } from '@stylevault/shared';

const supabase = getSupabaseClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'url_placeholder',
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'key_placeholder',
);

export default function DashboardScreen() {
  const [email, setEmail] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email || ''));
  }, []);

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      router.replace('/(auth)/login');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandLetter}>S</Text></View>
            <Text style={styles.brand}>StyleVault</Text>
          </View>
          <Pressable onPress={signOut} style={styles.logoutButton}>
            <Text style={styles.logoutText}>Salir</Text>
          </Pressable>
        </View>

        <Text style={styles.eyebrow}>TU CLOSET DIGITAL</Text>
        <Text style={styles.title}>Viste mejor con lo que ya tienes.</Text>
        <Text style={styles.subtitle}>
          Organiza tus prendas, crea combinaciones y haz de cada mañana una decisión sencilla.
        </Text>

        <View style={styles.statsRow}>
          <Stat value="0" label="Prendas" />
          <Stat value="0" label="Outfits" />
          <Stat value="0" label="Favoritos" />
        </View>

        <View style={styles.emptyCard}>
          <Text style={styles.cardIcon}>◌</Text>
          <Text style={styles.cardTitle}>Tu espacio empieza aquí</Text>
          <Text style={styles.cardText}>Añade tu primera prenda y deja que tu colección tome forma.</Text>
          <Pressable style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>+ Añadir primera prenda</Text>
          </Pressable>
        </View>

        {!!email && <Text style={styles.accountText}>Sesión iniciada como {email}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f6f7f1' },
  container: { flexGrow: 1, padding: 24, paddingBottom: 48 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 56 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 10, backgroundColor: '#2f7d68' },
  brandLetter: { color: '#fff', fontSize: 21, fontFamily: 'Georgia' },
  brand: { color: '#20352f', fontSize: 18, fontWeight: '700' },
  logoutButton: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: '#b8c8bf', borderRadius: 8 },
  logoutText: { color: '#315147', fontWeight: '600' },
  eyebrow: { marginBottom: 10, color: '#6d8179', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#20352f', fontSize: 38, lineHeight: 44, fontFamily: 'Georgia', marginBottom: 14 },
  subtitle: { color: '#66766f', fontSize: 16, lineHeight: 25, marginBottom: 28 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  statCard: { flex: 1, padding: 16, borderWidth: 1, borderColor: '#dbe4dd', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.7)' },
  statValue: { color: '#2f7d68', fontSize: 28, fontFamily: 'Georgia', marginBottom: 5 },
  statLabel: { color: '#71817a', fontSize: 12 },
  emptyCard: { alignItems: 'center', padding: 28, borderWidth: 1, borderColor: '#dbe4dd', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.72)' },
  cardIcon: { color: '#2f7d68', fontSize: 46, marginBottom: 12 },
  cardTitle: { color: '#20352f', fontSize: 19, fontWeight: '700', marginBottom: 8 },
  cardText: { color: '#7a8983', textAlign: 'center', lineHeight: 21, marginBottom: 20 },
  primaryButton: { paddingHorizontal: 18, paddingVertical: 14, borderRadius: 8, backgroundColor: '#2f7d68' },
  primaryButtonText: { color: '#fff', fontWeight: '700' },
  accountText: { marginTop: 22, color: '#8a9891', fontSize: 12, textAlign: 'center' },
});
