import { Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setSupabaseStorage } from '@stylevault/shared';

// Inyectamos AsyncStorage en el cliente de Supabase para que las sesiones
// se guarden localmente y podamos tener offline auth en la app móvil.
setSupabaseStorage(AsyncStorage);

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* 
        Aquí podemos añadir un AuthProvider que escuche los cambios de sesión
        de Supabase y redirija automáticamente a (auth)/login o a (tabs)
      */}
      <Stack.Screen name="(auth)/login" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
