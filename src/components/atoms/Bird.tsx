import React, { useEffect } from 'react';
import { Easing, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const CANVAS_WIDTH = 439;
const CANVAS_HEIGHT = 372;
const FRAME_SECONDS = 0.22;

export const BIRD_WIDTH = 96;
export const BIRD_HEIGHT = 88;
export const BIRD_HITBOX_WIDTH = 70;
export const BIRD_HITBOX_HEIGHT = 62;

interface BirdFrame {
  source: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const FRAMES: BirdFrame[] = [
  {
    source: require('../../../assets/trampas/pajaro1.png'),
    left: 159,
    right: 284,
    top: 115,
    bottom: 237,
  },
  {
    source: require('../../../assets/trampas/pajaro2.png'),
    left: 156,
    right: 298,
    top: 93,
    bottom: 223,
  },
  {
    source: require('../../../assets/trampas/pajaro3.png'),
    left: 151,
    right: 292,
    top: 106,
    bottom: 220,
  },
];

const frameStyle = (frame: BirdFrame) => {
  const contentWidth = frame.right - frame.left;
  const contentHeight = frame.bottom - frame.top;
  const scale = Math.min(
    BIRD_WIDTH / contentWidth,
    BIRD_HEIGHT / contentHeight
  );
  const drawnWidth = contentWidth * scale;
  const drawnHeight = contentHeight * scale;
  return {
    position: 'absolute' as const,
    left: (BIRD_WIDTH - drawnWidth) / 2 - frame.left * scale,
    top: (BIRD_HEIGHT - drawnHeight) / 2 - frame.top * scale,
    width: CANVAS_WIDTH * scale,
    height: CANVAS_HEIGHT * scale,
  };
};

const BirdFrameLayer = React.memo(function BirdFrameLayer({
  data,
  index,
  frame,
}: {
  data: BirdFrame;
  index: number;
  frame: ReturnType<typeof useSharedValue<number>>;
}) {
  const animatedStyle = useAnimatedStyle(
    () => ({
      opacity: Math.floor(frame.value) % FRAMES.length === index ? 1 : 0,
    }),
    [frame, index]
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

export interface BirdProps {
  left: number;
  bottom: number;
  facing: 'left' | 'right';
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}

export const Bird: React.FC<BirdProps> = ({
  left,
  bottom,
  facing,
  opacity = 1,
  style,
}) => {
  const frame = useSharedValue(0);

  useEffect(() => {
    frame.value = withRepeat(
      withTiming(FRAMES.length, {
        duration: FRAMES.length * FRAME_SECONDS * 1000,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    return () => cancelAnimation(frame);
  }, [frame]);

  const containerStyle = useAnimatedStyle(
    () => ({
      opacity,
      transform: [{ scaleX: facing === 'left' ? -1 : 1 }],
    }),
    [facing, opacity]
  );

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        { left, bottom },
        containerStyle,
        style,
      ]}
    >
      {FRAMES.map((data, index) => (
        <BirdFrameLayer
          key={index}
          data={data}
          index={index}
          frame={frame}
        />
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: BIRD_WIDTH,
    height: BIRD_HEIGHT,
    backgroundColor: 'transparent',
  },
});
