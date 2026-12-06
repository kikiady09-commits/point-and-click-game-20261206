// Every tuning number, colour and piece of writing in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. All art is drawn in code: no image, sound or font file is ever loaded.

export const FIELD = { width: 1280, height: 720 };
export const HORIZON_Y = 352;
export const GROUND_Y = 560;

export const PLAYER = {
  startX: 640,
  startY: 606,
  walkSpeed: 260,
  // Where Mira stands to use each hotspot.
  standOffset: 46,
};

export const PALETTE = {
  skyTop: '#1c2340',
  skyMid: '#4a3a63',
  skyLow: '#c96f3f',
  sunCore: '#ffd9a0',
  sunGlow: '#ff9a52',
  seaFar: '#3a4a6e',
  seaNear: '#232c4a',
  cliff: '#3d3348',
  cliffDark: '#2c2436',
  grass: '#4c6b3c',
  grassDark: '#38502e',
  path: '#8a7a5e',
  pathEdge: '#6d5f49',
  cottageWall: '#e8d9b0',
  cottageRoof: '#a4443a',
  cottageTrim: '#7a3b32',
  windowWarm: '#ffca6a',
  lighthouseWhite: '#f2ead8',
  lighthouseRed: '#b8453a',
  lighthouseDark: '#4a3a44',
  beam: '#ffe9a8',
  wood: '#6e4f33',
  woodDark: '#4e3620',
  brass: '#d9a441',
  brassDark: '#9c6f22',
  iron: '#5a5f6b',
  miraCoat: '#2e7f86',
  miraCoatDark: '#1f5a60',
  miraScarf: '#c9403a',
  miraSkin: '#f2c89b',
  miraHair: '#4a3226',
  pipFur: '#3a3f4a',
  pipFurLight: '#6a7080',
  dialogueBg: '#14101cd9',
  dialogueEdge: '#d9a441',
  text: '#f4ead2',
  muted: '#b9ac8d',
  inventoryBg: '#1a1420e0',
  inventoryEdge: '#6b5a3a',
  hotspotGlow: '#ffd76a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

/** A hotspot: what it is, where it sits, and where Mira stands to use it. */
export const HOTSPOTS = {
  lantern: {
    id: 'lantern',
    label: 'Brass Lantern',
    verb: 'Take',
    // Porch table, left of the cottage door.
    x: 296, y: 452, w: 74, h: 92,
    standX: 330, standY: 560,
  },
  key: {
    id: 'key',
    label: 'Rusty Key',
    verb: 'Take',
    // On a nail beside the cottage door.
    x: 430, y: 408, w: 46, h: 74,
    standX: 448, standY: 560,
  },
  chest: {
    id: 'chest',
    label: 'Locked Sea-Chest',
    verb: 'Open',
    // At the foot of the lighthouse door.
    x: 872, y: 512, w: 118, h: 92,
    standX: 836, standY: 606,
  },
  lamp: {
    id: 'lamp',
    label: 'Lamp Room',
    verb: 'Light',
    // The glass room at the top of the lighthouse.
    x: 1012, y: 96, w: 116, h: 108,
    standX: 1068, standY: 606,
  },
  pip: {
    id: 'pip',
    label: 'Pip the Cat',
    verb: 'Talk',
    // Sitting on the fence, mid-scene.
    x: 596, y: 486, w: 78, h: 74,
    standX: 706, standY: 600,
  },
};

export const INVENTORY = {
  lantern: { id: 'lantern', name: 'Brass Lantern', hint: 'A lantern, dented but honest.' },
  key: { id: 'key', name: 'Rusty Key', hint: 'Heavy. It remembers the chest.' },
};

/** The story's lines, in order of discovery. */
export const LINES = {
  intro: {
    speaker: 'Mira',
    text: 'Dusk is falling over Gullrock. The lamp is dark — and the fishing boats are coming home.',
  },
  lanternTake: {
    speaker: 'Mira',
    text: 'The brass lantern. Old, dented, mine. It will carry a flame up the winding stair.',
  },
  lanternAgain: {
    speaker: 'Mira',
    text: 'The porch table is bare now. The lantern rides in my pack.',
  },
  keyTake: {
    speaker: 'Mira',
    text: 'The rusty key, hanging by the door where Father always left it.',
  },
  keyAgain: {
    speaker: 'Mira',
    text: 'Only the empty nail now, and the smell of rain.',
  },
  chestLocked: {
    speaker: 'Mira',
    text: 'Locked tight. The key should fit it — if I had it.',
  },
  chestLockedHasKey: {
    speaker: 'Mira',
    text: 'Locked tight — but this key should fit it. Select the key, then click the chest.',
  },
  chestOpen: {
    speaker: 'Mira',
    text: 'The key turns with a rusty groan. Inside: a fresh storm-wick, still oiled!',
  },
  chestOpened: {
    speaker: 'Mira',
    text: 'The chest stands open, empty now. The wick is already in my lantern.',
  },
  wickFitted: {
    speaker: 'Mira',
    text: 'I fit the storm-wick into the lantern. It catches at once — warm and steady.',
  },
  lampDark: {
    speaker: 'Mira',
    text: 'The lamp room is dark and cold. I need my lantern burning first.',
  },
  lampNoWick: {
    speaker: 'Mira',
    text: 'The lamp room is dark. My lantern has no wick yet — something in the chest, perhaps?',
  },
  lampLit: {
    speaker: 'Mira',
    text: 'I climb the winding stair, shield the flame, and set the lantern in the lamp...',
  },
  pipFirst: {
    speaker: 'Pip',
    text: 'Mrrp. The key hangs by the door, as always. The chest has not opened since the storm of ’98.',
  },
  pipHasKey: {
    speaker: 'Pip',
    text: 'Pip purrs, low and pleased. “That chest. The key will remember the way.”',
  },
  pipWick: {
    speaker: 'Pip',
    text: 'Pip watches the lamp room, tail thumping the fence. “Light it, Mira. The boats are coming home.”',
  },
  pipWon: {
    speaker: 'Pip',
    text: 'Mrrp! Pip settles down to watch the beam sweep the sea.',
  },
  walkHint: {
    speaker: 'Mira',
    text: 'Click the ground to walk. Click something that glints to use it.',
  },
  useWrong: {
    speaker: 'Mira',
    text: 'That does not fit there. Some things only answer the right key.',
  },
  win: {
    speaker: '—',
    text: 'THE LIGHT IS LIT. The beam sweeps the sea, and the boats turn for home. Mira did it.',
  },
};
