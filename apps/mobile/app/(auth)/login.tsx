import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { getSupabaseClient } from '@stylevault/shared';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { authLog } from '../../utils/auth-debug.logger';

WebBrowser.maybeCompleteAuthSession();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'url_placeholder';
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'key_placeholder';
const supabase = getSupabaseClient(supabaseUrl, supabaseKey);
const redirectTo = Linking.createURL('auth/callback');

const createSessionFromUrl = async (url: string) => {
  const parsedUrl = new URL(url);
  const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ''));
  const queryParams = parsedUrl.searchParams;
  const accessToken = hashParams.get('access_token') || queryParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token') || queryParams.get('refresh_token');
  const errorDescription = hashParams.get('error_description') || queryParams.get('error_description');

  if (errorDescription) throw new Error(errorDescription);
  if (!accessToken || !refreshToken) return;

  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;
};

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const incomingUrl = Linking.useURL();

  useEffect(() => {
    authLog('info', 'auth_screen_loaded', { redirectTo });
    supabase.auth.getSession().then(({ data }) => {
      authLog('info', 'initial_session_checked', { hasSession: Boolean(data.session) });
      if (data.session) router.replace('/dashboard');
    }).catch((error: any) => authLog('error', 'initial_session_failed', { message: error?.message }));
  }, []);

  useEffect(() => {
    if (!incomingUrl) return;

    createSessionFromUrl(incomingUrl).catch((error: any) => {
      authLog('error', 'oauth_callback_failed', { message: error?.message });
      Alert.alert('Error de autenticación', error.message);
    });
  }, [incomingUrl]);

  const handleEmailAuth = async () => {
    setErrorMessage('');
    const normalizedEmail = email.trim().toLowerCase();
    authLog('info', 'auth_submit_started', { mode: isLogin ? 'login' : 'register' });

    if (!normalizedEmail || !password) {
      authLog('warn', 'validation_failed', { reason: 'missing_email_or_password' });
      setErrorMessage('Introduce tu email y contraseña.');
      return;
    }
    if (!isLogin && password.length < 6) {
      authLog('warn', 'validation_failed', { reason: 'password_too_short' });
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        authLog('info', 'supabase_request_started', { operation: 'signInWithPassword', email: normalizedEmail });
        const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (error) throw error;
        authLog('info', 'login_succeeded');
        router.replace('/dashboard');
      } else {
        authLog('info', 'supabase_request_started', { operation: 'signUp', email: normalizedEmail });
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        authLog('info', 'signup_response_received', {
          hasUser: Boolean(data.user),
          hasSession: Boolean(data.session),
          identityCount: data.user?.identities?.length ?? null,
        });
        if (data.user?.identities?.length === 0) {
          throw new Error('Ese email ya tiene una cuenta. Inicia sesión o usa otro email.');
        }
        if (data.session) {
          authLog('info', 'signup_succeeded_with_session');
          router.replace('/dashboard');
        } else {
          authLog('info', 'signup_created_pending_confirmation');
          setRegistrationSuccess(true);
          setEmail('');
          setPassword('');
        }
      }
    } catch (error: any) {
      const message = getAuthErrorMessage(error);
      authLog('error', 'auth_request_failed', { message, status: error?.status, code: error?.code });
      setErrorMessage(message);
    } finally {
      authLog('info', 'auth_submit_finished');
      setLoading(false);
    }
  };

  const getAuthErrorMessage = (error: any) => {
    const message = String(error?.message || 'No se pudo completar la operación.');
    if (message.toLowerCase().includes('database error saving new user')) {
      return 'Supabase no pudo crear tu perfil. Revisa el trigger de profiles.';
    }
    if (message.toLowerCase().includes('email not confirmed')) {
      return 'Confirma tu email desde el correo que te enviamos.';
    }
    return message;
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      if (!data.url) throw new Error('Supabase no devolvio una URL de autenticacion.');

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === 'success') {
        await createSessionFromUrl(result.url);
      }
    } catch (error: any) {
      Alert.alert('Error de autenticacion', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>StyleVault</Text>
      <Text style={styles.subtitle}>Tu closet digital inteligente</Text>

      {registrationSuccess ? (
        <View style={styles.successState}>
          <View style={styles.successIcon}><Text style={styles.check}>✓</Text></View>
          <Text style={styles.successTitle}>Revisa tu correo</Text>
          <Text style={styles.successText}>Te enviamos un enlace para confirmar tu cuenta de StyleVault.</Text>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => {
            setRegistrationSuccess(false);
            setIsLogin(true);
            setErrorMessage('');
          }}>
            <Text style={styles.secondaryButtonText}>Volver al inicio de sesión</Text>
          </TouchableOpacity>
        </View>
      ) : <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          placeholder="Contraseña"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        {!isLogin && <Text style={styles.hint}>Mínimo 6 caracteres. Recibirás un correo de confirmación.</Text>}

        <TouchableOpacity style={styles.primaryButton} onPress={handleEmailAuth} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : (
            <Text style={styles.buttonText}>{isLogin ? 'Iniciar Sesión' : 'Registrarse'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={styles.switchModeBtn}>
          <Text style={styles.switchModeText}>
            {isLogin ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
          </Text>
        </TouchableOpacity>
        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
      </View>}

      {!registrationSuccess && <View style={styles.dividerContainer}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>O ingresa con</Text>
        <View style={styles.line} />
      </View>}

      {!registrationSuccess && <View style={styles.socialContainer}>
        <TouchableOpacity style={styles.socialButton} onPress={() => handleOAuth('google')}>
          <Text style={styles.socialButtonText}>Google</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.socialButton} onPress={() => handleOAuth('apple')}>
          <Text style={styles.socialButtonText}>Apple</Text>
        </TouchableOpacity>
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 48,
  },
  hint: {
    color: '#71817a',
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    color: '#b33f46',
    textAlign: 'center',
    lineHeight: 20,
  },
  successState: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  successIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#2f7d68',
    marginBottom: 18,
  },
  check: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '700',
  },
  successTitle: {
    color: '#20352f',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  successText: {
    maxWidth: 290,
    color: '#63716d',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  secondaryButton: {
    padding: 14,
    borderWidth: 1,
    borderColor: '#b8c8bf',
    borderRadius: 8,
  },
  secondaryButtonText: {
    color: '#315147',
    fontWeight: '600',
  },
  form: {
    gap: 16,
  },
  input: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  primaryButton: {
    backgroundColor: '#000',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  switchModeBtn: {
    padding: 16,
    alignItems: 'center',
  },
  switchModeText: {
    color: '#666',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 32,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  dividerText: {
    paddingHorizontal: 16,
    color: '#666',
  },
  socialContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  socialButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  socialButtonText: {
    fontWeight: '600',
  }
});
