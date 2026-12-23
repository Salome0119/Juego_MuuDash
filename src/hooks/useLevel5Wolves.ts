import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import {
  WOLF_SPRITE_HEIGHT,
  WOLF_SPRITE_WIDTH,
  WolfFacing,
  WolfState,
} from '../components/organisms/WolfEnemy';
import { COW_HEIGHT, COW_WIDTH } from '../components/atoms/Cow';

export const WOLF_SPAWN_XS = [1220, 1820, 2420] as const;
export const WOLF_LAKE_SAFE_X = 150 + 760 + 24;
export const WOLF_MAX_X = 2920 - WOLF_SPRITE_WIDTH - 40;
export const WOLF_MAX_HP = 6;
export const WOLF_DETECT_RADIUS = 280;
export const WOLF_WAKE_MS = 650;
export const WOLF_CHASE_SPEED = 150;
export const WOLF_SEPARATION_GAP = 20;
export const WOLF_HITBOX_INSET_X = 28;
export const WOLF_HITBOX_INSET_BOTTOM = 14;
export const WOLF_HITBOX_HEIGHT = 74;
export const WOLF_HIT_FLASH_SECONDS = 0.2;
export const WOLF_COIN_REWARD = 12;
export const WOLF_SCORE_REWARD = 5;
export const WOLF_REWARD_COINS = 3;

export interface WolfActor {
  id: number;
  x: number;
  bottom: number;
  width: number;
  height: number;
  homeX: number;
  minX: number;
  maxX: number;
  state: WolfState;
  health: number;
  maxHealth: number;
  facing: WolfFacing;
  lastHitAt?: number;
  isDead: boolean;
}

export interface WolfHitbox {
  x: number;
  bottom: number;
  width: number;
  height: number;
}

export const getWolfHitbox = (wolf: WolfActor): WolfHitbox => ({
  x: wolf.x + WOLF_HITBOX_INSET_X,
  bottom: wolf.bottom + WOLF_HITBOX_INSET_BOTTOM,
  width: wolf.width - WOLF_HITBOX_INSET_X * 2,
  height: WOLF_HITBOX_HEIGHT,
});

const createInitialWolves = (groundHeight: number): WolfActor[] =>
  WOLF_SPAWN_XS.map((x, index) => ({
    id: index + 1,
    x,
    bottom: groundHeight,
    width: WOLF_SPRITE_WIDTH,
    height: WOLF_SPRITE_HEIGHT,
    homeX: x,
    minX: Math.max(WOLF_LAKE_SAFE_X, x - 180),
    maxX: Math.min(WOLF_MAX_X, x + 180),
    state: 'sleeping',
    health: WOLF_MAX_HP,
    maxHealth: WOLF_MAX_HP,
    facing: 'left',
    isDead: false,
  }));

export interface UseLevel5WolvesParams {
  active: boolean;
  paused: boolean;
  sessionKey: number;
  resetKey: number;
  groundHeight: number;
}

export interface Level5WolvesController {
  wolves: WolfActor[];
  wolvesRef: MutableRefObject<WolfActor[]>;
  updateWolves: (
    delta: number,
    nowSeconds: number,
    cowX: number,
    cowBottom: number
  ) => void;
  damageWolf: (wolf: WolfActor, damage: number, nowSeconds: number) => boolean;
  resetWolves: () => void;
}

