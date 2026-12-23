import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated from 'react-native-reanimated';
import { useIceSpikeRain } from '../hooks/useIceSpikeRain';
import {
  getWolfHitbox,
  useLevel5Wolves,
  WolfActor,
  WOLF_COIN_REWARD,
  WOLF_REWARD_COINS,
  WOLF_SCORE_REWARD,
} from '../hooks/useLevel5Wolves';
import { WolfEnemy } from '../components/organisms/WolfEnemy';
import {
  BIRD_HITBOX_HEIGHT,
  BIRD_HITBOX_WIDTH,
  BIRD_HEIGHT,
  BIRD_WIDTH,
  Bird,
} from '../components/atoms/Bird';
import {
  BAT_HEIGHT,
  BAT_HITBOX_HEIGHT,
  BAT_HITBOX_WIDTH,
  BAT_WIDTH,
  BatEnemy,
} from '../components/atoms/BatEnemy';
import {
  GargoyleBoss,
  GARGOYLE_HEIGHT,
  GARGOYLE_WIDTH,
} from '../components/atoms/GargoyleBoss';
import {
  CHASE_MONSTER_HEIGHT,
  CHASE_MONSTER_WIDTH,
  ChaseMonster,
  ChaseMonsterPhase,
} from '../components/organisms/ChaseMonster';
import { COW_HEIGHT, COW_WIDTH, Cow } from '../components/atoms/Cow';
import {
  computeFlyingWeaponOverlay,
  DEAD_BOX_HEIGHT,
  DEAD_BOX_WIDTH,
  FlyingCow,
} from '../components/atoms/FlyingCow';
import { MermaidCow } from '../components/atoms/MermaidCow';
import { PortalNivel3 } from '../components/atoms/PortalNivel3';
import { PortalTrampaSprite } from '../components/atoms/PortalTrampaSprite';
import {
  BossEnemySprite,
  Enemy,
  BOSS_ASPECT_RATIO,
  ENEMY_ASPECT_RATIO,
  PIRANHA_ASPECT_RATIO,
  getEnemySpriteSize,
} from '../components/atoms/Enemy';
import { CurrentScore } from '../components/molecules/CurrentScore';
import { DebugLevelSelector } from '../components/molecules/DebugLevelSelector';
import { SettingsMenu } from '../components/molecules/SettingsMenu';
import { TouchControls } from '../components/molecules/TouchControls';
import { GameOverModal } from '../components/organisms/GameOverModal';
import {
  getMudLogLeft,
  getMudLogTop,
  MUD_TRAP_LOG_HEIGHT,
  MUD_TRAP_LOG_WIDTH,
  MUD_TRAP_SINK_DURATION,
  MudTrapZone,
} from '../components/organisms/MudTrapZone';
import { COLORS, SCREEN_HEIGHT, SCREEN_WIDTH } from '../constants/theme';

const PLAYER_START_X = 50;
const GROUND_HEIGHT = 100;

const ASCENT_STEP_COUNT = 5;
const ASCENT_STEP_WIDTH = 190;
const ASCENT_STEP_HEIGHT = 100;
const ASCENT_STEP_GAP = 55;
const ASCENT_START_X = 460;
const MAX_STEP_CLIMB = 110;
const PISO_FLOTANTE_SURFACE = 0.43;
const PISO_FLOTANTE_ASPECT = 554 / 450;
const UPPER_ROUTE_SEGMENT_WIDTH = 420;
const UPPER_ROUTE_SEGMENT_STEP = 380;
const UPPER_ROUTE_SEGMENT_COUNT = 4;
const UPPER_ROUTE_THICKNESS = Math.round(
  UPPER_ROUTE_SEGMENT_WIDTH / PISO_FLOTANTE_ASPECT
);
const UPPER_ROUTE_TOP = Math.min(
  Math.max(GROUND_HEIGHT + UPPER_ROUTE_THICKNESS + 40, SCREEN_HEIGHT - 300),
  GROUND_HEIGHT + ASCENT_STEP_COUNT * MAX_STEP_CLIMB
);
const UPPER_ROUTE_BOTTOM = UPPER_ROUTE_TOP - UPPER_ROUTE_THICKNESS;
const UPPER_ROUTE_START_X =
  ASCENT_START_X +
  (ASCENT_STEP_COUNT - 1) * (ASCENT_STEP_WIDTH + ASCENT_STEP_GAP) +
  ASCENT_STEP_WIDTH -
  10;
const UPPER_ROUTE_END_X =
  UPPER_ROUTE_START_X +
  (UPPER_ROUTE_SEGMENT_COUNT - 1) * UPPER_ROUTE_SEGMENT_STEP +
  UPPER_ROUTE_SEGMENT_WIDTH;
const BAT_TRIGGER_STEP_INDEX = 3;
const BAT_TRIGGER_X =
  ASCENT_START_X + BAT_TRIGGER_STEP_INDEX * (ASCENT_STEP_WIDTH + ASCENT_STEP_GAP);
const BAT_TRIGGER_WIDTH = 520;
const BAT_TRIGGER_BOTTOM =
  GROUND_HEIGHT +
  ((UPPER_ROUTE_TOP - GROUND_HEIGHT) * (BAT_TRIGGER_STEP_INDEX + 1)) /
    ASCENT_STEP_COUNT;
const BAT_TRIGGER_HEIGHT = UPPER_ROUTE_TOP - BAT_TRIGGER_BOTTOM + 160;
const batSpawnBottom = (offset: number): number =>
  Math.min(UPPER_ROUTE_TOP + offset, SCREEN_HEIGHT - BAT_HEIGHT - 14);
const ESPINAS_TEXTURE = { width: 499, height: 461, topRow: 126, bottomRow: 382 };
const PISO_VISIBLE_BOTTOM_OFFSET = Math.round(
  UPPER_ROUTE_THICKNESS * (1 - PISO_FLOTANTE_SURFACE)
);
const ESPINAS_TOP_Y = UPPER_ROUTE_TOP - PISO_VISIBLE_BOTTOM_OFFSET;
const ESPINAS_GAP_HEIGHT = Math.max(40, ESPINAS_TOP_Y - GROUND_HEIGHT);
const ESPINAS_SCALE =
  ESPINAS_GAP_HEIGHT / (ESPINAS_TEXTURE.bottomRow - ESPINAS_TEXTURE.topRow);
const ESPINAS_IMAGE_WIDTH = ESPINAS_TEXTURE.width * ESPINAS_SCALE;
const ESPINAS_IMAGE_HEIGHT = ESPINAS_TEXTURE.height * ESPINAS_SCALE;
const ESPINAS_BOTTOM_TRIM =
  (ESPINAS_TEXTURE.height - ESPINAS_TEXTURE.bottomRow) * ESPINAS_SCALE;
const UNDER_FLOOR_SPINES_X =
  UPPER_ROUTE_START_X +
  ((UPPER_ROUTE_SEGMENT_COUNT - 1) * UPPER_ROUTE_SEGMENT_STEP +
    UPPER_ROUTE_SEGMENT_WIDTH -
    ESPINAS_IMAGE_WIDTH) /
    2;

const BAT_CHASE_SPEED = 130;
const BAT_CHASE_OFFSET_Y = 18;
const WAVE2_BAT_HOVER_OFFSET = 42;
const WAVE2_BAT_SPAWN_INTERVAL_MS = 2600;
const WAVE2_BAT_MAX_ACTIVE = 2;
const BAT_BULLET_TOLERANCE_Y = 18;

const CHASE_TRIGGER_X = UPPER_ROUTE_START_X + 1050;
const CHASE_TRIGGER_WIDTH = 1600;
const CHASE_TRIGGER_HEIGHT = UPPER_ROUTE_TOP - GROUND_HEIGHT;
const CHASE_SPEED = 105;
const CHASE_RUSH_SPEED_MULTIPLIER = 2.1;
const CHASE_RUSH_DURATION_SECONDS = 0.9;
const MONSTER_SPIKE_JUMP_SPEED = 520;
const MONSTER_SPIKE_JUMP_RANGE = 130;
const MONSTER_AIR_SPEED_MULTIPLIER = 1.35;
const BOSS_MAX_HP = 20;
const POWER_ORB_SIZE = 40;
const POWER_ORB_DAMAGE_MULTIPLIER = 3;
const COW_POWER_SCALE = 1.18;
const CHASE_MONSTER_HP = BOSS_MAX_HP;
const CHASE_MONSTER_DROP_MS = 900;
const CHASE_MONSTER_CONTACT_INSET_X = 24;
const CHASE_MONSTER_CONTACT_BOTTOM_OFFSET = 30;
const CHASE_MONSTER_CONTACT_HEIGHT = 132;
const CHASE_SPIKE_WIDTH = 92;
const CHASE_SPIKE_HEIGHT = 64;
const CHASE_SPIKE_WARNING_MS = 650;
const FIREBALL_SPEED = 360;
const FIREBALL_FIRST_SHOT_DELAY_MS = 1000;
const FIREBALL_COOLDOWN_MS = 2000;
const FIREBALL_RANGE = 900;
const FIREBALL_RADIUS = 13;
const FIREBALL_VISUAL_WIDTH = 46;
const FIREBALL_VISUAL_HEIGHT = 22;
const FIREBALL_HIT_WIDTH = 30;
const FIREBALL_HIT_HEIGHT = 18;
const FIREBALL_SPAWN_OFFSET_Y = 90;
const FIREBALL_MAX_VERTICAL_GAP = 220;
const CHASE_SECTION_START = UPPER_ROUTE_START_X + 1500;
const CHASE_PORTAL_X = CHASE_SECTION_START + 1250;
const CHASE_ARENA_PLATFORM_WIDTH = 150;
const LAST_CHASE_PLATFORM_X = CHASE_SECTION_START + 2020;

const MOVE_SPEED = 265;
const ICE_FRICTION = 120;
const AIR_MOVE_SPEED = 305;
const GRAVITY = 1900;
const JUMP_SPEED = 720;
const MAX_FALL_SPEED = 950;
const APEX_VELOCITY_THRESHOLD = 100;
const APEX_GRAVITY_FACTOR = 0.85;
const MAX_JUMPS = 2;
const OCTO_GAP_HEIGHT = Math.min(
  140,
  Math.max(80, Math.round((SCREEN_HEIGHT - GROUND_HEIGHT) * 0.32))
);
const OCTO_SPRITE_HEIGHT = Math.max(
  60,
  Math.min(
    240,
    Math.round(
      (SCREEN_HEIGHT - GROUND_HEIGHT - OCTO_GAP_HEIGHT) / 2 - 8
    )
  )
);
const OCTO_GAP_CENTER =
  GROUND_HEIGHT + OCTO_SPRITE_HEIGHT + OCTO_GAP_HEIGHT / 2;
const OCTO_GAP_TOP = OCTO_GAP_CENTER + OCTO_GAP_HEIGHT / 2;
const OCTO_GAP_BOTTOM = OCTO_GAP_CENTER - OCTO_GAP_HEIGHT / 2;
const UNDERWATER_START_BOTTOM = OCTO_GAP_CENTER - COW_HEIGHT / 2;
const UNDERWATER_MIN_BOTTOM =
  GROUND_HEIGHT + Math.round(OCTO_SPRITE_HEIGHT * 0.3);
const UNDERWATER_MAX_BOTTOM = Math.max(
  UNDERWATER_MIN_BOTTOM + COW_HEIGHT,
  SCREEN_HEIGHT - Math.max(120, COW_HEIGHT * 2)
);
const UNDERWATER_VERTICAL_SPEED = 230;
const URCHIN_WARNING_SECONDS = 2;
const URCHIN_WAVE_SECONDS = 3;
const URCHIN_FALL_SPEED = 950;
const URCHIN_SPAWN_INTERVAL = 0.14;
const URCHIN_FRAME_SECONDS = 0.12;
const URCHIN_VISIBLE_SIZE = 40;
const URCHIN_IMAGE_WIDTH = 1376;
const URCHIN_IMAGE_HEIGHT = 768;
const URCHIN_LIFETIME_SECONDS = 3;
const OCTO_COLUMN_WIDTH = 250;
const OCTO_GAP_TOLERANCE = 4;
const OCTO_SPRITE_WIDTH = 170;
const OCTO_LOWER_VISUAL_TOP = GROUND_HEIGHT + OCTO_SPRITE_HEIGHT;
const OCTO_HITBOX_HALF_WIDTH = OCTO_SPRITE_WIDTH / 2;
const OCTO_CANVAS_WIDTH = 1376;
const OCTO_CANVAS_HEIGHT = 768;
const OCTO_ANIM_SECONDS = 0.5;
const OCTO_ATTACK_SECONDS = 0.7;
const OCTO_BALL_SPEED = 420;
const OCTO_BALL_SIZE = 26;
const OCTO_BALL_HITBOX = 14;
const OCTO_BALL_ARM_DELAY_SECONDS = 0.12;
const OCTO_SHOT_COOLDOWN_SECONDS = 2;
const OCTO_BALL_SPAWN_OFFSET = 24;
const OCTO_BALL_LIFETIME_SECONDS = 1.8;
const OCTO_MAX_ACTIVE_BALLS = 4;
const DRAGON_TRIGGER_X = 3060;
const DRAGON_MAX_X = 3300;
const DRAGON_BOX_HEIGHT = Math.min(
  360,
  Math.max(200, SCREEN_HEIGHT - 56)
);
const DRAGON_BOX_WIDTH = Math.min(
  360,
  Math.round(DRAGON_BOX_HEIGHT * 1.1)
);
const DRAGON_HEALTH = 60;
const DRAGON_DIVE_FRAME_SECONDS = 0.25;
const DRAGON_NEXT_DIVE_MIN_SECONDS = 1.8;
const DRAGON_NEXT_DIVE_MAX_SECONDS = 3.4;
const DRAGON_EMERGE_SECONDS = 0.6;
const DRAGON_ADVANCE_FRAME_SECONDS = 0.18;
const DRAGON_ADVANCE_SPEED = 100;
const DRAGON_VERTICAL_SPEED = 130;
const MAX_LIVES = 3;
const INVULNERABILITY_MS = 1300;
const DAMAGE_FRAME_GUARD_MS = 16;
const CAMERA_OFFSET_X = SCREEN_WIDTH * 0.32;
const INITIAL_NEXT_OBSTACLE_X = 1380;
const OBSTACLE_GAP_MIN = 380;
const OBSTACLE_GAP_MAX = 520;
const SPAWN_GAP = 200;
const GENERATION_AHEAD = 760;
const CRATE_MIN_WIDTH = 110;
const CRATE_MAX_WIDTH = 170;
const CRATE_MIN_HEIGHT = 70;
const CRATE_MAX_HEIGHT = 100;
const SPIKE_MIN_WIDTH = 115;
const SPIKE_MAX_WIDTH = 150;
const SPIKE_HEIGHT = 60;
const ENEMY_WIDTH = 78;
const ENEMY_HEIGHT = 78;
const BOSS_WIDTH = 135;
const BOSS_HEIGHT = 135;
const BOSS_ARENA_START_X = 2400;
const BOSS_ARENA_RANGE = 700;
const BOSS_TELEPORT_VANISH_SECONDS = 0.28;
const ENEMY_SPEED = 62;
const ENEMY_HP = 3;
const ENEMY_JUMP_SPEED = 780;
const ENEMY_JUMP_AIR_SPEED_MULTIPLIER = 2.2;
const ENEMY_JUMP_INTERVAL_MIN = 1;
const ENEMY_JUMP_INTERVAL_MAX = 1.6;
const SLIME_WIDTH = 72;
const SLIME_HEIGHT = 50;
const SLIME_LIFETIME = 7;
const SLIME_FPS = 10;
const ENEMY_PATROL_RANGE = 160;
const ENEMY_ALERT_DISTANCE = 200;
const ENEMY_ANGRY_ASPECT_RATIO = 500 / 500;
const DESTRUCTIBLE_MIN_WIDTH = 50;
const DESTRUCTIBLE_MAX_WIDTH = 90;
const DESTRUCTIBLE_MIN_HEIGHT = 30;
const DESTRUCTIBLE_MAX_HEIGHT = 60;
const MOVING_MIN_WIDTH = 60;
const MOVING_MAX_WIDTH = 100;
const MOVING_MIN_HEIGHT = 30;
const MOVING_MAX_HEIGHT = 50;
const MOVING_MIN_SPEED = 40;
const MOVING_MAX_SPEED = 80;
const MOVING_RANGE_MIN = 150;
const MOVING_RANGE_MAX = 250;
const BULLET_RADIUS = 4;
const BULLET_MAX_RANGE = 620;

// Monedas
const COIN_WIDTH = 20;
const COIN_HEIGHT = 20;
const COIN_COLLECT_RADIUS = 22;

// Agua / fosas
const WATER_HEIGHT = 90;
const LAKE_WATER_X = 3200;
const LAKE_WATER_WIDTH = 600;
const LAKE_ROCK_WIDTH = 150;
const LAKE_ROCK_HEIGHT = 83;
const LAKE_ROCK_EDGE_OVERLAP = 30;
const LAKE_ROCK_LEFT_X = LAKE_WATER_X - LAKE_ROCK_WIDTH + LAKE_ROCK_EDGE_OVERLAP;
const LAKE_ROCK_RIGHT_X = LAKE_WATER_X + LAKE_WATER_WIDTH - LAKE_ROCK_EDGE_OVERLAP;
const LAKE_HITBOX_X = LAKE_ROCK_LEFT_X + LAKE_ROCK_WIDTH;
const LAKE_HITBOX_WIDTH = LAKE_ROCK_RIGHT_X - LAKE_HITBOX_X;
const LAKE_IMAGE_WIDTH = LAKE_WATER_WIDTH;
const LAKE_IMAGE_LEFT_OFFSET = LAKE_WATER_X - LAKE_HITBOX_X;
const LAKE_CANVAS_WIDTH = 1376;
const LAKE_CANVAS_HEIGHT = 768;
const LAKE_IMAGE_ASPECT = LAKE_CANVAS_WIDTH / LAKE_CANVAS_HEIGHT;
const LAKE_IMAGE_HEIGHT = LAKE_IMAGE_WIDTH / LAKE_IMAGE_ASPECT;
const LAKE_SURFACE_Y = GROUND_HEIGHT - 20;
const LEVEL1_GOAL_X = LAKE_WATER_X + LAKE_WATER_WIDTH + 500;
const LEVEL1_PORTAL_X = LEVEL1_GOAL_X + 120;
const LEVEL1_WIDTH = LEVEL1_PORTAL_X + 480;
const LAKE_SURFACE_RATIO = (768 - 390) / 768;
const LAKE_IMAGE_BOTTOM = LAKE_SURFACE_Y - LAKE_SURFACE_RATIO * LAKE_IMAGE_HEIGHT;
const LAKE_FRAME_SECONDS = 0.5;

// Trampa de lodo
const MUD_TRAP_SAFE_MARGIN = 30;

// Trampa con pinchos
const TRAP_ARM_DELAY = 0.3; // segundos antes de activar pinchos

// Nube trampa: plataforma flotante que se resquebraja al pisarla y desaparece
const CLOUD_TRAP_HEIGHT = 40;
const CLOUD_TRAP_ASPECT_RATIO = 669 / 373; // proporción real de nubes.png
const CLOUD_TRAP_CRACK_DELAY = 0.2; // segundos resquebrajada antes de desaparecer
const LAKE_CLOUD_BOTTOM = GROUND_HEIGHT + 120;

// Planta PiraÃ±a
// Planta Piraña: sube cuando la vaquita salte sobre ella.
const PIRANHA_HEIGHT = 64;

// Portal entre niveles
const PORTAL_WIDTH = 140;
const PORTAL_HEIGHT = 140;
const PORTAL_ANIM_SPEED = 1.1; // velocidad del fundido entre sprites (rad/s)
const PORTAL_NIVEL2_FRAME_SECONDS = 0.6; // duración de cada sprite del portal del nivel 2
const PORTAL_NIVEL2_PULSE_SPEED = 0.5; // respiración lenta del portal del nivel 2
const PORTAL_NIVEL2_ROTATION_SPEED = 4; // grados por segundo del giro del portal del nivel 2
const PORTAL_ROTATION_SPEED = 14; // grados por segundo del giro del portal
const PORTAL_CLEAR_ZONE = 320; // zona sin obstáculos antes/después del portal
const PORTAL_ABSORB_DURATION = 0.9; // segundos que tarda la vaquita en ser absorbida
const LEVEL3_PORTAL_X = DRAGON_MAX_X + DRAGON_BOX_WIDTH + 140;
const LEVEL3_PORTAL_BOTTOM = Math.max(
  GROUND_HEIGHT,
  UNDERWATER_START_BOTTOM - PORTAL_HEIGHT / 2
);
const LIGHTNING_WARNING_MS = 2000;
const LIGHTNING_ACTIVE_MS = 3000;
const LIGHTNING_NEXT_MIN_MS = 4500;
const LIGHTNING_NEXT_MAX_MS = 8000;
const LIGHTNING_WIDTH = 260;
const LIGHTNING_WARNING_HEIGHT = 110;
const LIGHTNING_WARNING_CONTENT = { left: 344, right: 1032, top: 192, bottom: 576 };

// Zonas de impacto alineadas con los rayos visibles en fondo_Peligro4.0.jpg
// (lienzo de 1376x768). Se escalan con `cover` al tamaño de la ventana.
const STORM_CANVAS_WIDTH = 1376;
const STORM_CANVAS_HEIGHT = 768;
const STORM_HIT_TOLERANCE = 10;
const STORM_BOLT_ZONES = [
  { x: 50, y: 255, width: 70, height: 200 },
  { x: 600, y: 55, width: 95, height: 190 },
  { x: 430, y: 240, width: 120, height: 200 },
  { x: 260, y: 430, width: 120, height: 220 },
  { x: 790, y: 60, width: 110, height: 280 },
  { x: 1240, y: 100, width: 70, height: 130 },
  { x: 1160, y: 340, width: 110, height: 200 },
  { x: 1200, y: 540, width: 100, height: 230 },
];
const BIRD_SPEED = 78;
const BIRD_CHASE_SPEED = 260;
const BIRD_CHASE_TRIGGER_X = 150;
const BIRD_CHASE_TRIGGER_Y = 100;
const BIRD_CHASE_GIVE_UP_X = 620;
const BIRD_HEALTH = 2;
const BIRD_PATROL_RANGE = 130;
const BIRD_LEVEL4_SPAWN_X = [620, 1120, 1650, 2200, 2750, 3300];

// Cierre del Nivel 4: monedas, portales y pelea contra la gárgola.
const LEVEL4_COIN_START_X = 420;
const LEVEL4_COIN_GAP = 170;
const LEVEL4_COIN_COUNT = 18;
const LEVEL4_PORTAL_START_X = 3620;
const LEVEL4_PORTAL_GAP = 340;
const LEVEL4_PORTAL_SPREAD = 40;
const LEVEL4_PORTAL_SIZE = 220;
const LEVEL4_WIDTH = LEVEL4_PORTAL_START_X + LEVEL4_PORTAL_GAP * 3 + 900;
const LEVEL5_WIDTH = 3200;
const LEVEL5_GOAL_X = LEVEL5_WIDTH - 280;

const GARGOYLE_HITBOX_WIDTH = 240;
const GARGOYLE_HITBOX_HEIGHT = 185;
const GARGOYLE_MAX_HP = 45;
const GARGOYLE_SPEED = 150;
const GARGOYLE_VERTICAL_SPEED = 175;
const SEA_DEATH_DELAY_MS = 1400;
const GARGOYLE_CLOSE_DISTANCE = 230;
const BLUE_ORB_SIZE = 34;
const BLUE_ORB_SPAWN_MS = 4200;
const BLUE_ORB_BOOST_MS = 6000;
const BLUE_ORB_DAMAGE_MULTIPLIER = 3;

interface BirdState {
  id: number;
  x: number;
  bottom: number;
  facing: 'left' | 'right';
  state: 'patrol' | 'chase';
  health: number;
  minX: number;
  maxX: number;
}

const createLevel4Birds = (): BirdState[] =>
  BIRD_LEVEL4_SPAWN_X.map((x, index) => {
    const low = index % 2 === 0;
    return {
      id: index + 1,
      x,
      bottom: low
        ? UNDERWATER_MIN_BOTTOM + 8
        : UNDERWATER_MAX_BOTTOM - 8,
      facing: low ? 'right' : 'left',
      state: 'patrol',
      health: BIRD_HEALTH,
      minX: x - BIRD_PATROL_RANGE,
      maxX: x + BIRD_PATROL_RANGE,
    };
  });
const LIGHTNING_STUN_DURATION_MS = 5000;

type Level4PortalKind = 'boss' | 'water' | 'level1';
type Level4Phase = 'run' | 'boss' | 'sea';

interface Level4Portal {
  id: number;
  x: number;
  bottom: number;
  kind: Level4PortalKind;
}

interface GargoyleState {
  x: number;
  bottom: number;
  health: number;
  lastHitAt: number;
  respawnAt?: number;
  respawnX?: number;
  vanished?: boolean;
}

interface BlueOrb {
  id: number;
  x: number;
  bottom: number;
}

const createLevel4Portals = (): Level4Portal[] => {
  const kinds: Level4PortalKind[] = ['boss', 'water', 'level1'];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const minBottom = UNDERWATER_MIN_BOTTOM + 20;
  const maxBottom = Math.max(
    minBottom,
    UNDERWATER_MAX_BOTTOM - LEVEL4_PORTAL_SIZE - 20
  );
  return Array.from({ length: 3 }, (_, index) => ({
    id: index + 1,
    x:
      LEVEL4_PORTAL_START_X +
      index * LEVEL4_PORTAL_GAP +
      randomBetween(-LEVEL4_PORTAL_SPREAD, LEVEL4_PORTAL_SPREAD),
    bottom: randomBetween(minBottom, maxBottom),
    kind: kinds[index],
  }));
};

// Meta / bandera
const GOAL_BOTTOM_PADDING = 13; // parte transparente del sprite que hay que hundir

// Sprites de obstÃ¡culos (de assets/trampas/trampas.jpg, fondo eliminado)
const IMG_STONE = require('../../assets/obstaculos/obstacle-stone.png');
const IMG_HOLE = require('../../assets/trampas/agujero.png');
const HOLE_IMAGE_WIDTH = 1200;
const HOLE_IMAGE_HEIGHT = 900;
const HOLE_IMAGE_CONTENT_X = 395;
const HOLE_IMAGE_CONTENT_Y = 370;
const HOLE_IMAGE_CONTENT_WIDTH = 425;
const HOLE_IMAGE_CONTENT_HEIGHT = 220;
const HOLE_TRAP_WIDTH = 130;
const HOLE_TRAP_HEIGHT = GROUND_HEIGHT;
const HOLE_OPEN_DURATION = 0.28;
const HOLE_DEATH_BOTTOM = GROUND_HEIGHT - 70;
const HOLE_DEATH_DELAY_SECONDS = 0.5;
const IMG_ICE_LAKE_FRAMES = [
  require('../../assets/trampas/trampa_lago1.webp'),
  require('../../assets/trampas/trampa_lago2.webp'),
  require('../../assets/trampas/trampa_lago3.webp'),
  require('../../assets/trampas/trampa_lago4.webp'),
];
const ICE_LAKE_CANVAS_WIDTH = 1600;
const ICE_LAKE_CANVAS_HEIGHT = 297;
const ICE_LAKE_WIDTH = 760;
const ICE_LAKE_HEIGHT =
  (ICE_LAKE_WIDTH * ICE_LAKE_CANVAS_HEIGHT) / ICE_LAKE_CANVAS_WIDTH;
const ICE_LAKE_CONTENT_LEFT = 28;
const ICE_LAKE_SURFACE_Y = 96;
const ICE_LAKE_RAISE = 14;
const ICE_LAKE_SURFACE = GROUND_HEIGHT + ICE_LAKE_RAISE;
const ICE_LAKE_STEP_TOLERANCE = ICE_LAKE_RAISE + 6;
const ICE_LAKE_BOTTOM_OFFSET =
  ICE_LAKE_SURFACE -
  (ICE_LAKE_CANVAS_HEIGHT - ICE_LAKE_SURFACE_Y) *
    (ICE_LAKE_WIDTH / ICE_LAKE_CANVAS_WIDTH);
const ICE_LAKE_X = 150;
const ICE_LAKE_SPEED_FACTOR = 0.35;
const ICE_LAKE_STAGE_1_SECONDS = 2;
const ICE_LAKE_STAGE_2_SECONDS = 3;
const IMG_SPIKES = require('../../assets/obstaculos/obstacle-spikes.png');
const IMG_BENCH = require('../../assets/obstaculos/obstacle-bench.png');
const IMG_STONE_TRAP = require('../../assets/obstaculos/obstacle-stone_trampa.png');
const IMG_STONE_TRAP_INACTIVE = require('../../assets/obstaculos/obstacle-stone_trampa_estado inicial.png');
const IMG_BENCH_TRAP = require('../../assets/obstaculos/obstacle-bench_trampa.png');
const IMG_BENCH_TRAP_INACTIVE = require('../../assets/obstaculos/obstacle-bench_trampa_estado_inicial.png');
const IMG_CLOUD = require('../../assets/trampas/nubes.png');
const IMG_CLOUD_TRAP = require('../../assets/trampas/nube_trampa.png');
const IMG_LAKE_FRAMES = [
  {
    source: require('../../assets/trampas/lago_trampa.png'),
    contentLeft: 96,
    contentWidth: 1184,
    surfaceY: 350,
  },
  {
    source: require('../../assets/trampas/lago_trampa2.png'),
    contentLeft: 68,
    contentWidth: 1160,
    surfaceY: 345,
  },
  {
    source: require('../../assets/trampas/lago_trampa3.png'),
    contentLeft: 344,
    contentWidth: 684,
    surfaceY: 338,
  },
];
interface SlimeFrame {
  source: ImageSourcePropType;
  canvasWidth: number;
  canvasHeight: number;
  /** Rectángulo útil (sin relleno transparente) dentro del PNG, en px. */
  trim: { x: number; y: number; width: number; height: number };
}

// Los PNG de la baba tienen lienzos de distinto tamaño. Se guarda el recorte
// real de cada uno para dibujarlos con el mismo ancho visible y apoyados en el
// suelo; así la animación no "salta" de tamaño ni de posición.
const SLIME_FRAMES: SlimeFrame[] = [
  {
    source: require('../../assets/trampas/baba1.png'),
    canvasWidth: 344,
    canvasHeight: 239,
    trim: { x: 3, y: 22, width: 331, height: 210 },
  },
  {
    source: require('../../assets/trampas/baba2.png'),
    canvasWidth: 394,
    canvasHeight: 271,
    trim: { x: 34, y: 37, width: 321, height: 213 },
  },
  {
    source: require('../../assets/trampas/baba3.png'),
    canvasWidth: 343,
    canvasHeight: 257,
    trim: { x: 0, y: 10, width: 323, height: 235 },
  },
  {
    source: require('../../assets/trampas/baba4.png'),
    canvasWidth: 369,
    canvasHeight: 308,
    trim: { x: 16, y: 50, width: 316, height: 246 },
  },
];

const IMG_ESCALERAS = [
  require('../../assets/obstaculos/escalera1.png'),
  require('../../assets/obstaculos/escalera2.png'),
  require('../../assets/obstaculos/escalera3.png'),
  require('../../assets/obstaculos/escalera4.png'),
];
const IMG_ESCALERA1_TRAMPA = require('../../assets/obstaculos/escalera1_trampa.png');
const IMG_ESCALERA4_TRAMPA = require('../../assets/obstaculos/escalera4_trampa.png');
const IMG_PISO_FLOTANTE = require('../../assets/obstaculos/pisoflotante.png');
const IMG_ESPINAS = require('../../assets/obstaculos/espinas.png');
const IMG_ESCALERA_ASPECTS = [398 / 206, 387 / 227, 355 / 235, 249 / 213];
const IMG_ESCALERA_SURFACES = [0.46, 0.38, 0.4, 0.4];

interface LadderContentRect {
  canvasWidth: number;
  canvasHeight: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const LADDER_TRAP_CONTENT: Record<
  0 | 3,
  { original: LadderContentRect; trap: LadderContentRect }
> = {
  0: {
    original: {
      canvasWidth: 398,
      canvasHeight: 206,
      left: 58,
      right: 247,
      top: 12,
      bottom: 191,
    },
    trap: {
      canvasWidth: 543,
      canvasHeight: 315,
      left: 198,
      right: 388,
      top: 88,
      bottom: 314,
    },
  },
  3: {
    original: {
      canvasWidth: 249,
      canvasHeight: 213,
      left: 10,
      right: 175,
      top: 41,
      bottom: 212,
    },
    trap: {
      canvasWidth: 423,
      canvasHeight: 230,
      left: 71,
      right: 303,
      top: 30,
      bottom: 226,
    },
  },
};

const getTrapSpriteLayout = (
  content: { original: LadderContentRect; trap: LadderContentRect },
  width: number,
  height: number
) => {
  const fit = Math.min(
    width / content.original.canvasWidth,
    height / content.original.canvasHeight
  );
  const footprintWidth =
    (content.original.right - content.original.left + 1) * fit;
  const footprintHeight =
    (content.original.bottom - content.original.top + 1) * fit;
  const scaleX = footprintWidth / (content.trap.right - content.trap.left + 1);
  const scaleY =
    footprintHeight / (content.trap.bottom - content.trap.top + 1);
  return {
    left: (width - content.original.canvasWidth * fit) / 2 + content.original.left * fit,
    bottom:
      (height - content.original.canvasHeight * fit) / 2 +
      (content.original.canvasHeight - content.original.bottom) * fit,
    width: footprintWidth,
    height: footprintHeight,
    imageLeft: -content.trap.left * scaleX,
    imageBottom: -(content.trap.canvasHeight - content.trap.bottom) * scaleY,
    imageWidth: content.trap.canvasWidth * scaleX,
    imageHeight: content.trap.canvasHeight * scaleY,
  };
};

// Portal entre niveles y fondos por nivel
const IMG_PORTAL_1 = require('../../assets/otros/portal_movimiento1.png');
const IMG_PORTAL_2 = require('../../assets/otros/portal_movimiento2.png');
const IMG_PORTAL_NIVEL2_FRAMES = [
  require('../../assets/otros/portal1_nivel2.png'),
  require('../../assets/otros/portal2_nivel2.png'),
  require('../../assets/otros/portal3_nivel2.png'),
];
const IMG_BG_LEVEL_1 = require('../../assets/fondos/fondo.jpg');
const IMG_BG_LEVEL_2 = require('../../assets/fondos/fondo_nivel2.jpg');
const IMG_BG_LEVEL_3 = require('../../assets/fondos/fondo_nivel3.jpg');
const IMG_BG_LEVEL_4 = require('../../assets/fondos/fondo_nivel4.jpg');
const IMG_BG_LEVEL_4_DANGER = require('../../assets/fondos/fondo_Peligro4.0.jpg');
const IMG_BG_LEVEL_5 = require('../../assets/fondos/fondo_nivel5.webp');
const IMG_META = require('../../assets/otros/meta.png');
const IMG_URCHIN_WARNING = require('../../assets/otros/peligro.png');
const IMG_LETRERO_NIVEL2 = require('../../assets/otros/letrero_nivel2.png');
const LETRERO_NIVEL2_WIDTH = 200;
const LETRERO_NIVEL2_HEIGHT = (LETRERO_NIVEL2_WIDTH * 768) / 1376;
const OCTO_SPRITES = [
  [
    require('../../assets/monstruos/pulpos1.png'),
    require('../../assets/monstruos/pulpos1_2.0.png'),
    require('../../assets/monstruos/pulpos1_ataque.png'),
  ],
  [
    require('../../assets/monstruos/pulpos2.png'),
    require('../../assets/monstruos/pulpos2_2.0.png'),
    require('../../assets/monstruos/pulpos2_ataque.png'),
  ],
  [
    require('../../assets/monstruos/pulpos3.png'),
    require('../../assets/monstruos/pulpos3_2.0.png'),
    require('../../assets/monstruos/pulpos3_ataque.png'),
  ],
];
interface OctoContentRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface OctoSpriteContent {
  upper: OctoContentRect;
  lower: OctoContentRect;
}

const OCTO_CONTENT: OctoSpriteContent[][] = [
  [
    {
      upper: { left: 627, right: 743, top: 73, bottom: 271 },
      lower: { left: 627, right: 748, top: 351, bottom: 573 },
    },
    {
      upper: { left: 623, right: 753, top: 136, bottom: 310 },
      lower: { left: 622, right: 744, top: 410, bottom: 631 },
    },
    {
      upper: { left: 632, right: 766, top: 76, bottom: 302 },
      lower: { left: 615, right: 814, top: 394, bottom: 631 },
    },
  ],
  [
    {
      upper: { left: 623, right: 764, top: 38, bottom: 264 },
      lower: { left: 633, right: 769, top: 352, bottom: 602 },
    },
    {
      upper: { left: 635, right: 791, top: 59, bottom: 295 },
      lower: { left: 640, right: 813, top: 417, bottom: 706 },
    },
    {
      upper: { left: 644, right: 779, top: 164, bottom: 379 },
      lower: { left: 613, right: 815, top: 461, bottom: 681 },
    },
  ],
  [
    {
      upper: { left: 612, right: 741, top: 76, bottom: 265 },
      lower: { left: 641, right: 763, top: 406, bottom: 622 },
    },
    {
      upper: { left: 635, right: 780, top: 85, bottom: 299 },
      lower: { left: 669, right: 806, top: 459, bottom: 703 },
    },
    {
      upper: { left: 623, right: 726, top: 192, bottom: 342 },
      lower: { left: 637, right: 752, top: 429, bottom: 575 },
    },
  ],
];

const getOctoImageStyle = (
  rect: OctoContentRect,
  piece: 'upper' | 'lower'
) => {
  const scale = OCTO_SPRITE_HEIGHT / (rect.bottom - rect.top + 1);
  const centerX = (rect.left + rect.right) / 2;
  return {
    left: OCTO_COLUMN_WIDTH / 2 - centerX * scale,
    bottom:
      piece === 'upper'
        ? OCTO_SPRITE_HEIGHT - (OCTO_CANVAS_HEIGHT - rect.top) * scale
        : -(OCTO_CANVAS_HEIGHT - rect.bottom) * scale,
    width: OCTO_CANVAS_WIDTH * scale,
    height: OCTO_CANVAS_HEIGHT * scale,
  };
};

interface DragonFrame {
  source: ImageSourcePropType;
  canvasWidth: number;
  canvasHeight: number;
  content: OctoContentRect;
}

const DRAGON_FRAMES: DragonFrame[] = [
  {
    source: require('../../assets/monstruos/dragon_piso1.png'),
    canvasWidth: 624,
    canvasHeight: 651,
    content: { left: 50, right: 527, top: 9, bottom: 622 },
  },
  {
    source: require('../../assets/monstruos/dragon_piso2.png'),
    canvasWidth: 392,
    canvasHeight: 311,
    content: { left: 0, right: 368, top: 1, bottom: 310 },
  },
  {
    source: require('../../assets/monstruos/dragon_piso3.png'),
    canvasWidth: 477,
    canvasHeight: 310,
    content: { left: 0, right: 456, top: 0, bottom: 308 },
  },
  {
    source: require('../../assets/monstruos/dragon_piso4.png'),
    canvasWidth: 568,
    canvasHeight: 680,
    content: { left: 3, right: 539, top: 0, bottom: 634 },
  },
  {
    source: require('../../assets/monstruos/dragon_avanza1.png'),
    canvasWidth: 432,
    canvasHeight: 317,
    content: { left: 103, right: 363, top: 31, bottom: 288 },
  },
  {
    source: require('../../assets/monstruos/dragon_avanza2.png'),
    canvasWidth: 613,
    canvasHeight: 350,
    content: { left: 81, right: 435, top: 0, bottom: 309 },
  },
  {
    source: require('../../assets/monstruos/dragon_avanza3.png'),
    canvasWidth: 542,
    canvasHeight: 329,
    content: { left: 74, right: 441, top: 30, bottom: 303 },
  },
];

const getDragonImageStyle = (frame: DragonFrame) => {
  const contentWidth = frame.content.right - frame.content.left + 1;
  const contentHeight = frame.content.bottom - frame.content.top + 1;
  const scaleX = DRAGON_BOX_WIDTH / contentWidth;
  const scaleY = DRAGON_BOX_HEIGHT / contentHeight;
  const centerX = (frame.content.left + frame.content.right) / 2;
  return {
    left: DRAGON_BOX_WIDTH / 2 - centerX * scaleX,
    bottom: -(frame.canvasHeight - frame.content.bottom) * scaleY,
    width: frame.canvasWidth * scaleX,
    height: frame.canvasHeight * scaleY,
  };
};

const URCHIN_FRAMES = [
  {
    source: require('../../assets/monstruos/erizo1.png'),
    left: 488,
    right: 852,
    top: 204,
    bottom: 564,
  },
  {
    source: require('../../assets/monstruos/erizo2.png'),
    left: 544,
    right: 820,
    top: 256,
    bottom: 560,
  },
];

const OCTO_COLUMN_LAYOUT: { x: number; variant: 0 | 1 | 2 }[] = [
  { x: 760, variant: 0 },
  { x: 1200, variant: 2 },
  { x: 1660, variant: 1 },
  { x: 2060, variant: 2 },
  { x: 2540, variant: 0 },
  { x: 2960, variant: 1 },
];

const LEVEL3_POWER_ORB_X =
  (OCTO_COLUMN_LAYOUT[4].x + OCTO_COLUMN_LAYOUT[5].x) / 2;
const LEVEL3_POWER_ORB_BOTTOM = UNDERWATER_MIN_BOTTOM + 10;

const createOctopusColumns = (): OctopusColumn[] =>
  OCTO_COLUMN_LAYOUT.map(({ x, variant }, index) => ({
    id: index + 1,
    x,
    variant,
    nextShotAt: 0,
    attackUntil: 0,
    solidDamageArmed: true,
    shotCount: 0,
  }));

const urchinFrameStyle = (
  frame: (typeof URCHIN_FRAMES)[number]
) => {
  const contentWidth = frame.right - frame.left;
  const contentHeight = frame.bottom - frame.top;
  const scale = Math.min(
    URCHIN_VISIBLE_SIZE / contentWidth,
    URCHIN_VISIBLE_SIZE / contentHeight
  );
  return {
    position: 'absolute' as const,
    left: -frame.left * scale,
    bottom: -(URCHIN_IMAGE_HEIGHT - frame.bottom) * scale,
    width: URCHIN_IMAGE_WIDTH * scale,
    height: URCHIN_IMAGE_HEIGHT * scale,
  };
};

// Sprites de la vaquita (animación por estados)
const IMG_COW_IDLE = require('../../assets/vaquita/caminando1.png');
const IMG_COW_ATTACK = require('../../assets/vaquita/ataque.png');
const IMG_COW_JUMP = require('../../assets/vaquita/salto.png');
const IMG_COW_WALK_2 = require('../../assets/vaquita/caminar2.png');
const IMG_COW_DEATH = require('../../assets/vaquita/muerte.png');
const IMG_ICE_SPIKE_WARNING = require('../../assets/otros/peligro.png');
const IMG_ICE_SPIKE_FRAMES = [
  require('../../assets/trampas/puas_hielo1.webp'),
  require('../../assets/trampas/puas_hielo2.webp'),
  require('../../assets/trampas/puas_hielo3.webp'),
];
const IMG_ICE_SPIKE_CANVAS_WIDTH = 1344;
const IMG_ICE_SPIKE_CANVAS_HEIGHT = 756;
const ICE_SPIKE_OVERLAY_WIDTH_RATIO = 0.55;
const IMG_COW_SLIP = require('../../assets/vaquita/deslizandose.webp');
const COW_SLIP_CANVAS = { width: 512, height: 426 } as const;
const COW_SLIP_CONTENT = { x: 25, y: 29, width: 466, height: 381 };

// Sprites de la vaquita CON ARMA (2.0)
const IMG_COW_IDLE_WEAPON = require('../../assets/vaquita/caminando2.0.png');
const IMG_COW_ATTACK_WEAPON = require('../../assets/vaquita/ataque2.0.png');
const IMG_COW_JUMP_WEAPON = require('../../assets/vaquita/saltando2.0.png');

const COIN_BONUS_PER_KILL = 5;

/**
 * Geometría de los sprites "2.0" de la vaquita (lienzos de 669×373 con mucho
 * relleno transparente). Cada entrada indica qué parte del PNG ocupa el dibujo
 * (`content`) y dónde está el puño que sostiene el arma (`fist`, en px del PNG).
 *
 * Con estos datos la vaquita se dibuja siempre del mismo tamaño (su contenido
 * ocupa COW_HEIGHT) y el arma se coloca exactamente sobre el puño, en vez de
 * depender de un factor de escala fijo.
 */
interface ArmedCowSprite {
  source: ImageSourcePropType;
  canvasWidth: number;
  canvasHeight: number;
  content: { x: number; y: number; width: number; height: number };
  fist: { x: number; y: number };
}

const ARMED_COW_SPRITES: Record<'idle' | 'attack' | 'jump', ArmedCowSprite> = {
  idle: {
    source: IMG_COW_IDLE_WEAPON,
    canvasWidth: 669,
    canvasHeight: 373,
    content: { x: 126, y: 16, width: 355, height: 354 },
    fist: { x: 455, y: 160 },
  },
  attack: {
    source: IMG_COW_ATTACK_WEAPON,
    canvasWidth: 669,
    canvasHeight: 373,
    content: { x: 91, y: 0, width: 372, height: 373 },
    fist: { x: 430, y: 168 },
  },
  jump: {
    source: IMG_COW_JUMP_WEAPON,
    canvasWidth: 669,
    canvasHeight: 373,
    content: { x: 131, y: 15, width: 396, height: 358 },
    fist: { x: 487, y: 105 },
  },
};

/**
 * Factor con el que la caja del sprite se dibuja sobre la caja de colisión.
 * Debe coincidir con las props `width` que se pasan a <Cow>.
 */
const COW_RENDER_BOX_SCALE = 1.25;

/** Lienzo común de todos los sprites de la vaquita (669×373). */
const COW_SPRITE_CANVAS = { width: 669, height: 373 } as const;

/** Recorte visible de los sprites clásicos (sin arma), en px del lienzo. */
const COW_UNARMED_CONTENT: Record<
  'idle' | 'walk' | 'jump' | 'attack' | 'death',
  { x: number; y: number; width: number; height: number }
> = {
  idle: { x: 110, y: 0, width: 449, height: 373 },
  walk: { x: 167, y: 0, width: 335, height: 373 },
  jump: { x: 122, y: 0, width: 425, height: 373 },
  attack: { x: 87, y: 1, width: 495, height: 372 },
  death: { x: 153, y: 37, width: 354, height: 316 },
};

/** Ancho visible del arma respecto al ancho visible de la vaquita. */
const WEAPON_VISUAL_WIDTH_RATIO = 0.55;
/** Punto del arma (fracción de su dibujo) que queda dentro del puño. */
const WEAPON_GRIP = { x: 0.16, y: 0.8 };

/**
 * Rectángulo que ocupa el lienzo del sprite dentro de su caja al dibujarlo con
 * `resizeMode="contain"`. Replica la cuenta de <Image> de React Native para
 * poder colocar el arma en las mismas coordenadas que la vaquita ya dibujada.
 */
function containCanvasLayout(
  boxWidth: number,
  boxHeight: number,
  canvasWidth: number,
  canvasHeight: number
) {
  const scale = Math.min(boxWidth / canvasWidth, boxHeight / canvasHeight);
  return {
    scale,
    offsetX: (boxWidth - canvasWidth * scale) / 2,
    offsetY: (boxHeight - canvasHeight * scale) / 2,
  };
}

/**
 * Recuadro del arma en coordenadas del lienzo del sprite (px del PNG), con el
 * punto de agarre colocado exactamente sobre el puño.
 */
function computeWeaponCanvasOverlay(
  weapon: WeaponConfig,
  sprite: ArmedCowSprite
) {
  // El dibujo del arma ocupa esta fracción del ancho visible de la vaquita.
  const trimWidthOnCanvas = sprite.content.width * WEAPON_VISUAL_WIDTH_RATIO;
  const gunScale = trimWidthOnCanvas / weapon.trim.width;

  return {
    left:
      sprite.fist.x -
      (weapon.trim.x + weapon.trim.width * WEAPON_GRIP.x) * gunScale,
    top:
      sprite.fist.y -
      (weapon.trim.y + weapon.trim.height * WEAPON_GRIP.y) * gunScale,
    width: weapon.canvasWidth * gunScale,
    height: weapon.canvasHeight * gunScale,
  };
}

/**
 * Boca del cañón del arma ya dibujada: extremo derecho del dibujo, a un tercio
 * de su altura. Coordenadas relativas a la esquina superior izquierda del arma.
 */
function gunMuzzleOffset(weapon: WeaponConfig, w: number, h: number) {
  return {
    x: ((weapon.trim.x + weapon.trim.width) / weapon.canvasWidth) * w,
    y: ((weapon.trim.y + weapon.trim.height * 0.35) / weapon.canvasHeight) * h,
  };
}

/**
 * Superposición del arma dentro de la caja del sprite (coordenadas de la caja,
 * descontando el relleno transparente del lienzo vía `contain`). Devuelve
 * también la boca del cañón en esas mismas coordenadas.
 */
function computeArmedWeaponOverlay(
  weapon: WeaponConfig,
  sprite: ArmedCowSprite,
  boxWidth: number,
  boxHeight: number
) {
  const layout = containCanvasLayout(
    boxWidth,
    boxHeight,
    sprite.canvasWidth,
    sprite.canvasHeight
  );
  const canvas = computeWeaponCanvasOverlay(weapon, sprite);
  const muzzle = gunMuzzleOffset(weapon, canvas.width, canvas.height);

  return {
    width: canvas.width * layout.scale,
    height: canvas.height * layout.scale,
    left: layout.offsetX + canvas.left * layout.scale,
    top: layout.offsetY + canvas.top * layout.scale,
    muzzleLocal: {
      x: layout.offsetX + (canvas.left + muzzle.x) * layout.scale,
      y: layout.offsetY + (canvas.top + muzzle.y) * layout.scale,
    },
  };
}

// Armería: cada arma cuesta más monedas y hace más daño a los jefes.
const IMG_WEAPON_ESC = require('../../assets/armas/arma.png');
const IMG_WEAPON_GLUE = require('../../assets/armas/arma1.png');
const IMG_WEAPON_STICKY = require('../../assets/armas/arma2.png');
const IMG_WEAPON_SAP = require('../../assets/armas/arma3.png');
const IMG_WEAPON_GEL = require('../../assets/armas/arma4.png');

interface WeaponConfig {
  name: string;
  sprite: ImageSourcePropType;
  aspectRatio: number;
  /** Tamaño real del PNG del arma, en px. */
  canvasWidth: number;
  canvasHeight: number;
  /**
   * Rectángulo que ocupa el dibujo del arma dentro de su PNG (px).
   * Los PNG traen mucho relleno transparente; sin esto el arma se dibuja
   * descentrada y a un tamaño arbitrario.
   */
  trim: { x: number; y: number; width: number; height: number };
  price: number;
  speed: number;
  radius: number;
  lifetime: number;
  cooldown: number;
  damage: number;
  pierce: number;
  multiShot: number;
  spread: number;
}

const WEAPONS: WeaponConfig[] = [
  {
    name: 'Escopeta',
    sprite: IMG_WEAPON_ESC,
    aspectRatio: 669 / 373,
    canvasWidth: 669,
    canvasHeight: 373,
    trim: { x: 129, y: 73, width: 459, height: 252 },
    price: 20,
    speed: 980,
    radius: 4,
    lifetime: 3.5,
    cooldown: 0.28,
    damage: 1,
    pierce: 1,
    multiShot: 1,
    spread: 0,
  },
  {
    name: 'Revólver GLUE',
    sprite: IMG_WEAPON_GLUE,
    aspectRatio: 561 / 333,
    canvasWidth: 561,
    canvasHeight: 333,
    trim: { x: 33, y: 69, width: 450, height: 262 },
    price: 50,
    speed: 1150,
    radius: 4,
    lifetime: 4.0,
    cooldown: 0.24,
    damage: 2,
    pierce: 1,
    multiShot: 1,
    spread: 0,
  },
  {
    name: 'Cañón STICKY',
    sprite: IMG_WEAPON_STICKY,
    aspectRatio: 618 / 356,
    canvasWidth: 618,
    canvasHeight: 356,
    trim: { x: 35, y: 46, width: 550, height: 303 },
    price: 100,
    speed: 1020,
    radius: 6,
    lifetime: 3.5,
    cooldown: 0.20,
    damage: 3,
    pierce: 2,
    multiShot: 1,
    spread: 0,
  },
  {
    name: 'Rifle SAP',
    sprite: IMG_WEAPON_SAP,
    aspectRatio: 669 / 373,
    canvasWidth: 669,
    canvasHeight: 373,
    trim: { x: 66, y: 30, width: 566, height: 332 },
    price: 180,
    speed: 1350,
    radius: 4,
    lifetime: 4.5,
    cooldown: 0.16,
    damage: 5,
    pierce: 2,
    multiShot: 1,
    spread: 0,
  },
  {
    name: 'Cañón GEL',
    sprite: IMG_WEAPON_GEL,
    aspectRatio: 669 / 373,
    canvasWidth: 669,
    canvasHeight: 373,
    trim: { x: 76, y: 27, width: 584, height: 327 },
    price: 350,
    speed: 1250,
    radius: 6,
    lifetime: 4.5,
    cooldown: 0.12,
    damage: 8,
    pierce: 3,
    multiShot: 2,
    spread: 0.16,
  },
];

interface CarriedProgress {
  coins: number;
  ownedWeapons: boolean[];
  weapon: number;
}

let carriedProgress: CarriedProgress | null = null;

export const resetCarriedProgress = () => {
  carriedProgress = null;
};

const ownedWeaponsFromIndices = (indices?: number[]): boolean[] => {
  const owned = WEAPONS.map(() => false);
  owned[0] = true;
  if (Array.isArray(indices)) {
    for (const index of indices) {
      if (Number.isInteger(index) && index >= 0 && index < WEAPONS.length) {
        owned[index] = true;
      }
    }
  }
  return owned;
};

// ---- Sistema de Niveles ----
interface LevelConfig {
  id: number;
  name: string;
  width: number;
  obstacles: InitialObstacleSpec[];
  water?: { x: number; width: number; bottom: number; height: number };
  goal?: { x: number; bottom: number; width: number; height: number };
  // Si es false, no se generan obstáculos procedimentales en este nivel.
  procedural?: boolean;
}

const UPPER_ROUTE_OBSTACLES: InitialObstacleSpec[] = [
  ...Array.from({ length: ASCENT_STEP_COUNT }, (_, index) => {
    const top =
      GROUND_HEIGHT +
      ((UPPER_ROUTE_TOP - GROUND_HEIGHT) * (index + 1)) / ASCENT_STEP_COUNT;
    return {
      type: 'upper_platform' as const,
      x: ASCENT_START_X + index * (ASCENT_STEP_WIDTH + ASCENT_STEP_GAP),
      bottom: top - ASCENT_STEP_HEIGHT,
      width: ASCENT_STEP_WIDTH,
      height: ASCENT_STEP_HEIGHT,
      visualKind: 'escalera' as const,
      visualIndex: index % IMG_ESCALERAS.length,
      collisionInsetX: 18,
      ladderTrap: index === 0 || index === 3,
    };
  }),
  ...Array.from({ length: UPPER_ROUTE_SEGMENT_COUNT }, (_, index) => ({
    type: 'upper_platform' as const,
    x: UPPER_ROUTE_START_X + index * UPPER_ROUTE_SEGMENT_STEP,
    bottom: UPPER_ROUTE_BOTTOM,
    width: UPPER_ROUTE_SEGMENT_WIDTH,
    height: UPPER_ROUTE_THICKNESS,
    visualKind: 'pisoflotante' as const,
  })),
  {
    type: 'floor_spines' as const,
    x: UNDER_FLOOR_SPINES_X,
    bottom: GROUND_HEIGHT,
    width: ESPINAS_IMAGE_WIDTH,
    height: ESPINAS_GAP_HEIGHT,
  },
  {
    type: 'spines_barrier' as const,
    x: UNDER_FLOOR_SPINES_X + ESPINAS_IMAGE_WIDTH - 40,
    bottom: GROUND_HEIGHT,
    width: ESPINAS_IMAGE_WIDTH,
    height: ESPINAS_GAP_HEIGHT,
  },
  {
    type: 'floor_spines' as const,
    x: UPPER_ROUTE_END_X - ESPINAS_IMAGE_WIDTH,
    bottom: GROUND_HEIGHT,
    width: ESPINAS_IMAGE_WIDTH,
    height: ESPINAS_GAP_HEIGHT,
  },
  {
    type: 'spines_barrier' as const,
    x: LAST_CHASE_PLATFORM_X + CHASE_ARENA_PLATFORM_WIDTH + 20,
    bottom: GROUND_HEIGHT,
    width: 30,
    height: SCREEN_HEIGHT - GROUND_HEIGHT,
    finalBarrier: true,
  },
  {
    type: 'bat_trigger' as const,
    x: BAT_TRIGGER_X,
    bottom: BAT_TRIGGER_BOTTOM,
    width: BAT_TRIGGER_WIDTH,
    height: BAT_TRIGGER_HEIGHT,
  },
  {
    type: 'bat' as const,
    x: UPPER_ROUTE_START_X + 290,
    bottom: batSpawnBottom(55),
    width: BAT_WIDTH,
    height: BAT_HEIGHT,
    batWave: 1 as const,
  },
  {
    type: 'bat' as const,
    x: UPPER_ROUTE_START_X + 740,
    bottom: batSpawnBottom(95),
    width: BAT_WIDTH,
    height: BAT_HEIGHT,
    batWave: 1 as const,
  },
  {
    type: 'bat' as const,
    x: UPPER_ROUTE_START_X + 1160,
    bottom: batSpawnBottom(45),
    width: BAT_WIDTH,
    height: BAT_HEIGHT,
    batWave: 1 as const,
  },
];

const CHASE_OBSTACLES: InitialObstacleSpec[] = [
  {
    type: 'chase_trigger' as const,
    x: CHASE_TRIGGER_X,
    bottom: GROUND_HEIGHT,
    width: CHASE_TRIGGER_WIDTH,
    height: CHASE_TRIGGER_HEIGHT,
  },
  ...[0, 1, 2].map((index) => ({
    type: 'bat' as const,
    x: CHASE_SECTION_START + 180 + index * 520,
    bottom: Math.min(
      GROUND_HEIGHT + 170 + index * 70,
      SCREEN_HEIGHT - BAT_HEIGHT - 14
    ),
    width: BAT_WIDTH,
    height: BAT_HEIGHT,
    batWave: 2 as const,
  })),
  ...[0, 1, 2].map((index) => ({
    type: 'chase_spike' as const,
    x:
      CHASE_SECTION_START +
      260 +
      index * ((LAST_CHASE_PLATFORM_X - CHASE_SECTION_START - 400) / 2),
    bottom: GROUND_HEIGHT,
    width: CHASE_SPIKE_WIDTH,
    height: CHASE_SPIKE_HEIGHT,
  })),
  ...[
    { x: CHASE_SECTION_START + 260, bottom: GROUND_HEIGHT + 300 },
    { x: CHASE_SECTION_START + 700, bottom: GROUND_HEIGHT + 100 },
    { x: CHASE_SECTION_START + 1140, bottom: GROUND_HEIGHT + 250 },
    { x: CHASE_SECTION_START + 1580, bottom: GROUND_HEIGHT + 70 },
    { x: LAST_CHASE_PLATFORM_X, bottom: GROUND_HEIGHT + 190 },
  ].map((anchor) => ({
    type: 'upper_platform' as const,
    x: anchor.x,
    bottom: anchor.bottom,
    width: CHASE_ARENA_PLATFORM_WIDTH,
    height: 60,
    visualKind: 'pisoflotante' as const,
    arenaPlatform: true,
  })),
  {
    type: 'portal' as const,
    x: CHASE_PORTAL_X,
    bottom: GROUND_HEIGHT,
    width: PORTAL_WIDTH,
    height: PORTAL_HEIGHT,
    portalLocked: true,
  },
];

const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Nivel 1: Praderas',
    width: LEVEL1_WIDTH,
    water: { x: LAKE_HITBOX_X, width: LAKE_HITBOX_WIDTH, bottom: GROUND_HEIGHT, height: 60 },
    goal: { x: LEVEL1_GOAL_X, bottom: GROUND_HEIGHT, width: 60, height: 100 },
obstacles: [
        { type: 'crate', x: 300, width: 140, height: 70 },
        { type: 'enemy', x: 850, width: ENEMY_WIDTH, height: ENEMY_HEIGHT, patrolCenterX: 720, patrolRange: 370 },
        { type: 'bench_trap', x: 1000, width: 150, height: 70 },
        { type: 'spike_trap', x: 1300, width: 125, height: SPIKE_HEIGHT },
        { type: 'destructible', x: 1600, width: 120, height: 70 },
        { type: 'hole_trap', x: 1815, width: HOLE_TRAP_WIDTH, height: HOLE_TRAP_HEIGHT },
        { type: 'moving', x: 2050, width: 140, height: 70 },
        { type: 'enemy', x: 2550, width: BOSS_WIDTH, height: BOSS_HEIGHT, isBoss: true },
        // Piedras de la trampa del lago: apoyadas en el suelo a ambos lados
        { type: 'crate', x: LAKE_ROCK_LEFT_X, width: LAKE_ROCK_WIDTH, height: LAKE_ROCK_HEIGHT },
        { type: 'crate', x: LAKE_ROCK_RIGHT_X, width: LAKE_ROCK_WIDTH, height: LAKE_ROCK_HEIGHT },
        // Plataforma de nube sobre el lago para cruzarlo
        { type: 'cloud_trap', x: 3425, bottom: LAKE_CLOUD_BOTTOM, width: 150, height: CLOUD_TRAP_HEIGHT },
        // Portal junto a la bandera para viajar al nivel 2
        { type: 'portal', x: LEVEL1_PORTAL_X, width: PORTAL_WIDTH, height: PORTAL_HEIGHT },
      ],
  },
  {
    id: 2,
    name: 'Nivel 2',
    width: 3200,
    procedural: false,
    obstacles: [...UPPER_ROUTE_OBSTACLES, ...CHASE_OBSTACLES],
  },
  {
    id: 3,
    name: 'Nivel 3',
    width: LEVEL3_PORTAL_X + PORTAL_WIDTH + 260,
    procedural: false,
    obstacles: [
      {
        type: 'sea_dragon',
        x: DRAGON_TRIGGER_X,
        bottom: GROUND_HEIGHT,
        width: DRAGON_BOX_WIDTH,
        height: DRAGON_BOX_HEIGHT,
        isBoss: true,
      },
      {
        type: 'portal',
        x: LEVEL3_PORTAL_X,
        bottom: LEVEL3_PORTAL_BOTTOM,
        width: PORTAL_WIDTH,
        height: PORTAL_HEIGHT,
        portalLocked: true,
      },
    ],
  },
  {
    id: 4,
    name: 'Nivel 4',
    width: LEVEL4_WIDTH,
    procedural: false,
    obstacles: [],
  },
  {
    id: 5,
    name: 'Nivel 5',
    width: LEVEL5_WIDTH,
    procedural: false,
    obstacles: [
      {
        type: 'ice_lake',
        x: ICE_LAKE_X,
        bottom: ICE_LAKE_BOTTOM_OFFSET,
        width: ICE_LAKE_WIDTH,
        height: ICE_LAKE_HEIGHT,
      },
    ],
    goal: {
      x: LEVEL5_GOAL_X,
      bottom: GROUND_HEIGHT,
      width: 60,
      height: 100,
    },
  },
];

const getLevelConfig = (levelId: number): LevelConfig =>
  LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];

const TERRAIN_SEGMENTS = 12;

type Facing = 'left' | 'right';
type ObstacleType =
  | 'crate'
  | 'spike'
  | 'enemy'
  | 'destructible'
  | 'moving'
  | 'trap_platform'
  | 'water'
  | 'piranha'
  | 'spike_trap'
  | 'stone_trap'
  | 'bench_trap'
  | 'hole_trap'
  | 'cloud_trap'
  | 'slime'
  | 'mud_trap'
  | 'mud_log'
  | 'upper_platform'
  | 'bat_trigger'
  | 'bat'
  | 'chase_trigger'
  | 'chase_monster'
  | 'chase_spike'
  | 'floor_spines'
  | 'spines_barrier'
  | 'boss_gate'
  | 'sea_dragon'
  | 'ice_lake'
  | 'portal'
  | 'goal';

interface BossConfig {
  health: number;
  maxHealth: number;
  vx: number;
  healthBarHeight: number;
  color: string;
}

interface Obstacle {
  id: number;
  type: ObstacleType;
  x: number;
  bottom: number;
  width: number;
  height: number;
  scored: boolean;
  isBoss?: boolean;
  lastHitTime?: number;
  speed?: number;
  facing?: Facing;
  vx?: number;
  vy?: number;
  range?: number;
  startX?: number;
  startBottom?: number;
  destructible?: boolean;
  destructibleHp?: number;
  health?: number;
  maxHealth?: number;
  isDead?: boolean;
  bulletDamage?: number;
  bossConfig?: BossConfig;
  // Trampa con pinchos
  trapArmed?: boolean;
  trapTriggered?: boolean;
  trapTriggerTime?: number;
  ladderTrap?: boolean;
  ladderTrapTriggered?: boolean;
  // Visuales calculados en el game loop para que el render sea puro
  hitFlash?: boolean;
  enraged?: boolean;
  trapShakeY?: number;
  // Planta piraÃ±a
  piranhaUp?: boolean;
  piranhaTime?: number;
  piranhaDir?: number;
  // Trampa de pÃºas que salen periÃ³dicamente
  spikeTrapVisible?: boolean;
  spikeTrapTimer?: number;
  // Piedra trampa (se activa al pisarla)
  stoneTrapActive?: boolean;
  // Banco trampa (se activa al pisarlo)
  benchTrapActive?: boolean;
  // Nube trampa (se resquebraja y desaparece al pisarla)
  cloudTrapActive?: boolean;
  cloudTrapCracked?: boolean;
  cloudTrapCrackTime?: number;
  vanished?: boolean;
  // Agujero en el suelo entre la piedra y el tronco
  holeOpen?: boolean;
  holeOpenedAt?: number;
  iceStage?: number;
  iceStageUntil?: number;
  // Trampa de lodo
  mudTriggered?: boolean;
  // Ruta alta y murciélagos
  triggerFired?: boolean;
  batAwake?: boolean;
  batWave?: 1 | 2;
  active?: boolean;
  moving?: boolean;
  fireballWindup?: boolean;
  chaseRushUntil?: number;
  airborne?: boolean;
  enemyJumpTimer?: number;
  bossState?: 'patrol' | 'windup' | 'charge';
  bossStateUntil?: number;
  bossNextActionAt?: number;
  bossLastX?: number;
  bossStuckFor?: number;
  respawnAt?: number;
  respawnX?: number;
  dragonState?: 'hidden' | 'diving' | 'emerging' | 'advancing';
  dragonFrame?: number;
  dragonPhaseStartedAt?: number;
  dragonPhaseUntil?: number;
  spawnedAt?: number;
  batHomeX?: number;
  batHomeBottom?: number;
  visualKind?: 'escalera' | 'pisoflotante';
  visualIndex?: number;
  collisionInsetX?: number;
  extraWidth?: number;
  arenaPlatform?: boolean;
  // Secuencia final del nivel 2
  portalLocked?: boolean;
  finalBarrier?: boolean;
  // Meta
  isGoal?: boolean;
}

// Orden de pintado: el agua queda al fondo, las criaturas (jefes incluidos) se
// dibujan al final para que un tronco, banco o plataforma generado no las tape.
const CREATURE_OBSTACLE_TYPES: ReadonlySet<ObstacleType> = new Set([
  'enemy',
  'chase_monster',
  'sea_dragon',
  'bat',
  'piranha',
]);

const getObstacleLayer = (obstacle: Obstacle): number =>
  obstacle.type === 'water'
    ? 0
    : CREATURE_OBSTACLE_TYPES.has(obstacle.type)
      ? 2
      : 1;

interface Fireball {
  id: number;
  x: number;
  originX: number;
  baseY: number;
  y: number;
  vx: number;
}

interface Bullet {
  id: number;
  x: number;
  originX: number;
  y: number;
  dir: Facing;
  vx: number;
  width: number;
  height: number;
  born: number;
}

interface OctopusColumn {
  id: number;
  x: number;
  variant: 0 | 1 | 2;
  nextShotAt: number;
  attackUntil: number;
  solidDamageArmed: boolean;
  shotCount: number;
}

interface OctopusBall {
  id: number;
  x: number;
  bottom: number;
  vx: number;
  vy: number;
  born: number;
}

interface Urchin {
  id: number;
  x: number;
  bottom: number;
  landed: boolean;
  expiresAt?: number;
}

interface FloatingCoin {
  id: number;
  x: number;
  y: number;
  born: number;
}

interface Coin {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  collected: boolean;
  portalCoin?: boolean;
}

interface InitialObstacleSpec {
  type: ObstacleType;
  x: number;
  width: number;
  height: number;
  bottom?: number;
  isBoss?: boolean;
  visualKind?: 'escalera' | 'pisoflotante';
  visualIndex?: number;
  collisionInsetX?: number;
  ladderTrap?: boolean;
  extraWidth?: number;
  arenaPlatform?: boolean;
  patrolCenterX?: number;
  patrolRange?: number;
  portalLocked?: boolean;
  finalBarrier?: boolean;
  batWave?: 1 | 2;
  active?: boolean;
}

interface TerrainSegment {
  id: number;
  x: number;
  width: number;
  bottom: number;
  kind: 'ground' | 'platform' | 'hole';
}

interface ViewState {
  cowScreenX: number;
  cowBottom: number;
  cameraX: number;
  now: number;
  isMoving: boolean;
  isGrounded: boolean;
  isSlipping: boolean;
}

interface InputState {
  left: boolean;
  right: boolean;
  down: boolean;
  fire: boolean;
  jumpRequested: boolean;
}

export interface GameEconomy {
  coins: number;
  ownedWeaponIndices: number[];
  equippedWeapon: number;
}

interface GameScreenProps {
  onExit: () => void;
  onRestartSession?: () => void;
  initialLevel?: number;
  onLevelChange?: (level: number) => void;
  onSelectLevel?: (level: number) => void;
  initialEconomy?: GameEconomy;
  onEconomyChange?: (economy: GameEconomy) => void;
  isAuthenticated?: boolean;
  username?: string | null;
  onLogout?: () => void;
}

interface ObstacleViewProps {
  obstacle: Obstacle;
  left: number;
}

const randomBetween = (min: number, max: number): number =>
  min + Math.random() * (max - min);

const createObstacle = (id: number, x: number, terrainBottom: number = GROUND_HEIGHT): Obstacle => {
  const roll = Math.random();

  if (roll < 0.22) {
    // Caja estÃ¡ndar (reducida de 35% a 22%)
    return {
      id,
      type: 'crate',
      x,
      bottom: terrainBottom,
      width: randomBetween(CRATE_MIN_WIDTH, CRATE_MAX_WIDTH),
      height: randomBetween(CRATE_MIN_HEIGHT, CRATE_MAX_HEIGHT),
      scored: false,
    };
  }

  if (roll < 0.42) {
    // Pincho (aumentado de 20% a 20% - mantiene importancia)
    return {
      id,
      type: 'spike',
      x,
      bottom: terrainBottom,
      width: randomBetween(SPIKE_MIN_WIDTH, SPIKE_MAX_WIDTH),
      height: SPIKE_HEIGHT,
      scored: false,
    };
  }

  if (roll < 0.54) {
    // Bloque destructible (reducido de 15% a 12%)
    const destructibleHeight = randomBetween(DESTRUCTIBLE_MIN_HEIGHT, DESTRUCTIBLE_MAX_HEIGHT);
    return {
      id,
      type: 'destructible',
      x,
      bottom: terrainBottom,
      width: randomBetween(DESTRUCTIBLE_MIN_WIDTH, DESTRUCTIBLE_MAX_WIDTH),
      height: destructibleHeight,
      scored: false,
      destructible: true,
      destructibleHp: 1,
    };
  }

  if (roll < 0.62) {
    // ObstÃ¡culo mÃ³vil en el suelo (reducido de 12% a 8%)
    const movingHeight = randomBetween(MOVING_MIN_HEIGHT, MOVING_MAX_HEIGHT);
    return {
      id,
      type: 'moving',
      x,
      bottom: terrainBottom,
      width: randomBetween(MOVING_MIN_WIDTH, MOVING_MAX_WIDTH),
      height: movingHeight,
      scored: false,
      speed: randomBetween(MOVING_MIN_SPEED, MOVING_MAX_SPEED),
      facing: Math.random() < 0.5 ? 'left' : 'right',
      range: randomBetween(MOVING_RANGE_MIN, MOVING_RANGE_MAX),
      startX: x,
    };
  }

  // Monstruo con variaciones de altura y velocidad (aumentado de 10% a 32% total)
  const enemyHeightVariation = randomBetween(0.7, 1.3);
  const enemySpeedVariation = randomBetween(0.6, 1.4);
  const enemyHeight = Math.round(ENEMY_HEIGHT * enemyHeightVariation);

  // Boss spawn: ~5% chance, larger size, more health, boss health bar config
  const isBoss = Math.random() < 0.05;
  if (isBoss) {
    const bossHealth = 10;
    const bossWidth = BOSS_WIDTH;
    const bossHeight = BOSS_HEIGHT;
    const bossFacing: Facing = Math.random() < 0.5 ? 'left' : 'right';
    const bossSpeed = ENEMY_SPEED * 0.7;
    return {
      id,
      type: 'enemy',
      x,
      bottom: terrainBottom,
      width: bossWidth,
      height: bossHeight,
      scored: false,
      isBoss: true,
      speed: bossSpeed,
      facing: bossFacing,
      vx: bossFacing === 'left' ? -bossSpeed : bossSpeed,
      startX: x,
      range: ENEMY_PATROL_RANGE * 1.5,
      health: bossHealth,
      maxHealth: bossHealth,
      isDead: false,
      bulletDamage: 1,
      vy: 0,
      bossConfig: {
        health: bossHealth,
        maxHealth: bossHealth,
        vx: bossFacing === 'left' ? -bossSpeed : bossSpeed,
        healthBarHeight: 6,
        color: '#ff3b30',
      },
    };
  }

  const enemyFacing: Facing = Math.random() < 0.5 ? 'left' : 'right';
  const enemySpeed = ENEMY_SPEED * enemySpeedVariation;
  return {
    id,
    type: 'enemy',
    x,
    bottom: terrainBottom,
    width: ENEMY_WIDTH,
    height: enemyHeight,
    scored: false,
    speed: enemySpeed,
    facing: enemyFacing,
    vx: enemyFacing === 'left' ? -enemySpeed : enemySpeed,
    startX: x,
    range: ENEMY_PATROL_RANGE,
    health: ENEMY_HP,
    maxHealth: ENEMY_HP,
    isDead: false,
    bulletDamage: 1,
    vy: 0,
  };
};

const createInitialObstacles = (levelId: number): Obstacle[] => {
  const level = getLevelConfig(levelId);
  const obstacles: Obstacle[] = [];
  let id = 1;

  for (const spec of level.obstacles) {
    const isEnemy = spec.type === 'enemy';
    const enemyFacing: Facing = Math.random() < 0.5 ? 'left' : 'right';
    const baseBottom = GROUND_HEIGHT;

    if (spec.isBoss && spec.type !== 'sea_dragon') {
      const bossHealth = 10;
      const bossSpeed = ENEMY_SPEED * 0.75;
      obstacles.push({
        id: id++,
        type: 'enemy',
        x: spec.x,
        bottom: baseBottom,
        width: spec.width,
        height: spec.height,
        scored: false,
        isBoss: true,
        speed: bossSpeed,
        facing: enemyFacing,
        vx: enemyFacing === 'left' ? -bossSpeed : bossSpeed,
        startX: BOSS_ARENA_START_X,
        range: BOSS_ARENA_RANGE,
        vy: 0,
        health: bossHealth,
        maxHealth: bossHealth,
        isDead: false,
        bulletDamage: 1,
        bossConfig: {
          health: bossHealth,
          maxHealth: bossHealth,
          vx: enemyFacing === 'left' ? -bossSpeed : bossSpeed,
          healthBarHeight: 6,
          color: '#ff3b30',
        },
      });
      continue;
    }

    switch (spec.type) {
      case 'hole_trap': {
        obstacles.push({
          id: id++,
          type: 'hole_trap',
          x: spec.x,
          bottom: spec.bottom ?? 0,
          width: spec.width,
          height: spec.height,
          scored: false,
          holeOpen: false,
        });
        break;
      }
      case 'trap_platform': {
        obstacles.push({
          id: id++,
          type: 'trap_platform',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          trapArmed: false,
          trapTriggered: false,
        });
        break;
      }
      case 'spike_trap': {
        obstacles.push({
          id: id++,
          type: 'spike_trap',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          spikeTrapVisible: false,
        });
        break;
      }
      case 'stone_trap': {
        obstacles.push({
          id: id++,
          type: 'stone_trap',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          stoneTrapActive: false,
        });
        break;
      }
      case 'bench_trap': {
        obstacles.push({
          id: id++,
          type: 'bench_trap',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          benchTrapActive: false,
        });
        break;
      }
      case 'cloud_trap': {
        obstacles.push({
          id: id++,
          type: 'cloud_trap',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          cloudTrapActive: false,
          cloudTrapCracked: false,
          vanished: false,
        });
        break;
      }
      case 'mud_trap': {
        obstacles.push({
          id: id++,
          type: 'mud_trap',
          x: spec.x,
          bottom: 0,
          width: spec.width,
          height: spec.height,
          scored: false,
          mudTriggered: false,
        });
        obstacles.push({
          id: id++,
          type: 'mud_log',
          x: getMudLogLeft(spec.x, spec.width),
          bottom: getMudLogTop(GROUND_HEIGHT) - MUD_TRAP_LOG_HEIGHT,
          width: MUD_TRAP_LOG_WIDTH,
          height: MUD_TRAP_LOG_HEIGHT,
          scored: false,
        });
        break;
      }
      case 'upper_platform': {
        obstacles.push({
          id: id++,
          type: 'upper_platform',
          x: spec.x,
          bottom: spec.bottom ?? UPPER_ROUTE_BOTTOM,
          width: spec.width + (spec.extraWidth ?? 0),
          height: spec.height,
          scored: false,
          visualKind: spec.visualKind,
          visualIndex: spec.visualIndex,
          collisionInsetX: spec.collisionInsetX,
          arenaPlatform: spec.arenaPlatform,
          ladderTrap: spec.ladderTrap ?? false,
          ladderTrapTriggered: false,
        });
        break;
      }
      case 'bat_trigger': {
        obstacles.push({
          id: id++,
          type: 'bat_trigger',
          x: spec.x,
          bottom: spec.bottom ?? UPPER_ROUTE_TOP,
          width: spec.width,
          height: spec.height,
          scored: false,
          triggerFired: false,
        });
        break;
      }
      case 'bat': {
        const batBottom = spec.bottom ?? UPPER_ROUTE_TOP;
        obstacles.push({
          id: id++,
          type: 'bat',
          x: spec.x,
          bottom: batBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          batAwake: false,
          active: false,
          batWave: spec.batWave,
          batHomeX: spec.x,
          batHomeBottom: batBottom,
          vx: 0,
          vy: 0,
          facing: 'left',
          health: 3,
        });
        break;
      }
      case 'chase_trigger': {
        obstacles.push({
          id: id++,
          type: 'chase_trigger',
          x: spec.x,
          bottom: spec.bottom ?? GROUND_HEIGHT,
          width: spec.width,
          height: spec.height,
          scored: false,
          triggerFired: false,
        });
        break;
      }
      case 'floor_spines':
      case 'spines_barrier': {
        obstacles.push({
          id: id++,
          type: spec.type,
          x: spec.x,
          bottom: spec.bottom ?? GROUND_HEIGHT,
          width: spec.width,
          height: spec.height,
          scored: false,
          finalBarrier: spec.finalBarrier,
        });
        break;
      }
      case 'chase_spike': {
        obstacles.push({
          id: id++,
          type: 'chase_spike',
          x: spec.x,
          bottom: spec.bottom ?? GROUND_HEIGHT,
          width: spec.width,
          height: spec.height,
          scored: false,
          spikeTrapVisible: false,
        });
        break;
      }
      case 'boss_gate': {
        obstacles.push({
          id: id++,
          type: 'boss_gate',
          x: spec.x,
          bottom: spec.bottom ?? GROUND_HEIGHT,
          width: spec.width,
          height: spec.height,
          scored: false,
          active: spec.active ?? true,
        });
        break;
      }
      case 'water': {
        obstacles.push({
          id: id++,
          type: 'water',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom - 10,
          width: spec.width,
          height: spec.height ?? WATER_HEIGHT,
          scored: false,
        });
        break;
      }
      case 'sea_dragon': {
        obstacles.push({
          id: id++,
          type: 'sea_dragon',
          x: spec.x,
          bottom: spec.bottom ?? GROUND_HEIGHT,
          width: spec.width,
          height: spec.height,
          scored: false,
          isBoss: true,
          active: false,
          health: DRAGON_HEALTH,
          maxHealth: DRAGON_HEALTH,
          isDead: false,
          facing: 'left',
          dragonState: 'hidden',
          dragonFrame: 0,
        });
        break;
      }
      case 'portal': {
        obstacles.push({
          id: id++,
          type: 'portal',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          portalLocked: spec.portalLocked ?? false,
        });
        break;
      }
      case 'ice_lake': {
        obstacles.push({
          id: id++,
          type: 'ice_lake',
          x: spec.x,
          bottom: spec.bottom ?? ICE_LAKE_BOTTOM_OFFSET,
          width: spec.width,
          height: spec.height,
          scored: false,
          iceStage: 0,
          iceStageUntil: 0,
        });
        break;
      }
      case 'goal': {
        obstacles.push({
          id: id++,
          type: 'goal',
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          isGoal: true,
        });
        break;
      }
      default: {
        obstacles.push({
          id: id++,
          type: spec.type,
          x: spec.x,
          bottom: spec.bottom ?? baseBottom,
          width: spec.width,
          height: spec.height,
          scored: false,
          speed: isEnemy ? ENEMY_SPEED : undefined,
          facing: isEnemy ? enemyFacing : undefined,
          vx: isEnemy ? (enemyFacing === 'left' ? -ENEMY_SPEED : ENEMY_SPEED) : undefined,
          startX: isEnemy ? (spec.patrolCenterX ?? spec.x) : undefined,
          range: isEnemy ? (spec.patrolRange ?? ENEMY_PATROL_RANGE) : undefined,
          vy: isEnemy ? 0 : undefined,
          health: isEnemy ? ENEMY_HP : undefined,
          maxHealth: isEnemy ? ENEMY_HP : undefined,
        });
      }
    }
  }

  // Agua y meta desde la configuraciÃ³n del nivel
  if (level.water) {
    obstacles.push({
      id: id++,
      type: 'water',
      x: level.water.x,
      bottom: level.water.bottom,
      width: level.water.width,
      height: level.water.height,
      scored: false,
    });
  }
  if (level.goal) {
    obstacles.push({
      id: id++,
      type: 'goal',
      x: level.goal.x,
      bottom: level.goal.bottom,
      width: level.goal.width,
      height: level.goal.height,
      scored: false,
      isGoal: true,
    });
  }

  return obstacles;
};

const createLevelCoins = (levelId: number): Coin[] => {
  const level = getLevelConfig(levelId);
  const coins: Coin[] = [];
  let id = 1;
  const placeCoin = (x: number, y: number) => {
    coins.push({ id: id++, x, y, width: COIN_WIDTH, height: COIN_HEIGHT, collected: false });
  };

  for (const spec of level.obstacles) {
    if (spec.type === 'crate') {
      placeCoin(spec.x + spec.width / 2 - COIN_WIDTH / 2, GROUND_HEIGHT + spec.height + 10);
    }
    if (spec.type === 'upper_platform') {
      const surface = (spec.bottom ?? GROUND_HEIGHT) + spec.height;
      const count = spec.visualKind === 'escalera' ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : (i - 0.5) * 70;
        placeCoin(spec.x + spec.width / 2 + offset - COIN_WIDTH / 2, surface + 16);
      }
    }
    if (spec.type === 'portal' && spec.portalLocked) {
      for (let i = 0; i < 5; i++) {
        placeCoin(spec.x + i * 24 - 40, (spec.bottom ?? GROUND_HEIGHT) + 20);
        coins[coins.length - 1].portalCoin = true;
      }
    }
  }

  if (levelId === 3) {
    for (let i = 0; i < OCTO_COLUMN_LAYOUT.length - 2; i++) {
      const midX =
        (OCTO_COLUMN_LAYOUT[i].x + OCTO_COLUMN_LAYOUT[i + 1].x) / 2;
      for (let j = 0; j < 3; j++) {
        placeCoin(
          midX + (j - 1) * 26 - COIN_WIDTH / 2,
          UNDERWATER_START_BOTTOM
        );
      }
    }
  }

  if (levelId === 4) {
    for (let i = 0; i < LEVEL4_COIN_COUNT; i++) {
      placeCoin(
        LEVEL4_COIN_START_X + i * LEVEL4_COIN_GAP - COIN_WIDTH / 2,
        UNDERWATER_START_BOTTOM + ((i % 3) - 1) * 26
      );
    }
  }

  // Monedas hacia la meta
  if (level.goal) {
    for (let i = 0; i < 5; i++) {
      placeCoin(level.goal.x + i * 24 - 40, GROUND_HEIGHT + 20);
    }
  }

  return coins;
};

const createInitialTerrain = (): TerrainSegment[] => {
  const segments: TerrainSegment[] = [];
  let x = 0;
  let id = 0;
  const MAX_SEGMENTS = 100;

  for (let i = 0; i < TERRAIN_SEGMENTS && segments.length < MAX_SEGMENTS; i++) {
    const width = randomBetween(80, 180);
    segments.push({
      id: id++,
      x,
      width,
      bottom: GROUND_HEIGHT,
      kind: 'ground',
    });
    x += width;
  }

  return segments;
};

interface HasBounds {
  x: number;
  width: number;
}

interface Rect {
  x: number;
  bottom: number;
  width: number;
  height: number;
}

const aabbOverlap = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.bottom < b.bottom + b.height &&
  a.bottom + a.height > b.bottom;

const hasHorizontalOverlap = (
  x: number,
  width: number,
  target: HasBounds,
  inset = 0
): boolean =>
  x + width - inset > target.x &&
  x + inset < target.x + target.width;

// Obstáculos que bloquean el paso: cajas, bloques destructibles, plataformas
// móviles, plataformas trampa, piedras trampa, bancos trampa y nubes fijas.
// Ninguna entidad (monstruo o vaquita) puede atravesarlos.
const MONSTER_SPIKE_TYPES: ObstacleType[] = [
  'floor_spines',
  'spines_barrier',
  'chase_spike',
  'spike_trap',
];

const SOLID_BLOCKING_TYPES: ObstacleType[] = [
  'crate',
  'destructible',
  'moving',
  'trap_platform',
  'stone_trap',
  'bench_trap',
  'cloud_trap',
  'mud_log',
  'upper_platform',
  'boss_gate',
  'spines_barrier',
];

interface CollisionBody {
  x: number;
  bottom: number;
  width: number;
  height: number;
}

// Una nube trampa ya destruida o la barrera del jefe ya vencida dejan de
// colisionar y de dibujarse.
const isVanishedObstacle = (obstacle: Obstacle): boolean =>
  obstacle.vanished === true ||
  (obstacle.type === 'boss_gate' && obstacle.active !== true);

const isOverOpenHole = (x: number, obstacles: Obstacle[]): boolean => {
  const cowCenterX = x + COW_WIDTH / 2;
  return obstacles.some((obstacle) => {
    if (obstacle.type === 'hole_trap' && obstacle.holeOpen === true) {
      return x + COW_WIDTH > obstacle.x && x < obstacle.x + obstacle.width;
    }
    if (obstacle.type === 'ice_lake' && (obstacle.iceStage ?? 0) >= 3) {
      return cowCenterX >= obstacle.x && cowCenterX <= obstacle.x + obstacle.width;
    }
    return false;
  });
};

const isOverIceLake = (x: number, obstacles: Obstacle[]): boolean =>
  obstacles.some(
    (obstacle) =>
      obstacle.type === 'ice_lake' &&
      x + COW_WIDTH > obstacle.x &&
      x < obstacle.x + obstacle.width
  );

const getLevel5GroundSurface = (x: number, obstacles: Obstacle[]): number => {
  const cowCenterX = x + COW_WIDTH / 2;
  return obstacles.some(
    (obstacle) =>
      obstacle.type === 'ice_lake' &&
      (obstacle.iceStage ?? 0) < 3 &&
      cowCenterX >= obstacle.x &&
      cowCenterX <= obstacle.x + obstacle.width
  )
    ? ICE_LAKE_SURFACE
    : GROUND_HEIGHT;
};

interface HorizontalResolution {
  x: number;
  blockedLeft: boolean;
  blockedRight: boolean;
}

/**
 * Mueve un cuerpo en horizontal y resuelve la colisión contra los obstáculos
 * sólidos.
 *
 * - Barrido: comprueba todo el tramo recorrido en el fotograma, de modo que
 *   un cuerpo rápido (o con pocos FPS) no puede "saltar" el bloque.
 * - Expulsión: si el cuerpo ya estaba dentro del bloque (por ejemplo porque
 *   apareció o fue empujado dentro), se saca por el lado contrario al del
 *   movimiento. Sin esto, un cuerpo que quedase dentro atravesaba el bloque
 *   sin volver a chocar contra él.
 */
const getObstacleCollisionRect = (obstacle: Obstacle): Rect => {
  const inset = Math.min(
    obstacle.collisionInsetX ?? 0,
    Math.max(0, obstacle.width / 2 - 4)
  );
  return {
    x: obstacle.x + inset,
    bottom: obstacle.bottom,
    width: obstacle.width - inset * 2,
    height: obstacle.height,
  };
};

const resolveHorizontalCollision = (
  body: CollisionBody,
  targetX: number,
  obstacles: Obstacle[],
  excludeId?: number
): HorizontalResolution => {
  const startX = body.x;
  const movingRight = targetX >= startX;
  let x = targetX;
  let blockedLeft = false;
  let blockedRight = false;

  for (const obstacle of obstacles) {
    if (excludeId !== undefined && obstacle.id === excludeId) {
      continue;
    }
    if (!SOLID_BLOCKING_TYPES.includes(obstacle.type)) {
      continue;
    }
    if (isVanishedObstacle(obstacle)) {
      continue;
    }

    const obstacleTop = obstacle.bottom + obstacle.height;
    const overlapsVertically =
      body.bottom < obstacleTop - 2 &&
      body.bottom + body.height > obstacle.bottom + 2;
    if (!overlapsVertically) {
      continue;
    }

    const collisionRect = getObstacleCollisionRect(obstacle);
    const obstacleLeft = collisionRect.x;
    const obstacleRight = collisionRect.x + collisionRect.width;
    const startInside =
      startX + body.width > obstacleLeft && startX < obstacleRight;
    const endInside = x + body.width > obstacleLeft && x < obstacleRight;

    if (startInside) {
      // El cuerpo ya estaba dentro del bloque: se expulsa por la cara más
      // cercana (menor desplazamiento) para que no lo cruce de un lado a otro.
      const penetrationLeft = startX + body.width - obstacleLeft;
      const penetrationRight = obstacleRight - startX;
      if (penetrationLeft <= penetrationRight) {
        x = Math.min(x, obstacleLeft - body.width);
        blockedRight = true;
      } else {
        x = Math.max(x, obstacleRight);
        blockedLeft = true;
      }
      continue;
    }

    if (endInside) {
      if (movingRight) {
        x = Math.min(x, obstacleLeft - body.width);
        blockedRight = true;
      } else {
        x = Math.max(x, obstacleRight);
        blockedLeft = true;
      }
      continue;
    }

    // El cuerpo cruzó el bloque entero dentro del mismo fotograma.
    const crossedBlock = movingRight
      ? startX + body.width <= obstacleLeft && x + body.width > obstacleLeft
      : startX >= obstacleRight && x < obstacleRight;
    if (crossedBlock) {
      if (movingRight) {
        x = obstacleLeft - body.width;
        blockedRight = true;
      } else {
        x = obstacleRight;
        blockedLeft = true;
      }
    }
  }

  return { x, blockedLeft, blockedRight };
};

const getTerrainSupport = (
  x: number,
  width: number,
  terrain: TerrainSegment[]
): number => {
  let support = 0;

  for (const segment of terrain) {
    if (segment.kind === 'hole') {
      continue;
    }

    if (hasHorizontalOverlap(x, width, segment, 6)) {
      if (segment.bottom > support) {
        support = segment.bottom;
      }
    }
  }

  return support;
};

const getTerrainBottomAt = (x: number, terrain: TerrainSegment[]): number => {
  for (const segment of terrain) {
    if (segment.kind === 'hole') {
      continue;
    }
    if (x >= segment.x && x < segment.x + segment.width) {
      return segment.bottom;
    }
  }
  return GROUND_HEIGHT;
};

const getSupportBottom = (
  x: number,
  width: number,
  bottom: number,
  obstacles: Obstacle[]
): number => {
  let support = GROUND_HEIGHT;

  for (const obstacle of obstacles) {
    const solid = SOLID_BLOCKING_TYPES.includes(obstacle.type);
    if (
      !solid ||
      obstacle.type === 'spines_barrier' ||
      obstacle.type === 'boss_gate' ||
      isVanishedObstacle(obstacle) ||
      !hasHorizontalOverlap(x, width, getObstacleCollisionRect(obstacle), 6)
    ) {
      continue;
    }

    const top = obstacle.bottom + obstacle.height;
    // Only a crate the entity is standing on (or falling onto) can support it.
    if (top > support && bottom >= top - 0.5) {
      support = top;
    }
  }

  return support;
};

const getCowGroundSupport = (
  x: number,
  bottom: number,
  obstacles: Obstacle[]
): number => {
  let support = GROUND_HEIGHT;

  for (const obstacle of obstacles) {
    if (
      !SOLID_BLOCKING_TYPES.includes(obstacle.type) ||
      obstacle.type === 'spines_barrier' ||
      obstacle.type === 'boss_gate' ||
      isVanishedObstacle(obstacle)
    ) {
      continue;
    }
    const rect = getObstacleCollisionRect(obstacle);
    if (x + COW_WIDTH <= rect.x + 2 || x >= rect.x + rect.width - 2) {
      continue;
    }
    const top = obstacle.bottom + obstacle.height;
    if (top > support && bottom >= top - 5 && bottom <= top + 5) {
      support = top;
    }
  }

  return support;
};

// Solo los pisos de un solo sentido se pueden atravesar hacia abajo.
// Rocas, troncos, bancos y demás obstáculos sólidos nunca.
const DROP_THROUGH_TYPES: ObstacleType[] = ['upper_platform'];

const getDropThroughSupport = (
  x: number,
  width: number,
  bottom: number,
  obstacles: Obstacle[]
): Obstacle | null => {
  let best: Obstacle | null = null;
  let bestTop = -Infinity;

  for (const obstacle of obstacles) {
    if (
      !DROP_THROUGH_TYPES.includes(obstacle.type) ||
      isVanishedObstacle(obstacle) ||
      !hasHorizontalOverlap(x, width, getObstacleCollisionRect(obstacle), 6)
    ) {
      continue;
    }
    const top = obstacle.bottom + obstacle.height;
    if (top > bestTop && bottom >= top - 5 && bottom <= top + 5) {
      bestTop = top;
      best = obstacle;
    }
  }

  return best;
};

const getBossCollisionBox = (obstacle: Obstacle): Rect => {
  if (obstacle.isBoss || obstacle.bossConfig) {
    // Ãrea de colisiÃ³n independiente y ligeramente mÃ¡s ajustada o insets para mejor jugabilidad
    const sprite = getEnemySpriteSize(
      obstacle.width,
      obstacle.height,
      BOSS_ASPECT_RATIO
    );
    const insetX = sprite.width * 0.12;
    const insetBottom = sprite.height * 0.06;
    const insetTop = sprite.height * 0.08;
    return {
      x: obstacle.x + (obstacle.width - sprite.width) / 2 + insetX,
      bottom: obstacle.bottom + insetBottom,
      width: sprite.width - insetX * 2,
      height: sprite.height - insetBottom - insetTop,
    };
  }
  if (obstacle.type === 'piranha') {
    const spriteWidth = PIRANHA_HEIGHT * PIRANHA_ASPECT_RATIO;
    return {
      x: obstacle.x + (PIRANHA_HEIGHT - spriteWidth) / 2,
      bottom: obstacle.bottom,
      width: spriteWidth,
      height: PIRANHA_HEIGHT,
    };
  }
  if (obstacle.type === 'bat') {
    return {
      x: obstacle.x + (obstacle.width - BAT_HITBOX_WIDTH) / 2,
      bottom: obstacle.bottom + (obstacle.height - BAT_HITBOX_HEIGHT) / 2,
      width: BAT_HITBOX_WIDTH,
      height: BAT_HITBOX_HEIGHT,
    };
  }
  if (obstacle.type === 'chase_monster') {
    return {
      x: obstacle.x + CHASE_MONSTER_CONTACT_INSET_X,
      bottom: obstacle.bottom + CHASE_MONSTER_CONTACT_BOTTOM_OFFSET,
      width: obstacle.width - CHASE_MONSTER_CONTACT_INSET_X * 2,
      height: Math.min(
        CHASE_MONSTER_CONTACT_HEIGHT,
        obstacle.height - CHASE_MONSTER_CONTACT_BOTTOM_OFFSET
      ),
    };
  }
  const sprite = getEnemySpriteSize(
    obstacle.width,
    obstacle.height,
    ENEMY_ASPECT_RATIO
  );
  return {
    x: obstacle.x + (obstacle.width - sprite.width) / 2,
    bottom: obstacle.bottom,
    width: sprite.width,
    height: sprite.height,
  };
};

const cowRect = (x: number, bottom: number): Rect => ({
  x,
  bottom,
  width: COW_WIDTH,
  height: COW_HEIGHT,
});

const intersectsHazard = (
  x: number,
  bottom: number,
  obstacle: Obstacle | Rect
): boolean => aabbOverlap(cowRect(x, bottom), obstacle);

const intersectsEnemy = (
  x: number,
  bottom: number,
  enemy: Obstacle
): boolean => aabbOverlap(cowRect(x, bottom), getBossCollisionBox(enemy));

const CrateObstacle = React.memo(function CrateObstacle({
  obstacle,
  left,
}: ObstacleViewProps) {
  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      <Image source={IMG_STONE} style={styles.obstacleImg} />
    </View>
  );
});

const HoleTrapObstacle = React.memo(function HoleTrapObstacle({
  obstacle,
  left,
  now,
}: ObstacleViewProps & { now: number }) {
  if (obstacle.holeOpen !== true) {
    return null;
  }
  const progress = Math.min(
    1,
    Math.max(0, (now - (obstacle.holeOpenedAt ?? now)) / HOLE_OPEN_DURATION)
  );

  const scale = (obstacle.width + 30) / HOLE_IMAGE_CONTENT_WIDTH;

  return (
    <Image
      source={IMG_HOLE}
      style={{
        position: 'absolute',
        left:
          Number(left) -
          (HOLE_IMAGE_CONTENT_X + HOLE_IMAGE_CONTENT_WIDTH / 2) * scale,
        bottom:
          -(HOLE_IMAGE_HEIGHT - HOLE_IMAGE_CONTENT_Y - HOLE_IMAGE_CONTENT_HEIGHT) *
          scale,
        width: HOLE_IMAGE_WIDTH * scale,
        height: HOLE_IMAGE_HEIGHT * scale,
        opacity: progress,
        zIndex: 4,
      }}
      resizeMode="stretch"
    />
  );
});

const StoneTrapObstacle = React.memo(function StoneTrapObstacle({
  obstacle,
  left,
}: ObstacleViewProps) {
  const active = obstacle.stoneTrapActive === true;
  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      <Image source={active ? IMG_STONE_TRAP : IMG_STONE_TRAP_INACTIVE} style={styles.obstacleImg} />
    </View>
  );
});

const BenchTrapObstacle = React.memo(function BenchTrapObstacle({
  obstacle,
  left,
  active,
}: ObstacleViewProps & { active: boolean }) {
  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      <Image source={active ? IMG_BENCH_TRAP : IMG_BENCH_TRAP_INACTIVE} style={styles.obstacleImg} />
    </View>
  );
});

const CloudTrap = React.memo(function CloudTrap({
  obstacle,
  left,
  cracked,
}: PlatformViewProps & { cracked: boolean }) {
  // Se dibuja con la proporción real del sprite (669x373) para que no se vea
  // recortada, y se alinea su parte superior con la superficie de apoyo.
  const renderHeight = obstacle.width / CLOUD_TRAP_ASPECT_RATIO;
  return (
    <View
      style={{
        position: 'absolute',
        left: Number(left),
        bottom: Number(obstacle.bottom + obstacle.height - renderHeight),
        width: obstacle.width,
        height: renderHeight,
      }}
    >
      <Image
        source={cracked ? IMG_CLOUD_TRAP : IMG_CLOUD}
        style={styles.obstacleImg}
        resizeMode="contain"
      />
    </View>
  );
});
const SpikeObstacle = React.memo(function SpikeObstacle({
  obstacle,
  left,
}: {
  obstacle: Obstacle;
  left: number;
}) {
  return (
    <View
      style={{
        position: 'absolute',
        left: left,
        bottom: obstacle.bottom,
        width: obstacle.width,
        height: obstacle.height,
      }}
    >
      <Image source={IMG_SPIKES} style={styles.obstacleImg} resizeMode="stretch" />
    </View>
  );
});

const SlimeObstacle = React.memo(function SlimeObstacle({
  obstacle,
  left,
  now,
}: ObstacleViewProps & { now: number }) {
  const age = Math.max(0, now - (obstacle.spawnedAt ?? now));
  const remaining = SLIME_LIFETIME - age;
  const fade = remaining < 1 ? Math.max(0, remaining) : 1;

  // Posición continua dentro de la animación: permite fundir cada fotograma
  // con el siguiente (crossfade) en lugar de cortar de golpe entre PNGs.
  const frameCount = SLIME_FRAMES.length;
  const cycle = (age * SLIME_FPS) % frameCount;
  const baseFrame = Math.floor(cycle);
  const nextFrame = (baseFrame + 1) % frameCount;
  const blend = cycle - baseFrame;

  // Balanceo suave sobre el suelo.
  const wobble = Math.sin(age * 3.2 + obstacle.id) * 2.5;
  // Ancho visible común para que todos los fotogramas ocupen lo mismo.
  const targetWidth = obstacle.width * 0.96;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: Number(left + wobble),
        bottom: Number(obstacle.bottom - 9),
        width: obstacle.width,
        height: obstacle.height,
        opacity: fade,
        zIndex: 3,
      }}
    >
      {SLIME_FRAMES.map((frame, index) => {
        const opacity =
          index === baseFrame ? 1 - blend : index === nextFrame ? blend : 0;
        if (opacity <= 0.001) {
          return null;
        }
        const scale = targetWidth / frame.trim.width;
        return (
          <Image
            key={index}
            source={frame.source}
            style={{
              position: 'absolute',
              left:
                (obstacle.width - frame.trim.width * scale) / 2 -
                frame.trim.x * scale,
              top:
                obstacle.height -
                (frame.trim.y + frame.trim.height) * scale,
              width: frame.canvasWidth * scale,
              height: frame.canvasHeight * scale,
              opacity,
            }}
            resizeMode="contain"
            fadeDuration={0}
            accessible={false}
          />
        );
      })}
    </View>
  );
});

const EnemyObstacle = React.memo(function EnemyObstacle({
  obstacle,
  left,
  cowScreenX,
  bossSpeed,
  bossMoving,
  bossFacing,
}: ObstacleViewProps & {
  cowScreenX?: number;
  bossSpeed?: number;
  bossMoving?: boolean;
  bossFacing?: Facing;
}) {
  const isBoss = obstacle.isBoss || obstacle.bossConfig;
  const health = obstacle.health ?? 1;
  const maxHealth = obstacle.maxHealth ?? 1;
  const healthPercent = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const isHit = obstacle.hitFlash === true;
  const isAngry =
    !isBoss &&
    (obstacle.enraged === true ||
      (cowScreenX !== undefined &&
        Math.abs(cowScreenX + COW_WIDTH / 2 - (left + obstacle.width / 2)) <
          ENEMY_ALERT_DISTANCE));

  return (
    <View
      style={[
        styles.obstacle,
        {
          left,
          bottom: obstacle.bottom,
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      {isBoss && (
        <View
          style={{
            position: 'absolute',
            top: -16,
            left: -10,
            right: -10,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#ff3b30', fontSize: 10, fontWeight: '900', marginBottom: 2 }}>
            JEFE ({health}/{maxHealth})
          </Text>
          <View
            style={{
              width: obstacle.width + 20,
              height: 6,
              backgroundColor: 'rgba(0,0,0,0.6)',
              borderRadius: 3,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.4)',
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${healthPercent}%`,
                height: '100%',
                backgroundColor: healthPercent > 50 ? '#ff3b30' : '#ff9500',
              }}
            />
          </View>
        </View>
      )}
      {isBoss ? (
        <BossEnemySprite
          facing={bossFacing ?? obstacle.facing ?? 'right'}
          width={obstacle.width}
          height={obstacle.height}
          aspectRatio={BOSS_ASPECT_RATIO}
          speed={bossSpeed ?? Math.abs(obstacle.vx ?? 0)}
          moving={bossMoving ?? (!isHit && Math.abs(obstacle.vx ?? 0) > 1)}
          hitFlash={isHit}
          style={{
            width: obstacle.width,
            height: obstacle.height,
          }}
        />
      ) : (
        <Enemy
          facing={obstacle.facing ?? 'right'}
          width={obstacle.width}
          height={obstacle.height}
          aspectRatio={
            isAngry ? ENEMY_ANGRY_ASPECT_RATIO : ENEMY_ASPECT_RATIO
          }
          imageSource={
            isAngry
              ? require('../../assets/monstruos/mosntruo_enojado.png')
              : require('../../assets/monstruos/monstruo.png')
          }
          style={{
            width: obstacle.width,
            height: obstacle.height,
            opacity: isHit ? 0.5 : 1,
            transform: [{ scale: isHit ? 1.1 : 1 }],
          }}
        />
      )}
    </View>
  );
});

const DestructibleObstacle = React.memo(function DestructibleObstacle({
  obstacle,
  left,
}: ObstacleViewProps) {
  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      <Image source={IMG_STONE} style={styles.obstacleImg} />
    </View>
  );
});

const MovingObstacle = React.memo(function MovingObstacle({
  obstacle,
  left,
}: ObstacleViewProps) {
  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      <Image source={IMG_BENCH} style={styles.obstacleImg} />
    </View>
  );
});

// ---- Nuevos obstÃ¡culos y trampas ----

interface PlatformViewProps {
  obstacle: Obstacle;
  left: number;
}

const TrapPlatform = React.memo(function TrapPlatform({
  obstacle,
  left,
}: PlatformViewProps) {
  const triggered = obstacle.trapTriggered;
  const flash = obstacle.trapShakeY ?? 0;

  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      <Image source={IMG_BENCH} style={styles.obstacleImg} />
      {triggered && (
        <View style={[styles.trapSpikes, { transform: [{ translateY: flash }] }]}>
          <Image source={IMG_SPIKES} style={[styles.obstacleImg, { opacity: 1 }]}/>
        </View>
      )}
    </View>
  );
});

const UpperRoutePlatform = React.memo(function UpperRoutePlatform({
  obstacle,
  left,
}: PlatformViewProps) {
  const isStep = obstacle.visualKind === 'escalera';
  const stepIndex = (obstacle.visualIndex ?? 0) % IMG_ESCALERAS.length;
  const trapTriggered =
    obstacle.ladderTrap === true && obstacle.ladderTrapTriggered === true;
  const trapSource =
    stepIndex === 0
      ? IMG_ESCALERA1_TRAMPA
      : stepIndex === 3
        ? IMG_ESCALERA4_TRAMPA
        : IMG_ESCALERAS[stepIndex];
  const aspect = isStep ? IMG_ESCALERA_ASPECTS[stepIndex] : PISO_FLOTANTE_ASPECT;
  const surface = isStep ? IMG_ESCALERA_SURFACES[stepIndex] : PISO_FLOTANTE_SURFACE;
  const drawnHeight = Math.min(obstacle.height, obstacle.width / aspect);
  const surfaceShift = obstacle.arenaPlatform
    ? drawnHeight * (1 - surface) - obstacle.height
    : obstacle.height / 2 + drawnHeight * (surface - 0.5);
  const isArenaPlatform = obstacle.arenaPlatform === true;
  const arenaImageHeight = obstacle.width / aspect;
  const arenaBottomOffset =
    obstacle.height - arenaImageHeight * (1 - surface);
  const source = isStep
    ? trapTriggered
      ? trapSource
      : IMG_ESCALERAS[stepIndex]
    : IMG_PISO_FLOTANTE;
  const trapLayout =
    trapTriggered && (stepIndex === 0 || stepIndex === 3)
      ? getTrapSpriteLayout(LADDER_TRAP_CONTENT[stepIndex], obstacle.width, obstacle.height)
      : null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: Number(left),
        bottom: Number(obstacle.bottom),
        width: obstacle.width,
        height: obstacle.height,
        zIndex: isStep ? 2 : 1,
        overflow: isArenaPlatform ? 'hidden' : undefined,
      }}
    >
      {trapLayout ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Number(trapLayout.left),
            bottom: Number(trapLayout.bottom),
            width: trapLayout.width,
            height: trapLayout.height,
            overflow: 'hidden',
            transform: [{ translateY: -surfaceShift }],
          }}
        >
          <Image
            source={source}
            style={{
              position: 'absolute',
              left: Number(trapLayout.imageLeft),
              bottom: Number(trapLayout.imageBottom),
              width: trapLayout.imageWidth,
              height: trapLayout.imageHeight,
            }}
            resizeMode="stretch"
            fadeDuration={0}
            accessible={false}
          />
        </View>
      ) : (
        <Image
          source={source}
          style={
            isArenaPlatform
              ? {
                  position: 'absolute',
                  left: 0,
                  bottom: arenaBottomOffset,
                  width: obstacle.width,
                  height: arenaImageHeight,
                }
              : {
                  position: 'absolute',
                  left: 0,
                  bottom: 0,
                  width: obstacle.width,
                  height: obstacle.height,
                  transform: [{ translateY: -surfaceShift }],
                }
          }
          resizeMode="contain"
          fadeDuration={0}
          accessible={false}
        />
      )}
    </View>
  );
});

const BatObstacle = React.memo(function BatObstacle({
  obstacle,
  left,
  now,
}: ObstacleViewProps & { now: number }) {
  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
          zIndex: 4,
        },
      ]}
    >
      <BatEnemy
        awake={obstacle.batAwake === true}
        facing={obstacle.facing ?? 'left'}
        now={now}
        width={obstacle.width}
        height={obstacle.height}
      />
    </View>
  );
});

const FloorSpines = React.memo(function FloorSpines({
  obstacle,
  left,
}: ObstacleViewProps) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: Number(left),
        bottom: Number(obstacle.bottom),
        width: obstacle.width,
        height: obstacle.height,
        zIndex: 2,
        overflow: 'hidden',
      }}
    >
      <Image
        source={IMG_ESPINAS}
        style={{
          position: 'absolute',
          left: 0,
          bottom: -ESPINAS_BOTTOM_TRIM,
          width: ESPINAS_IMAGE_WIDTH,
          height: ESPINAS_IMAGE_HEIGHT,
        }}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
    </View>
  );
});

const BossGate = React.memo(function BossGate({
  obstacle,
  left,
}: ObstacleViewProps) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: Number(left),
        bottom: Number(obstacle.bottom),
        width: obstacle.width,
        height: obstacle.height,
        zIndex: 6,
      }}
    >
      <Image
        source={IMG_ESPINAS}
        style={{ width: obstacle.width, height: obstacle.height }}
        resizeMode="stretch"
        fadeDuration={0}
        accessible={false}
      />
    </View>
  );
});

const ChaseSpike = React.memo(function ChaseSpike({
  obstacle,
  left,
}: ObstacleViewProps) {
  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
          zIndex: 3,
        },
      ]}
    >
      <View style={styles.chaseSpikeBase} />
      {obstacle.spikeTrapVisible && (
        <Image
          source={IMG_SPIKES}
          style={styles.chaseSpikeSprite}
          resizeMode="contain"
        />
      )}
    </View>
  );
});

const lakeFrameStyle = (frame: (typeof IMG_LAKE_FRAMES)[number]) => {
  const scale = LAKE_IMAGE_WIDTH / frame.contentWidth;
  return {
    position: 'absolute' as const,
    left: -frame.contentLeft * scale,
    bottom:
      LAKE_SURFACE_Y -
      (LAKE_CANVAS_HEIGHT - frame.surfaceY) * scale -
      LAKE_IMAGE_BOTTOM,
    width: LAKE_CANVAS_WIDTH * scale,
    height: LAKE_CANVAS_HEIGHT * scale,
  };
};

const WaterZone = React.memo(function WaterZone({
  obstacle,
  left,
  now,
}: PlatformViewProps & { now: number }) {
  const framePhase = now / LAKE_FRAME_SECONDS;
  const frameIndex = Math.floor(framePhase) % IMG_LAKE_FRAMES.length;
  const nextFrameIndex = (frameIndex + 1) % IMG_LAKE_FRAMES.length;
  const frameT = framePhase - Math.floor(framePhase);
  const frameBlend = frameT * frameT * (3 - 2 * frameT);

  return (
    <View
      style={[
        styles.waterZone,
        {
          left: Number(left) + LAKE_IMAGE_LEFT_OFFSET,
          bottom: LAKE_IMAGE_BOTTOM,
          width: LAKE_IMAGE_WIDTH,
          height: LAKE_IMAGE_HEIGHT,
        },
      ]}
    >
      <Image
        source={IMG_LAKE_FRAMES[frameIndex].source}
        style={lakeFrameStyle(IMG_LAKE_FRAMES[frameIndex])}
        resizeMode="stretch"
        fadeDuration={0}
      />
      <Image
        source={IMG_LAKE_FRAMES[nextFrameIndex].source}
        style={[
          lakeFrameStyle(IMG_LAKE_FRAMES[nextFrameIndex]),
          { opacity: frameBlend },
        ]}
        resizeMode="stretch"
        fadeDuration={0}
      />
    </View>
  );
});

const IceLakeTrap = React.memo(function IceLakeTrap({
  obstacle,
  left,
}: PlatformViewProps) {
  const stage = Math.min(
    IMG_ICE_LAKE_FRAMES.length - 1,
    Math.max(0, obstacle.iceStage ?? 0)
  );

  return (
    <Image
      source={IMG_ICE_LAKE_FRAMES[stage]}
      style={{
        position: 'absolute',
        left:
          Number(left) -
          ICE_LAKE_CONTENT_LEFT *
            (ICE_LAKE_WIDTH / ICE_LAKE_CANVAS_WIDTH),
        bottom: ICE_LAKE_BOTTOM_OFFSET,
        width: ICE_LAKE_WIDTH,
        height: ICE_LAKE_HEIGHT,
        zIndex: 2,
      }}
      resizeMode="contain"
      fadeDuration={0}
    />
  );
});

const Piranha = React.memo(function Piranha({
  obstacle,
  left,
}: PlatformViewProps) {
  const up = obstacle.piranhaUp;
  const yOffset = up ? 0 : -PIRANHA_HEIGHT + 10;

  return (
    <View
      style={[
        styles.piranhaContainer,
        { left: Number(left), bottom: Number(obstacle.bottom + yOffset) },
      ]}
    >
      <Image
        source={require('../../assets/monstruos/planta.png')}
        style={styles.piranhaImg}
        resizeMode="contain"
        fadeDuration={0}
      />
    </View>
  );
});

const SpikeTrap = React.memo(function SpikeTrap({
  obstacle,
  left,
}: PlatformViewProps) {
  const visible = obstacle.spikeTrapVisible;

  if (!visible) {
    return null;
  }

  return (
    <View
      style={[
        styles.obstacle,
        {
          left: Number(left),
          bottom: GROUND_HEIGHT,
          width: obstacle.width,
          height: obstacle.height,
        },
      ]}
    >
      <Image source={IMG_SPIKES} style={styles.obstacleImg} resizeMode="stretch" />
    </View>
  );
});

const Goal = React.memo(function Goal({
  obstacle,
  left,
}: PlatformViewProps) {
  return (
    <View
      style={[
        styles.goalContainer,
        {
          left: Number(left),
          // El sprite tiene relleno transparente abajo: lo hundimos para que
          // la base quede completamente apoyada en el suelo.
          bottom: Number(obstacle.bottom) - GOAL_BOTTOM_PADDING,
          width: Number(obstacle.width),
        },
      ]}
    >
      <Image
        source={IMG_META}
        style={styles.goalImage}
        resizeMode="contain"
        fadeDuration={0}
      />
    </View>
  );
});

const Portal = React.memo(function Portal({
  obstacle,
  left,
  now,
  level,
}: PlatformViewProps & { now: number; level: number }) {
  // Fundido suave entre los dos sprites + giro y respiración lentos.
  const blend = (Math.sin(now * PORTAL_ANIM_SPEED) + 1) / 2;
  const pulse = 1 + Math.sin(now * PORTAL_ANIM_SPEED) * 0.035;
  const rotation = ((now * PORTAL_ROTATION_SPEED) % 360).toFixed(1);
  const glowOpacity = 0.28 + blend * 0.22;

  const level2 = level >= 2;
  const slowWave = (Math.sin(now * PORTAL_NIVEL2_PULSE_SPEED) + 1) / 2;
  const framePhase = now / PORTAL_NIVEL2_FRAME_SECONDS;
  const frameIndex =
    Math.floor(framePhase) % IMG_PORTAL_NIVEL2_FRAMES.length;
  const nextFrameIndex =
    (frameIndex + 1) % IMG_PORTAL_NIVEL2_FRAMES.length;
  const frameT = framePhase - Math.floor(framePhase);
  const frameBlend = frameT * frameT * (3 - 2 * frameT);
  const level2Rotation = ((now * PORTAL_NIVEL2_ROTATION_SPEED) % 360).toFixed(1);

  return (
    <View
      style={[
        styles.portalContainer,
        {
          left: Number(left),
          bottom: Number(obstacle.bottom),
          width: obstacle.width,
          height: obstacle.height,
          transform: [
            { scale: level2 ? 1 + slowWave * 0.02 : pulse },
            { rotate: `${level2 ? level2Rotation : rotation}deg` },
          ],
        },
      ]}
    >
      <View
        style={[
          styles.portalGlow,
          level2 && { backgroundColor: '#2fb8ff', shadowColor: '#7fe8ff' },
          { opacity: level2 ? 0.3 + slowWave * 0.16 : glowOpacity },
        ]}
      />
      {level2 ? (
        <>
          <Image
            source={IMG_PORTAL_NIVEL2_FRAMES[frameIndex]}
            style={styles.portalImgLayer}
            resizeMode="cover"
            fadeDuration={0}
          />
          <Image
            source={IMG_PORTAL_NIVEL2_FRAMES[nextFrameIndex]}
            style={[styles.portalImgLayer, { opacity: frameBlend }]}
            resizeMode="cover"
            fadeDuration={0}
          />
        </>
      ) : (
        <>
          <Image
            source={IMG_PORTAL_1}
            style={[styles.portalImgLayer, { opacity: blend }]}
            resizeMode="cover"
            fadeDuration={0}
          />
          <Image
            source={IMG_PORTAL_2}
            style={[styles.portalImgLayer, { opacity: 1 - blend }]}
            resizeMode="cover"
            fadeDuration={0}
          />
        </>
      )}
    </View>
  );
});

const FloatingCoinComponent = React.memo(function FloatingCoinComponent({
  coin,
  cameraX,
  now,
}: {
  coin: FloatingCoin;
  cameraX: number;
  now: number;
}) {
  const age = Math.max(0, now - coin.born);
  const opacity = Math.max(0, 1 - age / 2.5);
  const rise = age * 18;
  const bob = Math.sin(now * 5 + coin.id) * 3;
  const scale = 1 + Math.sin(now * 7 + coin.id) * 0.08;

  return (
    <>
      <View
        style={[
          styles.coinHalo,
          {
            left: Number(coin.x - cameraX - 17),
            bottom: Number(coin.y + rise + bob - 7),
            opacity,
          },
        ]}
      />
      <View
        style={[
          styles.coin,
          {
            left: Number(coin.x - cameraX - 10),
            bottom: Number(coin.y + rise + bob),
            opacity,
            transform: [{ scale }],
          },
        ]}
      />
    </>
  );
});

const GROUND_TUFTS = Array.from({ length: 22 }, (_, index) => {
  const wave = Math.abs(Math.sin(index * 2.7));
  return {
    left: (index / 22) * 100 + (wave - 0.5) * 3.5,
    top: -4 + Math.round(wave * 3),
    width: 6 + Math.round(wave * 9),
    height: 4 + Math.round(Math.abs(Math.cos(index * 1.9)) * 6),
    opacity: 0.4 + wave * 0.35,
  };
});

const GroundSurface = React.memo(function GroundSurface({
  isNight,
  isUnderwater,
  isFinal,
}: {
  isNight: boolean;
  isUnderwater: boolean;
  isFinal?: boolean;
}) {
  const stoneColor = isFinal
    ? 'rgba(210, 235, 245, 0.9)'
    : isUnderwater
      ? '#17495c'
      : isNight
        ? '#3c3543'
        : '#8d765c';
  const stoneBorderColor = isFinal
    ? 'rgba(120, 165, 190, 0.95)'
    : isUnderwater
      ? '#0c2f3f'
      : isNight
        ? '#241f29'
        : '#5f4c39';
  const stoneTopColor = isFinal
    ? 'rgba(245, 252, 255, 0.95)'
    : isUnderwater
      ? '#2b7085'
      : isNight
        ? '#4d4554'
        : '#a8927a';
  const speckLightColor = isFinal
    ? 'rgba(255, 255, 255, 0.85)'
    : isUnderwater
      ? '#4aa2b8'
      : isNight
        ? '#4d4554'
        : '#a8927a';
  const speckDarkColor = isFinal
    ? 'rgba(120, 170, 195, 0.5)'
    : isUnderwater
      ? '#0b2a38'
      : isNight
        ? '#241f29'
        : '#5f4c39';
  const grassColor = isFinal
    ? 'rgba(235, 248, 255, 0.9)'
    : isUnderwater
      ? '#1d6f80'
      : isNight
        ? '#3a3444'
        : '#74c947';
  const edgeShadeColor = isFinal
    ? 'rgba(130, 180, 205, 0.95)'
    : isUnderwater
      ? '#0d3d50'
      : isNight
        ? '#221d28'
        : '#4a8c2a';
  const tuftColor = isFinal
    ? 'rgba(180, 230, 245, 0.8)'
    : isUnderwater
      ? '#38a6bb'
      : isNight
        ? '#4d4554'
        : '#74c947';
  const crackColor = isFinal
    ? 'rgba(110, 160, 190, 0.55)'
    : isUnderwater
      ? '#0b2a38'
      : '#241f29';
  const hasDarkPalette = isNight || isUnderwater || isFinal;

  return (
    <>
      <View style={styles.stoneRow}>
        {Array.from({ length: 8 }, (_, tileIndex) => (
          <View
            key={tileIndex}
            style={[
              styles.stoneBlock,
              {
                backgroundColor: stoneColor,
                borderColor: stoneBorderColor,
                borderTopColor: stoneTopColor,
              },
            ]}
          >
            <View style={styles.groundTileInner}>
              {Array.from({ length: 9 }, (_, speckIndex) => {
                const seed = tileIndex * 7 + speckIndex * 13;
                const isLight = speckIndex % 2 === 0;
                return (
                  <View
                    key={speckIndex}
                    style={[
                      styles.groundSpeck,
                      {
                        left: `${6 + ((seed * 11) % 80)}%`,
                        top: `${8 + ((seed * 17) % 70)}%`,
                        width: 3 + (seed % 4),
                        height: 2 + (seed % 2),
                        backgroundColor: isLight ? speckLightColor : speckDarkColor,
                        opacity: hasDarkPalette ? 0.5 : 0.42,
                      },
                    ]}
                  />
                );
              })}
              {hasDarkPalette &&
                [0, 1].map((crackIndex) => {
                  const seed = tileIndex * 19 + crackIndex * 37;
                  return (
                    <View
                      key={`crack-${crackIndex}`}
                      style={[
                        styles.groundCrack,
                        {
                          left: `${20 + (seed % 55)}%`,
                          top: `${18 + ((seed * 3) % 50)}%`,
                          height: 8 + crackIndex * 5,
                          backgroundColor: crackColor,
                          opacity: 0.4,
                          transform: [
                            { rotate: crackIndex % 2 === 0 ? '18deg' : '-14deg' },
                          ],
                        },
                      ]}
                    />
                  );
                })}
              <View
                style={[
                  styles.groundBevelTop,
                  {
                    backgroundColor: stoneTopColor,
                    opacity: hasDarkPalette ? 0.35 : 0.45,
                  },
                ]}
              />
              <View
                style={[
                  styles.groundBevel,
                  {
                    backgroundColor: stoneBorderColor,
                    opacity: hasDarkPalette ? 0.6 : 0.45,
                  },
                ]}
              />
            </View>
          </View>
        ))}
      </View>
      <View
        style={[
          styles.grass,
          {
            backgroundColor: grassColor,
            borderBottomColor: edgeShadeColor,
          },
        ]}
      >
        <View
          style={[
            styles.grassHighlight,
            isNight && styles.grassHighlightNight,
          ]}
        />
        <View
          style={[
            styles.groundEdgeLight,
            {
              backgroundColor: tuftColor,
              opacity: isNight ? 0.5 : 0.65,
            },
          ]}
        />
        <View
          style={[
            styles.groundEdgeShade,
            {
              backgroundColor: edgeShadeColor,
              opacity: hasDarkPalette ? 0.6 : 0.5,
            },
          ]}
        />
        {GROUND_TUFTS.map((tuft, index) => (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: `${tuft.left}%`,
              top: tuft.top,
              width: tuft.width,
              height: tuft.height,
              borderRadius: tuft.width / 2,
              backgroundColor: tuftColor,
              opacity: isNight ? tuft.opacity * 0.7 : tuft.opacity,
            }}
          />
        ))}
      </View>
      {hasDarkPalette && (
        <View
          style={[
            styles.groundFog,
            isUnderwater && { backgroundColor: 'rgba(120, 220, 240, 0.10)' },
            isFinal && { backgroundColor: 'rgba(200, 235, 250, 0.12)' },
          ]}
        />
      )}
    </>
  );
});

export default function GameScreen({
  onExit,
  onRestartSession,
  initialLevel = 1,
  onLevelChange,
  onSelectLevel,
  initialEconomy,
  onEconomyChange,
  isAuthenticated = false,
  username,
  onLogout,
}: GameScreenProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const initialCowBottom =
    initialLevel === 3 || initialLevel === 4
      ? UNDERWATER_START_BOTTOM
      : GROUND_HEIGHT;
  const initialPowerOrb =
    initialLevel === 3 || initialLevel === 4
      ? { x: LEVEL3_POWER_ORB_X, bottom: LEVEL3_POWER_ORB_BOTTOM }
      : null;

  const initialOwnedWeaponsValue = carriedProgress
    ? [...carriedProgress.ownedWeapons]
    : ownedWeaponsFromIndices(initialEconomy?.ownedWeaponIndices);
  const initialCoinsValue =
    carriedProgress?.coins ?? initialEconomy?.coins ?? 0;
  const initialWeaponValue = (() => {
    const candidate =
      carriedProgress?.weapon ?? initialEconomy?.equippedWeapon ?? 0;
    return initialOwnedWeaponsValue[candidate] ? candidate : 0;
  })();

  const [obstacles, setObstacles] = useState<Obstacle[]>(
    () => createInitialObstacles(initialLevel)
  );
  const [terrain, setTerrain] = useState<TerrainSegment[]>(createInitialTerrain);
  const [bullets, setBullets] = useState<Bullet[]>([]);
  const [urchins, setUrchins] = useState<Urchin[]>([]);
  const [urchinWarning, setUrchinWarning] = useState<number | null>(null);
  const [octopusColumns, setOctopusColumns] = useState<OctopusColumn[]>(
    createOctopusColumns
  );
  const [octopusBalls, setOctopusBalls] = useState<OctopusBall[]>([]);
  const [floatingCoins, setFloatingCoins] = useState<FloatingCoin[]>([]);
  const [levelCoins, setLevelCoins] = useState<Coin[]>(
    () => createLevelCoins(initialLevel)
  );
  const [view, setView] = useState<ViewState>({
    cowScreenX: PLAYER_START_X,
    cowBottom: initialCowBottom,
    cameraX: 0,
    now: 0,
    isMoving: false,
    isGrounded: initialLevel < 3 || initialLevel === 5,
    isSlipping: false,
  });
  const [facing, setFacing] = useState<Facing>('right');
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(() => initialCoinsValue);
  const [bestScore, setBestScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [lives, setLives] = useState(MAX_LIVES);
  const [invulnerableUntil, setInvulnerableUntil] = useState(0);
  const [cowDead, setCowDead] = useState(false);
  const [cowStunned, setCowStunned] = useState(false);
  const [levelCompleted, setLevelCompleted] = useState(false);
  const [portalAbsorb, setPortalAbsorb] = useState<{
    startedAt: number;
    portalX: number;
    portalBottom: number;
    portalWidth: number;
    portalHeight: number;
  } | null>(null);
  const [currentLevel, setCurrentLevel] = useState(initialLevel);
  const [currentWeapon, setCurrentWeapon] = useState(
    () => initialWeaponValue
  );
  const [muzzleFlashBorn, setMuzzleFlashBorn] = useState(0);
  const [deathEffects, setDeathEffects] = useState<
    { x: number; y: number; born: number; id: number }[]
  >([]);
  const cowXRef = useRef(PLAYER_START_X);
  const cowBottomRef = useRef(initialCowBottom);
  const cameraXRef = useRef(0);
  const velocityXRef = useRef(0);
  const velocityYRef = useRef(0);
  const isGroundedRef = useRef(initialLevel < 3 || initialLevel === 5);
  const platformExitRef = useRef<{ top: number; until: number } | null>(null);
  const holeDeathPendingAtRef = useRef<number | null>(null);
  const jumpCountRef = useRef(0);
  const [divingVisual, setDivingVisual] = useState(false);
  const [risingVisual, setRisingVisual] = useState(false);
  const [lightningWarningX, setLightningWarningX] = useState<number | null>(null);
  const [lightningStrikeX, setLightningStrikeX] = useState<number | null>(null);
  const [birds, setBirds] = useState<BirdState[]>(createLevel4Birds);
  const [level4Phase, setLevel4Phase] = useState<Level4Phase>('run');
  const [level4Portals, setLevel4Portals] = useState<Level4Portal[]>(
    createLevel4Portals
  );
  const [gargoyle, setGargoyle] = useState<GargoyleState | null>(null);
  const [blueOrbs, setBlueOrbs] = useState<BlueOrb[]>([]);
  const [bossDefeated, setBossDefeated] = useState(false);
  const [orbBoostActive, setOrbBoostActive] = useState(false);
  const [level5Portal, setLevel5Portal] = useState<{
    x: number;
    bottom: number;
  } | null>(null);
  const downHeldRef = useRef(false);
  const divingVisualRef = useRef(false);
  const risingVisualRef = useRef(false);
  const upHeldRef = useRef(false);
  const underwaterBottomRef = useRef(initialCowBottom);

  useLayoutEffect(() => {
    if (cowBottomRef.current >= GROUND_HEIGHT - 0.5) {
      isGroundedRef.current = true;
      velocityYRef.current = 0;
      jumpCountRef.current = 0;
    }
  }, []);

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    down: false,
    fire: false,
    jumpRequested: false,
  });

  const leftHeldRef = useRef(false);
  const rightHeldRef = useRef(false);
  const isPressingLeftRef = useRef(false);
  const isPressingRightRef = useRef(false);
  const isMovingRightRef = useRef(false);
  const isMovingLeftRef = useRef(false);
  const obstaclesRef = useRef<Obstacle[]>(obstacles);
  const terrainRef = useRef<TerrainSegment[]>(terrain);
  const bulletsRef = useRef<Bullet[]>([]);
  const urchinsRef = useRef<Urchin[]>([]);
  const urchinWarningRef = useRef<number | null>(null);
  const urchinWarningUntilRef = useRef(0);
  const urchinZoneRef = useRef(0);
  const urchinWaveUntilRef = useRef(0);
  const nextUrchinSpawnAtRef = useRef(0);
  const nextUrchinEventAtRef = useRef(0);
  const urchinIdRef = useRef(0);
  const octopusColumnsRef = useRef<OctopusColumn[]>(createOctopusColumns());
  const octopusBallsRef = useRef<OctopusBall[]>([]);
  const octopusBallIdRef = useRef(0);
  const [fireballs, setFireballs] = useState<Fireball[]>([]);
  const fireballsRef = useRef<Fireball[]>([]);
  const [powerOrb, setPowerOrb] = useState(initialPowerOrb);
  const powerOrbRef = useRef(initialPowerOrb);
  const [cowEmpowered, setCowEmpowered] = useState(false);
  const cowEmpoweredRef = useRef(false);
  const fireballIdRef = useRef(0);
  const nextFireballShotAtRef = useRef(0);
  const floatingCoinsRef = useRef<FloatingCoin[]>([]);
  const coinsRef = useRef<Coin[]>([]);
  const bulletIdRef = useRef(0);
  const lastShotRef = useRef(0);
  const scoreRef = useRef(0);
  const coinsRefCount = useRef(initialCoinsValue);
  const weaponRef = useRef(initialWeaponValue);
  const levelRef = useRef(initialLevel);
  const nextObstacleXRef = useRef(INITIAL_NEXT_OBSTACLE_X);
  const obstacleIdRef = useRef(obstacles.length);
  const slimeIdRef = useRef(1000000);
  const gameOverRef = useRef(false);
  const livesRef = useRef(MAX_LIVES);
  const invulnerableUntilRef = useRef(0);
  const lastDamageAtRef = useRef(0);
  const startLoopRef = useRef<(() => void) | null>(null);
  const deathEffectsRef = useRef<{ x: number; y: number; born: number; id: number }[]>([]);
  const deathEffectIdRef = useRef(0);
  const coinsRefState = useRef<Coin[]>([]);
  const levelCompletedRef = useRef(false);
  const portalAbsorbRef = useRef(false);
  const portalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lightningTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const lightningActiveRef = useRef(false);
  const lightningXRef = useRef<number | null>(null);
  const lightningStrikeHitRef = useRef(false);
  const birdsRef = useRef<BirdState[]>(birds);
  const level4PhaseRef = useRef<Level4Phase>('run');
  const level4PortalsRef = useRef<Level4Portal[]>(level4Portals);
  const gargoyleRef = useRef<GargoyleState | null>(null);
  const blueOrbsRef = useRef<BlueOrb[]>([]);
  const bossDefeatedRef = useRef(false);
  const level5PortalRef = useRef<{ x: number; bottom: number } | null>(null);
  const orbBoostUntilRef = useRef(0);
  const nextBlueOrbAtRef = useRef(0);
  const blueOrbIdRef = useRef(0);
  const pendingPortalKindRef = useRef<Level4PortalKind | 'level5' | null>(null);
  const cowStunnedRef = useRef(false);
  const stunTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearStun = useCallback(() => {
    if (stunTimerRef.current !== null) {
      clearTimeout(stunTimerRef.current);
      stunTimerRef.current = null;
    }
    cowStunnedRef.current = false;
    setCowStunned(false);
    upHeldRef.current = false;
    downHeldRef.current = false;
    inputRef.current.down = false;
  }, []);

  const triggerStun = useCallback(() => {
    clearStun();
    cowStunnedRef.current = true;
    setCowStunned(true);
    stunTimerRef.current = setTimeout(() => {
      stunTimerRef.current = null;
      cowStunnedRef.current = false;
      setCowStunned(false);
    }, LIGHTNING_STUN_DURATION_MS);
  }, [clearStun]);

  useEffect(() => {
    return () => {
      if (stunTimerRef.current !== null) {
        clearTimeout(stunTimerRef.current);
        stunTimerRef.current = null;
      }
    };
  }, []);

  const mudSinkCompleteRef = useRef(false);
  const mudSinkRef = useRef<{
    startedAt: number;
    startBottom: number;
    sinkDistance: number;
  } | null>(null);

  const [monsterPhase, setMonsterPhase] = useState<ChaseMonsterPhase | 'idle'>('idle');
  const [bossHp, setBossHp] = useState(0);
  const [bossHpAnim] = useState(() => new Animated.Value(0));
  const chasePhaseRef = useRef<ChaseMonsterPhase | 'idle'>('idle');
  const chaseStartedRef = useRef(false);
  const monsterSpawnedRef = useRef(false);
  const bossSpawnAtRef = useRef(0);
  const wave2BatsStartedRef = useRef(false);
  const chaseDropUntilRef = useRef(0);
  const chaseGraceUntilRef = useRef(0);
  const wave2BatNextSpawnAtRef = useRef(0);
  const monsterDefeatAtRef = useRef(0);

  const resetLevel4State = useCallback(() => {
    level4PhaseRef.current = 'run';
    setLevel4Phase('run');
    level4PortalsRef.current = createLevel4Portals();
    setLevel4Portals([...level4PortalsRef.current]);
    gargoyleRef.current = null;
    setGargoyle(null);
    blueOrbsRef.current = [];
    setBlueOrbs([]);
    bossDefeatedRef.current = false;
    setBossDefeated(false);
    level5PortalRef.current = null;
    setLevel5Portal(null);
    orbBoostUntilRef.current = 0;
    setOrbBoostActive(false);
    nextBlueOrbAtRef.current = 0;
    blueOrbIdRef.current = 0;
    pendingPortalKindRef.current = null;
  }, []);

  const startBossBattle = useCallback(() => {
    level4PhaseRef.current = 'boss';
    setLevel4Phase('boss');
    pendingPortalKindRef.current = null;
    level4PortalsRef.current = [];
    setLevel4Portals([]);
    bossDefeatedRef.current = false;
    setBossDefeated(false);
    level5PortalRef.current = null;
    setLevel5Portal(null);
    const spawnX = Math.min(cowXRef.current + 620, LEVEL4_WIDTH - GARGOYLE_WIDTH);
    gargoyleRef.current = {
      x: spawnX,
      bottom: UNDERWATER_START_BOTTOM,
      health: GARGOYLE_MAX_HP,
      lastHitAt: 0,
    };
    setGargoyle({ ...gargoyleRef.current });
    setBossHp(GARGOYLE_MAX_HP);
    birdsRef.current = createLevel4Birds().map((bird, index) => {
      const x = Math.min(
        LEVEL4_WIDTH - BIRD_WIDTH,
        Math.max(PLAYER_START_X, spawnX - 520 + index * 190)
      );
      return {
        ...bird,
        x,
        minX: x - BIRD_PATROL_RANGE,
        maxX: Math.min(LEVEL4_WIDTH - BIRD_WIDTH, x + BIRD_PATROL_RANGE),
      };
    });
    setBirds([...birdsRef.current]);
    blueOrbsRef.current = [];
    setBlueOrbs([]);
    nextBlueOrbAtRef.current = performance.now() + BLUE_ORB_SPAWN_MS;
    orbBoostUntilRef.current = 0;
    setOrbBoostActive(false);
  }, []);

  const killCowInstantly = useCallback(() => {
    gameOverRef.current = true;
    livesRef.current = 0;
    velocityXRef.current = 0;
    velocityYRef.current = 0;
    setGameOver(true);
    setLives(0);
    setCowDead(true);
    setBestScore((currentBest) => Math.max(currentBest, scoreRef.current));
  }, []);

  const goToLevelOne = useCallback(() => {
    onLevelChange?.(1);
    onRestartSession?.();
  }, [onLevelChange, onRestartSession]);

  const handleMudSinkComplete = useCallback(() => {
    mudSinkCompleteRef.current = true;
  }, []);

  // ---- Armería ----
  const [shopOpen, setShopOpen] = useState(false);
  const [ownedWeapons, setOwnedWeapons] = useState<boolean[]>(() => [
    ...initialOwnedWeaponsValue,
  ]);
  const shopOpenRef = useRef(false);
  const ownedWeaponsRef = useRef<boolean[]>([
    ...initialOwnedWeaponsValue,
  ]);
  const [shopSlide] = useState(() => new Animated.Value(0));

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [letreroOpen, setLetreroOpen] = useState(false);
  const pausedRef = useRef(false);
  const [iceSpikeResetKey, setIceSpikeResetKey] = useState(0);
  const iceSpikeHitRef = useRef(false);
  const handleIceSpikeFallStart = useCallback(() => {
    iceSpikeHitRef.current = false;
  }, []);
  const iceSpikeRain = useIceSpikeRain({
    active: currentLevel === 5 && !gameOver && !levelCompleted,
    paused: settingsOpen || letreroOpen || shopOpen,
    sessionKey: currentLevel,
    resetKey: iceSpikeResetKey,
    onFallStart: handleIceSpikeFallStart,
  });
  const {
    wolves: level5Wolves,
    wolvesRef: level5WolvesRef,
    updateWolves: updateLevel5Wolves,
    damageWolf: damageLevel5Wolf,
    resetWolves: resetLevel5Wolves,
  } = useLevel5Wolves({
    active: currentLevel === 5 && !gameOver && !levelCompleted,
    paused: settingsOpen || letreroOpen || shopOpen,
    sessionKey: currentLevel,
    resetKey: iceSpikeResetKey,
    groundHeight: GROUND_HEIGHT,
  });

  useEffect(() => {
    if (!onEconomyChange) {
      return;
    }
    const ownedWeaponIndices = ownedWeapons.reduce<number[]>(
      (indices, owned, index) => {
        if (owned) {
          indices.push(index);
        }
        return indices;
      },
      []
    );
    onEconomyChange({
      coins,
      ownedWeaponIndices,
      equippedWeapon: currentWeapon,
    });
  }, [coins, ownedWeapons, currentWeapon, onEconomyChange]);

  useEffect(() => {
    Animated.timing(shopSlide, {
      toValue: shopOpen ? 1 : 0,
      duration: shopOpen ? 240 : 200,
      useNativeDriver: true,
    }).start();
  }, [shopOpen, shopSlide]);

  useEffect(() => {
    const maxHp =
      currentLevel === 4
        ? GARGOYLE_MAX_HP
        : currentLevel === 3
          ? DRAGON_HEALTH
          : BOSS_MAX_HP;
    Animated.timing(bossHpAnim, {
      toValue: maxHp > 0 ? Math.max(0, bossHp) / maxHp : 0,
      duration: 220,
      useNativeDriver: false,
    }).start();
  }, [bossHp, bossHpAnim, currentLevel]);

  const releaseGameplayInputs = useCallback(() => {
    // Suelta todos los controles para que, al pausar o abrir un menú, la
    // vaquita no siga corriendo ni quede un toque "pegado" al reanudar.
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.down = false;
    inputRef.current.fire = false;
    inputRef.current.jumpRequested = false;
    leftHeldRef.current = false;
    rightHeldRef.current = false;
    downHeldRef.current = false;
    upHeldRef.current = false;
    isMovingLeftRef.current = false;
    isMovingRightRef.current = false;
    isPressingLeftRef.current = false;
    isPressingRightRef.current = false;
    if (divingVisualRef.current) {
      divingVisualRef.current = false;
      setDivingVisual(false);
    }
    if (risingVisualRef.current) {
      risingVisualRef.current = false;
      setRisingVisual(false);
    }
  }, []);

  const openSettings = useCallback(() => {
    if (
      gameOverRef.current ||
      levelCompletedRef.current ||
      portalAbsorbRef.current ||
      mudSinkRef.current !== null ||
      shopOpenRef.current
    ) {
      return;
    }
    releaseGameplayInputs();
    pausedRef.current = true;
    setSettingsOpen(true);
  }, [releaseGameplayInputs]);

  const resumeFromSettings = useCallback(() => {
    pausedRef.current = false;
    setSettingsOpen(false);
  }, []);

  const openLetrero = useCallback(() => {
    if (pausedRef.current || gameOverRef.current) {
      return;
    }
    releaseGameplayInputs();
    pausedRef.current = true;
    setLetreroOpen(true);
  }, [releaseGameplayInputs]);

  const closeLetrero = useCallback(() => {
    pausedRef.current = false;
    setLetreroOpen(false);
  }, []);

  const openShop = useCallback(() => {
    if (
      gameOverRef.current ||
      levelCompletedRef.current ||
      portalAbsorbRef.current ||
      mudSinkRef.current !== null ||
      pausedRef.current
    ) {
      return;
    }
    releaseGameplayInputs();
    shopOpenRef.current = true;
    setShopOpen(true);
  }, [releaseGameplayInputs]);

  const closeShop = useCallback(() => {
    shopOpenRef.current = false;
    setShopOpen(false);
  }, []);

  const buyOrEquipWeapon = useCallback((index: number) => {
    const weapon = WEAPONS[index];
    if (!weapon) {
      return;
    }

    // Si es el arma actual, desequipar (volver a la base). La Escopeta (0) es el
    // arma de serie y no se desequipa. Las armas compradas siguen siendo del
    // jugador: desequipar no las borra.
    if (index === weaponRef.current && index !== 0) {
      weaponRef.current = 0;
      setCurrentWeapon(0);
      return;
    }

    const isOwned = ownedWeaponsRef.current[index];
    if (!isOwned) {
      if (coinsRefCount.current < weapon.price) {
        return;
      }
      coinsRefCount.current -= weapon.price;
      setCoins(coinsRefCount.current);

      const nextOwned = [...ownedWeaponsRef.current];
      nextOwned[index] = true;
      ownedWeaponsRef.current = nextOwned;
      setOwnedWeapons(nextOwned);
    }

    weaponRef.current = index;
    setCurrentWeapon(index);
  }, []);

  useEffect(() => {
    let frameId = 0;
    let running = false;
    let pending = false;
    let lastTime = 0;

    if (carriedProgress === null) {
      carriedProgress = {
        coins: coinsRefCount.current,
        ownedWeapons: [...ownedWeaponsRef.current],
        weapon: weaponRef.current,
      };
    }

    if (coinsRefState.current.length === 0) {
      const initialCoins = createLevelCoins(levelRef.current);
      coinsRefState.current = initialCoins;
      setLevelCoins([...initialCoins]);
    }

    const updateView = () => {
      setLives((current) =>
        current === livesRef.current ? current : livesRef.current
      );
      setView({
        cowScreenX: cowXRef.current - cameraXRef.current,
        cowBottom: cowBottomRef.current,
        cameraX: cameraXRef.current,
        now: performance.now() / 1000,
        isMoving:
          isMovingRightRef.current ||
          isMovingLeftRef.current ||
          (levelRef.current === 5 && Math.abs(velocityXRef.current) > 1),
        isGrounded: isGroundedRef.current,
        isSlipping:
          levelRef.current === 5 &&
          isGroundedRef.current &&
          !isMovingRightRef.current &&
          !isMovingLeftRef.current &&
          !inputRef.current.fire &&
          Math.abs(velocityXRef.current) > 1,
      });
    };

    const triggerGameOver = () => {
      if (gameOverRef.current) {
        return;
      }

      gameOverRef.current = true;
      velocityXRef.current = 0;
      velocityYRef.current = 0;
      leftHeldRef.current = false;
      rightHeldRef.current = false;
      isMovingRightRef.current = false;
      isMovingLeftRef.current = false;
      isPressingLeftRef.current = false;
      isPressingRightRef.current = false;
      shopOpenRef.current = false;
      setShopOpen(false);
      setGameOver(true);
      setCowDead(true);
      setBestScore((currentBest) => Math.max(currentBest, scoreRef.current));
    };

    const takeDamage = (): boolean => {
      if (
        gameOverRef.current ||
        levelCompletedRef.current ||
        livesRef.current <= 0
      ) {
        return false;
      }
      const now = performance.now();
      if (
        now < invulnerableUntilRef.current ||
        now - lastDamageAtRef.current < DAMAGE_FRAME_GUARD_MS
      ) {
        return false;
      }
      lastDamageAtRef.current = now;

      livesRef.current = Math.max(0, livesRef.current - 1);
      setLives(livesRef.current);
      invulnerableUntilRef.current = now + INVULNERABILITY_MS;
      setInvulnerableUntil(now + INVULNERABILITY_MS);

      if (livesRef.current <= 0) {
        triggerGameOver();
      }
      return true;
    };

    const loop = (time: number) => {
      pending = false;
      if (!running) {
        return;
      }

      const delta =
        lastTime === 0
          ? 0
          : Math.max(0, Math.min((time - lastTime) / 1000, 0.032));
      lastTime = time;

      if (gameOverRef.current) {
        running = false;
        return;
      }

      // La armería pausa la partida mientras el jugador elige un arma.
      if (shopOpenRef.current) {
        pending = true;
        frameId = requestAnimationFrame(loop);
        return;
      }

      // El menú de configuración/ajustes congela la simulación del nivel.
      if (pausedRef.current) {
        pending = true;
        frameId = requestAnimationFrame(loop);
        return;
      }

      const stunned = cowStunnedRef.current;
      const input = inputRef.current;
      leftHeldRef.current = !stunned && input.left;
      rightHeldRef.current = !stunned && input.right;
      downHeldRef.current = !stunned && input.down;
      if (downHeldRef.current !== divingVisualRef.current) {
        divingVisualRef.current = downHeldRef.current;
        setDivingVisual(downHeldRef.current);
      }
      isMovingRightRef.current = rightHeldRef.current;
      isMovingLeftRef.current = leftHeldRef.current;
      if (stunned) {
        upHeldRef.current = false;
      }
      const rising =
        !stunned &&
        (levelRef.current === 3 || levelRef.current === 4) &&
        upHeldRef.current &&
        !downHeldRef.current;
      if (rising !== risingVisualRef.current) {
        risingVisualRef.current = rising;
        setRisingVisual(rising);
      }

      // Hundimiento de la trampa: la vaquita queda congelada mientras baja.
      if (mudSinkRef.current !== null) {
        leftHeldRef.current = false;
        rightHeldRef.current = false;
        isMovingRightRef.current = false;
        isMovingLeftRef.current = false;
        velocityXRef.current = 0;
        velocityYRef.current = 0;
      }

      const onIceLake =
        levelRef.current === 5 &&
        isGroundedRef.current &&
        isOverIceLake(cowXRef.current, obstaclesRef.current);

      // Persistent directional state: the jump must never cancel horizontal
      // velocity while a direction button is still held. On the level 5 ice,
      // releasing a direction keeps the cow gliding until friction stops her.
      if (isMovingRightRef.current) {
        const baseSpeed = onIceLake
          ? MOVE_SPEED * ICE_LAKE_SPEED_FACTOR
          : !isGroundedRef.current
            ? AIR_MOVE_SPEED
            : MOVE_SPEED;
        velocityXRef.current = baseSpeed;
      } else if (isMovingLeftRef.current) {
        const baseSpeed = onIceLake
          ? MOVE_SPEED * ICE_LAKE_SPEED_FACTOR
          : !isGroundedRef.current
            ? AIR_MOVE_SPEED
            : MOVE_SPEED;
        velocityXRef.current = -baseSpeed;
      } else if (
        levelRef.current === 5 &&
        isGroundedRef.current &&
        !onIceLake &&
        !stunned &&
        mudSinkRef.current === null
      ) {
        const direction = Math.sign(velocityXRef.current);
        const nextSpeed = Math.max(
          0,
          Math.abs(velocityXRef.current) - ICE_FRICTION * delta
        );
        velocityXRef.current = direction * nextSpeed;
      } else {
        velocityXRef.current = 0;
      }

      const velocityX = velocityXRef.current;

      // Movimiento horizontal de la vaquita con colisiÃ³n sÃ³lida contra plataformas.
      // Si camina de lado choca sin traspasar; si cae, aterriza sobre la superficie superior.
      if (velocityX !== 0) {
        const resolved = resolveHorizontalCollision(
          {
            x: cowXRef.current,
            bottom: cowBottomRef.current,
            width: COW_WIDTH,
            height: COW_HEIGHT,
          },
          cowXRef.current + velocityX * delta,
          obstaclesRef.current
        );

        cowXRef.current = Math.max(0, resolved.x);
      }

      if (
        levelRef.current === 5 &&
        isGroundedRef.current &&
        !isOverOpenHole(cowXRef.current, obstaclesRef.current)
      ) {
        const surface = getLevel5GroundSurface(
          cowXRef.current,
          obstaclesRef.current
        );
        if (
          Math.abs(surface - cowBottomRef.current) <=
          ICE_LAKE_STEP_TOLERANCE
        ) {
          cowBottomRef.current = surface;
        }
      }

      const isUnderwater = levelRef.current === 3 || levelRef.current === 4;
      if (isUnderwater) {
        if (downHeldRef.current) {
          underwaterBottomRef.current -= UNDERWATER_VERTICAL_SPEED * delta;
        } else if (upHeldRef.current) {
          underwaterBottomRef.current += UNDERWATER_VERTICAL_SPEED * delta;
        }
        underwaterBottomRef.current = Math.max(
          UNDERWATER_MIN_BOTTOM,
          Math.min(UNDERWATER_MAX_BOTTOM, underwaterBottomRef.current)
        );
        const bob =
          stunned || downHeldRef.current || upHeldRef.current
            ? 0
            : Math.sin(time / 1000 * 1.5) * 3;
        cowBottomRef.current = underwaterBottomRef.current + bob;
        velocityYRef.current = 0;
        isGroundedRef.current = false;
      }

      if (levelRef.current === 3 && !gameOverRef.current && !levelCompletedRef.current) {
        const nowSeconds = time / 1000;

        const aliveCount = urchinsRef.current.length;
        urchinsRef.current = urchinsRef.current.filter(
          (urchin) =>
            !(
              urchin.landed &&
              urchin.expiresAt !== undefined &&
              nowSeconds >= urchin.expiresAt
            )
        );
        if (urchinsRef.current.length !== aliveCount) {
          setUrchins([...urchinsRef.current]);
        }

        if (
          urchinWaveUntilRef.current > 0 &&
          nowSeconds >= urchinWaveUntilRef.current
        ) {
          urchinWaveUntilRef.current = 0;
          nextUrchinEventAtRef.current = nowSeconds + randomBetween(4, 8);
        }

        if (
          urchinWarningRef.current !== null &&
          nowSeconds >= urchinWarningUntilRef.current
        ) {
          urchinZoneRef.current = urchinWarningRef.current;
          urchinWarningRef.current = null;
          setUrchinWarning(null);
          urchinWaveUntilRef.current = nowSeconds + URCHIN_WAVE_SECONDS;
          nextUrchinSpawnAtRef.current = nowSeconds;
        }

        if (
          urchinWarningRef.current === null &&
          urchinWaveUntilRef.current === 0 &&
          nowSeconds >= nextUrchinEventAtRef.current
        ) {
          urchinWarningRef.current = Math.max(
            60,
            cowXRef.current + randomBetween(-120, 220)
          );
          urchinWarningUntilRef.current =
            nowSeconds + URCHIN_WARNING_SECONDS;
          setUrchinWarning(urchinWarningRef.current);
        }

        if (
          urchinWaveUntilRef.current > 0 &&
          nowSeconds >= nextUrchinSpawnAtRef.current
        ) {
          if (urchinsRef.current.length >= 40) {
            urchinsRef.current.shift();
          }
          urchinIdRef.current += 1;
          urchinsRef.current.push({
            id: urchinIdRef.current,
            x: Math.max(
              URCHIN_VISIBLE_SIZE / 2,
              urchinZoneRef.current + randomBetween(-90, 90)
            ),
            bottom: SCREEN_HEIGHT + URCHIN_VISIBLE_SIZE,
            landed: false,
          });
          setUrchins([...urchinsRef.current]);
          nextUrchinSpawnAtRef.current = nowSeconds + URCHIN_SPAWN_INTERVAL;
        }

        let urchinsChanged = false;
        for (const urchin of urchinsRef.current) {
          if (!urchin.landed) {
            urchin.bottom -= URCHIN_FALL_SPEED * delta;
            const stacked = urchinsRef.current.filter(
              (other) =>
                other.landed &&
                other.id !== urchin.id &&
                Math.abs(other.x - urchin.x) < URCHIN_VISIBLE_SIZE * 0.7
            ).length;
            const floor =
              GROUND_HEIGHT +
              URCHIN_VISIBLE_SIZE / 2 +
              stacked * URCHIN_VISIBLE_SIZE * 0.55;
            if (urchin.bottom <= floor) {
              urchin.bottom = floor;
              urchin.landed = true;
              urchin.expiresAt = nowSeconds + URCHIN_LIFETIME_SECONDS;
              urchinsChanged = true;
            }
          }

          if (
            cowXRef.current < urchin.x + URCHIN_VISIBLE_SIZE / 2 &&
            cowXRef.current + COW_WIDTH > urchin.x - URCHIN_VISIBLE_SIZE / 2 &&
            cowBottomRef.current < urchin.bottom + URCHIN_VISIBLE_SIZE / 2 &&
            cowBottomRef.current + COW_HEIGHT >
              urchin.bottom - URCHIN_VISIBLE_SIZE / 2
          ) {
            takeDamage();
          }
        }
        if (urchinsChanged) {
          setUrchins([...urchinsRef.current]);
        }
      }

      if (levelRef.current === 3 && !gameOverRef.current && !levelCompletedRef.current) {
        const nowSeconds = time / 1000;
        let columnsChanged = false;
        const dragon = obstaclesRef.current.find(
          (obstacle) => obstacle.type === 'sea_dragon'
        );
        if (dragon && !dragon.isDead) {
          const diveBottom = GROUND_HEIGHT - DRAGON_BOX_HEIGHT * 0.3;
          const maxDragonBottom = SCREEN_HEIGHT - DRAGON_BOX_HEIGHT - 8;
          const beginDive = () => {
            dragon.dragonState = 'diving';
            dragon.dragonPhaseStartedAt = nowSeconds;
            dragon.dragonPhaseUntil =
              nowSeconds + DRAGON_DIVE_FRAME_SECONDS * 3;
            dragon.dragonFrame = 0;
            dragon.active = false;
            dragon.bottom = diveBottom;
          };

          if (
            dragon.dragonState === 'hidden' &&
            cowXRef.current >= DRAGON_TRIGGER_X
          ) {
            dragon.x = Math.min(
              DRAGON_MAX_X,
              Math.max(DRAGON_TRIGGER_X, cowXRef.current + 420)
            );
            beginDive();
            setBossHp(dragon.health ?? DRAGON_HEALTH);
          }

          if (dragon.dragonState === 'diving') {
            dragon.dragonFrame = Math.min(
              2,
              Math.floor(
                (nowSeconds - dragon.dragonPhaseStartedAt!) /
                  DRAGON_DIVE_FRAME_SECONDS
              )
            );
            if (nowSeconds >= dragon.dragonPhaseUntil!) {
              const emergeMin = Math.max(
                DRAGON_TRIGGER_X,
                cowXRef.current - 180
              );
              const emergeMax = Math.min(
                DRAGON_MAX_X,
                Math.max(emergeMin, cowXRef.current + 460)
              );
              dragon.x = randomBetween(emergeMin, emergeMax);
              dragon.bottom = diveBottom;
              dragon.dragonState = 'emerging';
              dragon.dragonPhaseStartedAt = nowSeconds;
              dragon.dragonPhaseUntil = nowSeconds + DRAGON_EMERGE_SECONDS;
              dragon.dragonFrame = 3;
              dragon.active = true;
            }
          } else if (dragon.dragonState === 'emerging') {
            const surfaceBottom = Math.min(
              GROUND_HEIGHT + DRAGON_BOX_HEIGHT * 0.15,
              maxDragonBottom
            );
            dragon.bottom = Math.min(
              surfaceBottom,
              dragon.bottom + DRAGON_VERTICAL_SPEED * 2 * delta
            );
            if (nowSeconds >= dragon.dragonPhaseUntil!) {
              dragon.bottom = surfaceBottom;
              dragon.dragonState = 'advancing';
              dragon.dragonPhaseStartedAt = nowSeconds;
              dragon.dragonPhaseUntil =
                nowSeconds +
                randomBetween(
                  DRAGON_NEXT_DIVE_MIN_SECONDS,
                  DRAGON_NEXT_DIVE_MAX_SECONDS
                );
            }
          } else if (dragon.dragonState === 'advancing') {
            const dx =
              cowXRef.current +
              COW_WIDTH / 2 -
              (dragon.x + DRAGON_BOX_WIDTH / 2);
            const direction: Facing = dx >= 0 ? 'right' : 'left';
            dragon.facing = direction;
            const step = Math.min(Math.abs(dx), DRAGON_ADVANCE_SPEED * delta);
            dragon.x += (direction === 'right' ? 1 : -1) * step;

            const targetBottom = Math.min(
              maxDragonBottom,
              Math.max(
                GROUND_HEIGHT,
                cowBottomRef.current + DRAGON_BOX_HEIGHT * 0.35
              )
            );
            const dy = targetBottom - dragon.bottom;
            const verticalStep = Math.min(
              Math.abs(dy),
              DRAGON_VERTICAL_SPEED * delta
            );
            dragon.bottom += Math.sign(dy) * verticalStep;
            dragon.dragonFrame =
              4 +
              (Math.floor(
                (nowSeconds - dragon.dragonPhaseStartedAt!) /
                  DRAGON_ADVANCE_FRAME_SECONDS
              ) %
                3);
            if (nowSeconds >= dragon.dragonPhaseUntil!) {
              beginDive();
            }
          }
        }
        for (const column of octopusColumnsRef.current) {
          const overlapsColumnX =
            cowXRef.current + COW_WIDTH >
              column.x - OCTO_HITBOX_HALF_WIDTH &&
            cowXRef.current < column.x + OCTO_HITBOX_HALF_WIDTH;
          const overlapsSolid =
            overlapsColumnX &&
            (cowBottomRef.current + COW_HEIGHT >
              screenHeight - OCTO_SPRITE_HEIGHT + OCTO_GAP_TOLERANCE ||
              cowBottomRef.current <
                OCTO_LOWER_VISUAL_TOP - OCTO_GAP_TOLERANCE);
          if (overlapsSolid && column.solidDamageArmed) {
            if (takeDamage()) {
              column.solidDamageArmed = false;
            }
          } else if (!overlapsSolid) {
            column.solidDamageArmed = true;
          }

          if (nowSeconds >= column.nextShotAt) {
            column.nextShotAt = nowSeconds + OCTO_SHOT_COOLDOWN_SECONDS;
            column.attackUntil = nowSeconds + OCTO_ATTACK_SECONDS;
            column.shotCount += 1;
            columnsChanged = true;

            const dirX = column.shotCount % 2 === 0 ? 1 : -1;
            const spawnBottom = randomBetween(
              OCTO_GAP_BOTTOM + 24,
              OCTO_GAP_TOP - 24
            );
            octopusBallIdRef.current += 1;
            octopusBallsRef.current.push({
              id: octopusBallIdRef.current,
              x: column.x + dirX * OCTO_BALL_SPAWN_OFFSET,
              bottom: spawnBottom,
              vx: dirX * OCTO_BALL_SPEED,
              vy: 0,
              born: nowSeconds,
            });
            setOctopusBalls([...octopusBallsRef.current]);
          }
        }

        if (columnsChanged) {
          setOctopusColumns([...octopusColumnsRef.current]);
        }

        let ballsChanged = false;
        const velocityBeforeBalls = velocityXRef.current;
        const canTakeBallDamage = performance.now() >= invulnerableUntilRef.current;
        for (const ball of octopusBallsRef.current) {
          ball.x += ball.vx * delta;
          ball.bottom += ball.vy * delta;
          const hitX =
            cowXRef.current + 10 < ball.x + OCTO_BALL_HITBOX / 2 &&
            cowXRef.current + COW_WIDTH - 10 >
              ball.x - OCTO_BALL_HITBOX / 2;
          const hitY =
            cowBottomRef.current + 8 < ball.bottom + OCTO_BALL_HITBOX / 2 &&
            cowBottomRef.current + COW_HEIGHT - 8 >
              ball.bottom - OCTO_BALL_HITBOX / 2;
          if (
            hitX &&
            hitY &&
            nowSeconds - ball.born >= OCTO_BALL_ARM_DELAY_SECONDS
          ) {
            if (canTakeBallDamage) {
              takeDamage();
            }
            ball.born = -1000;
            ballsChanged = true;
          }
        }
        if (!gameOverRef.current && !levelCompletedRef.current) {
          velocityXRef.current = velocityBeforeBalls;
        }
        const activeBalls = octopusBallsRef.current
          .filter(
            (ball) =>
              ball.born > 0 &&
              nowSeconds - ball.born < OCTO_BALL_LIFETIME_SECONDS &&
              ball.x > cameraXRef.current - 200 &&
              ball.x < cameraXRef.current + screenWidth + 200
          )
          .slice(-OCTO_MAX_ACTIVE_BALLS);
        if (activeBalls.length !== octopusBallsRef.current.length || ballsChanged) {
          octopusBallsRef.current = activeBalls;
          setOctopusBalls([...activeBalls]);
        }
      }

      // Agua / fosa: cae dentro â†’ Game Over inmediato
      // Meta: tocar la bandera => nivel completado
      if (!gameOverRef.current && !levelCompletedRef.current) {
        for (const obstacle of obstaclesRef.current) {
          if (!obstacle.isGoal) {
            continue;
          }
          if (
            cowXRef.current < obstacle.x + obstacle.width &&
            cowXRef.current + COW_WIDTH > obstacle.x &&
            cowBottomRef.current + COW_HEIGHT > obstacle.bottom &&
            cowBottomRef.current < obstacle.bottom + obstacle.height
          ) {
            levelCompletedRef.current = true;
            setLevelCompleted(true);
          }
        }
      }

      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'water') {
          continue;
        }
        if (
          cowXRef.current < obstacle.x + obstacle.width &&
          cowXRef.current + COW_WIDTH > obstacle.x &&
          cowBottomRef.current + COW_HEIGHT > obstacle.bottom &&
          cowBottomRef.current < obstacle.bottom + obstacle.height
        ) {
          triggerGameOver();
        }
      }

      // Trampa de lodo: se activa al pisar la zona de lodo sobre el suelo.
      // Sobre el tronco la vaquita queda a salvo.
      if (!gameOverRef.current && !levelCompletedRef.current) {
        const cowCenterX = cowXRef.current + COW_WIDTH / 2;

        for (const obstacle of obstaclesRef.current) {
          if (obstacle.type !== 'mud_trap' || obstacle.mudTriggered) {
            continue;
          }

          const insideMud =
            cowCenterX > obstacle.x && cowCenterX < obstacle.x + obstacle.width;
          if (!insideMud) {
            continue;
          }

          const logLeft = getMudLogLeft(obstacle.x, obstacle.width);
          const nearLog =
            cowCenterX >= logLeft - MUD_TRAP_SAFE_MARGIN &&
            cowCenterX <= logLeft + MUD_TRAP_LOG_WIDTH + MUD_TRAP_SAFE_MARGIN;
          const atMudSurface =
            isGroundedRef.current &&
            Math.abs(cowBottomRef.current - GROUND_HEIGHT) <= 4;

          if (nearLog || !atMudSurface) {
            continue;
          }

          obstacle.mudTriggered = true;
          mudSinkRef.current = {
            startedAt: time,
            startBottom: cowBottomRef.current,
            sinkDistance: obstacle.height,
          };
          velocityXRef.current = 0;
          velocityYRef.current = 0;
          setObstacles([...obstaclesRef.current]);
        }
      }

      if (mudSinkCompleteRef.current) {
        mudSinkCompleteRef.current = false;
        const sink = mudSinkRef.current;
        mudSinkRef.current = null;
        if (sink) {
          cowBottomRef.current = sink.startBottom;
          velocityYRef.current = 0;
          isGroundedRef.current = true;
        }
        takeDamage();
      }

      if (!gameOverRef.current && !levelCompletedRef.current) {
        const cowCenterX = cowXRef.current + COW_WIDTH / 2;
        for (let index = 0; index < obstaclesRef.current.length; index++) {
          const trigger = obstaclesRef.current[index];
          if (trigger.type !== 'bat_trigger' || trigger.triggerFired) {
            continue;
          }
          const reachedUpperRoute =
            cowCenterX > trigger.x &&
            cowCenterX < trigger.x + trigger.width &&
            cowBottomRef.current >= trigger.bottom - 12;
          if (!reachedUpperRoute) {
            continue;
          }

          obstaclesRef.current[index] = { ...trigger, triggerFired: true };
          for (let batIndex = 0; batIndex < obstaclesRef.current.length; batIndex++) {
            const bat = obstaclesRef.current[batIndex];
            if (
              bat.type !== 'bat' ||
              bat.batWave !== 1 ||
              bat.active === true
            ) {
              continue;
            }
            obstaclesRef.current[batIndex] = {
              ...bat,
              active: true,
              batAwake: true,
              vx: -BAT_CHASE_SPEED,
              vy: 0,
              facing: 'left',
            };
          }
          setObstacles([...obstaclesRef.current]);
        }
      }

      if (
        chaseStartedRef.current &&
        wave2BatsStartedRef.current &&
        !monsterSpawnedRef.current &&
        !gameOverRef.current &&
        obstaclesRef.current.every(
          (bat) => bat.type !== 'bat' || bat.batWave !== 2
        )
      ) {
        monsterSpawnedRef.current = true;
        chasePhaseRef.current = 'drop';
        chaseDropUntilRef.current = time / 1000 + CHASE_MONSTER_DROP_MS / 1000;
        chaseGraceUntilRef.current = time / 1000 + 2;
        setMonsterPhase('drop');
        setBossHp(BOSS_MAX_HP);

        const monsterId =
          Math.max(0, ...obstaclesRef.current.map((o) => o.id)) + 1;
        obstaclesRef.current.push({
          id: monsterId,
          type: 'chase_monster',
          x: cowXRef.current + 90,
          bottom: GROUND_HEIGHT,
          width: CHASE_MONSTER_WIDTH,
          height: CHASE_MONSTER_HEIGHT,
          scored: false,
          health: CHASE_MONSTER_HP,
          maxHealth: CHASE_MONSTER_HP,
          facing: 'left',
        });
        setObstacles([...obstaclesRef.current]);

        const orb = {
          x: cowXRef.current + 420,
          bottom: GROUND_HEIGHT + 30,
        };
        powerOrbRef.current = orb;
        setPowerOrb(orb);
      }

      if (chasePhaseRef.current === 'drop' && time / 1000 >= chaseDropUntilRef.current) {
        chasePhaseRef.current = 'chase';
        setMonsterPhase('chase');
        nextFireballShotAtRef.current =
          time / 1000 + FIREBALL_FIRST_SHOT_DELAY_MS / 1000;
      }

      if (
        !gameOverRef.current &&
        !levelCompletedRef.current &&
        !chaseStartedRef.current &&
        !monsterSpawnedRef.current
      ) {
        for (let index = 0; index < obstaclesRef.current.length; index++) {
          const trigger = obstaclesRef.current[index];
          if (trigger.type !== 'chase_trigger' || trigger.triggerFired) {
            continue;
          }
          const reachedZone =
            cowXRef.current + COW_WIDTH > trigger.x - 120 &&
            cowXRef.current < trigger.x + trigger.width + 240;
          const leftUpperRoute =
            cowBottomRef.current < UPPER_ROUTE_TOP - 40 ||
            cowXRef.current > UPPER_ROUTE_END_X - 120;
          if (!reachedZone || !leftUpperRoute) {
            continue;
          }

          obstaclesRef.current[index] = { ...trigger, triggerFired: true };
          chaseStartedRef.current = true;
          bossSpawnAtRef.current = 0;
          setObstacles([...obstaclesRef.current]);
        }
      }

      if (
        wave2BatsStartedRef.current &&
        !gameOverRef.current &&
        time / 1000 >= wave2BatNextSpawnAtRef.current
      ) {
        const activeWave2Count = obstaclesRef.current.filter(
          (bat) => bat.type === 'bat' && bat.batWave === 2 && bat.active === true
        ).length;

        if (activeWave2Count < WAVE2_BAT_MAX_ACTIVE) {
          let nextBatIndex = -1;
          for (let batIndex = 0; batIndex < obstaclesRef.current.length; batIndex++) {
            const bat = obstaclesRef.current[batIndex];
            if (
              bat.type !== 'bat' ||
              bat.batWave !== 2 ||
              bat.active === true
            ) {
              continue;
            }
            nextBatIndex = batIndex;
            break;
          }

          if (nextBatIndex >= 0) {
            const spawnX = cowXRef.current + 460;
            const spawnBottom = Math.min(
              GROUND_HEIGHT + 200,
              SCREEN_HEIGHT - BAT_HEIGHT - 14
            );
            obstaclesRef.current[nextBatIndex] = {
              ...obstaclesRef.current[nextBatIndex],
              x: spawnX,
              bottom: spawnBottom,
              batHomeX: spawnX,
              batHomeBottom: spawnBottom,
              active: true,
              batAwake: true,
              vx: -BAT_CHASE_SPEED,
              facing: 'left',
            };
            wave2BatNextSpawnAtRef.current =
              time / 1000 + WAVE2_BAT_SPAWN_INTERVAL_MS / 1000;
            setObstacles([...obstaclesRef.current]);
          }
        }
      }

      if (
        chasePhaseRef.current === 'chase' &&
        !gameOverRef.current &&
        time / 1000 >= chaseGraceUntilRef.current
      ) {
        for (const obstacle of obstaclesRef.current) {
          if (obstacle.type !== 'chase_monster' || obstacle.isDead) {
            continue;
          }
          const dx = cowXRef.current - obstacle.x;
          const rushing =
            (obstacle.chaseRushUntil ?? 0) > time / 1000;
          const rushSpeed = CHASE_SPEED * CHASE_RUSH_SPEED_MULTIPLIER;
          const speed = rushing ? rushSpeed : CHASE_SPEED;
          const cowMoveSign = Math.sign(velocityXRef.current);
          const desiredFacing: Facing = rushing
            ? dx >= 0
              ? 'right'
              : 'left'
            : cowMoveSign > 0
              ? 'right'
              : cowMoveSign < 0
                ? 'left'
                : dx < 0
                  ? 'left'
                  : 'right';
          if (desiredFacing !== obstacle.facing) {
            obstacle.facing = desiredFacing;
          }
          const facingSign = obstacle.facing === 'right' ? 1 : -1;
          const groundBob = Math.max(
            GROUND_HEIGHT,
            GROUND_HEIGHT + Math.sin(time / 1000 * 4) * 6
          );

          if (obstacle.airborne === true) {
            const step = speed * MONSTER_AIR_SPEED_MULTIPLIER * delta;
            obstacle.moving = Math.abs(dx) > step && step > 0;
            if (obstacle.moving) {
              obstacle.x += Math.sign(dx) * step;
            }
            obstacle.vx = Math.sign(dx) * speed * MONSTER_AIR_SPEED_MULTIPLIER;
            obstacle.bottom += (obstacle.vy ?? 0) * delta;
            obstacle.vy = (obstacle.vy ?? 0) - GRAVITY * delta;
            if (obstacle.bottom <= groundBob) {
              obstacle.bottom = groundBob;
              obstacle.vy = 0;
              obstacle.airborne = false;
            }
          } else {
            const step = speed * delta;
            obstacle.moving = Math.abs(dx) > step && step > 0;
            if (obstacle.moving) {
              obstacle.x += Math.sign(dx) * step;
              obstacle.vx = Math.sign(dx) * speed;
            } else {
              obstacle.vx = 0;
            }
            obstacle.bottom = groundBob;

            const approaching =
              (facingSign > 0 && dx > 0) || (facingSign < 0 && dx < 0);
            if (approaching) {
              const frontX =
                obstacle.x + (facingSign > 0 ? obstacle.width : 0);
              for (const hazard of obstaclesRef.current) {
                if (!MONSTER_SPIKE_TYPES.includes(hazard.type)) {
                  continue;
                }
                if (
                  (hazard.type === 'chase_spike' ||
                    hazard.type === 'spike_trap') &&
                  hazard.spikeTrapVisible !== true
                ) {
                  continue;
                }
                const distance = (hazard.x - frontX) * facingSign;
                if (distance > 0 && distance < MONSTER_SPIKE_JUMP_RANGE) {
                  obstacle.airborne = true;
                  obstacle.vy = MONSTER_SPIKE_JUMP_SPEED;
                  break;
                }
              }
            }
          }
          const monsterCenterX = obstacle.x + obstacle.width / 2;
          const cowCenterX = cowXRef.current + COW_WIDTH / 2;
          const shotSign = cowCenterX > monsterCenterX ? 1 : -1;
          const forwardDistance = Math.abs(cowCenterX - monsterCenterX);
          const alignedVertical =
            Math.abs(cowBottomRef.current - obstacle.bottom) <
            FIREBALL_MAX_VERTICAL_GAP;
          const nowSeconds = time / 1000;

          const canShoot =
            forwardDistance > 0 &&
            forwardDistance < FIREBALL_RANGE &&
            alignedVertical;
          obstacle.fireballWindup =
            canShoot && nowSeconds >= nextFireballShotAtRef.current - 0.4;

          if (canShoot && nowSeconds >= nextFireballShotAtRef.current) {
            fireballIdRef.current += 1;
            obstacle.facing = shotSign > 0 ? 'right' : 'left';
            const muzzleX =
              monsterCenterX + shotSign * (obstacle.width / 2 + 12);
            fireballsRef.current.push({
              id: fireballIdRef.current,
              x: muzzleX,
              originX: muzzleX,
              baseY: obstacle.bottom + FIREBALL_SPAWN_OFFSET_Y,
              y: obstacle.bottom + FIREBALL_SPAWN_OFFSET_Y,
              vx: shotSign * FIREBALL_SPEED,
            });
            nextFireballShotAtRef.current =
              nowSeconds + FIREBALL_COOLDOWN_MS / 1000;
            setFireballs([...fireballsRef.current]);
          }
        }
      }

      if (fireballsRef.current.length > 0) {
        const originalCount = fireballsRef.current.length;
        const cowHitbox = cowRect(cowXRef.current, cowBottomRef.current);
        const remainingFireballs: Fireball[] = [];

        for (const fireball of fireballsRef.current) {
          fireball.x += fireball.vx * delta;
          fireball.y =
            fireball.baseY + Math.sin(time / 1000 * 7 + fireball.id) * 8;

          const fireballRect: Rect = {
            x: fireball.x - FIREBALL_HIT_WIDTH / 2,
            bottom: fireball.y - FIREBALL_HIT_HEIGHT / 2,
            width: FIREBALL_HIT_WIDTH,
            height: FIREBALL_HIT_HEIGHT,
          };

          if (aabbOverlap(fireballRect, cowHitbox)) {
            takeDamage();
            continue;
          }

          const outOfRange =
            Math.abs(fireball.x - fireball.originX) > FIREBALL_RANGE;
          const outOfView =
            fireball.x < cameraXRef.current - 400 ||
            fireball.x > cameraXRef.current + screenWidth + 400;
          if (outOfRange || outOfView) {
            continue;
          }
          remainingFireballs.push(fireball);
        }

        fireballsRef.current = remainingFireballs;
        if (remainingFireballs.length !== originalCount) {
          setFireballs([...remainingFireballs]);
        }
      }

      if (
        chasePhaseRef.current === 'defeated' &&
        monsterDefeatAtRef.current > 0 &&
        time / 1000 - monsterDefeatAtRef.current > 0.5
      ) {
        monsterDefeatAtRef.current = 0;
        fireballsRef.current = [];
        setFireballs([]);
        obstaclesRef.current = obstaclesRef.current.filter(
          (o) => o.type !== 'chase_monster'
        );
        setObstacles([...obstaclesRef.current]);
      }

      if (chaseStartedRef.current && !gameOverRef.current) {
        for (const obstacle of obstaclesRef.current) {
          if (obstacle.type !== 'chase_spike') {
            continue;
          }
          const dx = obstacle.x - cowXRef.current;
          if (dx > 300 || dx < -obstacle.width - 60) {
            continue;
          }
          if (obstacle.trapTriggerTime === undefined) {
            obstacle.trapTriggerTime = time / 1000;
            setObstacles([...obstaclesRef.current]);
          } else if (
            !obstacle.spikeTrapVisible &&
            time / 1000 - obstacle.trapTriggerTime >= CHASE_SPIKE_WARNING_MS / 1000
          ) {
            obstacle.spikeTrapVisible = true;
            setObstacles([...obstaclesRef.current]);
          }
        }
      }

      // Portal: al tocarlo, absorbe a la vaquita y la lleva al siguiente nivel.
      if (!gameOverRef.current && !portalAbsorbRef.current) {
        for (const obstacle of obstaclesRef.current) {
          if (obstacle.type !== 'portal' || obstacle.portalLocked) {
            continue;
          }
          const touchesPortal =
            cowXRef.current < obstacle.x + obstacle.width &&
            cowXRef.current + COW_WIDTH > obstacle.x &&
            cowBottomRef.current < obstacle.bottom + obstacle.height &&
            cowBottomRef.current + COW_HEIGHT > obstacle.bottom;

          if (!touchesPortal) {
            continue;
          }

          portalAbsorbRef.current = true;
          velocityXRef.current = 0;
          velocityYRef.current = 0;
          leftHeldRef.current = false;
          rightHeldRef.current = false;
          isMovingRightRef.current = false;
          isMovingLeftRef.current = false;
          isPressingLeftRef.current = false;
          isPressingRightRef.current = false;
          setPortalAbsorb({
            startedAt: performance.now() / 1000,
            portalX: obstacle.x,
            portalBottom: obstacle.bottom,
            portalWidth: obstacle.width,
            portalHeight: obstacle.height,
          });
          break;
        }
      }

      if (
        levelRef.current === 4 &&
        level4PhaseRef.current === 'run' &&
        !gameOverRef.current &&
        !portalAbsorbRef.current
      ) {
        for (const portal of level4PortalsRef.current) {
          if (
            cowXRef.current < portal.x + LEVEL4_PORTAL_SIZE &&
            cowXRef.current + COW_WIDTH > portal.x &&
            cowBottomRef.current < portal.bottom + LEVEL4_PORTAL_SIZE &&
            cowBottomRef.current + COW_HEIGHT > portal.bottom
          ) {
            portalAbsorbRef.current = true;
            velocityXRef.current = 0;
            velocityYRef.current = 0;
            leftHeldRef.current = false;
            rightHeldRef.current = false;
            isMovingRightRef.current = false;
            isMovingLeftRef.current = false;
            isPressingLeftRef.current = false;
            isPressingRightRef.current = false;
            pendingPortalKindRef.current = portal.kind;
            setPortalAbsorb({
              startedAt: performance.now() / 1000,
              portalX: portal.x,
              portalBottom: portal.bottom,
              portalWidth: LEVEL4_PORTAL_SIZE,
              portalHeight: LEVEL4_PORTAL_SIZE,
            });
            break;
          }
        }
      }

      if (
        levelRef.current === 4 &&
        level4PhaseRef.current === 'boss' &&
        bossDefeatedRef.current &&
        level5PortalRef.current &&
        !gameOverRef.current &&
        !portalAbsorbRef.current
      ) {
        const portal = level5PortalRef.current;
        if (
          cowXRef.current < portal.x + LEVEL4_PORTAL_SIZE &&
          cowXRef.current + COW_WIDTH > portal.x &&
          cowBottomRef.current < portal.bottom + LEVEL4_PORTAL_SIZE &&
          cowBottomRef.current + COW_HEIGHT > portal.bottom
        ) {
          portalAbsorbRef.current = true;
          velocityXRef.current = 0;
          velocityYRef.current = 0;
          leftHeldRef.current = false;
          rightHeldRef.current = false;
          isMovingRightRef.current = false;
          isMovingLeftRef.current = false;
          pendingPortalKindRef.current = 'level5';
          setPortalAbsorb({
            startedAt: performance.now() / 1000,
            portalX: portal.x,
            portalBottom: portal.bottom,
            portalWidth: LEVEL4_PORTAL_SIZE,
            portalHeight: LEVEL4_PORTAL_SIZE,
          });
        }
      }

      if (
        levelRef.current === 4 &&
        level4PhaseRef.current !== 'sea' &&
        !gameOverRef.current &&
        !shopOpenRef.current
      ) {
        const cowCenterX = cowXRef.current + COW_WIDTH / 2;
        const cowCenterBottom = cowBottomRef.current + COW_HEIGHT / 2;
        const levelWidth = getLevelConfig(levelRef.current).width;
        for (const bird of birdsRef.current) {
          const birdCenterX = bird.x + BIRD_WIDTH / 2;
          const birdCenterBottom = bird.bottom + BIRD_HEIGHT / 2;

          if (bird.state === 'patrol') {
            if (
              Math.abs(birdCenterX - cowCenterX) < BIRD_CHASE_TRIGGER_X &&
              Math.abs(birdCenterBottom - cowCenterBottom) <
                BIRD_CHASE_TRIGGER_Y
            ) {
              bird.state = 'chase';
              continue;
            }
            const nextX =
              bird.x +
              BIRD_SPEED * delta * (bird.facing === 'right' ? 1 : -1);
            if (bird.facing === 'right' && nextX > bird.maxX) {
              bird.x = bird.maxX - (nextX - bird.maxX);
              bird.facing = 'left';
            } else if (bird.facing === 'left' && nextX < bird.minX) {
              bird.x = bird.minX + (bird.minX - nextX);
              bird.facing = 'right';
            } else {
              bird.x = nextX;
            }
            continue;
          }

          const dx = cowCenterX - birdCenterX;
          const dy = cowCenterBottom - birdCenterBottom;
          const distance = Math.hypot(dx, dy) || 1;
          const step = BIRD_CHASE_SPEED * delta;
          bird.x = Math.max(
            0,
            Math.min(levelWidth - BIRD_WIDTH, bird.x + (dx / distance) * step)
          );
          bird.bottom = Math.max(
            UNDERWATER_MIN_BOTTOM,
            Math.min(
              UNDERWATER_MAX_BOTTOM,
              bird.bottom + (dy / distance) * step
            )
          );
          bird.facing = dx >= 0 ? 'right' : 'left';
          if (Math.abs(dx) > BIRD_CHASE_GIVE_UP_X) {
            bird.state = 'patrol';
          }
        }
        setBirds([...birdsRef.current]);
      }

      if (
        levelRef.current === 4 &&
        level4PhaseRef.current !== 'sea' &&
        !gameOverRef.current &&
        !cowStunnedRef.current &&
        !portalAbsorbRef.current
      ) {
        const cowLeft = cowXRef.current;
        const cowRight = cowLeft + COW_WIDTH;
        const cowBottom = cowBottomRef.current;
        for (const bird of birdsRef.current) {
          const hitLeft = bird.x + (BIRD_WIDTH - BIRD_HITBOX_WIDTH) / 2;
          const hitBottom = bird.bottom + (BIRD_HEIGHT - BIRD_HITBOX_HEIGHT) / 2;
          if (
            cowRight > hitLeft &&
            cowLeft < hitLeft + BIRD_HITBOX_WIDTH &&
            cowBottom + COW_HEIGHT > hitBottom &&
            cowBottom < hitBottom + BIRD_HITBOX_HEIGHT
          ) {
            takeDamage();
            break;
          }
        }
      }

      if (
        levelRef.current === 4 &&
        level4PhaseRef.current === 'run' &&
        lightningActiveRef.current &&
        lightningXRef.current !== null &&
        !lightningStrikeHitRef.current &&
        !cowStunnedRef.current &&
        !gameOverRef.current &&
        !portalAbsorbRef.current
      ) {
        const coverScale = Math.max(
          screenWidth / STORM_CANVAS_WIDTH,
          screenHeight / STORM_CANVAS_HEIGHT
        );
        const offsetX = (screenWidth - STORM_CANVAS_WIDTH * coverScale) / 2;
        const offsetY = (screenHeight - STORM_CANVAS_HEIGHT * coverScale) / 2;
        const cowCenterX = cowXRef.current - cameraXRef.current + COW_WIDTH / 2;
        const cowCenterY =
          screenHeight - (cowBottomRef.current + COW_HEIGHT / 2);
        const touchesBolt = STORM_BOLT_ZONES.some((zone) => {
          const left = offsetX + zone.x * coverScale;
          const top = offsetY + zone.y * coverScale;
          return (
            cowCenterX > left - STORM_HIT_TOLERANCE &&
            cowCenterX < left + zone.width * coverScale + STORM_HIT_TOLERANCE &&
            cowCenterY > top - STORM_HIT_TOLERANCE &&
            cowCenterY < top + zone.height * coverScale + STORM_HIT_TOLERANCE
          );
        });
        if (touchesBolt && takeDamage()) {
          lightningStrikeHitRef.current = true;
          triggerStun();
        }
      }

      if (
        levelRef.current === 4 &&
        level4PhaseRef.current === 'boss' &&
        !gameOverRef.current &&
        !portalAbsorbRef.current
      ) {
        const nowMs = performance.now();
        if (orbBoostUntilRef.current !== 0 && nowMs >= orbBoostUntilRef.current) {
          orbBoostUntilRef.current = 0;
          setOrbBoostActive(false);
        }

        const boss = gargoyleRef.current;
        if (boss && boss.health > 0) {
          if (boss.respawnAt !== undefined && nowMs / 1000 >= boss.respawnAt) {
            boss.x = Math.max(
              PLAYER_START_X,
              Math.min(LEVEL4_WIDTH - GARGOYLE_WIDTH, boss.respawnX ?? boss.x)
            );
            boss.bottom = Math.max(
              UNDERWATER_MIN_BOTTOM,
              Math.min(UNDERWATER_MAX_BOTTOM, cowBottomRef.current)
            );
            boss.respawnAt = undefined;
            boss.respawnX = undefined;
            boss.vanished = false;
          }
          if (boss.vanished === true) {
            setGargoyle({ ...boss });
          } else {
          const cowCenterX = cowXRef.current + COW_WIDTH / 2;
          const bossCenterX = boss.x + GARGOYLE_WIDTH / 2;
          const direction = cowCenterX < bossCenterX ? -1 : 1;
          boss.x = Math.max(
            PLAYER_START_X,
            Math.min(LEVEL4_WIDTH - GARGOYLE_WIDTH, boss.x + direction * GARGOYLE_SPEED * delta)
          );
          const targetBottom = cowBottomRef.current + Math.sin((time / 1000) * 2) * 18;
          const bottomDiff = targetBottom - boss.bottom;
          const bottomStep =
            Math.sign(bottomDiff) *
            Math.min(Math.abs(bottomDiff), GARGOYLE_VERTICAL_SPEED * delta);
          boss.bottom = Math.max(
            UNDERWATER_MIN_BOTTOM,
            Math.min(UNDERWATER_MAX_BOTTOM, boss.bottom + bottomStep)
          );

          const bossRect = {
            x: boss.x + (GARGOYLE_WIDTH - GARGOYLE_HITBOX_WIDTH) / 2,
            bottom: boss.bottom + (GARGOYLE_HEIGHT - GARGOYLE_HITBOX_HEIGHT) / 2,
            width: GARGOYLE_HITBOX_WIDTH,
            height: GARGOYLE_HITBOX_HEIGHT,
          };
          if (
            !cowStunnedRef.current &&
            aabbOverlap(
              {
                x: cowXRef.current,
                bottom: cowBottomRef.current,
                width: COW_WIDTH,
                height: COW_HEIGHT,
              },
              bossRect
            )
          ) {
            takeDamage();
          }

          const remainingBullets: Bullet[] = [];
          for (const bullet of bulletsRef.current) {
            const bulletRect = {
              x: bullet.x - bullet.width / 2,
              bottom: bullet.y - bullet.height / 2,
              width: bullet.width,
              height: bullet.height,
            };
            if (aabbOverlap(bulletRect, bossRect)) {
              const weapon = WEAPONS[weaponRef.current] ?? WEAPONS[0];
              const multiplier =
                orbBoostUntilRef.current > nowMs ? BLUE_ORB_DAMAGE_MULTIPLIER : 1;
              boss.health = Math.max(0, boss.health - weapon.damage * multiplier);
              boss.lastHitAt = nowMs / 1000;
              setBossHp(boss.health);
              deathEffectIdRef.current += 1;
              deathEffectsRef.current.push({
                id: deathEffectIdRef.current,
                x: boss.x + GARGOYLE_WIDTH / 2,
                y: boss.bottom + GARGOYLE_HEIGHT / 2,
                born: nowMs / 1000,
              });
              if (boss.health <= 0) {
                bossDefeatedRef.current = true;
                setBossDefeated(true);
                gargoyleRef.current = null;
                setGargoyle(null);
                setBossHp(0);
                const portal = {
                  x: boss.x + GARGOYLE_WIDTH / 2 - LEVEL4_PORTAL_SIZE / 2,
                  bottom: boss.bottom - LEVEL4_PORTAL_SIZE / 2,
                };
                level5PortalRef.current = portal;
                setLevel5Portal(portal);
                scoreRef.current += 20;
                setScore(scoreRef.current);
                coinsRefCount.current += 25;
                setCoins(coinsRefCount.current);
              } else {
                const bossCenterX = boss.x + GARGOYLE_WIDTH / 2;
                const cowCenterX = cowXRef.current + COW_WIDTH / 2;
                const desiredX =
                  bossCenterX >= cowCenterX
                    ? cowXRef.current - GARGOYLE_WIDTH - 28
                    : cowXRef.current + COW_WIDTH + 28;
                boss.respawnX = Math.max(
                  PLAYER_START_X,
                  Math.min(LEVEL4_WIDTH - GARGOYLE_WIDTH, desiredX)
                );
                boss.respawnAt = nowMs / 1000 + BOSS_TELEPORT_VANISH_SECONDS;
                boss.vanished = true;
              }
            } else {
              remainingBullets.push(bullet);
            }
          }
          if (remainingBullets.length !== bulletsRef.current.length) {
            bulletsRef.current = remainingBullets;
            setBullets([...remainingBullets]);
          }
          if (gargoyleRef.current && gargoyleRef.current.health > 0) {
            setGargoyle({ ...gargoyleRef.current });
          }
          }
        }

        if (!bossDefeatedRef.current) {
          if (nowMs >= nextBlueOrbAtRef.current) {
            nextBlueOrbAtRef.current = nowMs + BLUE_ORB_SPAWN_MS;
            blueOrbIdRef.current += 1;
            blueOrbsRef.current.push({
              id: blueOrbIdRef.current,
              x: Math.max(PLAYER_START_X, cowXRef.current + randomBetween(220, 520)),
              bottom: randomBetween(UNDERWATER_MIN_BOTTOM, UNDERWATER_MAX_BOTTOM),
            });
            setBlueOrbs([...blueOrbsRef.current]);
          }
          const remainingOrbs: BlueOrb[] = [];
          for (const orb of blueOrbsRef.current) {
            const collected =
              cowXRef.current + COW_WIDTH > orb.x &&
              cowXRef.current < orb.x + BLUE_ORB_SIZE &&
              cowBottomRef.current + COW_HEIGHT > orb.bottom &&
              cowBottomRef.current < orb.bottom + BLUE_ORB_SIZE;
            if (collected) {
              orbBoostUntilRef.current = nowMs + BLUE_ORB_BOOST_MS;
              setOrbBoostActive(true);
            } else {
              remainingOrbs.push(orb);
            }
          }
          if (remainingOrbs.length !== blueOrbsRef.current.length) {
            blueOrbsRef.current = remainingOrbs;
            setBlueOrbs([...remainingOrbs]);
          }
        }
      }

      if (gameOverRef.current) {
        updateView();
        running = false;
        return;
      }

      if (!isUnderwater && isGroundedRef.current) {
        const overOpenHole = isOverOpenHole(
          cowXRef.current,
          obstaclesRef.current
        );
        const supportBottom = overOpenHole
          ? 0
          : Math.max(
              getTerrainSupport(cowXRef.current, COW_WIDTH, terrainRef.current),
              getCowGroundSupport(
                cowXRef.current,
                cowBottomRef.current,
                obstaclesRef.current
              ),
              levelRef.current === 5
                ? getLevel5GroundSurface(
                    cowXRef.current,
                    obstaclesRef.current
                  )
                : 0
            );

        if (
          supportBottom >= cowBottomRef.current - 2 &&
          supportBottom <= cowBottomRef.current + 2
        ) {
          cowBottomRef.current = supportBottom;
          velocityYRef.current = 0;
        } else {
          isGroundedRef.current = false;
          platformExitRef.current = {
            top: cowBottomRef.current,
            until: time / 1000 + 0.25,
          };
        }
      }

      if (!isUnderwater && !isGroundedRef.current) {
        if (velocityYRef.current === 0) {
          velocityYRef.current = -1;
        }
        const previousBottom = cowBottomRef.current;
        const isApex =
          Math.abs(velocityYRef.current) <= APEX_VELOCITY_THRESHOLD;
        const gravity = isApex
          ? GRAVITY * APEX_GRAVITY_FACTOR
          : GRAVITY;

        velocityYRef.current = Math.max(
          velocityYRef.current - gravity * delta,
          -MAX_FALL_SPEED
        );

        let nextBottom = previousBottom + velocityYRef.current * delta;
        let landingBottom: number | null = null;
        const overOpenHole = isOverOpenHole(
          cowXRef.current,
          obstaclesRef.current
        );

        if (velocityYRef.current <= 0) {
          // Check terrain support (platforms)
          for (const segment of terrainRef.current) {
            if (segment.kind === 'hole' || overOpenHole) {
              continue;
            }

            if (!hasHorizontalOverlap(cowXRef.current, COW_WIDTH, segment, 6)) {
              continue;
            }

            const segmentTop = segment.bottom;
            const exitingPlatform =
              platformExitRef.current !== null &&
              time / 1000 < platformExitRef.current.until &&
              Math.abs(segmentTop - platformExitRef.current.top) < 1;
            if (exitingPlatform) {
              continue;
            }

            if (
              previousBottom >= segmentTop - 6 &&
              nextBottom < segmentTop - 2
            ) {
              if (landingBottom === null || segmentTop > landingBottom) {
                landingBottom = segmentTop;
              }
            }
          }

          // Check obstacle/crate support for landing
          for (const obstacle of obstaclesRef.current) {
            if (
              !SOLID_BLOCKING_TYPES.includes(obstacle.type) ||
              obstacle.type === 'spines_barrier' ||
              isVanishedObstacle(obstacle) ||
              !hasHorizontalOverlap(
                cowXRef.current,
                COW_WIDTH,
                getObstacleCollisionRect(obstacle),
                6
              )
            ) {
              continue;
            }

            const obstacleTop = obstacle.bottom + obstacle.height;
            const exitingPlatform =
              platformExitRef.current !== null &&
              time / 1000 < platformExitRef.current.until &&
              Math.abs(obstacleTop - platformExitRef.current.top) < 1;
            if (exitingPlatform) {
              continue;
            }

            if (
              previousBottom >= obstacleTop - 6 &&
              nextBottom < obstacleTop - 2
            ) {
              if (landingBottom === null || obstacleTop > landingBottom) {
                landingBottom = obstacleTop;
              }
            }
          }

          const groundSurface = getLevel5GroundSurface(
            cowXRef.current,
            obstaclesRef.current
          );
          if (nextBottom <= groundSurface && !overOpenHole) {
            if (landingBottom === null || groundSurface > landingBottom) {
              landingBottom = groundSurface;
            }
          }

          if (landingBottom !== null) {
            nextBottom = landingBottom;
            velocityYRef.current = 0;
            isGroundedRef.current = true;
            jumpCountRef.current = 0;
          }
        }

        if (overOpenHole && nextBottom < HOLE_DEATH_BOTTOM) {
          nextBottom = HOLE_DEATH_BOTTOM;
          velocityYRef.current = 0;
        }

        cowBottomRef.current = nextBottom;
      }

      if (!gameOverRef.current && !levelCompletedRef.current) {
        const nowSeconds = performance.now() / 1000;
        const cowCenterX = cowXRef.current + COW_WIDTH / 2;
        for (const obstacle of obstaclesRef.current) {
          if (obstacle.type !== 'ice_lake') {
            continue;
          }
          const stage = obstacle.iceStage ?? 0;
          const onSurface =
            isGroundedRef.current &&
            Math.abs(cowBottomRef.current - ICE_LAKE_SURFACE) <= 4 &&
            cowCenterX >= obstacle.x &&
            cowCenterX <= obstacle.x + obstacle.width;

          if (stage === 0 && onSurface && Math.abs(velocityX) > 1) {
            obstacle.iceStage = 1;
            obstacle.iceStageUntil = nowSeconds + ICE_LAKE_STAGE_1_SECONDS;
            setObstacles([...obstaclesRef.current]);
          } else if (
            stage === 1 &&
            nowSeconds >= (obstacle.iceStageUntil ?? 0)
          ) {
            obstacle.iceStage = 2;
            obstacle.iceStageUntil = nowSeconds + ICE_LAKE_STAGE_2_SECONDS;
            setObstacles([...obstaclesRef.current]);
          } else if (
            stage === 2 &&
            nowSeconds >= (obstacle.iceStageUntil ?? 0)
          ) {
            obstacle.iceStage = 3;
            setObstacles([...obstaclesRef.current]);
          }
        }
      }

      if (!gameOverRef.current && !levelCompletedRef.current) {
        const cowCenterX = cowXRef.current + COW_WIDTH / 2;
        for (const obstacle of obstaclesRef.current) {
          if (
            obstacle.type !== 'hole_trap' ||
            obstacle.holeOpen === true ||
            !isGroundedRef.current ||
            Math.abs(cowBottomRef.current - GROUND_HEIGHT) > 4 ||
            cowCenterX < obstacle.x ||
            cowCenterX > obstacle.x + obstacle.width
          ) {
            continue;
          }

          obstacle.holeOpen = true;
          obstacle.holeOpenedAt = time / 1000;
          isGroundedRef.current = false;
          velocityYRef.current = 0;
          platformExitRef.current = {
            top: GROUND_HEIGHT,
            until: time / 1000 + 0.4,
          };
          setObstacles([...obstaclesRef.current]);
          break;
        }
      }

      if (!gameOverRef.current) {
        const cowCenterX = cowXRef.current + COW_WIDTH / 2;
        for (const obstacle of obstaclesRef.current) {
          const openHole =
            obstacle.type === 'hole_trap' && obstacle.holeOpen === true;
          const brokenIce =
            obstacle.type === 'ice_lake' && (obstacle.iceStage ?? 0) >= 3;
          if (!openHole && !brokenIce) {
            continue;
          }
          if (
            cowCenterX >= obstacle.x &&
            cowCenterX <= obstacle.x + obstacle.width &&
            cowBottomRef.current <= HOLE_DEATH_BOTTOM
          ) {
            if (holeDeathPendingAtRef.current === null) {
              holeDeathPendingAtRef.current = performance.now() / 1000;
            }
          }
        }

        if (
          holeDeathPendingAtRef.current !== null &&
          performance.now() / 1000 - holeDeathPendingAtRef.current >=
            HOLE_DEATH_DELAY_SECONDS
        ) {
          triggerGameOver();
        }
      }

      if (
        chaseStartedRef.current &&
        !wave2BatsStartedRef.current &&
        !gameOverRef.current
      ) {
        const onMainFloor =
          isGroundedRef.current &&
          Math.abs(cowBottomRef.current - GROUND_HEIGHT) <= 2;
        if (onMainFloor) {
          bossSpawnAtRef.current = time / 1000;
          wave2BatsStartedRef.current = true;
          wave2BatNextSpawnAtRef.current = time / 1000;
        }
      }

      if (powerOrbRef.current && !cowEmpoweredRef.current) {
        const orb = powerOrbRef.current;
        const orbRect: Rect = {
          x: orb.x - POWER_ORB_SIZE / 2,
          bottom: orb.bottom - POWER_ORB_SIZE / 2,
          width: POWER_ORB_SIZE,
          height: POWER_ORB_SIZE,
        };
        if (aabbOverlap(cowRect(cowXRef.current, cowBottomRef.current), orbRect)) {
          cowEmpoweredRef.current = true;
          setCowEmpowered(true);
          powerOrbRef.current = null;
          setPowerOrb(null);
        }
      }

      const spawnSlimeTrail = (x: number, bottom: number) => {
        const tooClose = obstaclesRef.current.some(
          (o) => o.type === 'slime' && Math.abs(o.x - x) < SLIME_WIDTH * 0.8
        );
        if (tooClose) {
          return;
        }
        slimeIdRef.current += 1;
        obstaclesRef.current.push({
          id: slimeIdRef.current,
          type: 'slime',
          x,
          bottom,
          width: SLIME_WIDTH,
          height: SLIME_HEIGHT,
          scored: true,
          spawnedAt: time / 1000,
        });
        setObstacles([...obstaclesRef.current]);
      };

      // Patrol enemies horizontally with strict AABB collision and gravity.
      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'enemy') {
          continue;
        }

        const baseSpeed = obstacle.speed ?? ENEMY_SPEED;
        if (obstacle.vx === undefined) {
          obstacle.vx = obstacle.facing === 'left' ? -baseSpeed : baseSpeed;
        }

        if (obstacle.startX === undefined) {
          obstacle.startX = obstacle.x;
        }
        if (obstacle.range === undefined) {
          obstacle.range = obstacle.bossConfig ? ENEMY_PATROL_RANGE * 2 : ENEMY_PATROL_RANGE;
        }

        // LÃ³gica de patrullaje independiente basada en coordenadas fijas de inicio y rango
        const minX = obstacle.startX - obstacle.range;
        const maxX = obstacle.startX + obstacle.range;

        if (obstacle.respawnAt !== undefined && time / 1000 >= obstacle.respawnAt) {
          obstacle.x = Math.max(
            minX,
            Math.min(maxX - obstacle.width, obstacle.respawnX ?? obstacle.x)
          );
          obstacle.vanished = false;
          obstacle.respawnAt = undefined;
          obstacle.respawnX = undefined;
          const cowIsLeft =
            cowXRef.current + COW_WIDTH / 2 < obstacle.x + obstacle.width / 2;
          obstacle.facing = cowIsLeft ? 'left' : 'right';
          obstacle.vx = cowIsLeft ? -Math.abs(baseSpeed) : Math.abs(baseSpeed);
          setObstacles([...obstaclesRef.current]);
        }

        if (obstacle.vanished === true) {
          continue;
        }

        const isArenaBoss =
          obstacle.isBoss === true || obstacle.bossConfig !== undefined;

        // Movimiento horizontal con colisiÃ³n sÃ³lida contra plataformas.
        // El monstruo no puede atravesar cajas ni plataformas: rebota al chocar.
        const airMultiplier =
          obstacle.airborne === true || (obstacle.vy ?? 0) > 0
            ? ENEMY_JUMP_AIR_SPEED_MULTIPLIER
            : 1;
        let nextEnemyX = obstacle.x + obstacle.vx * airMultiplier * delta;

        // LÃ­mites de patrulla: se aplican sobre la posiciÃ³n destino para que
        // nunca se teletransporte al otro lado de un bloque.
        if (nextEnemyX <= minX) {
          nextEnemyX = minX + 1;
          obstacle.vx = Math.abs(baseSpeed);
        } else if (nextEnemyX >= maxX) {
          nextEnemyX = maxX - 1;
          obstacle.vx = -Math.abs(baseSpeed);
        }

        const resolvedEnemy = resolveHorizontalCollision(
          {
            x: obstacle.x,
            bottom: obstacle.bottom,
            width: obstacle.width,
            height: obstacle.height,
          },
          nextEnemyX,
          obstaclesRef.current,
          obstacle.id
        );

        obstacle.x = Math.max(0, resolvedEnemy.x);

        // LÃ­mites del mundo izquierdo
        if (obstacle.x <= 0) {
          obstacle.x = 4;
          obstacle.vx = Math.abs(baseSpeed);
        }

        if (resolvedEnemy.blockedRight && obstacle.vx > 0) {
          obstacle.vx = -Math.abs(obstacle.vx);
        } else if (resolvedEnemy.blockedLeft && obstacle.vx < 0) {
          obstacle.vx = Math.abs(obstacle.vx);
        }

        if (Math.abs(obstacle.vx ?? 0) > 1) {
          obstacle.facing = obstacle.vx < 0 ? 'left' : 'right';
        }
        if (obstacle.bossConfig) {
          obstacle.bossConfig.vx = obstacle.vx;
        }

        const isJumpingMonster = !obstacle.isBoss && !obstacle.bossConfig;
        const terrainBottom = getTerrainSupport(
          obstacle.x,
          obstacle.width,
          terrainRef.current
        );
        const supportBottom = isJumpingMonster
          ? terrainBottom
          : Math.max(
              terrainBottom,
              getSupportBottom(
                obstacle.x,
                obstacle.width,
                obstacle.bottom,
                obstaclesRef.current
              )
            );

        // El monstruo morado avanza dando saltos mientras patrulla.
        if (isJumpingMonster) {
          obstacle.enemyJumpTimer = Math.max(
            0,
            (obstacle.enemyJumpTimer ?? 0.3) - delta
          );
          const resting =
            obstacle.bottom <= supportBottom + 0.5 && (obstacle.vy ?? 0) <= 0;
          const nearSolid = obstaclesRef.current.some(
            (solid) =>
              SOLID_BLOCKING_TYPES.includes(solid.type) &&
              !isVanishedObstacle(solid) &&
              solid.type !== 'spines_barrier' &&
              solid.bottom <= GROUND_HEIGHT + 2 &&
              solid.bottom + solid.height > GROUND_HEIGHT + 10 &&
              solid.x < obstacle.x + obstacle.width + 60 &&
              solid.x + solid.width > obstacle.x - 60
          );
          if (
            resting &&
            !nearSolid &&
            obstacle.enemyJumpTimer <= 0 &&
            Math.abs(obstacle.vx ?? 0) > 1
          ) {
            obstacle.vy = ENEMY_JUMP_SPEED;
            obstacle.airborne = true;
            spawnSlimeTrail(
              obstacle.facing === 'right'
                ? obstacle.x - SLIME_WIDTH + 6
                : obstacle.x + obstacle.width - 6,
              GROUND_HEIGHT
            );
            obstacle.enemyJumpTimer = randomBetween(
              ENEMY_JUMP_INTERVAL_MIN,
              ENEMY_JUMP_INTERVAL_MAX
            );
          }
        }

        const rising = (obstacle.vy ?? 0) > 0;
        const landOnSurface = (surface: number) => {
          if (obstacle.airborne === true && !isArenaBoss) {
            spawnSlimeTrail(
              obstacle.facing === 'right'
                ? obstacle.x - SLIME_WIDTH + 6
                : obstacle.x + obstacle.width - 6,
              GROUND_HEIGHT
            );
          }
          obstacle.bottom = surface;
          obstacle.vy = 0;
          obstacle.airborne = false;
        };

        if (!rising && obstacle.bottom <= supportBottom + 0.5) {
          landOnSurface(supportBottom);
        } else {
          const vy = (obstacle.vy ?? 0) - GRAVITY * delta;
          obstacle.vy = Math.max(vy, -MAX_FALL_SPEED);
          obstacle.bottom += obstacle.vy * delta;
          if (obstacle.bottom <= supportBottom && obstacle.vy <= 0) {
            landOnSurface(supportBottom);
          }
        }
      }

      if (obstaclesRef.current.some((o) => o.type === 'slime')) {
        const before = obstaclesRef.current.length;
        obstaclesRef.current = obstaclesRef.current.filter(
          (o) =>
            o.type !== 'slime' ||
            time / 1000 - (o.spawnedAt ?? time / 1000) < SLIME_LIFETIME
        );
        if (obstaclesRef.current.length !== before) {
          setObstacles([...obstaclesRef.current]);
        }
      }

      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'bat' || obstacle.active !== true) {
          continue;
        }

        const batSpeed = BAT_CHASE_SPEED + (obstacle.id % 3) * 20;
        if (obstacle.batAwake !== true) {
          const homeX = obstacle.batHomeX ?? obstacle.x;
          const homeBottom = obstacle.batHomeBottom ?? obstacle.bottom;
          const phase = time / 1000 + obstacle.id;
          obstacle.x = Math.max(0, homeX + Math.sin(phase * 0.9) * 45);
          obstacle.bottom = homeBottom + Math.sin(phase * 2.2) * 12;
          obstacle.facing = Math.cos(phase * 0.9) < 0 ? 'left' : 'right';
          continue;
        }

        const targetX = cowXRef.current + COW_WIDTH / 2 - obstacle.width / 2;
        const hoverWave = Math.sin(time / 1000 * 4 + obstacle.id) * 6;
        const hoverOffset =
          obstacle.batWave === 2 ? WAVE2_BAT_HOVER_OFFSET : BAT_CHASE_OFFSET_Y;
        const targetBottom = cowBottomRef.current + hoverOffset + hoverWave;
        const deltaX = targetX - obstacle.x;
        const deltaY = targetBottom - obstacle.bottom;
        const distance = Math.hypot(deltaX, deltaY);
        if (distance < 1) {
          continue;
        }

        const step = Math.min(batSpeed * delta, distance);
        obstacle.x = Math.max(0, obstacle.x + (deltaX / distance) * step);
        obstacle.bottom += (deltaY / distance) * step;
        obstacle.facing = deltaX < 0 ? 'left' : 'right';
        obstacle.vx = (deltaX / distance) * batSpeed;
        obstacle.vy = (deltaY / distance) * batSpeed;
      }

      // Update trap platforms, piranhas, and goal.
      for (const obstacle of obstaclesRef.current) {
        if (
          obstacle.type === 'upper_platform' &&
          obstacle.ladderTrap === true &&
          !obstacle.ladderTrapTriggered
        ) {
          const inset = obstacle.collisionInsetX ?? 0;
          const standingOnLadder =
            isGroundedRef.current &&
            Math.abs(
              cowBottomRef.current - (obstacle.bottom + obstacle.height)
            ) <= 2 &&
            cowXRef.current + COW_WIDTH > obstacle.x + inset &&
            cowXRef.current < obstacle.x + obstacle.width - inset;
          if (standingOnLadder) {
            obstacle.ladderTrapTriggered = true;
            takeDamage();
          }
        }

        // Trampa con pinchos: se activa TRAP_ARM_DELAY segundos tras ser pisada
        if (obstacle.type === 'trap_platform' && !obstacle.trapTriggered) {
          if (
            isGroundedRef.current &&
            cowBottomRef.current >= obstacle.bottom + obstacle.height - 1 &&
            cowBottomRef.current <= obstacle.bottom + obstacle.height + 1 &&
            cowXRef.current + COW_WIDTH > obstacle.x &&
            cowXRef.current < obstacle.x + obstacle.width
          ) {
            if (obstacle.trapTriggerTime === undefined) {
              obstacle.trapTriggerTime = performance.now() / 1000;
              obstacle.trapArmed = true;
            }
            const now = performance.now() / 1000;
            if (now - obstacle.trapTriggerTime >= TRAP_ARM_DELAY) {
              obstacle.trapTriggered = true;
              takeDamage();
            }
          } else if (obstacle.trapTriggerTime !== undefined) {
            // Se soltÃ³ antes de armar: resetear
            obstacle.trapTriggerTime = undefined;
            obstacle.trapArmed = false;
          }
        }

        // Planta PiraÃ±a: sube y baja verticalmente desde una tuberÃ­a/plataforma
        // Planta Piraña: solo aparece (sube) cuando la vaquita salte sobre ella.
        // Mientras la vaquita pase por el suelo a su lado, la planta permanece
        // retraída en la tubería y es segura.
        if (obstacle.type === 'piranha') {
          const cowLeft = cowXRef.current;
          const cowRight = cowXRef.current + COW_WIDTH;
          const plantLeft = obstacle.x + 6;
          const plantRight = obstacle.x + obstacle.width - 6;
          const cowInAirAbovePlant =
            cowRight > plantLeft &&
            cowLeft < plantRight &&
            !isGroundedRef.current &&
            cowBottomRef.current > obstacle.bottom + 2;

          obstacle.piranhaUp = cowInAirAbovePlant;
        }

        // Trampa de púas: visible cuando la vaquita se acerca
        if (obstacle.type === 'spike_trap') {
          const now = performance.now() / 1000;
          const cowRight = cowXRef.current + COW_WIDTH;
          const cowLeft = cowXRef.current;
          const trapRight = obstacle.x + obstacle.width;
          const trapLeft = obstacle.x;
          const proximity = 220;

          const nearTrap = cowRight + proximity > trapLeft && cowLeft - proximity < trapRight;

          if (nearTrap) {
            if (obstacle.spikeTrapVisible !== true) {
              obstacle.spikeTrapVisible = true;
              obstacle.spikeTrapTimer = now;
            }
          } else if (obstacle.spikeTrapVisible === true) {
            if (obstacle.spikeTrapTimer === undefined) {
              obstacle.spikeTrapTimer = now;
            }
            if (now - obstacle.spikeTrapTimer > 0.5) {
              obstacle.spikeTrapVisible = false;
              obstacle.spikeTrapTimer = undefined;
            }
          }
        }
      }

      // Piedra trampa: se activa cuando la vaquita se para encima
      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'stone_trap' || obstacle.stoneTrapActive) {
          continue;
        }
        const cowLeft = cowXRef.current;
        const cowRight = cowXRef.current + COW_WIDTH;
        const stoneLeft = obstacle.x;
        const stoneRight = obstacle.x + obstacle.width;
        const stoneTop = obstacle.bottom + obstacle.height;

        const onStone =
          cowRight > stoneLeft &&
          cowLeft < stoneRight &&
          cowBottomRef.current >= stoneTop - 8 &&
          cowBottomRef.current <= stoneTop + 8;

        if (onStone) {
          obstacle.stoneTrapActive = true;
        }
      }

      // Banco trampa: solo muestra la boca abierta mientras la vaquita está sobre él.
      // Si la vaquita ya lo pasó, vuelve al estado inicial.
      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'bench_trap') {
          continue;
        }
        const cowLeft = cowXRef.current;
        const cowRight = cowXRef.current + COW_WIDTH;
        const benchLeft = obstacle.x;
        const benchRight = obstacle.x + obstacle.width;
        const benchTop = obstacle.bottom + obstacle.height;

        const standingOnBench =
          cowRight > benchLeft &&
          cowLeft < benchRight &&
          cowBottomRef.current >= benchTop - 8 &&
          cowBottomRef.current <= benchTop + 8;

        obstacle.benchTrapActive = standingOnBench;
        if (!standingOnBench) {
          obstacle.trapTriggerTime = undefined;
          continue;
        }

        const now = performance.now() / 1000;
        if (obstacle.trapTriggerTime === undefined) {
          obstacle.trapTriggerTime = now;
        }
        if (now - obstacle.trapTriggerTime >= TRAP_ARM_DELAY) {
          livesRef.current = 0;
          setLives(0);
          triggerGameOver();
        }
      }

      // Nube trampa: al pisarla se resquebraja y desaparece para que la vaquita caiga.
      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'cloud_trap' || obstacle.vanished) {
          continue;
        }
        const cowLeft = cowXRef.current;
        const cowRight = cowXRef.current + COW_WIDTH;
        const cloudLeft = obstacle.x;
        const cloudRight = obstacle.x + obstacle.width;
        const cloudTop = obstacle.bottom + obstacle.height;

        const onCloud =
          isGroundedRef.current &&
          cowRight > cloudLeft &&
          cowLeft < cloudRight &&
          cowBottomRef.current >= cloudTop - 2 &&
          cowBottomRef.current <= cloudTop + 2;

        obstacle.cloudTrapActive = onCloud;

        if (onCloud && !obstacle.cloudTrapCracked) {
          obstacle.cloudTrapCracked = true;
          obstacle.cloudTrapCrackTime = performance.now() / 1000;
        }

        if (obstacle.cloudTrapCracked) {
          const now = performance.now() / 1000;
          if (
            now - (obstacle.cloudTrapCrackTime ?? now) >=
            CLOUD_TRAP_CRACK_DELAY
          ) {
            obstacle.vanished = true;
            obstacle.cloudTrapActive = false;
          }
        }
      }

      updateLevel5Wolves(
        delta,
        performance.now() / 1000,
        cowXRef.current,
        cowBottomRef.current
      );

      // Update bullets: move them always to the right and resolve collisions.
      const bulletNowSeconds = performance.now() / 1000;
      if (bulletsRef.current.length > 0) {
        const weapon = WEAPONS[weaponRef.current];
        for (const bullet of bulletsRef.current) {
          // La bala viaja Ãºnicamente hacia la derecha hasta impactar.
          bullet.x += bullet.vx * delta;
        }

        const remainingBullets: Bullet[] = [];
        for (const bullet of bulletsRef.current) {
          if (Math.abs(bullet.x - bullet.originX) > BULLET_MAX_RANGE) {
            continue;
          }
          const bulletRect: Rect = {
            x: bullet.dir === 'right' ? bullet.x : bullet.x - bullet.width,
            bottom: bullet.y - BULLET_RADIUS,
            width: bullet.width,
            height: BULLET_RADIUS * 2,
          };

          if (levelRef.current === 5) {
            let hitWolf: WolfActor | null = null;
            let nearestWolfDistance = Infinity;
            for (const wolf of level5WolvesRef.current) {
              if (wolf.state === 'defeated') {
                continue;
              }
              const wolfRect = getWolfHitbox(wolf);
              if (aabbOverlap(bulletRect, wolfRect)) {
                const distance = Math.abs(
                  wolfRect.x + wolfRect.width / 2 - bulletRect.x
                );
                if (distance < nearestWolfDistance) {
                  nearestWolfDistance = distance;
                  hitWolf = wolf;
                }
              }
            }
            if (hitWolf) {
              const hitAt = bulletNowSeconds;
              const defeated = damageLevel5Wolf(
                hitWolf,
                weapon.damage ?? 1,
                hitAt
              );
              deathEffectIdRef.current += 1;
              deathEffectsRef.current.push({
                id: deathEffectIdRef.current,
                x: hitWolf.x + hitWolf.width / 2,
                y: hitWolf.bottom + hitWolf.height / 2,
                born: hitAt,
              });
              if (defeated) {
                scoreRef.current += WOLF_SCORE_REWARD;
                setScore(scoreRef.current);
                coinsRefCount.current += WOLF_COIN_REWARD;
                setCoins(coinsRefCount.current);
                for (let c = 0; c < WOLF_REWARD_COINS; c++) {
                  floatingCoinsRef.current.push({
                    id: Date.now() + c + hitWolf.id * 100,
                    x: hitWolf.x + hitWolf.width / 2 + (c - 1) * 22,
                    y: hitWolf.bottom + hitWolf.height / 2 + (c % 2) * 14,
                    born: hitAt,
                  });
                }
                setFloatingCoins([...floatingCoinsRef.current]);
              }
              continue;
            }
          }

          if (levelRef.current === 4) {
            const hitBirdIndex = birdsRef.current.findIndex((bird) => {
              const hitLeft = bird.x + (BIRD_WIDTH - BIRD_HITBOX_WIDTH) / 2;
              const hitBottom =
                bird.bottom + (BIRD_HEIGHT - BIRD_HITBOX_HEIGHT) / 2;
              return aabbOverlap(bulletRect, {
                x: hitLeft,
                bottom: hitBottom,
                width: BIRD_HITBOX_WIDTH,
                height: BIRD_HITBOX_HEIGHT,
              });
            });
            if (hitBirdIndex !== -1) {
              const bird = birdsRef.current[hitBirdIndex];
              const birdHitAt = performance.now() / 1000;
              const newHealth = bird.health - (weapon.damage ?? 1);
              deathEffectIdRef.current += 1;
              deathEffectsRef.current.push({
                id: deathEffectIdRef.current,
                x: bird.x + BIRD_WIDTH / 2,
                y: bird.bottom + BIRD_HEIGHT / 2,
                born: birdHitAt,
              });
              if (newHealth <= 0) {
                birdsRef.current = birdsRef.current.filter(
                  (_, index) => index !== hitBirdIndex
                );
                floatingCoinsRef.current.push({
                  id: Date.now() + hitBirdIndex,
                  x: bird.x + BIRD_WIDTH / 2,
                  y: bird.bottom + BIRD_HEIGHT / 2,
                  born: birdHitAt,
                });
                setFloatingCoins([...floatingCoinsRef.current]);
                scoreRef.current += 1;
                setScore(scoreRef.current);
                coinsRefCount.current += COIN_BONUS_PER_KILL;
                setCoins(coinsRefCount.current);
              } else {
                bird.health = newHealth;
              }
              setBirds([...birdsRef.current]);
              continue;
            }
          }

          let hitEnemy: Obstacle | null = null;
          let hitSolid: Obstacle | null = null;
          let nearestEnemyDistance = Infinity;
          let nearestSolidDistance = Infinity;

          for (const obstacle of obstaclesRef.current) {
            if (
              obstacle.type === 'chase_monster' &&
              chasePhaseRef.current !== 'chase'
            ) {
              continue;
            }
            if (
              obstacle.type === 'sea_dragon' &&
              (obstacle.active !== true || obstacle.dragonState === 'diving')
            ) {
              continue;
            }
            if (obstacle.type === 'bat' && obstacle.active !== true) {
              continue;
            }
            if (
              obstacle.type === 'upper_platform' ||
              obstacle.type === 'boss_gate' ||
              obstacle.type === 'cloud_trap' ||
              obstacle.type === 'mud_log' ||
              obstacle.type === 'mud_trap' ||
              obstacle.type === 'bat_trigger' ||
              obstacle.type === 'chase_trigger' ||
              obstacle.type === 'floor_spines' ||
              obstacle.type === 'water' ||
              obstacle.type === 'slime' ||
              obstacle.type === 'ice_lake' ||
              obstacle.type === 'goal' ||
              obstacle.type === 'portal'
            ) {
              continue;
            }
            const isBossObstacle =
              obstacle.isBoss === true || obstacle.bossConfig !== undefined;
            const usesSpriteHitbox =
              isBossObstacle ||
              obstacle.type === 'enemy' ||
              obstacle.type === 'piranha' ||
              obstacle.type === 'bat' ||
              obstacle.type === 'chase_monster';
            const spriteRect = usesSpriteHitbox
              ? getBossCollisionBox(obstacle)
              : obstacle;
            const checkRect =
              obstacle.type === 'chase_monster'
                ? {
                    x: obstacle.x + 8,
                    bottom: obstacle.bottom - 12,
                    width: obstacle.width - 16,
                    height: obstacle.height + 24,
                  }
                : obstacle.type === 'bat'
                  ? {
                      x: obstacle.x - 4,
                      bottom: obstacle.bottom - BAT_BULLET_TOLERANCE_Y,
                      width: obstacle.width + 8,
                      height: obstacle.height + BAT_BULLET_TOLERANCE_Y * 2,
                    }
                  : spriteRect;
            if (aabbOverlap(bulletRect, checkRect)) {
              const distance = Math.abs(
                checkRect.x + checkRect.width / 2 - bulletRect.x
              );
              if (
                isBossObstacle ||
                obstacle.type === 'enemy' ||
                obstacle.type === 'piranha' ||
                obstacle.type === 'bat' ||
                obstacle.type === 'chase_monster' ||
                obstacle.type === 'destructible' ||
                obstacle.type === 'moving'
              ) {
                if (distance < nearestEnemyDistance) {
                  nearestEnemyDistance = distance;
                  hitEnemy = obstacle;
                }
              } else if (distance < nearestSolidDistance) {
                nearestSolidDistance = distance;
                hitSolid = obstacle;
              }
            }
          }

          const hitObstacle = hitEnemy || hitSolid;

          if (hitObstacle) {
            const hitBossObstacle =
              hitObstacle.isBoss === true ||
              hitObstacle.bossConfig !== undefined;
            const isDestroyable =
              hitBossObstacle ||
              hitObstacle.type === 'enemy' ||
              hitObstacle.type === 'piranha' ||
              hitObstacle.type === 'bat' ||
              hitObstacle.type === 'chase_monster' ||
              hitObstacle.type === 'sea_dragon' ||
              hitObstacle.type === 'destructible' ||
              hitObstacle.type === 'moving';

            if (isDestroyable) {
              const now = performance.now() / 1000;
              const currentHealth = hitObstacle.health ?? 1;
              const bulletDamage =
                (weapon.damage ?? 1) *
                ((hitObstacle.type === 'chase_monster' ||
                  hitObstacle.type === 'sea_dragon') &&
                cowEmpoweredRef.current
                  ? POWER_ORB_DAMAGE_MULTIPLIER
                  : 1);
              const newHealth = currentHealth - bulletDamage;
              if (
                hitObstacle.type === 'chase_monster' ||
                hitObstacle.type === 'sea_dragon'
              ) {
                setBossHp(Math.max(0, newHealth));
              }

              // Registrar tiempo de impacto para efecto visual de destello
              const idx = obstaclesRef.current.findIndex(
                (o) => o.id === hitObstacle.id
              );
              if (idx !== -1) {
                obstaclesRef.current[idx].lastHitTime = now;
                if (hitObstacle.type === 'chase_monster') {
                  obstaclesRef.current[idx].chaseRushUntil =
                    now + CHASE_RUSH_DURATION_SECONDS;
                }
                if (
                  hitObstacle.type === 'enemy' &&
                  !hitObstacle.isBoss &&
                  !hitObstacle.bossConfig
                ) {
                  obstaclesRef.current[idx].enraged = true;
                }
              }

              // Spawn effect at position
              deathEffectIdRef.current += 1;
              deathEffectsRef.current.push({
                id: deathEffectIdRef.current,
                x: hitObstacle.x + hitObstacle.width / 2,
                y: hitObstacle.bottom + hitObstacle.height / 2,
                born: now,
              });

              if (newHealth <= 0) {
                hitObstacle.isDead = true;
                if (hitObstacle.type === 'sea_dragon') {
                  setBossHp(0);
                  levelCompletedRef.current = true;
                  setLevelCompleted(true);
                  for (const obstacle of obstaclesRef.current) {
                    if (obstacle.type === 'portal' && obstacle.portalLocked) {
                      obstacle.portalLocked = false;
                    }
                  }
                  setObstacles([...obstaclesRef.current]);
                }
                if (hitObstacle.type === 'chase_monster') {
                  if (idx !== -1) {
                    obstaclesRef.current[idx].health = 0;
                  }
                  setBossHp(0);
                  powerOrbRef.current = null;
                  setPowerOrb(null);
                  chasePhaseRef.current = 'defeated';
                  setMonsterPhase('defeated');
                  monsterDefeatAtRef.current = now;
                  fireballsRef.current = [];
                  setFireballs([]);
                  for (const obstacle of obstaclesRef.current) {
                    if (obstacle.type === 'portal' && obstacle.portalLocked) {
                      obstacle.portalLocked = false;
                    }
                    if (obstacle.type === 'boss_gate') {
                      obstacle.active = false;
                    }
                  }
                  obstaclesRef.current = obstaclesRef.current.filter(
                    (o) => o.type !== 'floor_spines' && o.type !== 'spines_barrier'
                  );
                  setObstacles([...obstaclesRef.current]);
                } else {
                  obstaclesRef.current = obstaclesRef.current.filter(
                    (o) => o.id !== hitObstacle.id
                  );
                  setObstacles([...obstaclesRef.current]);
                }

                const isBossDefeated = hitObstacle.isBoss || hitObstacle.bossConfig;
                const isChaseMonster = hitObstacle.type === 'chase_monster';
                const coinReward = isBossDefeated
                  ? 25
                  : isChaseMonster
                    ? 30
                    : COIN_BONUS_PER_KILL;
                const scoreReward = isBossDefeated ? 15 : isChaseMonster ? 20 : 1;

                // Spawneo de monedas de recompensa (mÃºltiples si es jefe)
                const coinsToSpawn = isBossDefeated || isChaseMonster ? 5 : 1;
                for (let c = 0; c < coinsToSpawn; c++) {
                  floatingCoinsRef.current.push({
                    id: Date.now() + c,
                    x: hitObstacle.x + hitObstacle.width / 2 + (c - 2) * 12,
                    y: hitObstacle.bottom + hitObstacle.height / 2 + (c % 2) * 15,
                    born: now,
                  });
                }
                setFloatingCoins([...floatingCoinsRef.current]);

                scoreRef.current += scoreReward;
                setScore(scoreRef.current);
                coinsRefCount.current += coinReward;
                setCoins(coinsRefCount.current);
              } else {
                if (idx !== -1) {
                  const boss = obstaclesRef.current[idx];
                  boss.health = newHealth;

                  const minArenaX = (boss.startX ?? 0) - (boss.range ?? 0);
                  const maxArenaX = (boss.startX ?? 0) + (boss.range ?? 0);
                  const cowX = cowXRef.current;
                  const bossIsArenaBoss =
                    levelRef.current === 1 &&
                    boss.type === 'enemy' &&
                    boss.isBoss === true &&
                    boss.startX !== undefined &&
                    boss.range !== undefined;
                  const standingOnPlainGround =
                    isGroundedRef.current &&
                    Math.abs(cowBottomRef.current - GROUND_HEIGHT) <= 2 &&
                    getTerrainSupport(
                      cowX,
                      COW_WIDTH,
                      terrainRef.current
                    ) >= GROUND_HEIGHT - 2 &&
                    getCowGroundSupport(
                      cowX,
                      cowBottomRef.current,
                      obstaclesRef.current
                    ) <= GROUND_HEIGHT + 2;
                  const cowStandingInArena =
                    standingOnPlainGround &&
                    !isMovingRightRef.current &&
                    !isMovingLeftRef.current &&
                    cowX + COW_WIDTH > minArenaX &&
                    cowX < maxArenaX;

                  if (bossIsArenaBoss && cowStandingInArena) {
                    const bossCenter = boss.x + boss.width / 2;
                    const cowCenter = cowX + COW_WIDTH / 2;
                    const desiredX =
                      bossCenter >= cowCenter
                        ? cowX - BOSS_WIDTH - 28
                        : cowX + COW_WIDTH + 28;
                    boss.respawnX = Math.max(
                      minArenaX,
                      Math.min(maxArenaX - boss.width, desiredX)
                    );
                    boss.respawnAt = now + BOSS_TELEPORT_VANISH_SECONDS;
                    boss.vanished = true;
                  }
                }
                setObstacles([...obstaclesRef.current]);
              }
            }
            continue;
          }

          if (
            bullet.x < cameraXRef.current - 1200 ||
            bullet.x + bullet.width > cameraXRef.current + screenWidth + 1800 ||
            bulletNowSeconds - bullet.born > weapon.lifetime
          ) {
            continue;
          }

          remainingBullets.push(bullet);
        }

        bulletsRef.current = remainingBullets;
        setBullets([...remainingBullets]);
      }

      // Clean up old floating coins
      const now = performance.now() / 1000;
      floatingCoinsRef.current = floatingCoinsRef.current.filter(
        (coin) => now - coin.born < 2.5
      );
      setFloatingCoins([...floatingCoinsRef.current]);

      // Clean up old death effects
      deathEffectsRef.current = deathEffectsRef.current.filter(
        (effect) => now - effect.born < 0.6
      );
      setDeathEffects([...deathEffectsRef.current]);

cameraXRef.current = Math.max(0, cowXRef.current - CAMERA_OFFSET_X);

      // Player vs patrolling enemy collision (AABB).
      // Nota: El daÃ±o al jefe y monstruos ahora se realiza EXCLUSIVAMENTE a distancia mediante disparos (proyectiles/balas).
      // El contacto fÃ­sico con la vaquita resta una vida (con invulnerabilidad).
      for (const obstacle of obstaclesRef.current) {
        if (
          obstacle.type !== 'enemy' &&
          obstacle.type !== 'piranha' &&
          obstacle.type !== 'bat' &&
          obstacle.type !== 'chase_monster' &&
          obstacle.type !== 'sea_dragon' &&
          obstacle.type !== 'slime'
        ) {
          continue;
        }
        if (obstacle.type === 'sea_dragon') {
          if (
            obstacle.isDead ||
            obstacle.active !== true ||
            obstacle.dragonState === 'diving'
          ) {
            continue;
          }
        }
        if (obstacle.type === 'slime') {
          const slimeRect: Rect = {
            x: obstacle.x + 10,
            bottom: obstacle.bottom + 4,
            width: obstacle.width - 20,
            height: obstacle.height - 16,
          };
          if (intersectsHazard(cowXRef.current, cowBottomRef.current, slimeRect)) {
            takeDamage();
          }
          continue;
        }
        if (obstacle.type === 'bat' && obstacle.batAwake !== true) {
          continue;
        }
        if (
          obstacle.type === 'chase_monster' &&
          (obstacle.isDead ||
            chasePhaseRef.current !== 'chase' ||
            time / 1000 < chaseGraceUntilRef.current)
        ) {
          continue;
        }

        // La piraÃ±a solo daÃ±a cuando estÃ¡ visible (saliÃ³ de la tuberÃ­a).
        if (obstacle.type === 'piranha' && !obstacle.piranhaUp) {
          continue;
        }

        if (intersectsEnemy(cowXRef.current, cowBottomRef.current, obstacle)) {
          takeDamage();
          break;
        }
      }

      if (levelRef.current === 5) {
        for (const wolf of level5WolvesRef.current) {
          if (wolf.state !== 'waking' && wolf.state !== 'chasing') {
            continue;
          }
          if (
            aabbOverlap(
              cowRect(cowXRef.current, cowBottomRef.current),
              getWolfHitbox(wolf)
            )
          ) {
            takeDamage();
            break;
          }
        }
      }

      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'floor_spines') {
          continue;
        }
        if (
          !isGroundedRef.current ||
          Math.abs(cowBottomRef.current - GROUND_HEIGHT) > 4
        ) {
          continue;
        }
        if (!intersectsHazard(cowXRef.current, cowBottomRef.current, obstacle)) {
          continue;
        }

        if (!takeDamage()) {
          continue;
        }

        const pushedRight =
          cowXRef.current + COW_WIDTH / 2 < obstacle.x + obstacle.width / 2;
        cowXRef.current = Math.max(
          0,
          cowXRef.current + (pushedRight ? -16 : 16)
        );
        velocityXRef.current = 0;
        velocityYRef.current = 300;
        isGroundedRef.current = false;
        break;
      }

      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'boss_gate' || obstacle.active !== true) {
          continue;
        }
        const gateRect: Rect = {
          x: obstacle.x - 6,
          bottom: obstacle.bottom,
          width: obstacle.width + 12,
          height: obstacle.height + 12,
        };
        if (aabbOverlap(cowRect(cowXRef.current, cowBottomRef.current), gateRect)) {
          takeDamage();
          break;
        }
      }

      // Contacto con trampa con pinchos activada → resta una vida
      for (const obstacle of obstaclesRef.current) {
        if (obstacle.type !== 'trap_platform' || !obstacle.trapTriggered) {
          continue;
        }

        if (intersectsHazard(cowXRef.current, cowBottomRef.current, obstacle)) {
          takeDamage();
          break;
        }
      }

      // Solo pinchos y trampas activas son letales. Las rocas son plataformas
      // seguras: el único peligro del lago es el agua.
      for (const obstacle of obstaclesRef.current) {
        const isTrapSpike = obstacle.type === 'spike_trap' && obstacle.spikeTrapVisible;
        const isActiveChaseSpike =
          obstacle.type === 'chase_spike' && obstacle.spikeTrapVisible;
        if (
          obstacle.type !== 'spike' &&
          !isTrapSpike &&
          !isActiveChaseSpike
        ) {
          continue;
        }

        if (isTrapSpike || isActiveChaseSpike) {
          const hazard: Obstacle = {
            ...obstacle,
            bottom: obstacle.bottom,
            height: obstacle.height,
          };
          if (intersectsHazard(cowXRef.current, cowBottomRef.current, hazard)) {
            takeDamage();
            break;
          }
          continue;
        }

        if (intersectsHazard(cowXRef.current, cowBottomRef.current, obstacle)) {
          takeDamage();
          break;
        }
      }

      if (
        levelRef.current === 5 &&
        iceSpikeRain.hazardActiveRef.current &&
        !iceSpikeHitRef.current
      ) {
        const cowScreenLeft = cowXRef.current - cameraXRef.current;
        const spikeWidth = screenWidth * ICE_SPIKE_OVERLAY_WIDTH_RATIO;
        const spikeLeft = (screenWidth - spikeWidth) / 2;
        if (
          cowScreenLeft + COW_WIDTH > spikeLeft &&
          cowScreenLeft < spikeLeft + spikeWidth
        ) {
          if (takeDamage()) {
            iceSpikeHitRef.current = true;
          }
        }
      }

      if (gameOverRef.current) {
        updateView();
        running = false;
        return;
      }

      for (const obstacle of obstaclesRef.current) {
        if (!obstacle.scored && obstacle.x + obstacle.width < cowXRef.current) {
          obstacle.scored = true;
          scoreRef.current += 1;
          setScore(scoreRef.current);
        }
      }

      // Collect static coins (AABB collision with cow)
      const cowLeft = cowXRef.current;
      const cowRight = cowXRef.current + COW_WIDTH;
      const cowTop = cowBottomRef.current;
      const cowBottom = cowBottomRef.current + COW_HEIGHT;

      let staticCoinsCollected = 0;
      coinsRefState.current = coinsRefState.current.filter((coin) => {
        if (coin.collected) {
          return false;
        }
        const r = COIN_COLLECT_RADIUS;
        const coinLeft = coin.x - r;
        const coinRight = coin.x + r;
        const coinTop = coin.y - r;
        const coinBottom = coin.y + r;

        if (
          cowLeft < coinRight &&
          cowRight > coinLeft &&
          cowTop < coinBottom &&
          cowBottom > coinTop
        ) {
          staticCoinsCollected += 1;
          return false; // Remove collected coin
        }
        return true;
      });
      setLevelCoins([...coinsRefState.current]);

      // Collect floating coins (AABB collision with cow)

      let coinsCollected = staticCoinsCollected;
      const remainingCoins = floatingCoinsRef.current.filter((coin) => {
        const r = COIN_COLLECT_RADIUS;
        const coinLeft = coin.x - r;
        const coinRight = coin.x + r;
        const coinTop = coin.y - r;
        const coinBottom = coin.y + r;

        if (
          cowLeft < coinRight &&
          cowRight > coinLeft &&
          cowTop < coinBottom &&
          cowBottom > coinTop
        ) {
          coinsCollected += 1;
          return false; // Remove collected coin
        }
        return true;
      });

      floatingCoinsRef.current = remainingCoins;
      setFloatingCoins([...remainingCoins]);

      if (coinsCollected > 0) {
        coinsRefCount.current += coinsCollected;
        setCoins(coinsRefCount.current);
      }

      let generatedObstacle = false;

      // Los niveles marcados con procedural: false (por ahora el nivel 2)
      // no generan obstáculos ni monstruos automáticamente.
      if (getLevelConfig(levelRef.current).procedural !== false) {
        // No se generan obstáculos más allá del portal: la zona posterior
        // queda despejada para entrar al siguiente nivel.
        const portalObstacle = obstaclesRef.current.find(
          (o) => o.type === 'portal'
        );
        const spawnLimitX = portalObstacle
          ? portalObstacle.x - PORTAL_CLEAR_ZONE
          : Number.POSITIVE_INFINITY;

        while (
          nextObstacleXRef.current <
            cameraXRef.current + screenWidth + GENERATION_AHEAD &&
          nextObstacleXRef.current < spawnLimitX
        ) {
          const lastObstacleX = obstaclesRef.current.length > 0
            ? Math.max(...obstaclesRef.current.map((o) => o.x))
            : 0;

          if (nextObstacleXRef.current - lastObstacleX < SPAWN_GAP) {
            nextObstacleXRef.current = lastObstacleX + SPAWN_GAP;
            continue;
          }

          const terrainBottom = getTerrainBottomAt(
            nextObstacleXRef.current,
            terrainRef.current
          );
          obstacleIdRef.current += 1;
          const newObstacle = createObstacle(
            obstacleIdRef.current,
            nextObstacleXRef.current,
            terrainBottom
          );
          obstaclesRef.current.push(newObstacle);

          // Extra spacing after enemies so they don't spawn glued to crates/spikes
          if (newObstacle.type === 'enemy') {
            nextObstacleXRef.current += SPAWN_GAP;
          } else {
            nextObstacleXRef.current += randomBetween(
              OBSTACLE_GAP_MIN,
              OBSTACLE_GAP_MAX
            );
          }
          generatedObstacle = true;
        }
      }

      // Generate terrain segments ahead of the camera
      let generatedTerrain = false;
      const lastTerrain = terrainRef.current[terrainRef.current.length - 1];
      let terrainEnd = lastTerrain ? lastTerrain.x + lastTerrain.width : 0;
      const targetEnd = cameraXRef.current + screenWidth + GENERATION_AHEAD;
      const MAX_TERRAIN_SEGMENTS = 100;

      while (terrainEnd < targetEnd && terrainRef.current.length < MAX_TERRAIN_SEGMENTS) {
        const width = randomBetween(80, 180);
        terrainRef.current.push({
          id: terrainRef.current.length,
          x: terrainEnd,
          width,
          bottom: GROUND_HEIGHT,
          kind: 'ground',
        });
        terrainEnd += width;
        generatedTerrain = true;
      }

      // Clean up terrain segments that are far behind the camera
      const cleanupThreshold = cameraXRef.current - 200;
      terrainRef.current = terrainRef.current.filter(
        (segment) => segment.x + segment.width > cleanupThreshold
      );

      if (generatedObstacle) {
        setObstacles([...obstaclesRef.current]);
      }
      if (generatedTerrain) {
        setTerrain([...terrainRef.current]);
      }

      // Visuales con tiempo: se calculan aquí (dentro del loop) para que los
      // componentes de render sigan siendo puros (react-hooks/purity).
      const visualNow = performance.now() / 1000;
      for (const obstacle of obstaclesRef.current) {
        obstacle.hitFlash =
          obstacle.lastHitTime !== undefined && visualNow - obstacle.lastHitTime < 0.2;
        obstacle.trapShakeY = obstacle.trapTriggered ? Math.sin(visualNow * 20) * 10 : 0;
      }

      // Hundimiento de la trampa: la Y de la vaquita sigue la misma línea
      // lineal que el tronco (sincronizados con la animación del componente).
      if (mudSinkRef.current !== null) {
        const sink = mudSinkRef.current;
        const sinkProgress = Math.min(
          1,
          (time - sink.startedAt) / MUD_TRAP_SINK_DURATION
        );
        cowBottomRef.current =
          sink.startBottom - sinkProgress * sink.sinkDistance;
      }

      updateView();

      pending = true;
      frameId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running && pending) {
        return;
      }
      cancelAnimationFrame(frameId);
      pending = false;
      running = true;
      lastTime = 0;
      pending = true;
      frameId = requestAnimationFrame(loop);
    };

    startLoopRef.current = start;
    start();

    return () => {
      running = false;
      cancelAnimationFrame(frameId);
      startLoopRef.current = null;
    };
  }, [
    screenHeight,
    screenWidth,
    triggerStun,
    iceSpikeRain.hazardActiveRef,
    damageLevel5Wolf,
    level5WolvesRef,
    updateLevel5Wolves,
  ]);

  const requestStart = useCallback(() => {
    startLoopRef.current?.();
  }, []);

  const clearPortalTimer = useCallback(() => {
    if (portalTimerRef.current !== null) {
      clearTimeout(portalTimerRef.current);
      portalTimerRef.current = null;
    }
  }, []);

  const clearLightningTimers = useCallback(() => {
    for (const timer of lightningTimersRef.current) {
      clearTimeout(timer);
    }
    lightningTimersRef.current = [];
    lightningActiveRef.current = false;
    lightningXRef.current = null;
    lightningStrikeHitRef.current = false;
  }, []);

  const leaveLevelCleanly = useCallback(() => {
    // Deja el nivel en un estado limpio antes de desmontarlo: reanuda el reloj
    // lógico y limpia timers/estados del nivel para evitar fugas o estados
    // pegados al volver a entrar.
    pausedRef.current = false;
    setSettingsOpen(false);
    releaseGameplayInputs();
    clearStun();
    clearPortalTimer();
    clearLightningTimers();
    resetLevel5Wolves();
    setLightningWarningX(null);
    setLightningStrikeX(null);
    resetCarriedProgress();
  }, [
    clearLightningTimers,
    clearPortalTimer,
    clearStun,
    releaseGameplayInputs,
    resetLevel5Wolves,
  ]);

  const handleBackToLevelsFromMenu = useCallback(() => {
    leaveLevelCleanly();
    onExit();
  }, [leaveLevelCleanly, onExit]);

  const handleLogoutFromMenu = useCallback(() => {
    leaveLevelCleanly();
    onLogout?.();
  }, [leaveLevelCleanly, onLogout]);

  const updateHorizontalVelocity = useCallback(() => {
    if (gameOverRef.current || portalAbsorbRef.current) {
      velocityXRef.current = 0;
      return;
    }

    const onIceLake =
      levelRef.current === 5 &&
      isGroundedRef.current &&
      isOverIceLake(cowXRef.current, obstaclesRef.current);

    if (leftHeldRef.current === rightHeldRef.current) {
      // No direction held: stop instantly except on the level 5 ice, where
      // the loop gradually slows the cow down instead of cutting momentum.
      if (
        isGroundedRef.current &&
        (levelRef.current !== 5 || onIceLake)
      ) {
        velocityXRef.current = 0;
      }
      return;
    }

    const targetSpeed = onIceLake
      ? MOVE_SPEED * ICE_LAKE_SPEED_FACTOR
      : !isGroundedRef.current
        ? AIR_MOVE_SPEED
        : MOVE_SPEED;
    velocityXRef.current = leftHeldRef.current ? -targetSpeed : targetSpeed;
  }, []);

  const handleLeftPressIn = useCallback(() => {
    if (
      gameOverRef.current ||
      portalAbsorbRef.current ||
      cowStunnedRef.current
    ) {
      return;
    }

    inputRef.current.left = true;
    isPressingLeftRef.current = true;
    isMovingLeftRef.current = true;
    leftHeldRef.current = true;
    setFacing('left');
    updateHorizontalVelocity();
    requestStart();
  }, [requestStart, updateHorizontalVelocity]);

  const handleLeftPressOut = useCallback(() => {
    inputRef.current.left = false;
    isPressingLeftRef.current = false;
    isMovingLeftRef.current = false;
    leftHeldRef.current = false;
    updateHorizontalVelocity();
  }, [updateHorizontalVelocity]);

  const handleRightPressIn = useCallback(() => {
    if (
      gameOverRef.current ||
      portalAbsorbRef.current ||
      cowStunnedRef.current
    ) {
      return;
    }

    inputRef.current.right = true;
    isPressingRightRef.current = true;
    isMovingRightRef.current = true;
    rightHeldRef.current = true;
    setFacing('right');
    updateHorizontalVelocity();
    requestStart();
  }, [requestStart, updateHorizontalVelocity]);

  const handleRightPressOut = useCallback(() => {
    inputRef.current.right = false;
    isPressingRightRef.current = false;
    isMovingRightRef.current = false;
    rightHeldRef.current = false;
    updateHorizontalVelocity();
  }, [updateHorizontalVelocity]);

  const handleJumpPressIn = useCallback(() => {
    if (
      gameOverRef.current ||
      portalAbsorbRef.current ||
      cowStunnedRef.current ||
      mudSinkRef.current !== null
    ) {
      return;
    }

    if (levelRef.current === 3 || levelRef.current === 4) {
      upHeldRef.current = true;
      requestStart();
      return;
    }

    inputRef.current.jumpRequested = false;
    if (isGroundedRef.current) {
      velocityYRef.current = JUMP_SPEED;
      isGroundedRef.current = false;
      jumpCountRef.current = 0;
    } else if (jumpCountRef.current < MAX_JUMPS) {
      velocityYRef.current = JUMP_SPEED;
      jumpCountRef.current += 1;
    }
    requestStart();
  }, [requestStart]);

  const handleJumpPressOut = useCallback(() => {
    upHeldRef.current = false;
  }, []);

  const handleDownPressIn = useCallback(() => {
    if (
      gameOverRef.current ||
      portalAbsorbRef.current ||
      cowStunnedRef.current ||
      levelRef.current < 3
    ) {
      return;
    }
    inputRef.current.down = true;
    downHeldRef.current = true;
    divingVisualRef.current = true;
    setDivingVisual(true);
    requestStart();
  }, [requestStart]);

  const handleDownPressOut = useCallback(() => {
    inputRef.current.down = false;
    downHeldRef.current = false;
    divingVisualRef.current = false;
    setDivingVisual(false);
  }, []);

  const handleDropPressIn = useCallback(() => {
    if (
      gameOverRef.current ||
      portalAbsorbRef.current ||
      mudSinkRef.current !== null ||
      !isGroundedRef.current
    ) {
      return;
    }

    // Solo se puede bajar atravesando un piso flotante de un solo sentido.
    // Sobre una roca, tronco o banco (obstáculos sólidos) no se atraviesa.
    if (
      !getDropThroughSupport(
        cowXRef.current,
        COW_WIDTH,
        cowBottomRef.current,
        obstaclesRef.current
      )
    ) {
      return;
    }

    platformExitRef.current = {
      top: cowBottomRef.current,
      until: performance.now() / 1000 + 0.25,
    };
    isGroundedRef.current = false;
    velocityYRef.current = -120;
    jumpCountRef.current = MAX_JUMPS;
    requestStart();
  }, [requestStart]);

  const shoot = useCallback(() => {
    if (gameOverRef.current || portalAbsorbRef.current || mudSinkRef.current !== null) {
      return;
    }

    const weapon = WEAPONS[weaponRef.current];
    const now = performance.now() / 1000;
    if (now - lastShotRef.current < weapon.cooldown) {
      return;
    }

    lastShotRef.current = now;
    setMuzzleFlashBorn(now);

    // ---- Calcular posición de la boca del cañón ----
    const cowScreenX = cowXRef.current;
    const cowBottomVal = cowBottomRef.current;

    const isShootingNow = muzzleFlashBorn > 0 && now - muzzleFlashBorn < 0.2;
    const hasWeaponEquipped = !cowDead && currentWeapon > 0;
    const grounded = isGroundedRef.current ?? view.isGrounded;

    const armedSpr = !hasWeaponEquipped
      ? null
      : isShootingNow
        ? ARMED_COW_SPRITES.attack
        : grounded
          ? ARMED_COW_SPRITES.idle
          : ARMED_COW_SPRITES.jump;

let muzzleX: number;
    let muzzleY: number;

    if (armedSpr) {
      // Sin animación de absorción (portalAbsorbRef bloquea el disparo).
      const absorbScale = cowEmpoweredRef.current ? COW_POWER_SCALE : 1;
      const boxWidth = COW_WIDTH * absorbScale * COW_RENDER_BOX_SCALE;
      const boxHeight = (boxWidth * armedSpr.canvasHeight) / armedSpr.canvasWidth;
      const canvasScale = boxWidth / armedSpr.canvasWidth;
      const overlay = computeArmedWeaponOverlay(
        weapon,
        armedSpr,
        boxWidth,
        boxHeight
      );

      // Origen de la caja del sprite respecto a la caja de colisión.
      const contentWidth = armedSpr.content.width * canvasScale;
      const contentLeft = armedSpr.content.x * canvasScale;
      const contentBottomGap =
        (armedSpr.canvasHeight -
          armedSpr.content.y -
          armedSpr.content.height) *
        canvasScale;
      const cowRestLeft =
        cowScreenX + (COW_WIDTH - contentWidth) / 2 - contentLeft;
      const cowRestBottom = cowBottomVal - contentBottomGap;

      // Boca del cañón dentro de la caja del sprite.
      const localX = overlay.muzzleLocal.x;
      const localYFromTop = overlay.muzzleLocal.y;

      muzzleX =
        cowRestLeft + (facing === 'right' ? localX : boxWidth - localX);
      muzzleY = cowRestBottom + boxHeight - localYFromTop;
    } else {
      muzzleX = cowScreenX + (facing === 'right' ? COW_WIDTH + 8 : -24);
      muzzleY = cowBottomVal + COW_HEIGHT * 0.45;
    }

    // Multi-shot: fire multiple projectiles with spread
    for (let i = 0; i < weapon.multiShot; i++) {
      const spreadOffset =
        weapon.multiShot > 1
          ? (i - (weapon.multiShot - 1) / 2) * weapon.spread
          : 0;

      bulletIdRef.current += 1;
      const bulletX = muzzleX + spreadOffset * 50;
      const bullet: Bullet = {
        id: bulletIdRef.current,
        x: bulletX,
        originX: bulletX,
        y: muzzleY + spreadOffset * 20,
        dir: facing,
        vx: facing === 'right' ? weapon.speed : -weapon.speed,
        width: BULLET_RADIUS * 3,
        height: BULLET_RADIUS * 2,
        born: now,
      };

      bulletsRef.current.push(bullet);
    }

    setBullets([...bulletsRef.current]);
    requestStart();
  }, [cowDead, currentWeapon, facing, muzzleFlashBorn, requestStart, view.isGrounded]);

  const handleShootPressIn = useCallback(() => {
    inputRef.current.fire = true;
    shoot();
  }, [shoot]);
  const handleShootPressOut = useCallback(() => {
    inputRef.current.fire = false;
  }, []);
  const shootRef = useRef(shoot);
  useEffect(() => {
    shootRef.current = shoot;
  }, [shoot]);

  // Keyboard controls for PC/Web
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (gameOverRef.current) {
        return;
      }

      switch (event.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          event.preventDefault();
          handleLeftPressIn();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          event.preventDefault();
          handleRightPressIn();
          break;
        case ' ':
        case 'ArrowUp':
        case 'w':
        case 'W':
          event.preventDefault();
          if (!event.repeat) {
            handleJumpPressIn();
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          event.preventDefault();
          if (levelRef.current === 3 || levelRef.current === 4) {
            handleDownPressIn();
          } else {
            handleDropPressIn();
          }
          break;
        case 'f':
        case 'F':
          event.preventDefault();
          shootRef.current();
          break;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      switch (event.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          handleLeftPressOut();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          handleRightPressOut();
          break;
        case ' ':
        case 'ArrowUp':
        case 'w':
        case 'W':
          handleJumpPressOut();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          handleDownPressOut();
          break;
      }
    };

    if (Platform.OS !== 'web' || typeof window.addEventListener !== 'function') {
      return;
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleLeftPressIn, handleLeftPressOut, handleRightPressIn, handleRightPressOut, handleJumpPressIn, handleJumpPressOut, handleDownPressIn, handleDownPressOut, handleDropPressIn]);

  const restart = useCallback(() => {
    pausedRef.current = false;
    setSettingsOpen(false);
    setIceSpikeResetKey((key) => key + 1);
    iceSpikeHitRef.current = false;
    clearPortalTimer();
    clearLightningTimers();
    clearStun();
    resetLevel4State();
    resetLevel5Wolves();
    const beforeLevel: CarriedProgress = {
      coins: coinsRefCount.current,
      ownedWeapons: [...ownedWeaponsRef.current],
      weapon: weaponRef.current,
    };
    carriedProgress = beforeLevel;
    coinsRefCount.current = beforeLevel.coins;
    ownedWeaponsRef.current = [...beforeLevel.ownedWeapons];
    weaponRef.current = beforeLevel.weapon;
    const levelId = currentLevel;
    const nextPowerOrb =
      levelId === 3 || levelId === 4
        ? { x: LEVEL3_POWER_ORB_X, bottom: LEVEL3_POWER_ORB_BOTTOM }
        : null;
    levelRef.current = levelId;
    const initialObstacles = createInitialObstacles(levelId);
    const initialTerrain = createInitialTerrain();
    const initialCoins = createLevelCoins(levelId);

    cowXRef.current = PLAYER_START_X;
    cowBottomRef.current =
      levelId === 3 || levelId === 4 ? UNDERWATER_START_BOTTOM : GROUND_HEIGHT;
    underwaterBottomRef.current = cowBottomRef.current;
    downHeldRef.current = false;
    upHeldRef.current = false;
    platformExitRef.current = null;
    holeDeathPendingAtRef.current = null;
    cameraXRef.current = 0;
    velocityXRef.current = 0;
    velocityYRef.current = 0;
    jumpCountRef.current = 0;
    isGroundedRef.current = levelId < 3 || levelId === 5;
    inputRef.current = {
      left: false,
      right: false,
      down: false,
      fire: false,
      jumpRequested: false,
    };
    leftHeldRef.current = false;
    rightHeldRef.current = false;
    isMovingRightRef.current = false;
    isMovingLeftRef.current = false;
    isPressingLeftRef.current = false;
    isPressingRightRef.current = false;
    obstaclesRef.current = initialObstacles;
    terrainRef.current = initialTerrain;
    bulletsRef.current = [];
    fireballsRef.current = [];
    setFireballs([]);
    nextFireballShotAtRef.current = 0;
    floatingCoinsRef.current = [];
    coinsRefState.current = initialCoins;
    coinsRef.current = [];
    deathEffectsRef.current = [];
    bulletIdRef.current = 0;
    lastShotRef.current = 0;
    scoreRef.current = 0;
    shopOpenRef.current = false;
    nextObstacleXRef.current = INITIAL_NEXT_OBSTACLE_X;
    obstacleIdRef.current = initialObstacles.length;
    gameOverRef.current = false;
    livesRef.current = MAX_LIVES;
    invulnerableUntilRef.current = 0;
    lastDamageAtRef.current = 0;

    setGameOver(false);
    setLives(MAX_LIVES);
    setInvulnerableUntil(0);
    setCowDead(false);
    levelCompletedRef.current = false;
    setLevelCompleted(false);
    portalAbsorbRef.current = false;
    setPortalAbsorb(null);
    mudSinkCompleteRef.current = false;
    mudSinkRef.current = null;
    chaseStartedRef.current = false;
    monsterSpawnedRef.current = false;
    bossSpawnAtRef.current = 0;
    wave2BatsStartedRef.current = false;
    chasePhaseRef.current = 'idle';
    chaseDropUntilRef.current = 0;
    chaseGraceUntilRef.current = 0;
    wave2BatNextSpawnAtRef.current = 0;
    monsterDefeatAtRef.current = 0;
    setMonsterPhase('idle');
    setBossHp(0);
    bossHpAnim.setValue(0);
    powerOrbRef.current = nextPowerOrb;
    setPowerOrb(nextPowerOrb);
    cowEmpoweredRef.current = false;
    setCowEmpowered(false);
    urchinsRef.current = [];
    setUrchins([]);
    urchinWarningRef.current = null;
    setUrchinWarning(null);
    urchinWarningUntilRef.current = 0;
    urchinWaveUntilRef.current = 0;
    nextUrchinSpawnAtRef.current = 0;
    nextUrchinEventAtRef.current = performance.now() / 1000 + randomBetween(2, 5);
    urchinIdRef.current = 0;
    octopusColumnsRef.current = createOctopusColumns();
    setOctopusColumns([...octopusColumnsRef.current]);
    octopusBallsRef.current = [];
    setOctopusBalls([]);
    octopusBallIdRef.current = 0;
    birdsRef.current = createLevel4Birds();
    setBirds([...birdsRef.current]);
    setObstacles(initialObstacles);
    setTerrain(initialTerrain);
    setBullets([]);
    setFloatingCoins([]);
    setLevelCoins(initialCoins);
    setDeathEffects([]);
    setMuzzleFlashBorn(0);
    setView({
      cowScreenX: PLAYER_START_X,
      cowBottom: cowBottomRef.current,
      cameraX: 0,
      now: performance.now() / 1000,
      isMoving: false,
      isGrounded: levelRef.current < 3,
      isSlipping: false,
    });
    setFacing('right');
    setScore(0);
    setCoins(coinsRefCount.current);
    setCurrentWeapon(weaponRef.current);
    setOwnedWeapons([...ownedWeaponsRef.current]);
    setShopOpen(false);
    setCurrentLevel(levelId);
    onLevelChange?.(levelId);

    if (onRestartSession) {
      onRestartSession();
    } else {
      requestStart();
    }
  }, [
    requestStart,
    onRestartSession,
    onLevelChange,
    currentLevel,
    bossHpAnim,
    clearPortalTimer,
    clearLightningTimers,
    clearStun,
    resetLevel4State,
    resetLevel5Wolves,
  ]);

  const advanceLevel = useCallback(() => {
    pausedRef.current = false;
    setSettingsOpen(false);
    clearPortalTimer();
    clearLightningTimers();
    clearStun();
    resetLevel4State();
    resetLevel5Wolves();
    setIceSpikeResetKey((key) => key + 1);
    iceSpikeHitRef.current = false;
    const nextLevelId = Math.min(LEVELS.length, levelRef.current + 1);
    levelRef.current = nextLevelId;
    setCurrentLevel(nextLevelId);
    onLevelChange?.(nextLevelId);
    const nextPowerOrb =
      nextLevelId === 3 || nextLevelId === 4
        ? { x: LEVEL3_POWER_ORB_X, bottom: LEVEL3_POWER_ORB_BOTTOM }
        : null;

    carriedProgress = {
      coins: coinsRefCount.current,
      ownedWeapons: [...ownedWeaponsRef.current],
      weapon: weaponRef.current,
    };
    const carriedCoins = carriedProgress.coins;
    const carriedOwnedWeapons = [...carriedProgress.ownedWeapons];
    const carriedWeapon = carriedProgress.weapon;

    const initialObstacles = createInitialObstacles(nextLevelId);
    const initialTerrain = createInitialTerrain();
    const initialCoins = createLevelCoins(nextLevelId);

    cowXRef.current = PLAYER_START_X;
    cowBottomRef.current =
      nextLevelId === 3 || nextLevelId === 4
        ? UNDERWATER_START_BOTTOM
        : GROUND_HEIGHT;
    underwaterBottomRef.current = cowBottomRef.current;
    downHeldRef.current = false;
    upHeldRef.current = false;
    platformExitRef.current = null;
    holeDeathPendingAtRef.current = null;
    cameraXRef.current = 0;
    velocityXRef.current = 0;
    velocityYRef.current = 0;
    jumpCountRef.current = 0;
    isGroundedRef.current = nextLevelId < 3 || nextLevelId === 5;
    inputRef.current = {
      left: false,
      right: false,
      down: false,
      fire: false,
      jumpRequested: false,
    };
    leftHeldRef.current = false;
    rightHeldRef.current = false;
    isMovingRightRef.current = false;
    isMovingLeftRef.current = false;
    isPressingLeftRef.current = false;
    isPressingRightRef.current = false;
    obstaclesRef.current = initialObstacles;
    terrainRef.current = initialTerrain;
    bulletsRef.current = [];
    fireballsRef.current = [];
    setFireballs([]);
    nextFireballShotAtRef.current = 0;
    floatingCoinsRef.current = [];
    coinsRefState.current = initialCoins;
    coinsRef.current = [];
    deathEffectsRef.current = [];
    bulletIdRef.current = 0;
    lastShotRef.current = 0;
    scoreRef.current = 0;
    nextObstacleXRef.current = INITIAL_NEXT_OBSTACLE_X;
    obstacleIdRef.current = initialObstacles.length;
    gameOverRef.current = false;
    livesRef.current = MAX_LIVES;
    invulnerableUntilRef.current = 0;
    lastDamageAtRef.current = 0;

    setGameOver(false);
    setLives(MAX_LIVES);
    setInvulnerableUntil(0);
    setCowDead(false);
    levelCompletedRef.current = false;
    setLevelCompleted(false);
    portalAbsorbRef.current = false;
    setPortalAbsorb(null);
    mudSinkCompleteRef.current = false;
    mudSinkRef.current = null;
    chaseStartedRef.current = false;
    monsterSpawnedRef.current = false;
    bossSpawnAtRef.current = 0;
    wave2BatsStartedRef.current = false;
    chasePhaseRef.current = 'idle';
    chaseDropUntilRef.current = 0;
    chaseGraceUntilRef.current = 0;
    wave2BatNextSpawnAtRef.current = 0;
    monsterDefeatAtRef.current = 0;
    setMonsterPhase('idle');
    setBossHp(0);
    bossHpAnim.setValue(0);
    powerOrbRef.current = nextPowerOrb;
    setPowerOrb(nextPowerOrb);
    cowEmpoweredRef.current = false;
    setCowEmpowered(false);
    urchinsRef.current = [];
    setUrchins([]);
    urchinWarningRef.current = null;
    setUrchinWarning(null);
    urchinWarningUntilRef.current = 0;
    urchinWaveUntilRef.current = 0;
    nextUrchinSpawnAtRef.current = 0;
    nextUrchinEventAtRef.current = performance.now() / 1000 + randomBetween(2, 5);
    urchinIdRef.current = 0;
    octopusColumnsRef.current = createOctopusColumns();
    setOctopusColumns([...octopusColumnsRef.current]);
    octopusBallsRef.current = [];
    setOctopusBalls([]);
    octopusBallIdRef.current = 0;
    birdsRef.current = createLevel4Birds();
    setBirds([...birdsRef.current]);
    setObstacles(initialObstacles);
    setTerrain(initialTerrain);
    setBullets([]);
    setFloatingCoins([]);
    setLevelCoins(initialCoins);
    setDeathEffects([]);
    setMuzzleFlashBorn(0);
    setView({
      cowScreenX: PLAYER_START_X,
      cowBottom: cowBottomRef.current,
      cameraX: 0,
      now: performance.now() / 1000,
      isMoving: false,
      isGrounded: levelRef.current < 3,
      isSlipping: false,
    });
    setFacing('right');
    setScore(0);
    shopOpenRef.current = false;
    setShopOpen(false);

    coinsRefCount.current = carriedCoins;
    ownedWeaponsRef.current = carriedOwnedWeapons;
    weaponRef.current = carriedWeapon;
    setCoins(carriedCoins);
    setOwnedWeapons(carriedOwnedWeapons);
    setCurrentWeapon(carriedWeapon);

    if (nextLevelId === 4 && onRestartSession) {
      onRestartSession();
    } else {
      requestStart();
    }
  }, [
    requestStart,
    onRestartSession,
    onLevelChange,
    bossHpAnim,
    clearPortalTimer,
    clearLightningTimers,
    clearStun,
    resetLevel4State,
    resetLevel5Wolves,
  ]);

  // Portal: cuando absorbe a la vaquita, espera la animación y pasa al siguiente nivel.
  useEffect(() => {
    if (!portalAbsorb) {
      return;
    }
    const timer = setTimeout(() => {
      portalTimerRef.current = null;
      setPortalAbsorb(null);
      portalAbsorbRef.current = false;
      const kind = pendingPortalKindRef.current;
      pendingPortalKindRef.current = null;
      if (kind === 'boss') {
        startBossBattle();
        return;
      }
      if (kind === 'water') {
        clearStun();
        level4PhaseRef.current = 'sea';
        setLevel4Phase('sea');
        cowXRef.current = PLAYER_START_X;
        cameraXRef.current = 0;
        cowBottomRef.current = UNDERWATER_START_BOTTOM;
        underwaterBottomRef.current = UNDERWATER_START_BOTTOM;
        return;
      }
      if (kind === 'level5') {
        setLevelCompleted(true);
        onLevelChange?.(5);
        onExit();
        return;
      }
      if (kind === 'level1') {
        goToLevelOne();
        return;
      }
      if (levelRef.current < LEVELS.length) {
        advanceLevel();
      }
    }, PORTAL_ABSORB_DURATION * 1000);
    portalTimerRef.current = timer;
    return () => {
      clearTimeout(timer);
      if (portalTimerRef.current === timer) {
        portalTimerRef.current = null;
      }
    };
  }, [
    portalAbsorb,
    advanceLevel,
    startBossBattle,
    killCowInstantly,
    goToLevelOne,
    onLevelChange,
    onExit,
    clearStun,
  ]);

  useEffect(() => {
    if (level4Phase !== 'sea' || gameOver || settingsOpen) {
      return;
    }
    const timer = setTimeout(() => {
      killCowInstantly();
    }, SEA_DEATH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [level4Phase, gameOver, killCowInstantly, settingsOpen]);

  useEffect(() => {
    if (
      currentLevel !== 4 ||
      level4Phase === 'boss' ||
      level4Phase === 'sea' ||
      settingsOpen
    ) {
      clearLightningTimers();
      return;
    }

    let cancelled = false;
    const addTimer = (callback: () => void, delay: number) => {
      const timer = setTimeout(() => {
        lightningTimersRef.current = lightningTimersRef.current.filter(
          (activeTimer) => activeTimer !== timer
        );
        if (!cancelled) {
          callback();
        }
      }, delay);
      lightningTimersRef.current.push(timer);
    };

    const scheduleNext = () => {
      addTimer(() => {
        if (gameOverRef.current) {
          return;
        }
        if (shopOpenRef.current || portalAbsorbRef.current || pausedRef.current) {
          scheduleNext();
          return;
        }
        const x = Math.max(0, cowXRef.current + randomBetween(-220, 260));
        lightningXRef.current = x;
        lightningStrikeHitRef.current = false;
        setLightningWarningX(x);
        addTimer(() => {
          setLightningWarningX(null);
          setLightningStrikeX(x);
          lightningActiveRef.current = true;
          addTimer(() => {
            lightningActiveRef.current = false;
            lightningXRef.current = null;
            setLightningStrikeX(null);
            scheduleNext();
          }, LIGHTNING_ACTIVE_MS);
        }, LIGHTNING_WARNING_MS);
      }, randomBetween(LIGHTNING_NEXT_MIN_MS, LIGHTNING_NEXT_MAX_MS));
    };

    scheduleNext();

    return () => {
      cancelled = true;
      clearLightningTimers();
      setLightningWarningX(null);
      setLightningStrikeX(null);
    };
  }, [currentLevel, level4Phase, clearLightningTimers, settingsOpen]);

  // El agua se dibuja primero para que las nubes (y el resto de obstáculos)
  // queden por encima del lago.
  const visibleObstacles = obstacles
      .filter(
        (obs) =>
          !isVanishedObstacle(obs) &&
          !obs.portalLocked &&
        obs.x + obs.width > view.cameraX &&
        obs.x < view.cameraX + screenWidth
    )
    .sort((a, b) => getObstacleLayer(a) - getObstacleLayer(b));
  const visibleBullets = bullets.filter(
    (b) => b.x + 5 > view.cameraX && b.x - 5 < view.cameraX + screenWidth
  );
  const visibleFireballs = fireballs.filter(
    (f) =>
      f.x + FIREBALL_RADIUS > view.cameraX &&
      f.x - FIREBALL_RADIUS < view.cameraX + screenWidth
  );
  const portalLockedForCoins = obstacles.some(
    (o) => o.type === 'portal' && o.portalLocked === true
  );
  const visibleCoins = levelCoins.filter(
    (c) =>
      !c.collected &&
      !(c.portalCoin && portalLockedForCoins) &&
      c.x + c.width > view.cameraX &&
      c.x < view.cameraX + screenWidth
  );

  // ---- Selección de sprite de la vaquita ----
  // Prioridad: disparando > en el aire > caminando > reposo
  // `armedSprite` guarda la geometría 2.0 (sirve para colocar el arma dibujada
  // sobre el puño); los PNG 2.0 no traen el arma pintada.
  const hasWeapon = currentWeapon > 0 && !cowDead;
  const isShooting = muzzleFlashBorn > 0 && view.now - muzzleFlashBorn < 0.2;
  const isSlipping = currentLevel === 5 && view.isSlipping && !cowDead;
  const walkFrame = Math.floor(view.now * 4) % 2;
  const armedSprite = !hasWeapon || isSlipping
    ? null
    : isShooting
      ? ARMED_COW_SPRITES.attack
      : !view.isGrounded
        ? ARMED_COW_SPRITES.jump
        : ARMED_COW_SPRITES.idle;

  // Imagen de la vaquita: con arma equipada solo se sustituyen tres estados por
  // su versión 2.0 (caminando → saltando → ataque). El resto de movimientos
  // (caminar, muerte) conservan exactamente los sprites de siempre.
  const cowSprite = cowDead
    ? IMG_COW_DEATH
    : isSlipping
      ? IMG_COW_SLIP
      : armedSprite
      ? isShooting
        ? IMG_COW_ATTACK_WEAPON
        : !view.isGrounded
          ? IMG_COW_JUMP_WEAPON
          : view.isMoving && walkFrame === 1
            ? IMG_COW_WALK_2
            : IMG_COW_IDLE_WEAPON
      : isShooting
        ? IMG_COW_ATTACK
        : !view.isGrounded
          ? IMG_COW_JUMP
          : view.isMoving && walkFrame === 1
            ? IMG_COW_WALK_2
            : IMG_COW_IDLE;

  const backgroundImage =
    currentLevel === 5
      ? IMG_BG_LEVEL_5
      : currentLevel === 4
        ? level4Phase === 'sea'
          ? IMG_BG_LEVEL_3
          : level4Phase === 'boss' || lightningStrikeX === null
            ? IMG_BG_LEVEL_4
            : IMG_BG_LEVEL_4_DANGER
        : currentLevel >= 3
          ? IMG_BG_LEVEL_3
          : currentLevel === 2
            ? IMG_BG_LEVEL_2
            : IMG_BG_LEVEL_1;

  const lightningWarningScale = Math.min(
    LIGHTNING_WIDTH /
      (LIGHTNING_WARNING_CONTENT.right - LIGHTNING_WARNING_CONTENT.left),
    LIGHTNING_WARNING_HEIGHT /
      (LIGHTNING_WARNING_CONTENT.bottom - LIGHTNING_WARNING_CONTENT.top)
  );
  const lightningWarningImageStyle = {
    position: 'absolute' as const,
    left:
      (LIGHTNING_WIDTH -
        (LIGHTNING_WARNING_CONTENT.right - LIGHTNING_WARNING_CONTENT.left) *
          lightningWarningScale) /
        2 -
      LIGHTNING_WARNING_CONTENT.left * lightningWarningScale,
    top:
      (LIGHTNING_WARNING_HEIGHT -
        (LIGHTNING_WARNING_CONTENT.bottom - LIGHTNING_WARNING_CONTENT.top) *
          lightningWarningScale) /
        2 -
      LIGHTNING_WARNING_CONTENT.top * lightningWarningScale,
    width: 1376 * lightningWarningScale,
    height: 768 * lightningWarningScale,
  };

  // Animación de absorción: la vaquita se encoge y se desvanece hacia el portal.
  const absorbProgress = portalAbsorb
    ? Math.min(
        1,
        Math.max(0, (view.now - portalAbsorb.startedAt) / PORTAL_ABSORB_DURATION)
      )
    : 0;
  const absorbEase = absorbProgress * absorbProgress;
  const portalCenterScreenX = portalAbsorb
    ? portalAbsorb.portalX - view.cameraX + portalAbsorb.portalWidth / 2
    : 0;

  // Recorte visible del sprite que se está dibujando (con o sin arma). Se usa
  // para centrar la vaquita sobre su caja de colisión y apoyar sus patas en el
  // suelo, sin las franjas transparentes del lienzo.
  const cowContent = isSlipping
    ? COW_SLIP_CONTENT
    : cowDead
      ? COW_UNARMED_CONTENT.death
      : armedSprite
        ? armedSprite.content
        : isShooting
          ? COW_UNARMED_CONTENT.attack
          : !view.isGrounded
            ? COW_UNARMED_CONTENT.jump
            : view.isMoving && walkFrame === 1
              ? COW_UNARMED_CONTENT.walk
              : COW_UNARMED_CONTENT.idle;
  const cowCanvasWidth = isSlipping
    ? COW_SLIP_CANVAS.width
    : armedSprite
      ? armedSprite.canvasWidth
      : COW_SPRITE_CANVAS.width;
  const cowCanvasHeight = isSlipping
    ? COW_SLIP_CANVAS.height
    : armedSprite
      ? armedSprite.canvasHeight
      : COW_SPRITE_CANVAS.height;

  const absorbScale = (1 - absorbEase * 0.92) * (cowEmpowered ? COW_POWER_SCALE : 1);
  const cowRenderWidth = COW_WIDTH * absorbScale;
  const cowRenderHeight = COW_HEIGHT * absorbScale;
  const deadBoxScale = cowDead ? COW_UNARMED_CONTENT.idle.height / COW_UNARMED_CONTENT.death.height : 1;
  const cowBoxWidth = isSlipping
    ? cowRenderWidth *
      COW_RENDER_BOX_SCALE *
      (COW_SPRITE_CANVAS.height / COW_SPRITE_CANVAS.width) *
      (COW_SLIP_CANVAS.width / COW_SLIP_CONTENT.height)
    : cowRenderWidth * COW_RENDER_BOX_SCALE * deadBoxScale;
  // La caja mantiene la proporción del lienzo para que `contain` no deje bandas
  // transparentes: así el dibujo toca el borde inferior (el suelo) de verdad.
  const cowBoxHeight = (cowBoxWidth * cowCanvasHeight) / cowCanvasWidth;
  const cowCanvasScale = cowBoxWidth / cowCanvasWidth;
  const cowContentWidth = cowContent.width * cowCanvasScale;
  const cowContentLeft = cowContent.x * cowCanvasScale;
  const cowContentBottomGap =
    (cowCanvasHeight - cowContent.y - cowContent.height) * cowCanvasScale;

  const cowRestLeft =
    view.cowScreenX + (COW_WIDTH - cowContentWidth) / 2 - cowContentLeft;
  const cowRestBottom = view.cowBottom - cowContentBottomGap;
  const cowBelowGround =
    (currentLevel < 3 || currentLevel === 5) &&
    view.cowBottom < GROUND_HEIGHT - 1;

  const cowRenderLeft = portalAbsorb
    ? cowRestLeft +
      (portalCenterScreenX - (view.cowScreenX + COW_WIDTH / 2)) * absorbEase
    : cowRestLeft;
  const cowRenderBottom = portalAbsorb
    ? cowRestBottom +
      (portalAbsorb.portalBottom +
        portalAbsorb.portalHeight / 2 -
        COW_HEIGHT / 2 -
        view.cowBottom) *
        absorbEase
    : cowRestBottom;

  // Arma equipada: el PNG se coloca sobre el puño del sprite, dimensionado según
  // el dibujo real del arma (no según su lienzo transparente).
  const cowWeapon = (() => {
    if (!armedSprite || currentWeapon === 0) {
      return null;
    }
    const weapon = WEAPONS[currentWeapon];
    const overlay = computeArmedWeaponOverlay(
      weapon,
      armedSprite,
      cowBoxWidth,
      cowBoxHeight
    );

    return {
      source: weapon.sprite,
      width: overlay.width,
      height: overlay.height,
      left: overlay.left,
      top: overlay.top,
      // Boca del cañón dentro de la caja del sprite (para el fogonazo).
      muzzleLocal: overlay.muzzleLocal,
    };
  })();

  // Arma sobre el sprite de sirena: se coloca en la mano levantada igual que en
  // los niveles 1 y 2, usando el recorte real del PNG del arma.
  const mermaidWeapon = (() => {
    if (currentLevel !== 3 || currentWeapon === 0 || cowDead) {
      return null;
    }
    const weapon = WEAPONS[currentWeapon];
    const gunScale = 40 / weapon.trim.width;
    const gripX = (weapon.trim.x + weapon.trim.width * 0.16) * gunScale;
    const gripY = (weapon.trim.y + weapon.trim.height * 0.8) * gunScale;
    return {
      source: weapon.sprite,
      width: weapon.canvasWidth * gunScale,
      height: weapon.canvasHeight * gunScale,
      left: 100 - gripX,
      top: 43 - gripY,
    };
  })();

  const flyingWeapon = (() => {
    if (currentLevel !== 4 || currentWeapon === 0 || cowDead) {
      return null;
    }
    return computeFlyingWeaponOverlay(WEAPONS[currentWeapon], true, isShooting);
  })();

  // Boca del cañón (desde la esquina superior izquierda de la caja de la vaquita).
  const muzzleLocalX = cowWeapon ? cowWeapon.muzzleLocal.x : COW_WIDTH + 8;
  const muzzleLocalYFromTop = cowWeapon
    ? cowWeapon.muzzleLocal.y
    : COW_HEIGHT * 0.72;
  // El fogonazo vive en la misma caja que el sprite (también sin arma).
  const muzzleBoxWidth = cowBoxWidth;
  const muzzleBoxHeight = cowBoxHeight;

  const handleDebugSelectLevel = useCallback(
    (level: number) => {
      pausedRef.current = false;
      setSettingsOpen(false);
      setIceSpikeResetKey((key) => key + 1);
      iceSpikeHitRef.current = false;
      closeShop();
      clearPortalTimer();
      clearLightningTimers();
      clearStun();
      resetLevel4State();
      resetLevel5Wolves();
      inputRef.current = {
        left: false,
        right: false,
        down: false,
        fire: false,
        jumpRequested: false,
      };
      leftHeldRef.current = false;
      rightHeldRef.current = false;
      downHeldRef.current = false;
      upHeldRef.current = false;
      isPressingLeftRef.current = false;
      isPressingRightRef.current = false;
      isMovingLeftRef.current = false;
      isMovingRightRef.current = false;
      velocityXRef.current = 0;
      velocityYRef.current = 0;
      jumpCountRef.current = 0;
      isGroundedRef.current = level < 3 || level === 5;
      gameOverRef.current = false;
      setGameOver(false);
      portalAbsorbRef.current = false;
      setPortalAbsorb(null);
      levelRef.current = level;
      setCurrentLevel(level);
      onLevelChange?.(level);
      onSelectLevel?.(level);
    },
    [
      clearLightningTimers,
      clearPortalTimer,
      closeShop,
      onLevelChange,
      onSelectLevel,
      clearStun,
      resetLevel4State,
      resetLevel5Wolves,
    ]
  );

  const shopPanelWidth = Math.min(320, screenWidth * 0.86);
  const letreroModalWidth = Math.min(screenWidth * 0.9, screenHeight * 1.55);
  const iceSpikeWidth = screenWidth * ICE_SPIKE_OVERLAY_WIDTH_RATIO;
  const iceSpikeHeight =
    (iceSpikeWidth * IMG_ICE_SPIKE_CANVAS_HEIGHT) /
    IMG_ICE_SPIKE_CANVAS_WIDTH;
  const isInvulnerable = view.now * 1000 < invulnerableUntil;
  const cowBlinkOpacity =
    isInvulnerable && Math.floor(view.now * 10) % 2 === 0 ? 0.45 : 1;
  const iceSinkOpacity =
    currentLevel === 5 && view.cowBottom < GROUND_HEIGHT
      ? Math.max(
          0,
          1 +
            (view.cowBottom - GROUND_HEIGHT) /
              (GROUND_HEIGHT - HOLE_DEATH_BOTTOM)
        )
      : 1;

  return (
    <Reanimated.View
      style={[
        styles.container,
        { width: '100%', height: '100%', overflow: 'hidden' },
        iceSpikeRain.shakeStyle,
      ]}
    >
      <Image
        source={backgroundImage}
        style={[styles.bgImage, { width: screenWidth, height: screenHeight }]}
        resizeMode="cover"
      />

      {currentLevel > 0 && (
        <Text
          style={[
            styles.levelText,
            { left: 10 + insets.left, top: 10 + insets.top },
          ]}
        >
          NIVEL {currentLevel}{' '}
          {levelCompleted ? '🟢 COMPLETADO' : ''}
        </Text>
      )}

      {currentLevel === 4 && orbBoostActive && (
        <View
          style={[
            styles.orbBoostBadge,
            { left: 10 + insets.left, top: 72 + insets.top },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.orbBoostText}>ESFERA AZUL · DAÑO ×3</Text>
        </View>
      )}

      <View
        style={[
          styles.livesHud,
          { left: 10 + insets.left, top: 40 + insets.top },
        ]}
        pointerEvents="none"
      >
        {Array.from({ length: MAX_LIVES }, (_, index) => (
          <Text
            key={index}
            style={[
              styles.lifeHeart,
              index < lives ? styles.lifeHeartFull : styles.lifeHeartEmpty,
            ]}
          >
            {index < lives ? '♥' : '♡'}
          </Text>
        ))}
      </View>

      {bossHp > 0 && (
        <View
          style={[
            styles.bossHpContainer,
            {
              top: 104 + insets.top,
              left: 10 + insets.left,
              right: 10 + insets.right,
            },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.bossHpLabel}>JEFE FINAL</Text>
          <View style={styles.bossHpTrack}>
            <Animated.View
              style={[
                styles.bossHpFill,
                {
                  width: bossHpAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.bossHpValue}>
            {bossHp}/
            {currentLevel === 4
              ? GARGOYLE_MAX_HP
              : currentLevel === 3
                ? DRAGON_HEALTH
                : BOSS_MAX_HP}
          </Text>
        </View>
      )}

      {/* El suelo se dibuja antes que el agua y los obstáculos para que el
          lago pueda ocupar visualmente todo el piso. El nivel 2 usa una
          paleta oscura acorde a su fondo. */}
      {(currentLevel < 4 || currentLevel === 5) && (
        <View
          style={[
            styles.ground,
            currentLevel === 2 && styles.groundNight,
            currentLevel === 3 && styles.groundUnderwater,
            currentLevel === 5 && styles.groundFinal,
          ]}
        >
          <GroundSurface
            isNight={currentLevel === 2}
            isUnderwater={currentLevel === 3}
            isFinal={currentLevel === 5}
          />
        </View>
      )}

      {currentLevel === 4 && level4Phase === 'run' && lightningWarningX !== null && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Number(lightningWarningX - view.cameraX - LIGHTNING_WIDTH / 2),
            top: 0,
            width: LIGHTNING_WIDTH,
            height: LIGHTNING_WARNING_HEIGHT,
            zIndex: 8,
            opacity: 0.55 + Math.sin(view.now * 10) * 0.35,
          }}
        >
          <Image
            source={IMG_URCHIN_WARNING}
            style={lightningWarningImageStyle}
            resizeMode="contain"
            fadeDuration={0}
            accessible={false}
          />
        </View>
      )}

      {visibleObstacles.map((obstacle) => {
        const left = Number(obstacle.x - view.cameraX);
        switch (obstacle.type) {
          case 'crate':
            return <CrateObstacle key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'spike':
            return <SpikeObstacle key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'slime':
            return (
              <SlimeObstacle
                key={obstacle.id}
                obstacle={obstacle}
                left={left}
                now={view.now}
              />
            );
          case 'ice_lake':
            return <IceLakeTrap key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'hole_trap':
            return (
              <HoleTrapObstacle
                key={obstacle.id}
                obstacle={obstacle}
                left={obstacle.x + obstacle.width / 2 - view.cameraX}
                now={view.now}
              />
            );
          case 'stone_trap':
            return <StoneTrapObstacle key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'bench_trap':
            return (
              <BenchTrapObstacle
                key={obstacle.id}
                obstacle={obstacle}
                left={left}
                active={obstacle.benchTrapActive === true}
              />
            );
          case 'cloud_trap':
            return (
              <CloudTrap
                key={obstacle.id}
                obstacle={obstacle}
                left={left}
                cracked={obstacle.cloudTrapCracked === true}
              />
            );
          case 'enemy':
            return (
              <EnemyObstacle
                key={obstacle.id}
                obstacle={obstacle}
                left={left}
                cowScreenX={view.cowScreenX}
                bossSpeed={Math.abs(obstacle.vx ?? 0)}
                bossMoving={
                  obstacle.hitFlash !== true && Math.abs(obstacle.vx ?? 0) > 1
                }
                bossFacing={obstacle.facing ?? 'right'}
              />
            );
          case 'destructible':
            return <DestructibleObstacle key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'moving':
            return <MovingObstacle key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'trap_platform':
            return <TrapPlatform key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'upper_platform':
            return (
              <UpperRoutePlatform key={obstacle.id} obstacle={obstacle} left={left} />
            );
          case 'floor_spines':
            return (
              <FloorSpines key={obstacle.id} obstacle={obstacle} left={left} />
            );
          case 'spines_barrier':
            return null;
          case 'boss_gate':
            return <BossGate key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'chase_trigger':
            return null;
          case 'chase_monster':
            return (
              <ChaseMonster
                key={obstacle.id}
                left={left}
                bottom={obstacle.bottom}
                facing={obstacle.facing ?? 'left'}
                phase={monsterPhase === 'idle' ? 'chase' : monsterPhase}
                hitFlash={
                  obstacle.lastHitTime !== undefined &&
                  view.now - obstacle.lastHitTime < 0.2
                }
                moving={obstacle.moving === true}
                firing={obstacle.fireballWindup === true}
                moveSpeed={Math.abs(obstacle.vx ?? 0) || CHASE_SPEED}
                style={{ zIndex: 5 }}
              />
            );
          case 'chase_spike':
            return (
              <ChaseSpike key={obstacle.id} obstacle={obstacle} left={left} />
            );
          case 'bat_trigger':
            return null;
          case 'bat':
            if (obstacle.active !== true) {
              return null;
            }
            return (
              <BatObstacle
                key={obstacle.id}
                obstacle={obstacle}
                left={left}
                now={view.now}
              />
            );
          case 'water':
            return (
              <WaterZone
                key={obstacle.id}
                obstacle={obstacle}
                left={left}
                now={view.now}
              />
            );
          case 'piranha':
            return <Piranha key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'spike_trap':
            return <SpikeTrap key={obstacle.id} obstacle={obstacle} left={left} />;
          case 'sea_dragon': {
            if (
              obstacle.dragonState === undefined ||
              obstacle.dragonState === 'hidden' ||
              obstacle.isDead
            ) {
              return null;
            }
            const frame = DRAGON_FRAMES[obstacle.dragonFrame ?? 0];
            return (
              <View
                key={obstacle.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: Number(obstacle.x - view.cameraX),
                  bottom: Number(obstacle.bottom),
                  width: DRAGON_BOX_WIDTH,
                  height: DRAGON_BOX_HEIGHT,
                  zIndex: 7,
                  transform: [
                    { scaleX: obstacle.facing === 'left' ? -1 : 1 },
                  ],
                }}
              >
                <Image
                  source={frame.source}
                  style={{
                    position: 'absolute',
                    ...getDragonImageStyle(frame),
                  }}
                  resizeMode="stretch"
                  fadeDuration={0}
                  accessible={false}
                />
              </View>
            );
          }
          case 'portal':
            if (currentLevel === 3) {
              return (
                <PortalNivel3
                  key={obstacle.id}
                  left={Number(left)}
                  bottom={Number(obstacle.bottom)}
                  width={obstacle.width}
                  height={obstacle.height}
                />
              );
            }
            return (
              <Portal
                key={obstacle.id}
                obstacle={obstacle}
                left={left}
                now={view.now}
                level={currentLevel}
              />
            );
          case 'goal':
            return <Goal key={obstacle.id} obstacle={obstacle} left={left} />;
          default:
            return null;
        }
      })}

      {currentLevel === 5 &&
        level5Wolves.map((wolf) => (
          <WolfEnemy
            key={wolf.id}
            left={Number(wolf.x - view.cameraX)}
            bottom={wolf.bottom}
            width={wolf.width}
            height={wolf.height}
            state={wolf.state}
            facing={wolf.facing}
            hitFlash={
              wolf.lastHitAt !== undefined && view.now - wolf.lastHitAt < 0.2
            }
            paused={
              settingsOpen || letreroOpen || shopOpen || gameOver || levelCompleted
            }
          />
        ))}

      {currentLevel === 4 &&
        level4Phase !== 'sea' &&
        birds.map((bird) => (
          <Bird
            key={bird.id}
            left={Number(bird.x - view.cameraX - BIRD_WIDTH / 2)}
            bottom={Number(bird.bottom)}
            facing={bird.facing}
          />
        ))}

      {visibleBullets.map((bullet) => (
        <View
          key={bullet.id}
          style={[
            styles.bullet,
            {
              left: Number(bullet.x - view.cameraX),
              bottom: Number(bullet.y - BULLET_RADIUS),
            },
          ]}
        >
          <View style={styles.bulletCore} />
          <View style={styles.bulletTrail} />
        </View>
      ))}

      {currentLevel === 3 && urchinWarning !== null && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Number(urchinWarning - view.cameraX - 70),
            bottom: SCREEN_HEIGHT - 160,
            width: 140,
            height: 78,
            zIndex: 8,
            opacity: 0.55 + Math.sin(view.now * 10) * 0.35,
          }}
        >
          <Image
            source={IMG_URCHIN_WARNING}
            style={{
              position: 'absolute',
              left: -344 * (140 / 684),
              bottom: -(768 - 572) * (140 / 684),
              width: 1376 * (140 / 684),
              height: 768 * (140 / 684),
            }}
            resizeMode="stretch"
            fadeDuration={0}
            accessible={false}
          />
        </View>
      )}

      {currentLevel === 3 &&
        urchins.map((urchin) => {
          const frameIndex =
            Math.floor((view.now + urchin.id * 0.05) / URCHIN_FRAME_SECONDS) %
            URCHIN_FRAMES.length;
          return (
            <View
              key={urchin.id}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: Number(
                  urchin.x - view.cameraX - URCHIN_VISIBLE_SIZE / 2
                ),
                bottom: Number(urchin.bottom - URCHIN_VISIBLE_SIZE / 2),
                width: URCHIN_VISIBLE_SIZE,
                height: URCHIN_VISIBLE_SIZE,
                zIndex: 8,
              }}
            >
              <Image
                source={URCHIN_FRAMES[frameIndex].source}
                style={urchinFrameStyle(URCHIN_FRAMES[frameIndex])}
                resizeMode="stretch"
                fadeDuration={0}
                accessible={false}
              />
            </View>
          );
        })}

      {currentLevel === 3 &&
        octopusColumns.map((column) => {
          const attacking = view.now < column.attackUntil;
          const spriteIndex = attacking
            ? 2
            : Math.floor(view.now / OCTO_ANIM_SECONDS) % 2;
          const source = OCTO_SPRITES[column.variant][spriteIndex];
          const content = OCTO_CONTENT[column.variant][spriteIndex];
          return (
            <React.Fragment key={`octo-${column.id}`}>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: Number(
                    column.x - view.cameraX - OCTO_COLUMN_WIDTH / 2
                  ),
                  top: 0,
                  width: OCTO_COLUMN_WIDTH,
                  height: OCTO_SPRITE_HEIGHT,
                  overflow: 'hidden',
                  zIndex: 3,
                }}
              >
                <Image
                  source={source}
                  style={{
                    position: 'absolute',
                    ...getOctoImageStyle(content.upper, 'upper'),
                  }}
                  resizeMode="contain"
                  fadeDuration={0}
                  accessible={false}
                />
              </View>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: Number(
                    column.x - view.cameraX - OCTO_COLUMN_WIDTH / 2
                  ),
                  bottom: GROUND_HEIGHT,
                  width: OCTO_COLUMN_WIDTH,
                  height: OCTO_SPRITE_HEIGHT,
                  overflow: 'hidden',
                  zIndex: 3,
                }}
              >
                <Image
                  source={source}
                  style={{
                    position: 'absolute',
                    ...getOctoImageStyle(content.lower, 'lower'),
                  }}
                  resizeMode="contain"
                  fadeDuration={0}
                  accessible={false}
                />
              </View>
            </React.Fragment>
          );
        })}

      {currentLevel === 3 &&
        octopusBalls.map((ball) => (
          <View
            key={`octoball-${ball.id}`}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: Number(ball.x - view.cameraX - OCTO_BALL_SIZE / 2),
              bottom: Number(ball.bottom - OCTO_BALL_SIZE / 2),
              width: OCTO_BALL_SIZE,
              height: OCTO_BALL_SIZE,
              borderRadius: OCTO_BALL_SIZE / 2,
              backgroundColor: '#08080d',
              shadowColor: '#000',
              shadowOpacity: 0.8,
              shadowRadius: 8,
              elevation: 8,
              zIndex: 9,
            }}
          />
        ))}

      {visibleFireballs.map((fireball) => (
        <View
          key={fireball.id}
          pointerEvents="none"
          style={[
            styles.fireball,
            {
              left: Number(fireball.x - view.cameraX - FIREBALL_VISUAL_WIDTH / 2),
              bottom: Number(fireball.y - FIREBALL_VISUAL_HEIGHT / 2),
              transform: [{ scaleX: fireball.vx < 0 ? -1 : 1 }],
            },
          ]}
        >
          <View style={styles.fireballTail} />
          <View style={styles.fireballCore} />
        </View>
      ))}

      {floatingCoins.map((coin) => (
        <FloatingCoinComponent
          key={coin.id}
          coin={coin}
          cameraX={view.cameraX}
          now={view.now}
        />
      ))}

      {visibleCoins.map((coin) => (
        <View
          key={coin.id}
          style={[
            styles.coin,
            {
              left: Number(coin.x - view.cameraX),
              bottom: Number(coin.y),
            },
          ]}
        >
          <View style={styles.coinShine} />
        </View>
      ))}

      {powerOrb && !cowEmpowered && (
        <View
          pointerEvents="none"
          style={[
            styles.powerOrb,
            {
              left: Number(powerOrb.x - view.cameraX - POWER_ORB_SIZE / 2),
              bottom: Number(powerOrb.bottom - POWER_ORB_SIZE / 2),
            },
          ]}
        >
          <View style={styles.powerOrbCore} />
        </View>
      )}

      {deathEffects.map((effect) => {
        const age = Math.max(0, view.now - effect.born);
        const opacity = Math.max(0, 1 - age / 0.6);
        const scale = Math.max(0.3, 1 - age / 0.6);
        const left = Number(effect.x - view.cameraX - 12);
        const bottom = Number(effect.y + 16);
        return (
          <View
            key={effect.id}
            style={[
              styles.deathEffect,
              {
                left,
                bottom,
                opacity,
                transform: [{ scale }],
              },
            ]}
          >
            <View style={styles.deathParticle} />
            <View style={[styles.deathParticle, { left: 6 }]} />
            <View style={[styles.deathParticle, { left: 12 }]} />
          </View>
        );
      })}

      {(currentLevel < 3 || currentLevel === 5) &&
        view.now - muzzleFlashBorn < 0.12 && (
          <View
            style={[
              styles.muzzleFlash,
              {
                left: Number(
                  facing === 'right'
                    ? cowRenderLeft + muzzleLocalX
                    : cowRenderLeft + muzzleBoxWidth - muzzleLocalX
                ),
                bottom: Number(
                  cowRenderBottom + muzzleBoxHeight - muzzleLocalYFromTop
                ),
              },
            ]}
          />
        )}

      {currentLevel === 4 && level4Phase === 'run' &&
        level4Portals.map((portal) => (
          <PortalTrampaSprite
            key={`level4-portal-${portal.id}`}
            left={Number(portal.x - view.cameraX)}
            bottom={Number(portal.bottom)}
            size={LEVEL4_PORTAL_SIZE}
          />
        ))}

      {currentLevel === 4 &&
        level4Phase === 'boss' &&
        gargoyle &&
        !gargoyle.vanished && (
        <GargoyleBoss
          left={Number(gargoyle.x - view.cameraX)}
          bottom={Number(gargoyle.bottom)}
          facing={
            view.cowScreenX + COW_WIDTH / 2 <
            gargoyle.x - view.cameraX + GARGOYLE_WIDTH / 2
              ? 'left'
              : 'right'
          }
          close={
            Math.abs(
              gargoyle.x - view.cameraX + GARGOYLE_WIDTH / 2 -
                (view.cowScreenX + COW_WIDTH / 2)
            ) < GARGOYLE_CLOSE_DISTANCE
          }
          hitFlash={
            gargoyle.lastHitAt > 0 && view.now - gargoyle.lastHitAt < 0.45
          }
        />
      )}

      {currentLevel === 4 && level4Phase === 'boss' &&
        blueOrbs.map((orb) => (
          <View
            key={`blue-orb-${orb.id}`}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: Number(orb.x - view.cameraX - BLUE_ORB_SIZE / 2),
              bottom: Number(orb.bottom - BLUE_ORB_SIZE / 2),
              width: BLUE_ORB_SIZE,
              height: BLUE_ORB_SIZE,
              borderRadius: BLUE_ORB_SIZE / 2,
              backgroundColor: '#6fe4ff',
              borderWidth: 2,
              borderColor: '#ffffff',
              shadowColor: '#35c6ff',
              shadowOpacity: 0.9,
              shadowRadius: 12,
              elevation: 8,
            }}
          />
        ))}

      {/* Aviso fijo junto a las últimas púas del nivel 2. */}
      {currentLevel === 2 && (
        <Pressable
          onPress={openLetrero}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Ver cartel: ya no hay paso"
          style={{
            position: 'absolute',
            left: Number(LAST_CHASE_PLATFORM_X - 30 - view.cameraX),
            bottom: GROUND_HEIGHT,
            width: LETRERO_NIVEL2_WIDTH,
            height: LETRERO_NIVEL2_HEIGHT,
          }}
        >
          <Image
            source={IMG_LETRERO_NIVEL2}
            style={{ width: '100%', height: '100%' }}
            resizeMode="contain"
            fadeDuration={0}
            accessible={false}
          />
        </Pressable>
      )}

      {currentLevel === 4 && bossDefeated && level5Portal && (
        <PortalTrampaSprite
          left={Number(level5Portal.x - view.cameraX)}
          bottom={Number(level5Portal.bottom)}
          size={LEVEL4_PORTAL_SIZE}
        />
      )}

      {currentLevel === 4 ? (
        <FlyingCow
          facing={facing}
          isMoving={view.isMoving && !cowStunned}
          isShooting={isShooting && !cowStunned}
          upgradedWeapon={currentWeapon > 0}
          weapon={flyingWeapon}
          diving={divingVisual && !cowStunned}
          stunned={cowStunned}
          dead={cowDead}
          style={[
            styles.cow,
            {
              left: Number(
                cowRenderLeft +
                  (cowRenderWidth - (cowDead ? DEAD_BOX_WIDTH : COW_WIDTH)) / 2
              ),
              bottom: Number(
                cowRenderBottom +
                  (cowRenderHeight - (cowDead ? DEAD_BOX_HEIGHT : COW_HEIGHT)) / 2
              ),
              opacity: cowDead ? 1 : (1 - absorbEase) * cowBlinkOpacity,
            },
          ]}
        />
      ) : currentLevel === 3 ? (
        <MermaidCow
          facing={facing}
          isMoving={view.isMoving}
          isShooting={isShooting}
          upgradedWeapon={currentWeapon > 0}
          weapon={isShooting ? mermaidWeapon : null}
          diving={divingVisual}
          rising={risingVisual}
          now={view.now}
          dead={cowDead}
          style={[
            styles.cow,
            {
              left: Number(cowRenderLeft + (cowRenderWidth - COW_WIDTH) / 2),
              bottom: Number(cowRenderBottom + (cowRenderHeight - COW_HEIGHT) / 2),
              opacity: cowDead ? 1 : (1 - absorbEase) * cowBlinkOpacity,
            },
          ]}
          width={COW_WIDTH}
          height={COW_HEIGHT}
        />
      ) : (
        <Cow
          facing={facing}
          width={cowBoxWidth}
          height={cowBoxHeight}
          isMoving={view.isMoving && !isSlipping}
          isJumping={!view.isGrounded}
          spriteSource={cowSprite}
          resizeMode={cowDead ? 'cover' : 'contain'}
          weapon={cowDead ? null : cowWeapon}
          style={[
            styles.cow,
            {
              left: Number(cowRenderLeft),
              bottom: Number(cowRenderBottom),
              zIndex: cowBelowGround ? 5 : undefined,
              opacity: (1 - absorbEase) * cowBlinkOpacity * iceSinkOpacity,
            },
          ]}
        />
      )}

      {/* El lodo se pinta después de la vaquita para que la tape al hundirse. */}
      {visibleObstacles
        .filter((obstacle) => obstacle.type === 'mud_trap')
        .map((obstacle) => (
          <MudTrapZone
            key={obstacle.id}
            width={obstacle.width}
            left={Number(obstacle.x - view.cameraX)}
            bottom={obstacle.bottom}
            height={obstacle.height}
            isTriggered={obstacle.mudTriggered === true}
            onSinkComplete={handleMudSinkComplete}
          />
        ))}

      {currentLevel === 5 && iceSpikeRain.phase !== 'idle' && (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { zIndex: 6 }]}
        >
          {iceSpikeRain.phase === 'warning' ? (
            <Image
              source={IMG_ICE_SPIKE_WARNING}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              fadeDuration={0}
              accessible={false}
            />
          ) : (
            <Image
              source={IMG_ICE_SPIKE_FRAMES[iceSpikeRain.frameIndex]}
              style={{
                position: 'absolute',
                left: (screenWidth - iceSpikeWidth) / 2,
                bottom: GROUND_HEIGHT - 10,
                width: iceSpikeWidth,
                height: iceSpikeHeight,
              }}
              resizeMode="contain"
              fadeDuration={0}
              accessible={false}
            />
          )}
        </View>
      )}

      <CurrentScore score={score} top={16 + insets.top} />

      {/* Botón de configuración/ajustes en la esquina superior derecha */}
      <Pressable
        onPress={openSettings}
        style={({ pressed }) => [
          styles.settingsButton,
          pressed && styles.settingsButtonPressed,
          { top: 14 + insets.top, right: 10 + insets.right },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Abrir configuración"
      >
        <Text style={styles.settingsIcon}>⚙</Text>
      </Pressable>

      {/* HUD de arma y monedas: abre la armería */}
      <Pressable
        onPress={openShop}
        style={({ pressed }) => [
          styles.hud,
          pressed && styles.hudPressed,
          { top: 14 + insets.top, right: 10 + insets.right + 52 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Abrir armería de armas"
      >
        <View style={styles.hudWeapon}>
          <View
            style={[
              styles.hudWeaponRow,
              {
                borderLeftWidth: currentWeapon > 0 ? 4 : 0,
                borderLeftColor: currentWeapon > 0 ? '#ffe14d' : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.hudWeaponText,
                currentWeapon > 0 && styles.hudWeaponUpgraded,
              ]}
            >
              {currentWeapon > 0 ? '★ ' : ''}
              {WEAPONS[currentWeapon].name} · Nv.{currentWeapon + 1}
            </Text>
          </View>
          <View style={styles.hudCoinRow}>
            <View style={styles.hudCoinDot} />
            <Text style={styles.hudCoinsText}>{coins}</Text>
          </View>
          <Text style={styles.hudOpenHint}>ARMERÍA ▾</Text>
        </View>
      </Pressable>

      <TouchControls
        disabled={gameOver}
        onLeftPressIn={handleLeftPressIn}
        onLeftPressOut={handleLeftPressOut}
        onRightPressIn={handleRightPressIn}
        onRightPressOut={handleRightPressOut}
        onJumpPressIn={handleJumpPressIn}
        onJumpPressOut={handleJumpPressOut}
        onDownPressIn={handleDownPressIn}
        onDownPressOut={handleDownPressOut}
        showDown={currentLevel === 3 || currentLevel === 4}
        onShootPressIn={handleShootPressIn}
        onShootPressOut={handleShootPressOut}
      />

      {onSelectLevel && (
        <DebugLevelSelector onSelectLevel={handleDebugSelectLevel} />
      )}

      {/* Armería deslizante */}
      <View
        pointerEvents={shopOpen ? 'auto' : 'none'}
        style={styles.shopOverlay}
      >
        <Animated.View style={[styles.shopBackdrop, { opacity: shopSlide }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeShop} />
        </Animated.View>

        <Animated.View
          style={[
            styles.shopPanel,
            {
              width: shopPanelWidth,
              transform: [
                {
                  translateX: shopSlide.interpolate({
                    inputRange: [0, 1],
                    outputRange: [shopPanelWidth, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.shopHeader}>
            <View>
              <Text style={styles.shopTitle}>ARMERÍA</Text>
              <View style={styles.hudCoinRow}>
                <View style={styles.hudCoinDot} />
                <Text style={styles.shopCoinsText}>{coins}</Text>
              </View>
            </View>
            <Pressable
              onPress={closeShop}
              style={({ pressed }) => [
                styles.shopClose,
                pressed && styles.shopClosePressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Cerrar armería"
            >
              <Text style={styles.shopCloseText}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.shopHint}>
            Compra armas con monedas. Cada arma es más potente y hace más daño a
            los jefes.
          </Text>

          <ScrollView
            style={styles.shopList}
            contentContainerStyle={styles.shopListContent}
            showsVerticalScrollIndicator={false}
          >
            {WEAPONS.map((weapon, index) => {
              const isCurrent = index === currentWeapon;
              const isOwned = ownedWeapons[index];
              const canAfford = coins >= weapon.price;
              // El arma de serie (0) siempre está equipada; las demás, si son la
              // actual, se pueden desequipar.
              const disabled = isCurrent ? index === 0 : !isOwned && !canAfford;
              const label = isCurrent
                ? (index === 0 ? 'EQUIPADA' : 'DESEQUIPAR')
                : isOwned
                  ? 'EQUIPAR'
                  : canAfford
                    ? 'COMPRAR'
                    : `FALTAN ${weapon.price - coins}`;

              return (
                <View
                  key={weapon.name}
                  style={[styles.shopCard, isCurrent && styles.shopCardCurrent]}
                >
                  <Image
                    source={weapon.sprite}
                    style={styles.shopCardImage}
                    resizeMode="contain"
                  />
                  <View style={styles.shopCardInfo}>
                    <Text style={styles.shopCardName}>
                      {weapon.name} · Nv.{index + 1}
                    </Text>
                    <Text style={styles.shopCardStats}>
                      Daño {weapon.damage} · Cadencia{' '}
                      {Math.round(1 / weapon.cooldown)}/s
                    </Text>
                    <View style={styles.shopCardFooter}>
                      <View style={styles.shopPrice}>
                        <View style={styles.hudCoinDot} />
                        <Text style={styles.shopPriceText}>
                          {weapon.price === 0 ? 'GRATIS' : weapon.price}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => buyOrEquipWeapon(index)}
                        disabled={disabled}
                        style={({ pressed }) => [
                          styles.shopBuyButton,
                          isCurrent && index === 0 && styles.shopEquippedButton,
                          isCurrent && index > 0 && styles.shopUnequipButton,
                          disabled && !isCurrent && styles.shopBuyButtonDisabled,
                          pressed && !disabled && styles.shopBuyButtonPressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${label} ${weapon.name}`}
                        accessibilityState={{ disabled }}
                      >
                        <Text
                          style={[
                            styles.shopBuyText,
                            disabled &&
                              !isCurrent &&
                              styles.shopBuyTextDisabled,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </Animated.View>
      </View>

      {letreroOpen && (
        <View style={styles.letreroOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeLetrero} />
          <Image
            source={IMG_LETRERO_NIVEL2}
            style={{
              width: letreroModalWidth,
              height: (letreroModalWidth * 768) / 1376,
            }}
            resizeMode="contain"
            fadeDuration={0}
            accessible={false}
          />
          <Pressable
            onPress={closeLetrero}
            style={({ pressed }) => [
              styles.letreroClose,
              { top: insets.top + 12, right: 16 },
              pressed && styles.letreroClosePressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Cerrar cartel"
          >
            <Text style={styles.letreroCloseText}>✕</Text>
          </Pressable>
        </View>
      )}

      <SettingsMenu
        visible={settingsOpen}
        isAuthenticated={isAuthenticated}
        username={username}
        onResume={resumeFromSettings}
        onBackToLevels={
          isAuthenticated ? handleBackToLevelsFromMenu : undefined
        }
        onLogout={isAuthenticated ? handleLogoutFromMenu : undefined}
      />

      <GameOverModal
        visible={gameOver}
        score={score}
        bestScore={bestScore}
        onRestart={restart}
        onExit={onExit}
        onSelectLevel={onSelectLevel ? handleDebugSelectLevel : undefined}
      />
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#cfe9f4',
  },
  backgroundLayer: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: -1,
  },
  bgImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    zIndex: -1,
  },
  landscape: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
    overflow: 'hidden',
  },
  skyBand: {
    flex: 1,
  },
  hill: {
    position: 'absolute',
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
  },
  hillFarOne: {
    left: '-30%',
    bottom: GROUND_HEIGHT - 6,
    width: '85%',
    height: 180,
    backgroundColor: '#b3e094',
  },
  hillFarTwo: {
    left: '30%',
    bottom: GROUND_HEIGHT - 4,
    width: '95%',
    height: 205,
    backgroundColor: '#a3d787',
  },
  hillMidOne: {
    left: '-20%',
    bottom: GROUND_HEIGHT - 10,
    width: '70%',
    height: 145,
    backgroundColor: '#83ca67',
  },
  hillMidTwo: {
    left: '42%',
    bottom: GROUND_HEIGHT - 8,
    width: '80%',
    height: 165,
    backgroundColor: '#72be56',
  },
  horizonHaze: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: GROUND_HEIGHT,
    height: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  forestRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: GROUND_HEIGHT - 2,
    height: 54,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: 2,
  },
  tree: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  treeFoliage: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderBottomWidth: 26,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#2f7d3a',
  },
  treeTrunk: {
    width: 4,
    height: 8,
    backgroundColor: '#5b3d27',
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
  },
  loadingText: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 24,
  },
  cow: {
    position: 'absolute',
  },
  obstacle: {
    position: 'absolute',
    bottom: 0,
  },
  obstacleImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  chaseSpikeBase: {
    position: 'absolute',
    left: -4,
    right: -4,
    bottom: 0,
    height: 14,
    borderRadius: 6,
    backgroundColor: '#2b2530',
    borderTopWidth: 3,
    borderTopColor: '#4d4554',
  },
  chaseSpikeSprite: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 8,
    height: CHASE_SPIKE_HEIGHT - 8,
    width: '100%',
  },
  stonePlatform: {
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#4b4238',
    backgroundColor: '#6f6559',
    shadowColor: '#0a1a12',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.45,
    shadowRadius: 9,
    elevation: 8,
  },
  stoneShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '38%',
    backgroundColor: 'rgba(38, 32, 26, 0.28)',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  stoneHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  stoneSeamHorizontal: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: '46%',
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(40, 35, 29, 0.4)',
  },
  stoneSeamVertical: {
    position: 'absolute',
    top: '46%',
    bottom: 8,
    left: '50%',
    width: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(40, 35, 29, 0.35)',
  },
  stoneMossLeft: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: '38%',
    height: '40%',
    backgroundColor: 'rgba(110, 180, 70, 0.32)',
    borderTopRightRadius: 26,
  },
  stoneMossRight: {
    position: 'absolute',
    right: 0,
    top: '30%',
    width: '26%',
    height: '34%',
    backgroundColor: 'rgba(110, 180, 70, 0.22)',
    borderBottomLeftRadius: 18,
  },
  woodPlatform: {
    borderRadius: 10,
    borderWidth: 3,
    borderColor: '#5a381c',
    backgroundColor: '#8a5a2f',
    shadowColor: '#1e1206',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.45,
    shadowRadius: 9,
    elevation: 8,
  },
  woodPlankLineOne: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: '34%',
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(70, 42, 20, 0.55)',
  },
  woodPlankLineTwo: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: '68%',
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(70, 42, 20, 0.5)',
  },
  woodGrainOne: {
    position: 'absolute',
    left: '16%',
    width: '52%',
    top: '22%',
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(60, 35, 15, 0.32)',
    transform: [{ rotate: '-2deg' }],
  },
  woodGrainTwo: {
    position: 'absolute',
    right: '14%',
    width: '40%',
    top: '80%',
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(60, 35, 15, 0.28)',
    transform: [{ rotate: '2deg' }],
  },
  woodTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: 'rgba(255, 210, 150, 0.28)',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  woodMoss: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: '34%',
    height: '30%',
    backgroundColor: 'rgba(110, 180, 70, 0.26)',
    borderTopRightRadius: 20,
  },
  platformGrass: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 14,
    backgroundColor: '#7ed957',
    borderBottomWidth: 3,
    borderBottomColor: '#4f9e2f',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  platformGrassThin: {
    height: 8,
    borderBottomWidth: 2,
  },
  platformGrassHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  spikeSlot: {
    position: 'absolute',
    bottom: 0,
  },
  spike: {
    borderRadius: 10,
    shadowColor: '#ff2d2d',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 8,
  },
  spikeDirt: {
    position: 'absolute',
    left: -4,
    right: -4,
    bottom: 0,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3f2a1b',
  },
  spikeGlow: {
    position: 'absolute',
    top: -10,
    left: -8,
    right: -8,
    bottom: -2,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 120, 100, 0.35)',
  },
  spikeTriangle: {
    width: 0,
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#ff2b2b',
    borderTopWidth: 0,
  },
  spikeHighlight: {
    position: 'absolute',
    bottom: 0,
    width: 0,
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#ff8a6b',
    borderTopWidth: 0,
  },
  spikeBase: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#7a1f16',
  },
  ground: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: GROUND_HEIGHT,
    backgroundColor: '#7b6650',
    borderTopWidth: 4,
    borderTopColor: '#4f3f2f',
  },
  groundNight: {
    backgroundColor: '#2b2530',
    borderTopColor: '#16121b',
  },
  groundUnderwater: {
    backgroundColor: '#0d3a4d',
    borderTopColor: '#082736',
  },
  groundFinal: {
    backgroundColor: 'rgba(205, 232, 242, 0.9)',
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
  },
  groundFog: {
    position: 'absolute',
    top: 2,
    left: 0,
    right: 0,
    height: 26,
    backgroundColor: 'rgba(178, 156, 196, 0.10)',
  },
  stoneRow: {
    position: 'absolute',
    top: 26,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 4,
  },
  stoneBlock: {
    flex: 1,
    marginHorizontal: 3,
    marginVertical: 4,
    backgroundColor: '#8d765c',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#5f4c39',
    borderTopColor: '#a8927a',
  },
  stoneBlockNight: {
    backgroundColor: '#3c3543',
    borderColor: '#241f29',
    borderTopColor: '#4d4554',
  },
  grass: {
    position: 'absolute',
    top: -4,
    left: 0,
    right: 0,
    height: 26,
    backgroundColor: '#74c947',
    borderBottomWidth: 4,
    borderBottomColor: '#4a8c2a',
  },
  grassNight: {
    backgroundColor: '#3a3444',
    borderBottomColor: '#221d28',
  },
  grassHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  grassHighlightNight: {
    backgroundColor: 'rgba(196, 170, 214, 0.14)',
  },
  groundEdgeLight: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 2,
  },
  groundEdgeShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 17,
    height: 5,
  },
  groundTileInner: {
    position: 'absolute',
    left: 2,
    right: 2,
    top: 2,
    bottom: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  groundSpeck: {
    position: 'absolute',
    borderRadius: 1,
  },
  groundBevel: {
    position: 'absolute',
    left: 2,
    right: 2,
    bottom: 2,
    height: 2,
  },
  groundBevelTop: {
    position: 'absolute',
    left: 3,
    right: 3,
    top: 1,
    height: 2,
  },
  groundCrack: {
    position: 'absolute',
    width: 1.5,
    borderRadius: 1,
  },
  bullet: {
    position: 'absolute',
    width: 16,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(225, 245, 254, 0.95)',
    borderWidth: 1.5,
    borderColor: '#4fc3f7',
    shadowColor: '#00bcd4',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 8,
  },
  fireball: {
    position: 'absolute',
    width: FIREBALL_VISUAL_WIDTH,
    height: FIREBALL_VISUAL_HEIGHT,
    borderRadius: FIREBALL_VISUAL_HEIGHT / 2,
    backgroundColor: 'rgba(255, 96, 24, 0.92)',
    borderWidth: 2,
    borderColor: '#ffcf5c',
    shadowColor: '#ff4a12',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 12,
    zIndex: 6,
  },
  fireballCore: {
    position: 'absolute',
    left: FIREBALL_VISUAL_WIDTH * 0.42,
    top: 3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#fff1a8',
    borderWidth: 2,
    borderColor: '#ff8a2b',
  },
  fireballTail: {
    position: 'absolute',
    left: -16,
    top: 4,
    width: 26,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 62, 12, 0.7)',
  },
  bulletCore: {
    position: 'absolute',
    left: 3,
    top: 2,
    width: 8,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ffffff',
  },
  bulletTrail: {
    position: 'absolute',
    left: -7,
    top: 2,
    width: 9,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(129, 212, 250, 0.75)',
  },
  muzzleFlash: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(225, 245, 254, 0.9)',
    borderWidth: 2,
    borderColor: '#4fc3f7',
    shadowColor: '#00bcd4',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 14,
    zIndex: 20,
  },
  coin: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ffe14d',
    borderWidth: 2,
    borderColor: '#ffb020',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ffd54a',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 8,
  },
  coinHalo: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 225, 77, 0.35)',
    zIndex: 9,
  },
  powerOrb: {
    position: 'absolute',
    width: POWER_ORB_SIZE,
    height: POWER_ORB_SIZE,
    borderRadius: POWER_ORB_SIZE / 2,
    borderWidth: 3,
    borderColor: '#8fe9ff',
    backgroundColor: 'rgba(40, 150, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#29b6ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 12,
    zIndex: 10,
  },
  powerOrbCore: {
    width: POWER_ORB_SIZE * 0.4,
    height: POWER_ORB_SIZE * 0.4,
    borderRadius: POWER_ORB_SIZE * 0.2,
    backgroundColor: '#e1f5ff',
  },
  coinShine: {
    position: 'absolute',
    top: 3,
    left: 4,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  terrainSegment: {
    position: 'absolute',
    backgroundColor: COLORS.ground,
    borderTopWidth: 4,
    borderTopColor: '#a7661c',
  },
  terrainHole: {
    position: 'absolute',
    backgroundColor: '#3a2414',
    opacity: 0.7,
  },
  hud: {
    position: 'absolute',
    top: 14,
    right: 10,
    backgroundColor: 'rgba(12, 40, 58, 0.45)',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 118,
    shadowColor: '#062033',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
    zIndex: 100,
  },
  hudWeapon: {
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  hudWeaponText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
  hudCoinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  hudCoinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 6,
    backgroundColor: '#ffe14d',
    borderWidth: 2,
    borderColor: '#ffb020',
    shadowColor: '#ffd54a',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
    elevation: 4,
  },
  hudCoinsText: {
    color: '#ffe14d',
    fontSize: 14,
    fontWeight: '800',
  },
  destructibleCrack: {
    position: 'absolute',
    left: '24%',
    top: '28%',
    width: 4,
    height: '42%',
    backgroundColor: 'rgba(38, 32, 26, 0.55)',
    transform: [{ rotate: '12deg' }],
  },
  destructibleCrackSmall: {
    position: 'absolute',
    left: '52%',
    top: '52%',
    width: 3,
    height: '24%',
    backgroundColor: 'rgba(38, 32, 26, 0.45)',
    transform: [{ rotate: '-18deg' }],
  },
  bossHealthBarBackground: {
    position: 'absolute',
    height: 6,
    backgroundColor: '#333333',
    borderRadius: 3,
    zIndex: 20,
  },
  bossHealthBarFill: {
    position: 'absolute',
    height: 6,
    borderRadius: 3,
    zIndex: 21,
  },
  floatingGlow: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 245, 210, 0.45)',
    backgroundColor: 'rgba(255, 245, 210, 0.08)',
  },
  hudWeaponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  hudWeaponUpgraded: {
    color: '#ffe14d',
    fontWeight: '700',
  },
  hudUpgradeText: {
    color: '#ffe14d',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  hudPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  settingsButton: {
    position: 'absolute',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    backgroundColor: 'rgba(12, 40, 58, 0.55)',
    shadowColor: '#062033',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
    zIndex: 110,
  },
  settingsButtonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.94 }],
  },
  settingsIcon: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 24,
  },
  hudOpenHint: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  shopOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 120,
    elevation: 120,
  },
  shopBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(4, 15, 24, 0.62)',
  },
  shopPanel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9, 27, 40, 0.97)',
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255, 225, 77, 0.65)',
    paddingTop: 18,
    paddingHorizontal: 14,
    paddingBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: -8, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 24,
  },
  shopHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  shopTitle: {
    color: '#ffe14d',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  shopCoinsText: {
    color: '#ffe14d',
    fontSize: 15,
    fontWeight: '800',
  },
  shopClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  shopClosePressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  shopCloseText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  letreroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.68)',
    zIndex: 300,
    elevation: 30,
  },
  letreroClose: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  letreroClosePressed: {
    opacity: 0.7,
    transform: [{ scale: 0.94 }],
  },
  letreroCloseText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 26,
  },
  shopHint: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    marginTop: 10,
    marginBottom: 12,
    lineHeight: 15,
  },
  shopList: {
    flex: 1,
  },
  shopListContent: {
    paddingBottom: 18,
    gap: 10,
  },
  shopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    padding: 10,
    gap: 10,
  },
  shopCardCurrent: {
    borderColor: '#ffe14d',
    backgroundColor: 'rgba(255, 225, 77, 0.12)',
  },
  shopCardImage: {
    width: 86,
    height: 50,
  },
  shopCardInfo: {
    flex: 1,
  },
  shopCardName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  shopCardStats: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 10,
    marginTop: 2,
  },
  shopCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  shopPrice: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopPriceText: {
    color: '#ffe14d',
    fontSize: 13,
    fontWeight: '900',
  },
  shopBuyButton: {
    backgroundColor: '#ffe14d',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 86,
    alignItems: 'center',
  },
  shopEquippedButton: {
    backgroundColor: 'rgba(255, 225, 77, 0.25)',
    borderWidth: 1,
    borderColor: '#ffe14d',
  },
  shopUnequipButton: {
    backgroundColor: 'rgba(255, 80, 80, 0.25)',
    borderWidth: 1,
    borderColor: '#ff5050',
  },
  shopBuyButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  shopBuyButtonPressed: {
    opacity: 0.8,
  },
  shopBuyText: {
    color: '#0a2233',
    fontSize: 11,
    fontWeight: '900',
  },
  shopBuyTextDisabled: {
    color: 'rgba(255, 255, 255, 0.55)',
  },
  deathEffect: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 15,
  },
  deathParticle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ff4444',
    marginHorizontal: 2,
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 6,
  },

  grassTufts: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  // ---- Estilos nuevos obstÃ¡culos ----
  levelText: {
    position: 'absolute',
    left: 10,
    top: 10,
    zIndex: 100,
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  orbBoostBadge: {
    position: 'absolute',
    left: 10,
    top: 72,
    zIndex: 100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(20, 90, 170, 0.75)',
    borderWidth: 1,
    borderColor: '#6fe4ff',
  },
  orbBoostText: {
    color: '#d9f6ff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  livesHud: {
    position: 'absolute',
    left: 10,
    top: 40,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  lifeHeart: {
    fontSize: 20,
    lineHeight: 24,
    marginRight: 3,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  lifeHeartFull: {
    color: '#ff4d6d',
  },
  lifeHeartEmpty: {
    color: 'rgba(255,255,255,0.45)',
  },
  bossHpContainer: {
    position: 'absolute',
    top: 104,
    left: 10,
    right: 10,
    zIndex: 100,
    alignItems: 'center',
  },
  bossHpLabel: {
    color: '#ffd166',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  bossHpTrack: {
    marginTop: 4,
    width: '100%',
    maxWidth: 320,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: 'rgba(0,0,0,0.65)',
    overflow: 'hidden',
  },
  bossHpFill: {
    height: '100%',
    backgroundColor: '#ff3b30',
  },
  bossHpValue: {
    marginTop: 2,
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  trapPlatformBase: {
    backgroundColor: '#8d6e63',
    borderWidth: 2,
    borderColor: '#5d4037',
    borderRadius: 4,
  },
  trapHazardStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: '#ffeb3b',
    borderTopWidth: 2,
    borderTopColor: '#000',
    borderBottomWidth: 2,
    borderBottomColor: '#000',
  },
  trapWarning: {
    position: 'absolute',
    top: -22,
    left: '50%',
    alignItems: 'center',
    transform: [{ translateX: -10 }],
  },
  trapText: {
    color: '#ffeb3b',
    fontSize: 14,
    fontWeight: '900',
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  trapTriggered: {
    borderColor: '#b71c1c',
    backgroundColor: '#ef5350',
  },
  trapSpikes: {
    position: 'absolute',
    top: -18,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  trapSpike: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderBottomWidth: 18,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#b71c1c',
    marginHorizontal: 4,
  },
  spikeTrapBase: {
    backgroundColor: '#5d4037',
    borderWidth: 2,
    borderColor: '#3e2723',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spikeTrapHole: {
    width: '60%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2b1a17',
  },
  movingPlatform: {
    backgroundColor: '#aed581',
    borderWidth: 2,
    borderColor: '#689f38',
    borderRadius: 6,
  },
  platformRope: {
    position: 'absolute',
    top: -14,
    left: '50%',
    width: 2,
    height: 14,
    backgroundColor: '#5d4037',
    transform: [{ translateX: -1 }],
  },
  platformRopeLeft: {
    position: 'absolute',
    top: -14,
    left: '50%',
    width: 2,
    height: 14,
    backgroundColor: '#5d4037',
    transform: [{ translateX: -11 }],
  },
  vanishingPlatform: {
    backgroundColor: '#cfd8dc',
    borderWidth: 2,
    borderColor: '#90a4ae',
    borderRadius: 6,
  },
  vanishCrack: {
    position: 'absolute',
    top: '30%',
    left: '20%',
    width: 2,
    height: '40%',
    backgroundColor: 'rgba(0,0,0,0.25)',
    transform: [{ rotate: '15deg' }],
  },
  waterZone: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  waterImg: {
    width: '100%',
    height: '100%',
  },
  piranhaContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  piranhaImg: {
    width: PIRANHA_HEIGHT,
    height: PIRANHA_HEIGHT,
    backgroundColor: 'transparent',
  },
  piranhaPipe: {
    width: 22,
    height: 26,
    backgroundColor: '#795548',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#4e342e',
  },
  piranha: {
    position: 'absolute',
    top: 24,
    width: PIRANHA_HEIGHT,
    height: PIRANHA_HEIGHT,
    backgroundColor: '#4caf50',
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#2e7d32',
    overflow: 'hidden',
  },
  piranhaUp: {
    top: 8,
  },
  piranhaMouth: {
    position: 'absolute',
    bottom: 6,
    left: 14,
    width: 20,
    height: 6,
    backgroundColor: '#000',
    borderRadius: 3,
  },
  piranhaEye: {
    position: 'absolute',
    top: 18,
    left: 40,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  piranhaShadow: {
    position: 'absolute',
    top: 30,
    left: '50%',
    width: 40,
    height: 6,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 3,
    transform: [{ translateX: -20 }],
  },
  portalContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portalGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: PORTAL_WIDTH / 2,
    backgroundColor: '#b347ff',
    shadowColor: '#ff3dbf',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 24,
    elevation: 10,
  },
  portalImgLayer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  goalContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  goalImage: {
    width: 140,
    height: 174,
  },
});
