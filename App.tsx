import React, { useCallback, useEffect, useState } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import {
  ActivityIndicator,
  AppState,
  StyleSheet,
  StatusBar,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { DebugLevelSelector } from './src/components/molecules/DebugLevelSelector';
import { SHOW_DEBUG_LEVEL_SELECTOR } from './src/constants/debug';
import { COLORS } from './src/constants/theme';
import { HomeScreen } from './src/screens/HomeScreen';
import { LevelSelectScreen } from './src/screens/LevelSelectScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import GameScreen, {
  GameEconomy,
  resetCarriedProgress,
} from './src/screens/GameScreen';

type Screen = 'home' | 'auth' | 'levels' | 'playing';

const AppContent: React.FC = () => {
  const { user, loading, logout, unlockLevel, saveEconomy } = useAuth();
  const [screen, setScreen] = useState<Screen>('home');
  const [resetKey, setResetKey] = useState(0);
  const [initialLevel, setInitialLevel] = useState(1);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (loading || loggingOut) {
      return;
    }
    if (user && (screen === 'home' || screen === 'auth')) {
      setScreen('levels');
    } else if (!user && screen === 'levels') {
      setScreen('home');
    }
  }, [user, loading, screen, loggingOut]);

  const startLevel = useCallback((level: number) => {
    resetCarriedProgress();
    setInitialLevel(level);
    setResetKey((current) => current + 1);
    setScreen('playing');
  }, []);

  const handleEconomyChange = useCallback(
    (economy: GameEconomy) => {
      saveEconomy(economy);
    },
    [saveEconomy]
  );

  const handleExit = useCallback(() => {
    resetCarriedProgress();
    setScreen(user ? 'levels' : 'home');
    setResetKey((current) => current + 1);
  }, [user]);

  const handleLogout = useCallback(async () => {
    // Sale del nivel al instante (desmonta GameScreen y limpia sus timers),
    // y solo después completa el cierre de sesión en segundo plano.
    resetCarriedProgress();
    setLoggingOut(true);
    setScreen('home');
    setResetKey((current) => current + 1);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }, [logout]);

  const handleLevelChange = useCallback(
    (level: number) => {
      setInitialLevel(level);
      unlockLevel(level);
    },
    [unlockLevel]
  );

  if (loading || loggingOut) {
    return (
      <View style={styles.loading}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#FFD36E" />
      </View>
    );
  }

  if (screen === 'playing') {
    return (
      <>
        <StatusBar barStyle="light-content" />
        <GameScreen
          key={resetKey}
          initialLevel={initialLevel}
          onExit={handleExit}
          onRestartSession={() => setResetKey((current) => current + 1)}
          onLevelChange={handleLevelChange}
          onSelectLevel={
            SHOW_DEBUG_LEVEL_SELECTOR && !user ? startLevel : undefined
          }
          initialEconomy={
            user
              ? {
                  coins: user.coins,
                  ownedWeaponIndices: user.weapons,
                  equippedWeapon: user.equippedWeapon,
                }
              : undefined
          }
          onEconomyChange={user ? handleEconomyChange : undefined}
          isAuthenticated={!!user}
          username={user?.username ?? null}
          onLogout={user ? handleLogout : undefined}
        />
      </>
    );
  }

  if (!user) {
    if (screen === 'auth') {
      return (
        <>
          <StatusBar barStyle="light-content" />
          <LoginScreen
            onBack={() => setScreen('home')}
            onAuthenticated={() => setScreen('levels')}
          />
        </>
      );
    }
    return (
      <>
        <StatusBar barStyle="light-content" />
        <HomeScreen
          onStartGame={() => startLevel(1)}
          onLogin={() => setScreen('auth')}
        />
        {SHOW_DEBUG_LEVEL_SELECTOR && (
          <DebugLevelSelector onSelectLevel={startLevel} />
        )}
      </>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" />
      <LevelSelectScreen
        username={user.username}
        unlockedLevel={user.unlockedLevel}
        coins={user.coins}
        onSelectLevel={startLevel}
        onLogout={handleLogout}
      />
    </>
  );
};

export default function App() {
  useEffect(() => {
    const lockLandscape = () => {
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE
      ).catch(() => undefined);
    };

    lockLandscape();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        lockLandscape();
      }
    });

    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider style={styles.provider}>
      <SafeAreaView style={styles.container}>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  provider: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0b1026',
  },
});
