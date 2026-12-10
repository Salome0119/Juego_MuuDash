import React, { useEffect } from 'react';
import { Easing, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const CANVAS_WIDTH = 1114;
const CANVAS_HEIGHT = 944;
const CONTENT = { left: 140, right: 992, top: 70, bottom: 858 };
const SPIN_MS = 14000;

export interface PortalTrampaSpriteProps {
  left: number;
  bottom: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export const PortalTrampaSprite: React.FC<PortalTrampaSpriteProps> = ({
  left,
  bottom,
  size = 220,
  style,
}) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: SPIN_MS, easing: Easing.linear }),
      -1,
      false
    );
    return () => cancelAnimation(rotation);
  }, [rotation]);

  const animatedStyle = useAnimatedStyle(
    () => ({ transform: [{ rotate: `${rotation.value}deg` }] }),
    [rotation]
  );

  const contentWidth = CONTENT.right - CONTENT.left + 1;
  const contentHeight = CONTENT.bottom - CONTENT.top + 1;
  const scale = Math.min(size / contentWidth, size / contentHeight);
  const imageStyle = {
    position: 'absolute' as const,
    left: (size - contentWidth * scale) / 2 - CONTENT.left * scale,
    top: (size - contentHeight * scale) / 2 - CONTENT.top * scale,
    width: CANVAS_WIDTH * scale,
    height: CANVAS_HEIGHT * scale,
  };

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        { left, bottom, width: size, height: size },
        animatedStyle,
        style,
      ]}
    >
      <Animated.Image
        source={require('../../../assets/otros/portal_trampa2.0.png')}
        style={imageStyle}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
});
