import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

type AuthLogLevel = 'info' | 'warn' | 'error';

type AuthLogEntry = {
  timestamp: string;
  level: AuthLogLevel;
  step: string;
  details?: Record<string, unknown>;
};

const storageKey = 'stylevault-auth-debug-log';

const readStoredEntries = async () => {
  if (Platform.OS === 'web') {
    return globalThis.localStorage?.getItem(storageKey);
  }
  return AsyncStorage.getItem(storageKey);
};

const writeStoredEntries = async (value: string) => {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(storageKey, value);
    return;
  }
  await AsyncStorage.setItem(storageKey, value);
};

export const authLog = async (
  level: AuthLogLevel,
  step: string,
  details?: Record<string, unknown>,
) => {
  const entry: AuthLogEntry = {
    timestamp: new Date().toISOString(),
    level,
    step,
    details,
  };

  console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](
    '[StyleVault Auth]',
    step,
    details || '',
  );

  try {
    const rawEntries = await readStoredEntries();
    const entries: AuthLogEntry[] = rawEntries ? JSON.parse(rawEntries) : [];
    await writeStoredEntries(JSON.stringify([...entries, entry].slice(-200)));
  } catch {
    // El diagnóstico nunca debe impedir el registro.
  }
};
