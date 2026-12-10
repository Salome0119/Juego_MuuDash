import React, { useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

export interface LoginScreenProps {
  onBack: () => void;
  onAuthenticated: () => void;
}

type Mode = 'login' | 'register';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onBack,
  onAuthenticated,
}) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cardWidth = Math.min(460, width * 0.9);

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }
    const name = username.trim();
    if (!name || !password) {
      setError('Escribe usuario y contraseña.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'login') {
        await login(name, password);
      } else {
        await register(name, password);
      }
      onAuthenticated();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Ocurrió un error inesperado.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground
      source={require('../../assets/fondos/fondo_inicio.webp')}
      style={styles.background}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
      accessible={false}
    >
      <View style={styles.scrim} pointerEvents="none" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + 12,
              paddingBottom: insets.bottom + 12,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.card, { width: cardWidth }]}>
            <Text style={styles.title}>
              {mode === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'}
            </Text>
            <Text style={styles.subtitle}>
              {mode === 'login'
                ? 'Entra para guardar tu progreso en la nube.'
                : 'Regístrate para desbloquear niveles.'}
            </Text>

            <Text style={styles.label}>Usuario</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              placeholder="tu_usuario"
              placeholderTextColor="rgba(255,255,255,0.4)"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              editable={!submitting}
              style={styles.input}
            />

            <Text style={styles.label}>Contraseña</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••"
              placeholderTextColor="rgba(255,255,255,0.4)"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
              editable={!submitting}
              onSubmitEditing={handleSubmit}
              style={styles.input}
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel={mode === 'login' ? 'Entrar' : 'Registrarme'}
              style={({ pressed }) => [
                styles.primaryButton,
                (pressed || submitting) && styles.primaryButtonPressed,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#2A1405" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {mode === 'login' ? 'Entrar' : 'Registrarme'}
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              disabled={submitting}
              style={styles.switchButton}
            >
              <Text style={styles.switchText}>
                {mode === 'login'
                  ? '¿No tienes cuenta? Regístrate'
                  : '¿Ya tienes cuenta? Inicia sesión'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onBack}
              disabled={submitting}
              style={styles.backButton}
            >
              <Text style={styles.backText}>Volver al inicio</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#0b1026',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(6, 8, 30, 0.6)',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 24,
    padding: 24,
    backgroundColor: 'rgba(12, 16, 44, 0.92)',
    borderWidth: 2,
    borderColor: 'rgba(255, 214, 130, 0.7)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 12,
  },
  title: {
    color: '#FFD36E',
    fontSize: 26,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 1,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 16,
    color: '#D8D2F0',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  label: {
    marginBottom: 6,
    color: '#F4F0FF',
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    marginBottom: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.18)',
    color: '#FFFFFF',
    fontSize: 16,
  },
  error: {
    marginBottom: 12,
    color: '#FF8A8A',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  primaryButton: {
    marginTop: 4,
    minHeight: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF9F1C',
    borderWidth: 2,
    borderColor: '#FFF3D6',
  },
  primaryButtonPressed: {
    backgroundColor: '#F48013',
    opacity: 0.92,
  },
  primaryButtonText: {
    color: '#2A1405',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  switchButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  switchText: {
    color: '#8FE9FF',
    fontSize: 14,
    fontWeight: '700',
  },
  backButton: {
    marginTop: 10,
    alignItems: 'center',
  },
  backText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 13,
    fontWeight: '600',
  },
});
