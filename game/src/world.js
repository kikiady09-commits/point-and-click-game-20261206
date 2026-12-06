// The game's state and its story rules: what Mira carries, what is open, what Pip remembers,
// and which line the dialogue box shows. Rendering never mutates this; input calls these verbs
// and the world answers with a line of dialogue.

import { HOTSPOTS, LINES, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

/** A fresh world: dusk, the lamp dark, the boats still out at sea. */
export function createWorld() {
  return {
    screen: SCREEN_PLAY,
    time: 0,
    // Mira's walk: x is where she stands, targetX where she is walking to, facing -1 | 1.
    mira: { x: PLAYER.startX, y: PLAYER.startY, targetX: null, facing: -1, walkPhase: 0, moving: false },
    inventory: [], // item ids, in the order taken: 'lantern', then 'key'
    selected: null, // the inventory item armed for use, or null
    hasLantern: false,
    hasKey: false,
    chestOpen: false,
    wickFitted: false,
    lanternLit: false,
    lampLit: false,
    won: false,
    pipTalks: 0, // Pip remembers how often you have spoken to him
    dialogue: { ...LINES.intro },
    // A verb queued while Mira walks: run when she arrives.
    pending: null,
    // A one-shot hint for the first click.
    hintShown: false,
  };
}

/** Set the dialogue line. Returns the line, for the caller. */
export function say(world, line) {
  world.dialogue = { ...line };
  return world.dialogue;
}

/** Start Mira walking toward x (ground y is fixed on the path). */
export function walkTo(world, x) {
  const clamped = Math.max(90, Math.min(1210, x));
  world.mira.targetX = clamped;
  world.mira.moving = true;
  world.mira.facing = clamped < world.mira.x ? -1 : 1;
}

/** One fixed step of the walk. `dt` is seconds. */
export function stepWalk(world, dt) {
  const mira = world.mira;
  if (mira.targetX === null) {
    mira.moving = false;
    return;
  }
  const speed = 260;
  const dx = mira.targetX - mira.x;
  const step = speed * dt;
  if (Math.abs(dx) <= step) {
    mira.x = mira.targetX;
    mira.targetX = null;
    mira.moving = false;
    mira.walkPhase = 0;
    if (world.pending) {
      const job = world.pending;
      world.pending = null;
      job();
    }
    return;
  }
  mira.x += Math.sign(dx) * step;
  mira.facing = Math.sign(dx);
  mira.walkPhase += dt * 9;
  mira.moving = true;
}

/** Tick the world clock (clouds drift, the sea shimmers, the beam sweeps). */
export function stepTime(world, dt) {
  world.time += dt;
  stepWalk(world, dt);
}

/** Which hotspots can be used right now (taken items leave the scene). */
export function visibleHotspots(world) {
  return Object.values(HOTSPOTS).filter((h) => {
    if (h.id === 'lantern' && world.hasLantern) return false;
    if (h.id === 'key' && world.hasKey) return false;
    return true;
  });
}

/** The hotspot whose box contains (x, y), or null. */
export function hotspotAt(world, x, y) {
  for (const h of visibleHotspots(world)) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

/** Take the brass lantern from the porch table. */
export function takeLantern(world) {
  if (world.hasLantern) return say(world, LINES.lanternAgain);
  world.hasLantern = true;
  world.inventory.push('lantern');
  return say(world, LINES.lanternTake);
}

/** Take the rusty key from its nail. */
export function takeKey(world) {
  if (world.hasKey) return say(world, LINES.keyAgain);
  world.hasKey = true;
  world.inventory.push('key');
  return say(world, LINES.keyTake);
}

/** Try the sea-chest: only the armed key opens it; inside is the storm-wick. */
export function useChest(world) {
  if (world.chestOpen) return say(world, LINES.chestOpened);
  if (world.selected === 'key') {
    world.chestOpen = true;
    world.wickFitted = true;
    world.lanternLit = true;
    world.selected = null;
    say(world, LINES.chestOpen);
    return say(world, LINES.wickFitted);
  }
  if (world.hasKey) return say(world, LINES.chestLockedHasKey);
  return say(world, LINES.chestLocked);
}

/** Try the lamp room: only a lit lantern wakes it. */
export function useLamp(world) {
  if (world.lampLit) return say(world, LINES.win);
  if (!world.lanternLit) {
    return say(world, world.hasLantern ? LINES.lampNoWick : LINES.lampDark);
  }
  world.lampLit = true;
  world.won = true;
  world.screen = SCREEN_WIN;
  return say(world, LINES.lampLit);
}

/** Talk to Pip. He remembers what you have done. */
export function talkPip(world) {
  world.pipTalks += 1;
  if (world.won) return say(world, LINES.pipWon);
  if (world.wickFitted) return say(world, LINES.pipWick);
  if (world.hasKey) return say(world, LINES.pipHasKey);
  return say(world, LINES.pipFirst);
}

/**
 * Use a hotspot: walk to its stand point first, then act. If an inventory item is armed and
 * the hotspot is not the thing it belongs to, the walk still happens and the use is refused
 * with a line — the player learns by doing, not by a popup.
 */
export function useHotspot(world, hotspot) {
  const act = () => {
    switch (hotspot.id) {
      case 'lantern':
        return takeLantern(world);
      case 'key':
        return takeKey(world);
      case 'chest': {
        if (world.selected && world.selected !== 'key') return say(world, LINES.useWrong);
        return useChest(world);
      }
      case 'lamp': {
        if (world.selected && world.selected !== 'lantern') return say(world, LINES.useWrong);
        return useLamp(world);
      }
      case 'pip':
        return talkPip(world);
      default:
        return world.dialogue;
    }
  };
  // Already standing close: act at once. Otherwise walk, then act on arrival.
  const standX = hotspot.standX ?? hotspot.x + hotspot.w / 2;
  if (Math.abs(world.mira.x - standX) < 24) {
    act();
  } else {
    world.pending = act;
    walkTo(world, standX);
  }
}

/** Arm (or disarm) an inventory item for use. */
export function selectItem(world, itemId) {
  world.selected = world.selected === itemId ? null : itemId;
  return world.selected;
}

/** Reset the evening after a win, keeping nothing: a new game. */
export function resetWorld(world) {
  const fresh = createWorld();
  Object.assign(world, fresh);
  say(world, LINES.intro);
}
