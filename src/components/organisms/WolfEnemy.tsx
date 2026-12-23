import React, { useEffect } from 'react';
import { Easing, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

export const WOLF_SPRITE_WIDTH = 220;
export const WOLF_SPRITE_HEIGHT = Math.round((WOLF_SPRITE_WIDTH * 756) / 1344);
export const WOLF_GROUND_TRIM = Math.round(WOLF_SPRITE_HEIGHT * 0.16);

export const WOLF_SPRITES = [
  require('../../../assets/trampas/lobo1.webp'),
  require('../../../assets/trampas/lobo2.webp'),
  require('../../../assets/trampas/lobo3.webp'),
  require('../../../assets/trampas/lobo4.webp'),
];

export type WolfState = 'sleeping' | 'waking' | 'chasing' | 'defeated';
export type WolfFacing = 'left' | 'right';

interface WolfEnemyProps {
  left: number;
  bottom: number;
  width: number;
  height: number;
  state: WolfState;
  facing: WolfFacing;
  hitFlash: boolean;
  paused: boolean;
}

const FRAME_FADE_MS = 110;
const CHASE_FRAME_MS = 150;
const WAKE_PULSE_MS = 180;
const DEFEAT_MS = 380;

export const WolfEnemy = React.memo(function WolfEnemy({
  left,
  bottom,
  width,
  height,
  state,
  facing,
  hitFlash,
  paused,
}: WolfEnemyProps) {
  const visualX = useSharedValue(left);
  const facingScale = useSharedValue(facing === 'left' ? -1 : 1);
  const chaseFrame = useSharedValue(0);
  const wakePulse = useSharedValue(0);
  const flash = useSharedValue(0);
  const defeat = useSharedValue(state === 'defeated' ? 1 : 0);
  const sleepOpacity = useSharedValue(state === 'sleeping' ? 1 : 0);
  const wakeOpacity = useSharedValue(state === 'waking' ? 1 : 0);
  const chaseOpacity = useSharedValue(state === 'chasing' ? 1 : 0);

  useEffect(() => {
    cancelAnimation(visualX);
    if (!paused && state === 'chasing') {
      visualX.value = withTiming(left, { duration: 70, easing: Easing.linear });
    } else {
      visualX.value = left;
    }
    return () => cancelAnimation(visualX);
  }, [left, paused, state, visualX]);

  useEffect(() => {
    cancelAnimation(facingScale);
    const target = facing === 'left' ? -1 : 1;
    if (paused) {
      facingScale.value = target;
      return;
    }
    facingScale.value = withTiming(target, {
      duration: 90,
      easing: Easing.linear,
    });
    return () => cancelAnimation(facingScale);
  }, [facing, facingScale, paused]);

  useEffect(() => {
    cancelAnimation(chaseFrame);
    cancelAnimation(wakePulse);
    cancelAnimation(defeat);
    chaseFrame.value = 0;
    wakePulse.value = 0;

    if (paused) {
      sleepOpacity.value = 1;
      wakeOpacity.value = 0;
      chaseOpacity.value = 0;
      defeat.value = 0;
      return;
    }

    sleepOpacity.value = withTiming(state === 'sleeping' ? 1 : 0, {
      duration: FRAME_FADE_MS,
      easing: Easing.linear,
    });
    wakeOpacity.value = withTiming(state === 'waking' ? 1 : 0, {
      duration: FRAME_FADE_MS,
      easing: Easing.linear,
    });
    chaseOpacity.value = withTiming(state === 'chasing' ? 1 : 0, {
      duration: FRAME_FADE_MS,
      easing: Easing.linear,
    });

    if (state === 'waking') {
      wakePulse.value = withRepeat(
        withTiming(1, { duration: WAKE_PULSE_MS, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    }

    if (state === 'chasing') {
      chaseFrame.value = withRepeat(
        withTiming(1, { duration: CHASE_FRAME_MS, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    }

    if (state === 'defeated') {
      defeat.value = withTiming(1, { duration: DEFEAT_MS, easing: Easing.in(Easing.quad) });
    } else {
      defeat.value = 0;
    }

    return () => {
      cancelAnimation(chaseFrame);
      cancelAnimation(wakePulse);
      cancelAnimation(defeat);
    };
  }, [
    chaseFrame,
    chaseOpacity,
    defeat,
    paused,
    sleepOpacity,
    state,
    wakeOpacity,
    wakePulse,
  ]);

  useEffect(() => {
    cancelAnimation(flash);
    if (!hitFlash || paused) {
      flash.value = 0;
      return;
    }
    flash.value = 1;
    flash.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.quad) });
    return () => cancelAnimation(flash);
  }, [flash, hitFlash, paused]);

  const rootStyle = useAnimatedStyle(
    () => ({
      anchorPoint: { x: 0.5, y: 1 },
      transform: [
        { translateX: visualX.value },
        { scaleX: facingScale.value },
        { scale: (1 + wakePulse.value * 0.05) * (1 - defeat.value * 0.35) },
      ],
      opacity: 1 - defeat.value,
    }),
    []
  );

  const sleepingStyle = useAnimatedStyle(() => ({ opacity: sleepOpacity.value }), []);
  const wakingStyle = useAnimatedStyle(() => ({ opacity: wakeOpacity.value }), []);
  const chaseFirstStyle = useAnimatedStyle(
    () => ({ opacity: chaseOpacity.value * (1 - chaseFrame.value) }),
    []
  );
  const chaseSecondStyle = useAnimatedStyle(
    () => ({ opacity: chaseOpacity.value * chaseFrame.value }),
    []
  );
  const tintStyle = useAnimatedStyle(() => ({ opacity: flash.value * 0.4 }), []);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.root,
        rootStyle,
        {
          width,
          height,
          bottom: bottom - WOLF_GROUND_TRIM,
        },
      ]}
    >
      <Animated.Image
        source={WOLF_SPRITES[0]}
        style={[styles.sprite, sleepingStyle]}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
      <Animated.Image
        source={WOLF_SPRITES[1]}
        style={[styles.sprite, wakingStyle]}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
      <Animated.Image
        source={WOLF_SPRITES[2]}
        style={[styles.sprite, chaseFirstStyle]}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
      <Animated.Image
        source={WOLF_SPRITES[3]}
        style={[styles.sprite, chaseSecondStyle]}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
      <Animated.View style={[styles.tint, tintStyle]} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    width: WOLF_SPRITE_WIDTH,
    height: WOLF_SPRITE_HEIGHT,
  },
  sprite: {
    position: 'absolute',
    inset: 0,
    width: WOLF_SPRITE_WIDTH,
    height: WOLF_SPRITE_HEIGHT,
    backgroundColor: 'transparent',
  },
  tint: {
    position: 'absolute',
    left: WOLF_SPRITE_WIDTH * 0.18,
    right: WOLF_SPRITE_WIDTH * 0.18,
    top: WOLF_SPRITE_HEIGHT * 0.2,
    bottom: WOLF_SPRITE_HEIGHT * 0.12,
    borderRadius: 16,
    backgroundColor: '#ff4d4d',
  },
});
