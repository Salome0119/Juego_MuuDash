import React, { useEffect, useState } from 'react';
import {
  Animated,
  ImageSourcePropType,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { COW_HEIGHT, COW_WIDTH, CowWeapon } from './Cow';

const BOX_WIDTH = COW_WIDTH;
const BOX_HEIGHT = COW_HEIGHT;

interface MermaidFrame {
  source: ImageSourcePropType;
  canvasWidth: number;
  canvasHeight: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const SWIM_FRAMES: MermaidFrame[] = [
  {
    source: require('../../../assets/vaquita/nadando1.png'),
    canvasWidth: 1376,
    canvasHeight: 768,
    left: 344,
    right: 968,
    top: 256,
    bottom: 536,
  },
  {
    source: require('../../../assets/vaquita/nadando2.png'),
    canvasWidth: 1376,
    canvasHeight: 768,
    left: 348,
    right: 1028,
    top: 228,
    bottom: 572,
  },
  {
    source: require('../../../assets/vaquita/nadando3.png'),
    canvasWidth: 1376,
    canvasHeight: 768,
    left: 412,
    right: 1004,
    top: 116,
    bottom: 468,
  },
];

const FLOAT_FRAME: MermaidFrame = {
  source: require('../../../assets/vaquita/nadando4.png'),
  canvasWidth: 1376,
  canvasHeight: 768,
  left: 524,
  right: 944,
  top: 252,
  bottom: 660,
};

const ATTACK_FRAME: MermaidFrame = {
  source: require('../../../assets/vaquita/sirena_ataque.png'),
  canvasWidth: 1376,
  canvasHeight: 768,
  left: 440,
  right: 936,
  top: 192,
  bottom: 572,
};

const ATTACK_UPGRADED_FRAME: MermaidFrame = {
  source: require('../../../assets/vaquita/sirena_ataque2.0.png'),
  canvasWidth: 1376,
  canvasHeight: 768,
  left: 440,
  right: 936,
  top: 192,
  bottom: 572,
};

const DEAD_FRAME: MermaidFrame = {
  source: require('../../../assets/vaquita/muerte_sirena.png'),
  canvasWidth: 1320,
  canvasHeight: 736,
  left: 302,
  right: 1044,
  top: 73,
  bottom: 695,
};

const frameStyle = (frame: MermaidFrame, boxWidth: number, boxHeight: number) => {
  const contentWidth = frame.right - frame.left;
  const contentHeight = frame.bottom - frame.top;
  const scale = Math.min(
    boxWidth / contentWidth,
    boxHeight / contentHeight
  );
  return {
    position: 'absolute' as const,
    left: (boxWidth - contentWidth * scale) / 2 - frame.left * scale,
    bottom:
      (boxHeight - contentHeight * scale) / 2 -
      (frame.canvasHeight - frame.bottom) * scale,
    width: frame.canvasWidth * scale,
    height: frame.canvasHeight * scale,
  };
};

export interface MermaidCowProps {
  facing: 'left' | 'right';
  isMoving: boolean;
  isShooting: boolean;
  upgradedWeapon: boolean;
  weapon?: CowWeapon | null;
  diving: boolean;
  rising?: boolean;
  now: number;
  dead?: boolean;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
  width?: number;
  height?: number;
}

export const MermaidCow: React.FC<MermaidCowProps> = ({
  facing,
  isMoving,
  isShooting,
  upgradedWeapon,
  weapon = null,
  diving,
  rising = false,
  now,
  dead = false,
  opacity = 1,
  style,
  width = BOX_WIDTH,
  height = BOX_HEIGHT,
}) => {
  const [bob] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (dead) {
      bob.stopAnimation();
      bob.setValue(0);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: 2.5,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: -2.5,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [bob, dead]);

  const frame = dead
    ? DEAD_FRAME
    : isShooting
      ? upgradedWeapon
        ? ATTACK_UPGRADED_FRAME
        : ATTACK_FRAME
      : isMoving || diving || rising
        ? SWIM_FRAMES[Math.floor(now * 6) % SWIM_FRAMES.length]
        : FLOAT_FRAME;

  const rotation = dead
    ? '0deg'
    : diving
      ? facing === 'left'
        ? '-90deg'
        : '90deg'
      : rising
        ? facing === 'left'
          ? '90deg'
          : '-90deg'
        : '0deg';

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        style,
        { width, height },
        {
          opacity,
          transform: [{ translateY: bob }],
        },
      ]}
    >
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          transform: [
            { rotate: rotation },
            { scaleX: facing === 'left' ? -1 : 1 },
          ],
        }}
      >
        <Animated.Image
          source={frame.source}
          style={frameStyle(frame, width, height)}
          resizeMode="contain"
          fadeDuration={0}
          accessible
          accessibilityLabel="Vaquita sirena"
        />
        {weapon && !dead && (
          <Animated.Image
            source={weapon.source}
            style={[
              styles.weapon,
              {
                left: weapon.left,
                top: weapon.top,
                width: weapon.width,
                height: weapon.height,
              },
            ]}
            resizeMode="contain"
            fadeDuration={0}
            accessible={false}
          />
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: BOX_WIDTH,
    height: BOX_HEIGHT,
    backgroundColor: 'transparent',
  },
  weapon: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
});