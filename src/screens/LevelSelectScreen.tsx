import React from 'react';
import {
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const LEVEL_COUNT = 5;
const CARD_ASPECT = 0.72;

const LEVEL_COVERS = [
  require('../../assets/portada_nivel1.webp'),
  require('../../assets/portada_nivel2.webp'),
  require('../../assets/portada_nivel3.webp'),
  require('../../assets/portada_nivel4.webp'),
  require('../../assets/portada_nivel5.webp'),
];

export interface LevelSelectScreenProps {
  username: string;
  unlockedLevel: number;
  coins: number;
  onSelectLevel: (level: number) => void;
  onLogout: () => void;
}

export const LevelSelectScreen: React.FC<LevelSelectScreenProps> = ({
  username,
  unlockedLevel,
  coins,
  onSelectLevel,
  onLogout,
}) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height < 480;

  const gap = compact ? 10 : 16;
  const horizontalPadding = Math.max(18, insets.left + 18, insets.right + 18);
  const maxCardWidth = compact ? 168 : 224;
  const widthPerCard =
    (width - horizontalPadding * 2 - gap * (LEVEL_COUNT - 1)) / LEVEL_COUNT;
  const heightPerCard =
    (height - insets.top - insets.bottom) * (compact ? 0.52 : 0.6) * CARD_ASPECT;
  const cardWidth = Math.max(
    92,
    Math.min(maxCardWidth, widthPerCard, heightPerCard)
  );
  const cardHeight = cardWidth / CARD_ASPECT;

  return (
    <ImageBackground
      source={require('../../assets/fondos/fondo_inicio.webp')}
      style={styles.background}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
      accessible={false}
    >
      <View style={styles.scrim} pointerEvents="none" />

      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            paddingLeft: insets.left + 18,
            paddingRight: insets.right + 18,
          },
        ]}
      >
        <View style={styles.headerTitles}>
          <Text style={styles.welcome}>Hola, {username}</Text>
          <Text style={styles.heading}>Selecciona un nivel</Text>
        </View>

        <View style={styles.headerActions}>
          <View style={styles.coinChip}>
            <View style={styles.coinIcon}>
              <View style={styles.coinInner} />
            </View>
            <Text style={styles.coinText}>{coins}</Text>
          </View>
          <Pressable
            onPress={onLogout}
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.logoutButtonPressed,
            ]}
          >
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.stage,
          {
            paddingLeft: horizontalPadding,
            paddingRight: horizontalPadding,
            paddingBottom: insets.bottom + 14,
          },
        ]}
      >
        <View style={[styles.row, { gap }]}>
          {Array.from({ length: LEVEL_COUNT }, (_, index) => {
            const level = index + 1;
            const locked = level > unlockedLevel;
            return (
              <Pressable
                key={level}
                disabled={locked}
                onPress={() => onSelectLevel(level)}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked }}
                accessibilityLabel={
                  locked ? `Nivel ${level} bloqueado` : `Jugar nivel ${level}`
                }
                style={({ pressed }) => [
                  styles.cardPressable,
                  { width: cardWidth, height: cardHeight },
                  pressed && !locked && styles.cardPressed,
                ]}
              >
                <View
                  style={[
                    styles.card,
                    locked ? styles.cardLocked : styles.cardUnlocked,
                  ]}
                >
                  <ImageBackground
                    source={LEVEL_COVERS[index]}
                    style={styles.cardImage}
                    imageStyle={styles.cardImageInner}
                    resizeMode="cover"
                    accessible={false}
                  >
                    {locked ? (
                      <>
                        <View style={styles.lockVeil} />
                        <View style={styles.lockContent}>
                          <View style={styles.lockIcon}>
                            <View style={styles.lockShackle} />
                            <View style={styles.lockBody}>
                              <View style={styles.lockKeyhole} />
                            </View>
                          </View>
                          <Text style={styles.lockTitle}>{`Nivel ${level}`}</Text>
                          <Text style={styles.lockText}>Bloqueado</Text>
                        </View>
                      </>
                    ) : (
                      <>
                        <View style={styles.levelChip}>
                          <Text
                            style={styles.levelChipText}
                          >{`Nivel ${level}`}</Text>
                        </View>
                        <View style={styles.playPill}>
                          <Text style={styles.playPillText}>Jugar</Text>
                        </View>
                      </>
                    )}
                  </ImageBackground>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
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
    backgroundColor: 'rgba(6, 8, 30, 0.55)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitles: {
    flexShrink: 1,
  },
  welcome: {
    color: '#8FE9FF',
    fontSize: 13,
    fontWeight: '700',
  },
  heading: {
    color: '#FFD36E',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.8,
    textShadowColor: '#1a0f2e',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  coinChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(6, 8, 28, 0.55)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 211, 110, 0.55)',
  },
  coinIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFD36E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(90, 46, 0, 0.55)',
  },
  coinText: {
    color: '#FFE9B0',
    fontSize: 13,
    fontWeight: '900',
  },
  logoutButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  logoutButtonPressed: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  logoutText: {
    color: '#F4F0FF',
    fontSize: 13,
    fontWeight: '800',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  cardPressable: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  card: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: '#141a33',
  },
  cardUnlocked: {
    borderColor: 'rgba(255, 243, 214, 0.9)',
  },
  cardLocked: {
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  cardPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.97 }],
  },
  cardImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  cardImageInner: {
    borderRadius: 20,
  },
  levelChip: {
    alignSelf: 'flex-start',
    margin: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(6, 8, 28, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 211, 110, 0.6)',
  },
  levelChipText: {
    color: '#FFD36E',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  playPill: {
    alignItems: 'center',
    justifyContent: 'center',
    margin: 8,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 14,
    backgroundColor: '#FF9F1C',
    borderWidth: 1,
    borderColor: '#FFF3D6',
  },
  playPillText: {
    color: '#2A1405',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  lockVeil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(4, 6, 22, 0.66)',
  },
  lockContent: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  lockIcon: {
    alignItems: 'center',
    marginBottom: 2,
  },
  lockShackle: {
    width: 22,
    height: 18,
    borderWidth: 3.5,
    borderBottomWidth: 0,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    marginBottom: -2,
  },
  lockBody: {
    width: 32,
    height: 25,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 236, 200, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockKeyhole: {
    width: 6,
    height: 11,
    borderRadius: 3,
    backgroundColor: 'rgba(42, 20, 5, 0.8)',
  },
  lockTitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
    fontWeight: '900',
  },
  lockText: {
    color: 'rgba(255, 255, 255, 0.62)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
