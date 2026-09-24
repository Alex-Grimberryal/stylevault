import { Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { setSupabaseStorage } from '@stylevault/shared';

// AsyncStorage solo existe en Android/iOS. En Expo web el cliente compartido
// usa localStorage por defecto.
if (Platform.OS !== 'web') {
  setSupabaseStorage(AsyncStorage);
}

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* 
        Aquí podemos añadir un AuthProvider que escuche los cambios de sesión
        de Supabase y redirija automáticamente a (auth)/login o a (tabs)
      */}
      <Stack.Screen name="(auth)/login" options={{ presentation: 'modal' }} />
      <Stack.Screen name="dashboard" options={{ presentation: 'card' }} />
    </Stack>
  );
}
