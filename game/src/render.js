// Every pixel of Gullrock is painted here, in code: the dusk sky, the sea, the lighthouse, the
// cottage, Mira, Pip, and the dialogue and inventory bar. Nothing is loaded from a file.
// The scene is deterministic: clouds, stars, flowers and grain all come from one seeded random.

import { FIELD, HORIZON_Y, HOTSPOTS, INVENTORY, PALETTE, FONT, FONT_DISPLAY } from './config.js';
import { mulberry32, pick } from './random.js';

const rng = mulberry32(20261206);
const STARS = Array.from({ length: 90 }, () => ({
  x: rng() * FIELD.width, y: rng() * 300, r: 0.6 + rng() * 1.4, tw: rng() * 6.28,
}));
const CLOUDS = Array.from({ length: 7 }, () => ({
  x: rng() * FIELD.width, y: 40 + rng() * 150, s: 0.7 + rng() * 1.1, drift: 2 + rng() * 4,
}));
const FLOWERS = Array.from({ length: 26 }, () => ({
  x: 40 + rng() * 1200, y: 560 + rng() * 140,
  c: pick(rng, ['#e8a0b4', '#f2d06b', '#c9d6ff', '#f2f2f2']),
}));
const GRASS = Array.from({ length: 60 }, () => ({
  x: 20 + rng() * 1240, y: 556 + rng() * 150, h: 8 + rng() * 14, lean: (rng() - 0.5) * 8,
}));
const BOATS = [
  { x: 180, y: 392, s: 1, speed: 6 },
  { x: 620, y: 408, s: 0.8, speed: 4 },
  { x: 980, y: 384, s: 0.65, speed: 8 },
];

// Film grain, painted once from the same seed and laid over every frame.
let grainCanvas = null;
function grain() {
  if (grainCanvas) return grainCanvas;
  grainCanvas = document.createElement('canvas');
  grainCanvas.width = 320;
  grainCanvas.height = 180;
  const g = grainCanvas.getContext('2d');
  const img = g.createImageData(320, 180);
  const gr = mulberry32(77);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 118 + Math.floor(gr() * 40);
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return grainCanvas;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------------------------------------------------------------- sky, sea, land

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, HORIZON_Y + 40);
  // Stars fading in as dusk deepens.
  for (const s of STARS) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(world.time * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // The low sun, half sunk behind the sea, out over open water.
  const sunX = 600;
  const sunY = HORIZON_Y - 26;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, PALETTE.sunCore);
  glow.addColorStop(0.35, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255,154,82,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // Clouds, drifting slowly: dark bellies, warm rims where the sun catches them.
  for (const c of CLOUDS) {
    const cx = ((c.x + world.time * c.drift) % (FIELD.width + 260)) - 130;
    ctx.fillStyle = 'rgba(46,36,66,0.9)';
    ellipse(ctx, cx, c.y, 74 * c.s, 15 * c.s);
    ellipse(ctx, cx + 46 * c.s, c.y + 7, 54 * c.s, 12 * c.s);
    ellipse(ctx, cx - 50 * c.s, c.y + 8, 48 * c.s, 11 * c.s);
    ellipse(ctx, cx + 8 * c.s, c.y - 8, 44 * c.s, 11 * c.s);
    ctx.fillStyle = 'rgba(255,170,110,0.4)';
    ellipse(ctx, cx, c.y + 11 * c.s, 70 * c.s, 6 * c.s);
    ellipse(ctx, cx + 46 * c.s, c.y + 14, 50 * c.s, 5 * c.s);
  }
}