export function useLevel5Wolves({
  active,
  paused,
  sessionKey,
  resetKey,
  groundHeight,
}: UseLevel5WolvesParams): Level5WolvesController {
  const [wolves, setWolves] = useState<WolfActor[]>(() =>
    createInitialWolves(groundHeight)
  );
  const wolvesRef = useRef<WolfActor[]>(createInitialWolves(groundHeight));
  const activeRef = useRef(active);
  const pausedRef = useRef(paused);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const generationRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
    pausedRef.current = paused;
  }, [active, paused]);

  const clearTimers = useCallback(() => {
    timersRef.current.splice(0).forEach(clearTimeout);
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const generation = generationRef.current;
    const timer = setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== timer);
      if (generation !== generationRef.current || pausedRef.current) {
        return;
      }
      fn();
    }, ms);
    timersRef.current.push(timer);
  }, []);

  const syncWolves = useCallback(() => {
    setWolves(wolvesRef.current.map((wolf) => ({ ...wolf })));
  }, []);

  const resetWolves = useCallback(() => {
    generationRef.current += 1;
    clearTimers();
    wolvesRef.current = createInitialWolves(groundHeight);
    syncWolves();
  }, [clearTimers, groundHeight, syncWolves]);

  useEffect(() => {
    resetWolves();
    return () => {
      generationRef.current += 1;
      clearTimers();
    };
  }, [active, paused, resetKey, sessionKey, resetWolves, clearTimers]);

  const updateWolves = useCallback(
    (delta: number, nowSeconds: number, cowX: number, cowBottom: number) => {
      if (!activeRef.current || pausedRef.current) {
        return;
      }

      const actors = wolvesRef.current;
      const cowCenterX = cowX + COW_WIDTH / 2;
      const cowCenterY = cowBottom + COW_HEIGHT / 2;
      let changed = false;

      for (let i = 0; i < actors.length; i++) {
        const wolf = actors[i];
        if (wolf.lastHitAt !== undefined) {
          if (nowSeconds - wolf.lastHitAt >= WOLF_HIT_FLASH_SECONDS) {
            wolf.lastHitAt = undefined;
            changed = true;
          }
        }
        if (wolf.state === 'defeated') {
          continue;
        }

        const dx = cowCenterX - (wolf.x + wolf.width / 2);
        const dy = cowCenterY - (wolf.bottom + wolf.height / 2);
        const near = Math.hypot(dx, dy) <= WOLF_DETECT_RADIUS;

        if (wolf.state === 'sleeping') {
          if (near) {
            wolf.state = 'waking';
            wolf.facing = dx >= 0 ? 'right' : 'left';
            changed = true;
            schedule(() => {
              const current = wolvesRef.current.find((w) => w.id === wolf.id);
              if (current && current.state === 'waking') {
                current.state = 'chasing';
                syncWolves();
              }
            }, WOLF_WAKE_MS);
          }
          continue;
        }

        if (wolf.state === 'waking') {
          continue;
        }

        const desiredFacing: WolfFacing = dx >= 0 ? 'right' : 'left';
        if (desiredFacing !== wolf.facing) {
          wolf.facing = desiredFacing;
          changed = true;
        }

        let nextX =
          wolf.x + Math.sign(dx) * Math.min(Math.abs(dx), WOLF_CHASE_SPEED * delta);
        nextX = Math.max(wolf.minX, Math.min(wolf.maxX, nextX));

        for (let j = 0; j < actors.length; j++) {
          if (i === j) {
            continue;
          }
          const other = actors[j];
          if (other.state === 'defeated') {
            continue;
          }
          const minDistance =
            (wolf.width + other.width) / 2 + WOLF_SEPARATION_GAP;
          const centerDiff =
            nextX + wolf.width / 2 - (other.x + other.width / 2);
          if (Math.abs(centerDiff) < minDistance) {
            nextX +=
              (centerDiff >= 0 ? 1 : -1) * (minDistance - Math.abs(centerDiff));
          }
        }

        nextX = Math.max(WOLF_LAKE_SAFE_X, Math.min(WOLF_MAX_X, nextX));
        if (Math.abs(nextX - wolf.x) > 0.05) {
          wolf.x = nextX;
          changed = true;
        }
      }

      if (changed) {
        syncWolves();
      }
    },
    [schedule, syncWolves]
  );

  const damageWolf = useCallback(
    (wolf: WolfActor, damage: number, nowSeconds: number): boolean => {
      if (wolf.state === 'defeated' || damage <= 0) {
        return false;
      }
      wolf.health = Math.max(0, wolf.health - damage);
      wolf.lastHitAt = nowSeconds;
      if (wolf.health <= 0) {
        wolf.state = 'defeated';
        wolf.isDead = true;
      }
      syncWolves();
      return wolf.state === 'defeated';
    },
    [syncWolves]
  );

  return { wolves, wolvesRef, updateWolves, damageWolf, resetWolves };
}
