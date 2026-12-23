import { MutableRefObject, useEffect, useRef, useState } from 'react';
import {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export const ICE_SPIKE_WARNING_MS = 3000;
export const ICE_SPIKE_FRAME_DURATIONS_MS = [420, 420, 520] as const;
const ICE_SPIKE_MIN_INTERVAL_MS = 6500;
const ICE_SPIKE_MAX_INTERVAL_MS = 11000;

export interface IceSpikeRainParams {
  active: boolean;
  paused: boolean;
  sessionKey: number;
  resetKey: number;
  onFallStart?: () => void;
}

export interface IceSpikeRainResult {
  phase: 'idle' | 'warning' | 'fall';
  frameIndex: number;
  hazardActiveRef: MutableRefObject<boolean>;
  shakeStyle: ReturnType<typeof useAnimatedStyle>;
}

export function useIceSpikeRain({
  active,
  paused,
  sessionKey,
  resetKey,
  onFallStart,
}: IceSpikeRainParams): IceSpikeRainResult {
  const [phase, setPhase] = useState<'idle' | 'warning' | 'fall'>('idle');
  const [frameIndex, setFrameIndex] = useState(0);
  const hazardActiveRef = useRef(false);
  const shakeX = useSharedValue(0);
  const shakeY = useSharedValue(0);
  const generationRef = useRef(0);

  const shakeStyle = useAnimatedStyle(
    () => ({
      transform: [{ translateX: shakeX.value }, { translateY: shakeY.value }],
    }),
    []
  );

  useEffect(() => {
    const generation = ++generationRef.current;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const stopShake = () => {
      cancelAnimation(shakeX);
      cancelAnimation(shakeY);
      shakeX.value = 0;
      shakeY.value = 0;
    };

    const clearAll = () => {
      timers.splice(0).forEach(clearTimeout);
      stopShake();
      hazardActiveRef.current = false;
    };

    clearAll();
    queueMicrotask(() => {
      if (generation !== generationRef.current) {
        return;
      }
      setPhase('idle');
      setFrameIndex(0);
    });

    if (!active || paused) {
      return clearAll;
    }

    const schedule = (fn: () => void, ms: number) => {
      timers.push(
        setTimeout(() => {
          if (generation !== generationRef.current || !active || paused) {
            return;
          }
          fn();
        }, ms)
      );
    };

    const startShake = () => {
      shakeX.value = withRepeat(
        withSequence(
          withTiming(-7, { duration: 50 }),
          withTiming(7, { duration: 50 }),
          withTiming(-5, { duration: 50 }),
          withTiming(5, { duration: 50 }),
          withTiming(0, { duration: 50 })
        ),
        -1,
        false
      );
      shakeY.value = withRepeat(
        withSequence(
          withTiming(5, { duration: 50 }),
          withTiming(-5, { duration: 50 }),
          withTiming(3, { duration: 50 }),
          withTiming(-3, { duration: 50 }),
          withTiming(0, { duration: 50 })
        ),
        -1,
        false
      );
    };

    const scheduleNextWave = () => {
      const wait =
        ICE_SPIKE_MIN_INTERVAL_MS +
        Math.random() * (ICE_SPIKE_MAX_INTERVAL_MS - ICE_SPIKE_MIN_INTERVAL_MS);
      schedule(startWave, wait);
    };

    const startWave = () => {
      setPhase('warning');
      setFrameIndex(0);
      startShake();
      schedule(() => {
        stopShake();
        setPhase('fall');
        setFrameIndex(0);
        hazardActiveRef.current = true;
        onFallStart?.();

        let elapsed = 0;
        ICE_SPIKE_FRAME_DURATIONS_MS.forEach((duration, index) => {
          if (index > 0) {
            const at = elapsed;
            schedule(() => setFrameIndex(index), at);
          }
          elapsed += duration;
        });

        schedule(() => {
          hazardActiveRef.current = false;
          setPhase('idle');
          setFrameIndex(0);
          scheduleNextWave();
        }, elapsed);
      }, ICE_SPIKE_WARNING_MS);
    };

    scheduleNextWave();
    return clearAll;
  }, [active, paused, sessionKey, resetKey, shakeX, shakeY, onFallStart]);

  return { phase, frameIndex, hazardActiveRef, shakeStyle };
}
