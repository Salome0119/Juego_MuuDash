import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cow } from '../components/atoms/Cow';

const HERO_SPRITE = require('../../assets/vaquita/caminando2.0.png');
const TITLE = 'MuuDash';
const SUBTITLE = 'Corre, salta y esquiva los obstáculos con los controles';

export interface HomeScreenProps {
  onStartGame: () => void;
  onLogin: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartGame,
  onLogin,
}) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [float] = useState(() => new Animated.Value(0));
  const [breathe] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 1150,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 1150,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    floatLoop.start();
    breathLoop.start();

    return () => {
      floatLoop.stop();
      breathLoop.stop();
    };
  }, [float, breathe]);

  const compact = height < 520;
  const mascotWidth = Math.max(118, Math.min(188, width * 0.18));
  const mascotHeight = mascotWidth * 0.78;
  const titleSize = Math.max(30, Math.min(52, width * 0.058));
  const subtitleSize = Math.max(13, Math.min(17, width * 0.022));

  const mascotTranslateY = float.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });
  const mascotScale = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.035],
  });
  const shadowOpacity = float.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.16],
  });

  return (
    <ImageBackground
      source={require('../../assets/fondos/fondo_inicio.webp')}
      style={[styles.background, { width, height }]}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
      accessible={false}
    >
      <View style={styles.scrim} pointerEvents="none" />
      <View
        style={[
          styles.centerVignette,
          { width: Math.min(760, width * 0.94), height: Math.min(560, height * 0.9) },
        ]}
        pointerEvents="none"
      />

      <View
        style={[
          styles.content,
          {
            gap: compact ? 10 : 18,
            paddingHorizontal: Math.max(20, width * 0.04),
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 8,
          },
        ]}
      >
        <View
          style={[
            styles.mascotArea,
            { width: mascotWidth + 32, height: mascotHeight + 34 },
          ]}
        >
          <Animated.View
            style={[
              styles.mascotShadow,
              {
                width: mascotWidth * 0.72,
                opacity: shadowOpacity,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.mascotFloat,
              { transform: [{ translateY: mascotTranslateY }, { scale: mascotScale }] },
            ]}
          >
            <Cow
              width={mascotWidth}
              height={mascotHeight}
              rotation={-6}
              spriteSource={HERO_SPRITE}
            />
          </Animated.View>
        </View>

        <View style={styles.titlePanel}>
          <Text
            style={[styles.title, { fontSize: titleSize }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {TITLE}
          </Text>
        </View>

        <Text style={[styles.subtitle, { fontSize: subtitleSize }]}>
          {SUBTITLE}
        </Text>

        <Pressable
          onPress={onStartGame}
          accessibilityRole="button"
          accessibilityLabel="Iniciar Juego"
          style={({ pressed }) => [
            styles.startButton,
            pressed && styles.startButtonPressed,
          ]}
        >
          <Text style={styles.startButtonText}>Iniciar Juego</Text>
        </Pressable>

        <Pressable
          onPress={onLogin}
          accessibilityRole="button"
          accessibilityLabel="Iniciar Sesión"
          style={({ pressed }) => [
            styles.loginButton,
            pressed && styles.loginButtonPressed,
          ]}
        >
          <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
        </Pressable>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0b1026',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(6, 8, 30, 0.28)',
  },
  centerVignette: {
    position: 'absolute',
    borderRadius: 48,
    backgroundColor: 'rgba(8, 10, 36, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 760,
    zIndex: 1,
  },
  mascotArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotShadow: {
    position: 'absolute',
    bottom: 4,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#040615',
  },
  mascotFloat: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titlePanel: {
    maxWidth: '100%',
    paddingVertical: 10,
    paddingHorizontal: 26,
    borderRadius: 24,
    backgroundColor: 'rgba(6, 8, 28, 0.5)',
    borderWidth: 2,
    borderColor: 'rgba(255, 214, 130, 0.7)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 12,
  },
  title: {
    color: '#FFD36E',
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 1.5,
    textShadowColor: '#1a0f2e',
    textShadowOffset: { width: 0, height: 5 },
    textShadowRadius: 6,
  },
  subtitle: {
    maxWidth: 560,
    color: '#F4F0FF',
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 23,
    textShadowColor: '#050817',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  startButton: {
    minWidth: 224,
    minHeight: 54,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF9F1C',
    borderWidth: 2,
    borderColor: '#FFF3D6',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  startButtonPressed: {
    backgroundColor: '#F48013',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
    transform: [{ translateY: 2 }],
  },
  startButtonText: {
    color: '#2A1405',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  loginButton: {
    minWidth: 200,
    minHeight: 46,
    paddingVertical: 11,
    paddingHorizontal: 32,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 20, 48, 0.7)',
    borderWidth: 2,
    borderColor: '#8FE9FF',
  },
  loginButtonPressed: {
    backgroundColor: 'rgba(20, 32, 70, 0.9)',
    opacity: 0.92,
  },
  loginButtonText: {
    color: '#CFF6FF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});
