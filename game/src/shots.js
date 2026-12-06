// The screenshot scenes behind ?shot=start|dialogue|puzzle|ending. Each one plays the real
// rules forward from a fresh world — the same verbs a player uses (take, talk, unlock, light),
// no shortcuts — then parks Mira and the clock, so the frame is what a real game looks like
// and the same seed always gives the same frame.

import { LINES } from './config.js';
import { say, selectItem, stepTime, takeKey, takeLantern, talkPip, useChest, useLamp } from './world.js';

function settle(world, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i += 1) stepTime(world, 1 / 60);
  world.mira.targetX = null;
  world.mira.moving = false;
  world.mira.walkPhase = 0;
}

function walkToSpot(world, x, facing) {
  world.mira.x = x;
  world.mira.facing = facing;
  world.mira.targetX = null;
  world.mira.moving = false;
  world.mira.walkPhase = 0;
}

/** The full story, played to the win: lantern, key, chest, wick, lamp. */
function playThrough(world) {
  takeLantern(world);
  takeKey(world);
  selectItem(world, 'key');
  useChest(world);
  selectItem(world, 'lantern');
  useLamp(world);
}

/**
 * Set `world` to the named scene (start, dialogue, puzzle or ending; any other name is start)
 * and return the dialogue line to show.
 */
export function stageShot(name, world) {
  if (name === 'dialogue') {
    takeLantern(world);
    takeKey(world);
    walkToSpot(world, 706, -1);
    talkPip(world);
    settle(world, 5);
    return world.dialogue;
  }
  if (name === 'puzzle') {
    takeLantern(world);
    takeKey(world);
    selectItem(world, 'key');
    useChest(world);
    walkToSpot(world, 806, 1);
    settle(world, 5);
    return world.dialogue;
  }
  if (name === 'ending') {
    playThrough(world);
    walkToSpot(world, 1068, 1);
    settle(world, 6);
    say(world, LINES.win);
    return world.dialogue;
  }
  // start: the cover. Both objects in the pack, the key armed, Mira at the locked chest.
  takeLantern(world);
  takeKey(world);
  selectItem(world, 'key');
  walkToSpot(world, 806, 1);
  say(world, {
    speaker: 'Mira',
    text: 'Locked tight — but this key should fit it. One click, and the old chest will remember.',
  });
  settle(world, 5);
  return world.dialogue;
}
