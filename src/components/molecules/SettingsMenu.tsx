import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../constants/theme';

export interface SettingsMenuProps {
  visible: boolean;
  isAuthenticated: boolean;
  username?: string | null;
  onResume: () => void;
  onBackToLevels?: () => void;
  onLogout?: () => void;
}

export const SettingsMenu: React.FC<SettingsMenuProps> = ({
  visible,
  isAuthenticated,
  username,
  onResume,
  onBackToLevels,
  onLogout,
}) => {
  const insets = useSafeAreaInsets();

  if (!visible) {
    return null;
  }

  const showAccountActions = isAuthenticated && !!onBackToLevels && !!onLogout;

  return (
    <View
      style={[
        styles.overlay,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
      pointerEvents="box-none"
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onResume}
        accessibilityRole="button"
        accessibilityLabel="Reanudar partida"
      />

      <View style={styles.panel}>
        <Text style={styles.title}>PAUSA</Text>
        <Text style={styles.subtitle}>
          {isAuthenticated
            ? `Sesión: ${username ?? 'jugador'}`
            : 'Modo invitado'}
        </Text>

        <Pressable
          onPress={onResume}
          style={({ pressed }) => [
            styles.action,
            styles.primaryAction,
            pressed && styles.actionPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Reanudar juego"
        >
          <Text style={styles.primaryActionText}>▶ Reanudar</Text>
        </Pressable>

        {showAccountActions && (
          <>
            <Pressable
              onPress={onBackToLevels}
              style={({ pressed }) => [
                styles.action,
                pressed && styles.actionPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Volver a los niveles"
            >
              <Text style={styles.actionText}>Volver a niveles</Text>
            </Pressable>

            <Pressable
              onPress={onLogout}
              style={({ pressed }) => [
                styles.action,
                styles.dangerAction,
                pressed && styles.actionPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
            >
              <Text style={styles.dangerActionText}>Cerrar sesión</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4, 15, 24, 0.62)',
    zIndex: 1200,
    elevation: 1200,
  },
  panel: {
    width: '72%',
    maxWidth: 360,
    minWidth: 240,
    alignSelf: 'center',
    backgroundColor: 'rgba(9, 27, 40, 0.97)',
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(255, 225, 77, 0.65)',
    paddingVertical: 18,
    paddingHorizontal: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
  },
  title: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    textShadowColor: COLORS.textShadow,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  action: {
    marginTop: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryAction: {
    borderColor: 'rgba(140, 235, 160, 0.9)',
    backgroundColor: 'rgba(70, 190, 110, 0.28)',
  },
  dangerAction: {
    borderColor: 'rgba(255, 140, 140, 0.85)',
    backgroundColor: 'rgba(220, 80, 80, 0.22)',
  },
  actionPressed: {
    opacity: 0.65,
    transform: [{ scale: 0.98 }],
  },
  actionText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  primaryActionText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  dangerActionText: {
    color: '#ffd7d7',
    fontSize: 15,
    fontWeight: '800',
  },
});
