import React, { useEffect } from 'react';
import { Easing, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface PortalFrameData {
  source: number;
  content: { left: number; top: number; right: number; bottom: number };
}

const CANVAS_WIDTH = 439;
const CANVAS_HEIGHT = 372;
const FRAMES: PortalFrameData[] = [
  {
    source: require('../../../assets/otros/portal1_nivel3.png'),
    content: { left: 27, top: 21, right: 439, bottom: 343 },
  },
  {
    source: require('../../../assets/otros/portal2_nivel3.png'),
    content: { left: 58, top: 32, right: 357, bottom: 301 },
  },
  {
    source: require('../../../assets/otros/portal3_nivel3.png'),
    content: { left: 40, top: 45, right: 379, bottom: 314 },
  },
];
const FRAME_SECONDS = 0.45;
const GLOW_CYCLE_MS = 900;

interface PortalNivel3Props {
  left: number;
  bottom: number;
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
}

const PortalFrame = React.memo(function PortalFrame({
  data,
  index,
  frame,
  size,
  offsetX,
  offsetY,
}: {
  data: PortalFrameData;
  index: number;
  frame: ReturnType<typeof useSharedValue<number>>;
  size: number;
  offsetX: number;
  offsetY: number;
}) {
  const { content } = data;
  const contentWidth = content.right - content.left;
  const contentHeight = content.bottom - content.top;
  const scale = Math.min(size / contentWidth, size / contentHeight);
  const imageStyle = {
    position: 'absolute' as const,
    left:
      offsetX +
      size / 2 -
      ((content.left + content.right) / 2) * scale,
    top:
      offsetY +
      size / 2 -
      ((content.top + content.bottom) / 2) * scale,
    width: CANVAS_WIDTH * scale,
    height: CANVAS_HEIGHT * scale,
  };
  const animatedStyle = useAnimatedStyle(
    () => ({
      opacity: Math.floor(frame.value) % FRAMES.length === index ? 1 : 0,
    }),
    [frame, index]
  );

  return (
    <Animated.Image
      source={data.source}
      style={[imageStyle, animatedStyle]}
      resizeMode="contain"
      fadeDuration={0}
      accessible={false}
    />
  );
});

export const PortalNivel3 = React.memo(function PortalNivel3({
  left,
  bottom,
  width,
  height,
  style,
}: PortalNivel3Props) {
  const frame = useSharedValue(0);
  const glow = useSharedValue(0);
  const size = Math.min(width, height);
  const offsetX = (width - size) / 2;
  const offsetY = (height - size) / 2;

  useEffect(() => {
    frame.value = withRepeat(
      withTiming(FRAMES.length, {
        duration: FRAMES.length * FRAME_SECONDS * 1000,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    glow.value = withRepeat(
      withTiming(1, {
        duration: GLOW_CYCLE_MS,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true
    );

    return () => {
      cancelAnimation(frame);
      cancelAnimation(glow);
    };
  }, [frame, glow]);

  const glowStyle = useAnimatedStyle(
    () => ({
      opacity: 0.25 + glow.value * 0.2,
      transform: [{ scale: 1 + glow.value * 0.05 }],
    }),
    [glow]
  );

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.container, { left, bottom, width, height }, style]}
    >
      <Animated.View
        style={[styles.glow, { borderRadius: size / 2 }, glowStyle]}
      />
      {FRAMES.map((data, index) => (
        <PortalFrame
          key={index}
          data={data}
          index={index}
          frame={frame}
          size={size}
          offsetX={offsetX}
          offsetY={offsetY}
        />
      ))}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: '#43e8ff',
    shadowColor: '#7fe8ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 24,
    elevation: 10,
  },
});
