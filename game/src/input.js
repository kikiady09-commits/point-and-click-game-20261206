// Mouse and keyboard: hover tells you what answers back, a click walks Mira there and uses
// it, number keys arm an inventory item, Tab cycles the hotspots, Esc puts the item away.

import { FIELD, HOTSPOTS } from './config.js';
import { hotspotAt, selectItem, useHotspot, walkTo } from './world.js';

/** Convert a pointer event to logical 1280x720 coordinates. */
export function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

/** The inventory slot (if any) under a logical point, or null. */
export function inventorySlotAt(x, y) {
  if (y < 660 || y > 708) return null;
  if (x >= 816 && x < 1030) return 'lantern';
  if (x >= 1040 && x < 1254) return 'key';
  return null;
}

/**
 * Wire the canvas up. `hooks` is what the game does with each gesture:
 * onHover(hotspot|null), onDialogueClick(), onInventory(itemId), onGround(x), onUse(hotspot),
 * onWinClick(). Returns a state object the loop reads ({hover, mouse}).
 */
export function attachInput(canvas, world, hooks) {
  const state = { hover: null, mouse: { x: 0, y: 0 } };

  function updateHover(point) {
    state.mouse = point;
    if (world.screen === 'win' || world.won) {
      state.hover = null;
      canvas.style.cursor = 'pointer';
      return;
    }
    const slot = inventorySlotAt(point.x, point.y);
    if (slot) {
      state.hover = null;
      canvas.style.cursor = world.inventory.includes(slot) ? 'pointer' : 'default';
      hooks.onHover(null);
      return;
    }
    const hotspot = hotspotAt(world, point.x, point.y);
    state.hover = hotspot;
    canvas.style.cursor = hotspot ? 'pointer' : 'default';
    hooks.onHover(hotspot);
  }

  canvas.addEventListener('pointermove', (event) => {
    updateHover(toLogical(canvas, event));
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(canvas, event);
    if (world.screen === 'win' || world.won) {
      hooks.onWinClick();
      return;
    }
    const slot = inventorySlotAt(point.x, point.y);
    if (slot) {
      if (world.inventory.includes(slot)) hooks.onInventory(slot);
      return;
    }
    // A click on the dialogue panel re-reads the line: it types out again.
    if (point.y >= 638 && point.x < 896) {
      hooks.onDialogueClick();
      return;
    }
    const hotspot = hotspotAt(world, point.x, point.y);
    if (hotspot) {
      hooks.onUse(hotspot);
      return;
    }
    // Bare ground: walk there (and put the armed item away).
    if (world.selected) selectItem(world, world.selected);
    walkTo(world, point.x);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && world.selected) {
      selectItem(world, world.selected);
      return;
    }
    if (event.key === '1' && world.inventory.includes('lantern')) hooks.onInventory('lantern');
    if (event.key === '2' && world.inventory.includes('key')) hooks.onInventory('key');
    if (event.key === 'Tab') {
      event.preventDefault();
      const list = Object.values(HOTSPOTS).filter((h) => {
        if (h.id === 'lantern' && world.hasLantern) return false;
        if (h.id === 'key' && world.hasKey) return false;
        return true;
      });
      const index = list.findIndex((h) => state.hover && h.id === state.hover.id);
      const next = list[(index + 1) % list.length];
      state.hover = next;
      hooks.onHover(next);
      canvas.style.cursor = 'pointer';
    }
    if (event.key === 'Enter' && state.hover) {
      hooks.onUse(state.hover);
    }
    if (event.key === 'ArrowLeft') walkTo(world, world.mira.x - 120);
    if (event.key === 'ArrowRight') walkTo(world, world.mira.x + 120);
  });

  return state;
}

/** Re-exported for main.js, so the loop never imports world.js twice over. */
export { useHotspot };
