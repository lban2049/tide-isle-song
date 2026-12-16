import type { FishVisualKind, LandAnimalKind } from './types';

export type SpriteKey =
  | 'fisherman_idle'
  | 'fisherman_excited'
  | 'fisherman_roam_idle'
  | 'fisherman_roam_interact'
  | 'fisherman_walk_1'
  | 'fisherman_walk_2'
  | 'fisherman_walk_3'
  | 'fisherman_walk_4'
  | 'fisherman_lantern_idle'
  | 'fisherman_lantern_interact'
  | 'fisherman_lantern_walk_1'
  | 'fisherman_lantern_walk_2'
  | 'fisherman_lantern_walk_3'
  | 'fisherman_lantern_walk_4'
  | 'animal_egret_idle'
  | 'animal_egret_react'
  | 'animal_cat'
  | 'animal_deer'
  | 'animal_fox'
  | 'animal_crab'
  | 'animal_frog'
  | 'fish_koi'
  | 'fish_mandarin'
  | 'fish_trout'
  | 'fish_dace'
  | 'fish_mudskipper'
  | 'fish_seabass'
  | 'fish_clownfish'
  | 'fish_bluetang'
  | 'fish_tuna'
  | 'fish_manta';

export type SpriteMap = Partial<Record<SpriteKey, HTMLImageElement>>;

export interface SpriteMeta {
  url: string;
  /** Facing direction baked into the PNG asset (+1 = right, -1 = left). */
  naturalFacing: 1 | -1;
  /** Subtle rotation offset (radians) to align angled fish sprites with horizontal motion. */
  angleOffset: number;
  /** Reference world size at scale=1 (height in px for land/fisherman, width in px before species.size for fish). */
  baseSize: number;
}

export const SPRITE_META: Record<SpriteKey, SpriteMeta> = {
  fisherman_idle: {
    url: '/src/assets/sprites/fisherman_idle.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_excited: {
    url: '/src/assets/sprites/fisherman_excited.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 58,
  },
  fisherman_roam_idle: {
    url: '/src/assets/sprites/fisherman_roam_idle.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_roam_interact: {
    url: '/src/assets/sprites/fisherman_roam_interact.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_walk_1: {
    url: '/src/assets/sprites/fisherman_walk_1.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_walk_2: {
    url: '/src/assets/sprites/fisherman_walk_2.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_walk_3: {
    url: '/src/assets/sprites/fisherman_walk_3.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_walk_4: {
    url: '/src/assets/sprites/fisherman_walk_4.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_lantern_idle: {
    url: '/src/assets/sprites/fisherman_lantern_idle.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_lantern_interact: {
    url: '/src/assets/sprites/fisherman_lantern_interact.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_lantern_walk_1: {
    url: '/src/assets/sprites/fisherman_lantern_walk_1.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_lantern_walk_2: {
    url: '/src/assets/sprites/fisherman_lantern_walk_2.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_lantern_walk_3: {
    url: '/src/assets/sprites/fisherman_lantern_walk_3.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  fisherman_lantern_walk_4: {
    url: '/src/assets/sprites/fisherman_lantern_walk_4.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 56,
  },
  animal_egret_idle: {
    url: '/src/assets/sprites/animal_egret_idle.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 48,
  },
  animal_egret_react: {
    url: '/src/assets/sprites/animal_egret_react.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 53,
  },
  animal_cat: {
    url: '/src/assets/sprites/animal_cat.png',
    naturalFacing: -1,
    angleOffset: 0,
    baseSize: 33,
  },
  animal_deer: {
    url: '/src/assets/sprites/animal_deer.png',
    naturalFacing: -1,
    angleOffset: 0,
    baseSize: 50,
  },
  animal_fox: {
    url: '/src/assets/sprites/animal_fox.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 36,
  },
  animal_crab: {
    url: '/src/assets/sprites/animal_crab.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 26,
  },
  animal_frog: {
    url: '/src/assets/sprites/animal_frog.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 23,
  },
  fish_koi: {
    url: '/src/assets/sprites/fish_koi.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 36,
  },
  fish_mandarin: {
    url: '/src/assets/sprites/fish_mandarin.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 36,
  },
  fish_trout: {
    url: '/src/assets/sprites/fish_trout.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 34,
  },
  fish_dace: {
    url: '/src/assets/sprites/fish_dace.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 34,
  },
  fish_mudskipper: {
    url: '/src/assets/sprites/fish_mudskipper.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 36,
  },
  fish_seabass: {
    url: '/src/assets/sprites/fish_seabass.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 38,
  },
  fish_clownfish: {
    url: '/src/assets/sprites/fish_clownfish.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 33,
  },
  fish_bluetang: {
    url: '/src/assets/sprites/fish_bluetang.png',
    naturalFacing: 1,
    angleOffset: 0,
    baseSize: 33,
  },
  fish_tuna: {
    url: '/src/assets/sprites/fish_tuna.png',
    naturalFacing: 1,
    angleOffset: -0.22,
    baseSize: 39,
  },
  fish_manta: {
    url: '/src/assets/sprites/fish_manta.png',
    naturalFacing: 1,
    angleOffset: -0.16,
    baseSize: 40,
  },
};

export function getFishSpriteKey(kind: FishVisualKind): SpriteKey {
  return `fish_${kind}` as SpriteKey;
}

export function getAnimalSpriteKey(kind: LandAnimalKind, reacting: boolean): SpriteKey {
  if (kind === 'egret') {
    return reacting ? 'animal_egret_react' : 'animal_egret_idle';
  }
  return `animal_${kind}` as SpriteKey;
}

export function getCreatureSpriteUrl(kind: FishVisualKind | LandAnimalKind | 'fisherman'): string {
  if (kind === 'fisherman') {
    return SPRITE_META.fisherman_idle.url;
  }
  if (
    kind === 'egret' ||
    kind === 'cat' ||
    kind === 'deer' ||
    kind === 'fox' ||
    kind === 'crab' ||
    kind === 'frog'
  ) {
    return SPRITE_META[getAnimalSpriteKey(kind, false)].url;
  }
  return SPRITE_META[getFishSpriteKey(kind)].url;
}

export function loadAllSprites(onSpriteReady?: (key: SpriteKey, img: HTMLImageElement) => void): SpriteMap {
  const map: SpriteMap = {};
  const keys = Object.keys(SPRITE_META) as SpriteKey[];
  for (const key of keys) {
    const img = new Image();
    img.decoding = 'async';
    img.src = SPRITE_META[key].url;
    img.onload = () => {
      map[key] = img;
      onSpriteReady?.(key, img);
    };
  }
  return map;
}
