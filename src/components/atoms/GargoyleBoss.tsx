import React, { useEffect } from 'react';
import { Easing, ImageSourcePropType, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

export const GARGOYLE_WIDTH = 340;
export const GARGOYLE_HEIGHT = 255;

const FRAME_SECONDS = 0.18;

interface GargoyleFrame {
  source: ImageSourcePropType;
  canvasWidth: number;
  canvasHeight: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const WALK_FRAMES: GargoyleFrame[] = [
  {
    source: require('../../../assets/monstruos/gargola_avance1.png'),
    canvasWidth: 439,
    canvasHeight: 372,
    left: 110,
    right: 329,
    top: 113,
    bottom: 259,
  },
  {
    source: require('../../../assets/monstruos/gargola_avance2.png'),
    canvasWidth: 439,
    canvasHeight: 372,
    left: 110,
    right: 329,
    top: 110,
    bottom: 262,
  },
  {
    source: require('../../../assets/monstruos/gargola_avance3.png'),
    canvasWidth: 439,
    canvasHeight: 372,
    left: 132,
    right: 307,
    top: 93,
    bottom: 279,
  },
];

const CLOSE_FRAME: GargoyleFrame = {
  source: require('../../../assets/monstruos/gargola_ataque.png'),
  canvasWidth: 439,
  canvasHeight: 372,
  left: 110,
  right: 329,
  top: 106,
  bottom: 266,
};

const HIT_FRAME: GargoyleFrame = {
  source: require('../../../assets/monstruos/gargola_miedo.png'),
  canvasWidth: 1200,
  canvasHeight: 896,
  left: 89,
  right: 1140,
  top: 40,
  bottom: 782,
};

const frameStyle = (frame: GargoyleFrame) => {
  const contentWidth = frame.right - frame.left;
  const contentHeight = frame.bottom - frame.top;
  const scale = Math.min(
    GARGOYLE_WIDTH / contentWidth,
    GARGOYLE_HEIGHT / contentHeight
  );
  const drawnWidth = contentWidth * scale;
  const drawnHeight = contentHeight * scale;
  return {
    position: 'absolute' as const,
    left: (GARGOYLE_WIDTH - drawnWidth) / 2 - frame.left * scale,
    top: (GARGOYLE_HEIGHT - drawnHeight) / 2 - frame.top * scale,
    width: frame.canvasWidth * scale,
    height: frame.canvasHeight * scale,
  };
};

const StaticFrame = React.memo(function StaticFrame({
  frame,
}: {
  frame: GargoyleFrame;
}) {
  return (
    <Animated.Image
      source={frame.source}
      style={frameStyle(frame)}
      resizeMode="contain"
      fadeDuration={0}
      accessible={false}
    />
  );
});

const WalkFrameLayer = React.memo(function WalkFrameLayer({
  data,
  index,
  frame,
}: {
  data: GargoyleFrame;
  index: number;
  frame: ReturnType<typeof useSharedValue<number>>;
}) {
  const animatedStyle = useAnimatedStyle(
    () => ({
      opacity: Math.floor(frame.value) % WALK_FRAMES.length === index ? 1 : 0,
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

export interface GargoyleBossProps {
  left: number;
  bottom: number;
  facing: 'left' | 'right';
  close: boolean;
  hitFlash?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const GargoyleBoss: React.FC<GargoyleBossProps> = ({
  left,
  bottom,
  facing,
  close,
  hitFlash = false,
  style,
}) => {
  const frame = useSharedValue(0);

  useEffect(() => {
    frame.value = withRepeat(
      withTiming(WALK_FRAMES.length, {
        duration: WALK_FRAMES.length * FRAME_SECONDS * 1000,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    return () => cancelAnimation(frame);
  }, [frame]);

  const displayedFrame = hitFlash ? HIT_FRAME : close ? CLOSE_FRAME : null;
  const flipX = facing === 'left' ? -1 : 1;
  const scaleX = hitFlash ? -flipX : flipX;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          left,
          bottom,
          transform: [{ scaleX }],
        },
        style,
      ]}
    >
      {displayedFrame ? (
        <StaticFrame frame={displayedFrame} />
      ) : (
        WALK_FRAMES.map((data, index) => (
          <WalkFrameLayer
            key={index}
            data={data}
            index={index}
            frame={frame}
          />
        ))
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: GARGOYLE_WIDTH,
    height: GARGOYLE_HEIGHT,
    backgroundColor: 'transparent',
  },
});
