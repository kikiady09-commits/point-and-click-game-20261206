// Boot and the game loop. The canvas is a fixed 1280x720 logical stage, fitted into the
// window; the world ticks on a fixed step so a frame is never at the mercy of the display.
// ?shot=start|dialogue|puzzle|ending stages one deterministic scene and renders one frame:
// that is how the entry's screenshots are taken, from the real rules.

import { FIELD } from './config.js';
import { attachInput, useHotspot } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, resetWorld, selectItem, stepTime } from './world.js';
import { playClick, playPickup, playTalk, playUnlock, playWin } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const world = createWorld();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

/** Fit the 16:9 stage into the window, letterboxed. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// The dialogue box types its line out; a click on it finishes the line at once.
const view = { hover: null, dialogueText: '', typed: 0, line: null };
const TYPE_SPEED = 45; // characters per second

function retell() {
  view.line = world.dialogue;
  view.typed = 0;
  view.dialogueText = '';
}

function stepDialogue(dt) {
  if (view.line !== world.dialogue) retell();
  const full = world.dialogue.text;
  if (view.typed < full.length) {
    view.typed = Math.min(full.length, view.typed + dt * TYPE_SPEED);
    view.dialogueText = full.slice(0, Math.floor(view.typed));
  } else {
    view.dialogueText = full;
  }
}

const input = attachInput(canvas, world, {
  onHover: (hotspot) => {
    view.hover = hotspot;
  },
  onDialogueClick: () => {
    view.typed = world.dialogue.text.length;
    view.dialogueText = world.dialogue.text;
  },
  onInventory: (itemId) => {
    selectItem(world, itemId);
    playClick();
  },
  onUse: (hotspot) => {
    const before = { chest: world.chestOpen, lamp: world.lampLit, talks: world.pipTalks };
    useHotspot(world, hotspot);
    retell();
    // Sound follows the deed, once Mira arrives: the loop plays it on arrival below.
    view.pendingSound = { before, hotspot };
    playClick();
  },
  onWinClick: () => {
    resetWorld(world);
    retell();
  },
});

// Sounds for deeds that happen when Mira arrives at a hotspot.
function soundForArrival() {
  const pending = view.pendingSound;
  if (!pending) return;
  view.pendingSound = null;
  const { before, hotspot } = pending;
  if (hotspot.id === 'lantern' && world.hasLantern) playPickup();
  else if (hotspot.id === 'key' && world.hasKey) playPickup();
  else if (hotspot.id === 'chest' && world.chestOpen !== before.chest) playUnlock();
  else if (hotspot.id === 'lamp' && world.lampLit !== before.lamp) playWin();
  else if (hotspot.id === 'pip' && world.pipTalks !== before.talks) playTalk();
}

// A staged screenshot: one deterministic frame, then stop. The shot scenes park Mira and
// the clock, so the frame is the same every time it is taken.
if (shotName) {
  stageShot(shotName, world);
  view.line = world.dialogue;
  view.dialogueText = world.dialogue.text;
  view.typed = world.dialogue.text.length;
  render(ctx, world, view);
  document.title = `Mira & the Gullrock Light — shot ${shotName}`;
} else {
  retell();
  let last = performance.now();
  let accumulator = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    while (accumulator >= STEP) {
      stepTime(world, STEP);
      stepDialogue(STEP);
      accumulator -= STEP;
    }
    if (world.pending === null) soundForArrival();
    render(ctx, world, view);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the screen-reader status line honest about where the story stands.
const status = document.getElementById('status');
function announce() {
  if (status) status.textContent = world.dialogue.text;
}
setInterval(announce, 1000);
announce();