function drawSea(ctx, world) {
  const g = ctx.createLinearGradient(0, HORIZON_Y, 0, 560);
  g.addColorStop(0, PALETTE.seaFar);
  g.addColorStop(1, PALETTE.seaNear);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON_Y, FIELD.width, 560 - HORIZON_Y);
  // Sun road on the water, under the sun.
  const road = ctx.createLinearGradient(0, HORIZON_Y, 0, 560);
  road.addColorStop(0, 'rgba(255,190,110,0.55)');
  road.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = road;
  ctx.beginPath();
  ctx.moveTo(532, HORIZON_Y);
  ctx.lineTo(668, HORIZON_Y);
  ctx.lineTo(800, 560);
  ctx.lineTo(420, 560);
  ctx.closePath();
  ctx.fill();
  // Wave strokes, shimmering with the clock.
  ctx.strokeStyle = 'rgba(220,230,255,0.20)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row += 1) {
    const y = HORIZON_Y + 14 + row * 20;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const yy = y + Math.sin(x * 0.02 + world.time * 1.4 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Three fishing boats, turning for home once the lamp is lit.
  for (const b of BOATS) {
    const bx = world.lampLit
      ? ((b.x + world.time * b.speed * 2.2) % (FIELD.width + 200)) - 100
      : b.x + Math.sin(world.time * 0.4 + b.x) * 6;
    const by = b.y;
    const s = b.s;
    ctx.fillStyle = '#2a2118';
    ctx.beginPath();
    ctx.moveTo(bx - 34 * s, by);
    ctx.lineTo(bx + 34 * s, by);
    ctx.lineTo(bx + 22 * s, by + 12 * s);
    ctx.lineTo(bx - 22 * s, by + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2a2118';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, by - 34 * s);
    ctx.stroke();
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath();
    ctx.moveTo(bx + 2, by - 32 * s);
    ctx.lineTo(bx + 2, by - 4 * s);
    ctx.lineTo(bx + 26 * s, by - 4 * s);
    ctx.closePath();
    ctx.fill();
    if (world.lampLit) {
      ctx.fillStyle = '#ffca6a';
      ctx.beginPath();
      ctx.arc(bx, by - 6 * s, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGround(ctx, world) {
  // The headland: dark rock falling to the sea, grass on top.
  const g = ctx.createLinearGradient(0, 520, 0, FIELD.height);
  g.addColorStop(0, PALETTE.grass);
  g.addColorStop(0.25, PALETTE.grassDark);
  g.addColorStop(0.26, PALETTE.cliff);
  g.addColorStop(1, PALETTE.cliffDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(320, 528, 640, 556);
  ctx.quadraticCurveTo(960, 584, FIELD.width, 548);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
  // The winding path from the cottage to the lighthouse.
  ctx.fillStyle = PALETTE.path;
  ctx.beginPath();
  ctx.moveTo(300, 628);
  ctx.quadraticCurveTo(640, 596, 1060, 628);
  ctx.lineTo(1060, 652);
  ctx.quadraticCurveTo(640, 622, 300, 652);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.pathEdge;
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const x = 330 + t * 700 + Math.sin(t * 9) * 12;
    const y = 640 - Math.sin(t * Math.PI) * 14;
    ellipse(ctx, x, y, 16, 5);
  }
  // Grass tufts and wildflowers.
  ctx.strokeStyle = '#5d7d47';
  ctx.lineWidth = 2;
  for (const tuft of GRASS) {
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + tuft.lean, tuft.y - tuft.h);
    ctx.stroke();
  }
  for (const f of FLOWERS) {
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- buildings

function drawCottage(ctx, world) {
  // Walls, roof, door, warm window, porch and table.
  ctx.fillStyle = PALETTE.cottageWall;
  ctx.fillRect(120, 420, 300, 140);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(120, 420, 300, 10);
  ctx.fillStyle = PALETTE.cottageRoof;
  ctx.beginPath();
  ctx.moveTo(96, 424);
  ctx.lineTo(270, 330);
  ctx.lineTo(444, 424);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cottageTrim;
  ctx.fillRect(96, 420, 348, 8);
  // Chimney with a curl of smoke.
  ctx.fillStyle = '#7a5a48';
  ctx.fillRect(372, 330, 26, 62);
  ctx.strokeStyle = 'rgba(230,225,215,0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(385, 326);
  ctx.quadraticCurveTo(398, 300 + Math.sin(world.time) * 3, 388, 278);
  ctx.quadraticCurveTo(380, 258, 392, 240);
  ctx.stroke();
  // Door, with the key's nail beside it.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(356, 452, 52, 108);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(362, 458, 40, 102);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(396, 512, 4, 0, Math.PI * 2);
  ctx.fill();
  // Warm window, curtains drawn half open.
  ctx.fillStyle = PALETTE.cottageTrim;
  ctx.fillRect(168, 452, 84, 66);
  const winGlow = ctx.createRadialGradient(210, 485, 4, 210, 485, 60);
  winGlow.addColorStop(0, PALETTE.windowWarm);
  winGlow.addColorStop(1, 'rgba(255,202,106,0)');
  ctx.fillStyle = winGlow;
  ctx.fillRect(150, 425, 120, 120);
  ctx.fillStyle = PALETTE.windowWarm;
  ctx.fillRect(174, 458, 72, 54);
  ctx.fillStyle = PALETTE.cottageTrim;
  ctx.fillRect(207, 458, 6, 54);
  ctx.fillRect(174, 482, 72, 6);
  ctx.fillStyle = '#c9403a';
  ctx.beginPath();
  ctx.moveTo(174, 458);
  ctx.lineTo(196, 458);
  ctx.lineTo(186, 512);
  ctx.lineTo(174, 512);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(246, 458);
  ctx.lineTo(224, 458);
  ctx.lineTo(234, 512);
  ctx.lineTo(246, 512);
  ctx.closePath();
  ctx.fill();
  // Porch table holding the brass lantern.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(272, 500, 64, 8);
  ctx.fillRect(280, 508, 6, 52);
  ctx.fillRect(322, 508, 6, 52);
  if (!world.hasLantern) drawLanternIcon(ctx, 304, 470, 1, world.time, false);
  // The rusty key on its nail.
  if (!world.hasKey) {
    const glint = 0.5 + 0.5 * Math.sin(world.time * 2.4);
    ctx.strokeStyle = `rgba(255,215,106,${0.35 + 0.45 * glint})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(452, 442, 16 + glint * 4, 0, Math.PI * 2);
    ctx.stroke();
    drawKeyIcon(ctx, 452, 442, 1);
  } else {
    ctx.fillStyle = PALETTE.iron;
    ctx.beginPath();
    ctx.arc(452, 424, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLighthouse(ctx, world) {
  const x = 1012;
  const top = 96;
  const base = 628;
  // Tower: white bands and red bands, tapering.
  ctx.fillStyle = PALETTE.lighthouseWhite;
  ctx.beginPath();
  ctx.moveTo(x + 8, base);
  ctx.lineTo(x + 22, top + 108);
  ctx.lineTo(x + 94, top + 108);
  ctx.lineTo(x + 108, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.lighthouseRed;
  ctx.beginPath();
  ctx.moveTo(x + 13, base - 90);
  ctx.lineTo(x + 17, base - 150);
  ctx.lineTo(x + 99, base - 150);
  ctx.lineTo(x + 103, base - 90);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 18, top + 168);
  ctx.lineTo(x + 21, top + 118);
  ctx.lineTo(x + 95, top + 118);
  ctx.lineTo(x + 98, top + 168);
  ctx.closePath();
  ctx.fill();
  // Shading on the tower's right side.
  ctx.fillStyle = 'rgba(40,20,40,0.16)';
  ctx.beginPath();
  ctx.moveTo(x + 70, top + 108);
  ctx.lineTo(x + 94, top + 108);
  ctx.lineTo(x + 108, base);
  ctx.lineTo(x + 84, base);
  ctx.closePath();
  ctx.fill();
  // Small tower windows.
  ctx.fillStyle = PALETTE.lighthouseDark;
  ellipse(ctx, x + 58, top + 260, 7, 12);
  ellipse(ctx, x + 58, top + 380, 7, 12);
  // Gallery and lamp room.
  ctx.fillStyle = PALETTE.lighthouseDark;
  ctx.fillRect(x + 6, top + 96, 104, 12);
  const lampGlow = world.lampLit
    ? ctx.createRadialGradient(x + 58, top + 48, 4, x + 58, top + 48, 90)
    : null;
  if (lampGlow) {
    lampGlow.addColorStop(0, 'rgba(255,233,168,0.95)');
    lampGlow.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(x - 40, top - 50, 196, 196);
  }
  ctx.fillStyle = world.lampLit ? '#ffe9a8' : '#2c2436';
  ctx.fillRect(x + 14, top + 8, 88, 88);
  ctx.fillStyle = PALETTE.lighthouseDark;
  ctx.fillRect(x + 14, top + 8, 88, 6);
  ctx.fillRect(x + 14, top + 90, 88, 6);
  ctx.fillRect(x + 14, top + 8, 6, 88);
  ctx.fillRect(x + 96, top + 8, 6, 88);
  ctx.fillRect(x + 54, top + 8, 6, 88);
  if (world.lampLit) {
    ctx.fillStyle = '#fff6d0';
    ctx.beginPath();
    ctx.arc(x + 58, top + 52, 16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(200,210,240,0.25)';
    ctx.beginPath();
    ctx.moveTo(x + 20, top + 88);
    ctx.lineTo(x + 44, top + 14);
    ctx.lineTo(x + 52, top + 14);
    ctx.lineTo(x + 28, top + 88);
    ctx.closePath();
    ctx.fill();
  }
  // Roof cap and weathervane.
  ctx.fillStyle = PALETTE.lighthouseRed;
  ctx.beginPath();
  ctx.moveTo(x + 8, top + 8);
  ctx.lineTo(x + 58, top - 22);
  ctx.lineTo(x + 108, top + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.iron;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 58, top - 22);
  ctx.lineTo(x + 58, top - 38);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(x + 58, top - 38, 3, 0, Math.PI * 2);
  ctx.fill();
  // The door at the foot, and the sea-chest beside it.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x + 34, base - 84, 48, 84);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x + 40, base - 78, 36, 78);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(x + 70, base - 40, 4, 0, Math.PI * 2);
  ctx.fill();
  drawChest(ctx, world, x - 142, base - 92);
  // The beam, sweeping the sea once lit.
  if (world.lampLit) {
    const angle = -0.5 + 0.5 * Math.sin(world.time * 0.55);
    const bx = x + 58;
    const by = top + 52;
    const len = 900;
    const spread = 0.16;
    const beamGrad = ctx.createLinearGradient(bx, by, bx + Math.cos(angle) * len, by + Math.sin(angle) * len);
    beamGrad.addColorStop(0, 'rgba(255,233,168,0.55)');
    beamGrad.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    const a1 = angle - spread;
    const a2 = angle + spread;
    ctx.lineTo(bx + Math.cos(a1) * len, by + Math.sin(a1) * len);
    ctx.lineTo(bx + Math.cos(a2) * len, by + Math.sin(a2) * len);
    ctx.closePath();
    ctx.fill();
  }
}

function drawChest(ctx, world, x, y) {
  // A sea-chest: curved lid, iron bands, brass lock.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath();
  ctx.moveTo(x, y + 92);
  ctx.lineTo(x, y + 34);
  ctx.quadraticCurveTo(x + 59, y - 18, x + 118, y + 34);
  ctx.lineTo(x + 118, y + 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 92);
  ctx.lineTo(x + 6, y + 36);
  ctx.quadraticCurveTo(x + 59, y - 8, x + 112, y + 36);
  ctx.lineTo(x + 112, y + 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.iron;
  ctx.fillRect(x + 14, y + 18, 10, 74);
  ctx.fillRect(x + 94, y + 18, 10, 74);
  ctx.fillRect(x, y + 56, 118, 8);
  if (world.chestOpen) {
    ctx.fillStyle = '#1a1420';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 30);
    ctx.quadraticCurveTo(x + 59, y - 40, x + 110, y + 30);
    ctx.lineTo(x + 110, y + 44);
    ctx.quadraticCurveTo(x + 59, y - 4, x + 8, y + 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,202,106,0.25)';
    ctx.fillRect(x + 10, y + 34, 98, 22);
  } else {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(x + 59, y + 52, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(x + 59, y + 52, 4, 0, Math.PI * 2);
    ctx.fill();
    const glint = 0.5 + 0.5 * Math.sin(world.time * 2);
    ctx.strokeStyle = `rgba(255,215,106,${0.3 + 0.4 * glint})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 59, y + 52, 15 + glint * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFenceAndPip(ctx, world) {
  // A low fence across the middle ground; Pip sits on it.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(560, 540, 10, 62);
  ctx.fillRect(700, 540, 10, 62);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(548, 542, 176, 10);
  ctx.fillRect(548, 566, 176, 10);
  drawPip(ctx, world, 636, 542);
}

function drawPip(ctx, world, x, y) {
  // Pip the cat, sitting: a silhouette that reads at a glance, tail thumping.
  const thump = Math.sin(world.time * 1.8) * 0.12;
  ctx.fillStyle = PALETTE.pipFur;
  ellipse(ctx, x, y - 8, 20, 26); // body
  ctx.beginPath();
  ctx.arc(x + 2, y - 38, 14, 0, Math.PI * 2);
  ctx.fill(); // head
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 48);
  ctx.lineTo(x - 4, y - 62);
  ctx.lineTo(x + 2, y - 49);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 49);
  ctx.lineTo(x + 14, y - 62);
  ctx.lineTo(x + 18, y - 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.pipFurLight;
  ellipse(ctx, x + 2, y - 30, 12, 8); // chest
  // Tail, curled around the paws, thumping softly.
  ctx.strokeStyle = PALETTE.pipFur;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 4);
  ctx.quadraticCurveTo(x - 34, y + 2 + thump * 20, x - 26, y - 16);
  ctx.stroke();
  // Eyes: two amber dots, watching you.
  ctx.fillStyle = '#ffca6a';
  ctx.beginPath();
  ctx.arc(x - 3, y - 40, 2.2, 0, Math.PI * 2);
  ctx.arc(x + 8, y - 40, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.pipFurLight;
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 33);
  ctx.lineTo(x + 5, y - 30);
  ctx.lineTo(x + 8, y - 33);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------- Mira

function drawMira(ctx, world) {
  const m = world.mira;
  const bob = m.moving ? Math.abs(Math.sin(m.walkPhase)) * 4 : Math.sin(world.time * 1.6) * 1.2;
  const x = m.x;
  const feetY = m.y;
  const f = m.facing;
  ctx.save();
  ctx.translate(x, feetY - bob);
  ctx.scale(f, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, bob, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and legs, stepping when walking.
  const swing = m.moving ? Math.sin(m.walkPhase) * 9 : 0;
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(-14 + swing, -26, 10, 26);
  ctx.fillRect(4 - swing, -26, 10, 26);
  ctx.fillRect(-16 + swing, -8, 14, 8);
  ctx.fillRect(2 - swing, -8, 14, 8);
  // Coat: teal, flared, belted — the silhouette that reads.
  ctx.fillStyle = PALETTE.miraCoat;
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.lineTo(16, -78);
  ctx.lineTo(24, -22);
  ctx.lineTo(-24, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.miraCoatDark;
  ctx.fillRect(-18, -52, 36, 5);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(-3, -52, 6, 5);
  // Arms: one swings with the walk, the other carries the lantern when it burns.
  const armSwing = m.moving ? Math.sin(m.walkPhase) * 6 : 0;
  ctx.strokeStyle = PALETTE.miraCoat;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -72);
  ctx.lineTo(-22, -44 + armSwing);
  ctx.stroke();
  if (world.lanternLit && world.hasLantern) {
    ctx.beginPath();
    ctx.moveTo(14, -72);
    ctx.lineTo(26, -46);
    ctx.stroke();
    drawLanternIcon(ctx, 30, -58, 0.55, world.time, true);
  } else {
    ctx.beginPath();
    ctx.moveTo(14, -72);
    ctx.lineTo(22, -44 - armSwing);
    ctx.stroke();
  }
  // Head, hair bun, red scarf streaming behind.
  ctx.fillStyle = PALETTE.miraSkin;
  ctx.beginPath();
  ctx.arc(0, -92, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.miraHair;
  ctx.beginPath();
  ctx.arc(0, -96, 13, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-4, -106, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.miraScarf;
  const flutter = Math.sin(world.time * 3 + 1) * 3;
  ctx.beginPath();
  ctx.moveTo(-10, -80);
  ctx.lineTo(-30 - flutter, -74 + flutter);
  ctx.lineTo(-10, -70);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-12, -82, 24, 6);
  // Eyes, looking the way she faces.
  ctx.fillStyle = '#1c1a20';
  ctx.beginPath();
  ctx.arc(6, -93, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- items

function drawLanternIcon(ctx, x, y, scale, time, glowing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glowing) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255,210,110,0.85)');
    glow.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-34, -34, 68, 68);
  }
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(-3, -30, 6, 8); // handle mount
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -24, 9, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(-13, -18, 26, 6); // cap
  ctx.fillStyle = glowing ? '#ffe9a8' : 'rgba(220,225,235,0.75)';
  ctx.fillRect(-11, -12, 22, 26); // glass
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(-13, 14, 26, 5); // base
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(-13, -12, 3, 26);
  ctx.fillRect(10, -12, 3, 26);
  if (glowing) {
    ctx.fillStyle = '#fff6d0';
    ctx.beginPath();
    ctx.arc(0, 1, 5 + Math.sin(time * 5) * 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKeyIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-8, -14, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2, -8);
  ctx.lineTo(12, 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, 14);
  ctx.lineTo(4, 16);
  ctx.moveTo(8, 8);
  ctx.lineTo(2, 10);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- UI

function drawHotspotHints(ctx, world, view) {
  const pulse = 0.55 + 0.35 * Math.sin(world.time * 2.2);
  for (const h of Object.values(HOTSPOTS)) {
    if (h.id === 'lantern' && world.hasLantern) continue;
    if (h.id === 'key' && world.hasKey) continue;
    const isHover = view.hover && view.hover.id === h.id;
    const isTarget = world.selected === 'key' && h.id === 'chest';
    const isTarget2 = world.selected === 'lantern' && h.id === 'lamp';
    ctx.strokeStyle = isHover || isTarget || isTarget2
      ? PALETTE.hotspotGlow
      : `rgba(255,215,106,${0.35 * pulse})`;
    ctx.lineWidth = isHover ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -world.time * 12;
    rr(ctx, h.x - 6, h.y - 6, h.w + 12, h.h + 12, 14);
    ctx.stroke();
    ctx.setLineDash([]);
    // Sparkles on unvisited hotspots.
    if (!isHover) {
      ctx.fillStyle = `rgba(255,215,106,${0.5 * pulse})`;
      const sx = h.x + h.w / 2 + Math.sin(world.time * 1.3 + h.x) * 10;
      const sy = h.y - 10 + Math.cos(world.time * 1.7 + h.y) * 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isHover) {
      const label = `${h.label} — ${h.verb}`;
      ctx.font = `600 15px ${FONT}`;
      const w = ctx.measureText(label).width + 22;
      const lx = Math.max(8, Math.min(FIELD.width - w - 8, h.x + h.w / 2 - w / 2));
      const ly = Math.max(8, h.y - 40);
      ctx.fillStyle = 'rgba(20,16,28,0.88)';
      rr(ctx, lx, ly, w, 28, 14);
      ctx.fill();
      ctx.strokeStyle = PALETTE.dialogueEdge;
      ctx.lineWidth = 1.5;
      rr(ctx, lx, ly, w, 28, 14);
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + 11, ly + 15);
    }
  }
}

function drawBottomBar(ctx, world, view) {
  const barY = 628;
  ctx.fillStyle = PALETTE.inventoryBg;
  ctx.fillRect(0, barY, FIELD.width, FIELD.height - barY);
  ctx.fillStyle = PALETTE.inventoryEdge;
  ctx.fillRect(0, barY, FIELD.width, 2);
  // Dialogue panel.
  const panelX = 16;
  const panelW = 780;
  ctx.fillStyle = PALETTE.dialogueBg;
  rr(ctx, panelX, barY + 10, panelW, 72, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dialogueEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, panelX, barY + 10, panelW, 72, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.dialogueEdge;
  ctx.font = `700 13px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(world.dialogue.speaker.toUpperCase(), panelX + 16, barY + 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `16px ${FONT}`;
  const lines = wrapText(ctx, view.dialogueText, panelW - 32);
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, panelX + 16, barY + 54 + i * 20);
  });
  // Inventory strip: two wide slots, always visible, icon left and name right.
  const invX = 816;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('PACK — click an item, then click where it belongs', invX, barY + 24);
  const slots = ['lantern', 'key'];
  const slotW = 214;
  slots.forEach((id, i) => {
    const sx = invX + i * (slotW + 10);
    const sy = barY + 32;
    const has = world.inventory.includes(id);
    const selected = world.selected === id;
    ctx.fillStyle = selected ? 'rgba(255,215,106,0.25)' : 'rgba(255,255,255,0.06)';
    rr(ctx, sx, sy, slotW, 48, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.hotspotGlow : PALETTE.inventoryEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, sx, sy, slotW, 48, 8);
    ctx.stroke();
    if (has) {
      if (id === 'lantern') drawLanternIcon(ctx, sx + 24, sy + 24, 0.85, world.time, world.lanternLit);
      else drawKeyIcon(ctx, sx + 24, sy + 24, 1.1);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText(INVENTORY[id].name, sx + 48, sy + 21);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      ctx.fillText(selected ? 'armed — click a target' : 'click to arm', sx + 48, sy + 37);
    } else {
      ctx.strokeStyle = 'rgba(185,172,141,0.5)';
      ctx.setLineDash([4, 4]);
      rr(ctx, sx + 10, sy + 10, 44, 28, 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `12px ${FONT}`;
      ctx.fillText(`${INVENTORY[id].name} — not yet found`, sx + 64, sy + 28);
    }
    // Number-key hint.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(`[${i + 1}]`, sx + slotW - 24, sy + 14);
  });
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,28,0.55)';
  rr(ctx, 14, 12, 268, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 21px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Mira & the Gullrock Light', 26, 34);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Light the lamp before the boats come home.', 26, 52);
}

function drawWinOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(12,10,24,0.45)';
  ctx.fillRect(0, 0, FIELD.width, 628);
  ctx.fillStyle = 'rgba(20,16,28,0.88)';
  rr(ctx, 340, 150, 600, 210, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dialogueEdge;
  ctx.lineWidth = 2;
  rr(ctx, 340, 150, 600, 210, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 44px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('THE LIGHT IS LIT', 640, 224);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('The beam sweeps the sea, and the boats turn for home.', 640, 262);
  ctx.fillText('Mira did it — the lighthouse keeps its promise.', 640, 288);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('Click anywhere to play again', 640, 330);
  ctx.textAlign = 'left';
}

// ---------------------------------------------------------------- frame

/** Draw one frame. `view` carries the hover hotspot and the typed-out dialogue text. */
export function render(ctx, world, view) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, world);
  drawSea(ctx, world);
  drawGround(ctx, world);
  drawLighthouse(ctx, world);
  drawCottage(ctx, world);
  drawFenceAndPip(ctx, world);
  drawHotspotHints(ctx, world, view);
  drawMira(ctx, world);
  // Foreground grass softens the bottom of the scene.
  ctx.strokeStyle = 'rgba(93,125,71,0.8)';
  ctx.lineWidth = 2;
  for (const tuft of GRASS.slice(0, 18)) {
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y + 60);
    ctx.lineTo(tuft.x + tuft.lean, tuft.y + 60 - tuft.h);
    ctx.stroke();
  }
  // Film grain and a vignette, for the painted look.
  ctx.globalAlpha = 0.05;
  ctx.drawImage(grain(), 0, 0, FIELD.width, FIELD.height);
  ctx.globalAlpha = 1;
  const vig = ctx.createRadialGradient(640, 360, 300, 640, 360, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,8,20,0.35)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawTitle(ctx, world);
  drawBottomBar(ctx, world, view);
  if (world.screen === 'win' || world.won) drawWinOverlay(ctx, world);
}
