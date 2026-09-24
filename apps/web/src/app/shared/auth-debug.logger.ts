export type AuthLogLevel = 'info' | 'warn' | 'error';

type AuthLogEntry = {
  timestamp: string;
  level: AuthLogLevel;
  step: string;
  details?: Record<string, unknown>;
};

const storageKey = 'stylevault-auth-debug-log';

const readEntries = (): AuthLogEntry[] => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || '[]');
  } catch {
    return [];
  }
};

export const authLog = (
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
  const entries = [...readEntries(), entry].slice(-200);

  try {
    localStorage.setItem(storageKey, JSON.stringify(entries));
  } catch {
    // Logging must never block authentication if browser storage is unavailable.
  }

  const output = details ? [step, details] : [step];
  if (level === 'error') console.error('[StyleVault Auth]', ...output);
  else if (level === 'warn') console.warn('[StyleVault Auth]', ...output);
  else console.info('[StyleVault Auth]', ...output);
};

export const downloadAuthLog = () => {
  const content = JSON.stringify(readEntries(), null, 2);
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `stylevault-auth-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  link.click();
  URL.revokeObjectURL(url);
};

export const clearAuthLog = () => {
  localStorage.removeItem(storageKey);
};
