import React, { useEffect } from 'react';
import {
  Easing,
  ImageSourcePropType,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { COW_HEIGHT, COW_WIDTH, CowWeapon } from './Cow';

const CANVAS_WIDTH = 439;
const CANVAS_HEIGHT = 372;
const DEAD_CANVAS_WIDTH = 1376;
const DEAD_CANVAS_HEIGHT = 768;
const BOX_WIDTH = COW_WIDTH;
const BOX_HEIGHT = COW_HEIGHT;
const FRAME_SECONDS = 0.16;
const BOB_MS = 900;
const TILT_DEGREES = 24;

interface SpriteFrame {
  source: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface FlyingFrame extends SpriteFrame {
  hand: { x: number; y: number };
}

// vaquita_tonta.png: lienzo de 439x372, dibujo recortado a su contenido útil.
const STUNNED_FRAME: SpriteFrame = {
  source: require('../../../assets/vaquita/vaquita_tonta.png'),
  left: 136,
  right: 302,
  top: 93,
  bottom: 278,
};

const FLY_FRAMES: FlyingFrame[] = [
  {
    source: require('../../../assets/vaquita/vaquita_volando1.png'),
    left: 111,
    right: 328,
    top: 59,
    bottom: 279,
    hand: { x: 314, y: 190 },
  },
  {
    source: require('../../../assets/vaquita/vaquita_volando2.png'),
    left: 143,
    right: 345,
    top: 84,
    bottom: 307,
    hand: { x: 330, y: 196 },
  },
  {
    source: require('../../../assets/vaquita/vaquita_volando3.png'),
    left: 125,
    right: 314,
    top: 93,
    bottom: 279,
    hand: { x: 300, y: 200 },
  },
];

const DEAD_FRAME: SpriteFrame = {
  source: require('../../../assets/vaquita/alitas_muerte.png'),
  left: 323,
  right: 1006,
  top: 73,
  bottom: 721,
};
export const DEAD_BOX_WIDTH = BOX_WIDTH;
export const DEAD_BOX_HEIGHT = BOX_HEIGHT;

const ATTACK_FRAME: FlyingFrame = {
  source: require('../../../assets/vaquita/vaquita_volando_ataque.png'),
  left: 110,
  right: 329,
  top: 113,
  bottom: 259,
  hand: { x: 292, y: 186 },
};

const ATTACK_UPGRADED_FRAME: FlyingFrame = {
  source: require('../../../assets/vaquita/vaquita_volando_ataque2.0.png'),
  left: 56,
  right: 323,
  top: 102,
  bottom: 297,
  hand: { x: 288, y: 195 },
};

const frameScale = (frame: SpriteFrame): number =>
  Math.min(
    BOX_WIDTH / (frame.right - frame.left),
    BOX_HEIGHT / (frame.bottom - frame.top)
  );

const frameStyle = (frame: SpriteFrame) => {
  const scale = frameScale(frame);
  return {
    position: 'absolute' as const,
    left: (BOX_WIDTH - (frame.right - frame.left) * scale) / 2 - frame.left * scale,
    bottom:
      (BOX_HEIGHT - (frame.bottom - frame.top) * scale) / 2 -
      (CANVAS_HEIGHT - frame.bottom) * scale,
    width: CANVAS_WIDTH * scale,
    height: CANVAS_HEIGHT * scale,
  };
};

const deadFrameStyle = () => {
  const contentWidth = DEAD_FRAME.right - DEAD_FRAME.left + 1;
  const contentHeight = DEAD_FRAME.bottom - DEAD_FRAME.top + 1;
  const scale = Math.min(
    DEAD_BOX_WIDTH / contentWidth,
    DEAD_BOX_HEIGHT / contentHeight
  );
  return {
    position: 'absolute' as const,
    left: (DEAD_BOX_WIDTH - contentWidth * scale) / 2 - DEAD_FRAME.left * scale,
    top: (DEAD_BOX_HEIGHT - contentHeight * scale) / 2 - DEAD_FRAME.top * scale,
    width: DEAD_CANVAS_WIDTH * scale,
    height: DEAD_CANVAS_HEIGHT * scale,
  };
};

export interface FlyingWeaponConfig {
  sprite: ImageSourcePropType;
  canvasWidth: number;
  canvasHeight: number;
  trim: { x: number; y: number; width: number; height: number };
}

export function computeFlyingWeaponOverlay(
  weapon: FlyingWeaponConfig,
  upgradedWeapon: boolean,
  shooting: boolean
): CowWeapon {
  const frame = shooting
    ? upgradedWeapon
      ? ATTACK_UPGRADED_FRAME
      : ATTACK_FRAME
    : FLY_FRAMES[0];
  const scale = frameScale(frame);
  const style = frameStyle(frame);
  const handX = style.left + frame.hand.x * scale;
  const handY = BOX_HEIGHT - style.bottom - (CANVAS_HEIGHT - frame.hand.y) * scale;
  const gunScale = 40 / weapon.trim.width;
  const gripX = (weapon.trim.x + weapon.trim.width * 0.16) * gunScale;
  const gripY = (weapon.trim.y + weapon.trim.height * 0.8) * gunScale;

  return {
    source: weapon.sprite,
    width: weapon.canvasWidth * gunScale,
    height: weapon.canvasHeight * gunScale,
    left: handX - gripX,
    top: handY - gripY,
  };
}

const FlyingFrameLayer = React.memo(function FlyingFrameLayer({
  data,
  index,
  frame,
  isMoving,
  isShooting,
}: {
  data: FlyingFrame;
  index: number;
  frame: ReturnType<typeof useSharedValue<number>>;
  isMoving: boolean;
  isShooting: boolean;
}) {
  const animatedStyle = useAnimatedStyle(
    () => {
      const activeIndex =
        !isMoving || isShooting
          ? 0
          : Math.floor(frame.value) % FLY_FRAMES.length;
      return { opacity: activeIndex === index ? 1 : 0 };
    },
    [frame, index, isMoving, isShooting]
  );

  return (
    <Animated.Image
      source={data.source}
      style={[frameStyle(data), animatedStyle]}
      resizeMode="contain"
      fadeDuration={0}
      accessible={false}
    />
  );
});

export interface FlyingCowProps {
  facing: 'left' | 'right';
  isMoving: boolean;
  isShooting: boolean;
  upgradedWeapon: boolean;
  weapon?: CowWeapon | null;
  diving: boolean;
  stunned?: boolean;
  dead?: boolean;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}

export const FlyingCow: React.FC<FlyingCowProps> = ({
  facing,
  isMoving,
  isShooting,
  upgradedWeapon,
  weapon = null,
  diving,
  stunned = false,
  dead = false,
  opacity = 1,
  style,
}) => {
  const frame = useSharedValue(0);
  const bob = useSharedValue(0);
  const tilt = useSharedValue(0);

  useEffect(() => {
    if (dead || stunned || !isMoving || isShooting) {
      cancelAnimation(frame);
      frame.value = 0;
      return;
    }
    frame.value = withRepeat(
      withTiming(FLY_FRAMES.length, {
        duration: FLY_FRAMES.length * FRAME_SECONDS * 1000,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    return () => cancelAnimation(frame);
  }, [frame, isMoving, isShooting, stunned, dead]);

  useEffect(() => {
    if (stunned || dead) {
      cancelAnimation(bob);
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withTiming(2.5, {
        duration: BOB_MS,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true
    );
    return () => cancelAnimation(bob);
  }, [bob, stunned, dead]);

  useEffect(() => {
    tilt.value = withTiming(
      diving && !stunned && !dead
        ? facing === 'left'
          ? -TILT_DEGREES
          : TILT_DEGREES
        : 0,
      { duration: 240 }
    );
  }, [tilt, diving, facing, stunned, dead]);

  const containerStyle = useAnimatedStyle(
    () => ({
      opacity,
      transform: [
        { translateY: bob.value },
        { rotate: `${tilt.value}deg` },
        { scaleX: facing === 'left' ? -1 : 1 },
      ],
    }),
    [bob, tilt, facing, opacity]
  );

  const attackFrame = upgradedWeapon ? ATTACK_UPGRADED_FRAME : ATTACK_FRAME;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        style,
        containerStyle,
        {
          width: dead ? DEAD_BOX_WIDTH : BOX_WIDTH,
          height: dead ? DEAD_BOX_HEIGHT : BOX_HEIGHT,
        },
      ]}
    >
      {dead ? (
        <Animated.Image
          source={DEAD_FRAME.source}
          style={deadFrameStyle()}
          resizeMode="contain"
          fadeDuration={0}
          accessible={false}
        />
      ) : stunned ? (
        <Animated.Image
          source={STUNNED_FRAME.source}
          style={frameStyle(STUNNED_FRAME)}
          resizeMode="contain"
          fadeDuration={0}
          accessible={false}
        />
      ) : isShooting ? (
        <Animated.Image
          source={attackFrame.source}
          style={frameStyle(attackFrame)}
          resizeMode="contain"
          fadeDuration={0}
          accessible={false}
        />
      ) : (
        FLY_FRAMES.map((data, index) => (
          <FlyingFrameLayer
            key={index}
            data={data}
            index={index}
            frame={frame}
            isMoving={isMoving}
            isShooting={isShooting}
          />
        ))
      )}
      {!stunned && !dead && weapon && (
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
