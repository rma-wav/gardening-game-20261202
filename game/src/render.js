// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x800 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Every sprite is drawn from code — soil, leaves,
// fruit, the gardener and the watering can in hand — never a downloaded image.
import { CAN_CAPACITY, CROPS, CROP_ORDER, ENERGY_PER_DAY, FIELD, FONT, GRID, LAYOUT, PALETTE, SEASON, TOOLS, TOOL_ORDER, WEATHER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function hexToRgb(color) {
  const rgb = color.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
  ];
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * t)}, ${Math.round(ca[1] + (cb[1] - ca[1]) * t)}, ${Math.round(ca[2] + (cb[2] - ca[2]) * t)})`;
}

function plotRect(col, row) {
  return {
    x: GRID.x + col * (GRID.plotW + GRID.gap),
    y: GRID.y + row * (GRID.plotH + GRID.gap),
    w: GRID.plotW,
    h: GRID.plotH,
  };
}

function toolButtonRect(i) {
  return { x: LAYOUT.toolBar.x + 8 + i * 152, y: LAYOUT.toolBar.y + 6, w: 144, h: 44 };
}

function seedButtonRect(i) {
  return { x: LAYOUT.seedBar.x + 8 + i * 190, y: LAYOUT.seedBar.y + 6, w: 182, h: 44 };
}

/** Clickable regions, in logical coordinates — input.js uses these, so a click
 *  lands exactly on the button the renderer drew. */
export function clickRegions() {
  const regions = [];
  TOOL_ORDER.forEach((tool, i) => regions.push({ rect: toolButtonRect(i), action: { kind: 'tool', tool } }));
  CROP_ORDER.forEach((type, i) => regions.push({ rect: seedButtonRect(i), action: { kind: 'seed', type } }));
  regions.push({ rect: { x: LAYOUT.actionBar.x + 8, y: LAYOUT.actionBar.y + 8, w: 240, h: 44 }, action: { kind: 'sell' } });
  regions.push({ rect: { x: LAYOUT.actionBar.x + 264, y: LAYOUT.actionBar.y + 8, w: 300, h: 44 }, action: { kind: 'sleep' } });
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      regions.push({ rect: plotRect(col, row), action: { kind: 'plot', col, row } });
    }
  }
  return regions;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', bold = true) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawCrop(ctx, type, growth, cx, baseY, scale, tick) {
  const crop = CROPS[type];
  const sway = Math.sin((tick + cx) / 24) * 2;
  if (growth === 0) {
    // Sprout: two small leaves.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(cx - 6 + sway, baseY - 8, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 6 + sway, baseY - 8, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + sway, baseY - 10);
    ctx.stroke();
    return;
  }
  const mature = growth >= crop.days;
  const height = mature ? 46 : 18 + (growth / crop.days) * 22;
  // Stem and leaves.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - height / 2, cx + sway * 1.5, baseY - height);
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 13, baseY - height * 0.55, 13, 7, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (type === 'labu') {
    // A big round pumpkin on the soil.
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.ellipse(cx + 16, baseY - 10, mature ? 20 : 11, mature ? 16 : 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c78d00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 16, baseY - 24);
    ctx.lineTo(cx + 16, baseY - 30);
    ctx.stroke();
  } else if (mature) {
    // Ripe fruit, three of them.
    ctx.fillStyle = crop.colour;
    for (const [dx, dy] of [[-10, -height + 6], [8, -height + 2], [0, -height - 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx + sway * 0.5, baseY + dy, type === 'kangkung' ? 5 : 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (type === 'kangkung') {
      ctx.fillStyle = '#7ed491';
      for (const [dx, dy] of [[-14, -height + 12], [14, -height + 10]]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx, baseY + dy, 9, 5, dx > 0 ? 0.4 : -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Buds on the way.
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - height - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeed(ctx, cx, baseY, tick) {
  ctx.strokeStyle = '#2c5d1e';
  ctx.lineWidth = 3;
  for (const dx of [-14, -5, 5, 14]) {
    const sway = Math.sin((tick + dx * 7) / 18) * 3;
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx + sway, baseY - 14, cx + dx + sway * 2, baseY - 24);
    ctx.stroke();
  }
}

function drawGardener(ctx, x, y, tick, watering) {
  const bob = Math.sin(tick / 10) * 1.5;
  // Legs and body.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 11, y - 26 + bob, 9, 26);
  ctx.fillRect(x + 2, y - 26 + bob, 9, 26);
  ctx.fillStyle = '#3f7d4e';
  roundRect(ctx, x - 16, y - 58 + bob, 32, 34, 8);
  ctx.fill();
  // Arm + the watering can in hand.
  ctx.strokeStyle = '#3f7d4e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 48 + bob);
  ctx.lineTo(x + 26, y - 36 + bob);
  ctx.stroke();
  const tilt = watering ? -0.7 : -0.15;
  ctx.save();
  ctx.translate(x + 34, y - 34 + bob);
  ctx.rotate(tilt);
  ctx.fillStyle = '#5b8fd6';
  roundRect(ctx, -12, -10, 26, 18, 5);
  ctx.fill();
  ctx.strokeStyle = '#3a6ea8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(26, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.arc(-16, 0, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  if (watering) {
    ctx.fillStyle = '#7cc7f0';
    for (let i = 0; i < 5; i += 1) {
      const dy = ((tick * 2 + i * 9) % 34);
      ctx.beginPath();
      ctx.arc(x + 52 + i * 3, y - 26 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Head, straw hat, smile.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(x, y - 66 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 74 + bob, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 11, y - 84 + bob, 22, 10);
  ctx.fillStyle = '#2e2418';
  ctx.beginPath();
  ctx.arc(x - 4, y - 67 + bob, 1.6, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 67 + bob, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.sky);
    g.addColorStop(0.55, PALETTE.skyWarm);
    g.addColorStop(1, PALETTE.grass);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun and drifting clouds.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1180, 46, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [bx, by, s] of [[180, 40, 1], [520, 28, 0.7], [900, 52, 0.85]]) {
      const cx = ((bx + state.animTick * 0.05) % 1400) - 60;
      ctx.beginPath();
      ctx.ellipse(cx, by, 34 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22 * s, by + 4, 24 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass field and fence.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 76, FIELD.width, FIELD.height - 76);
    ctx.fillStyle = PALETTE.grassDark;
    for (let x = 0; x < FIELD.width; x += 46) {
      ctx.fillRect(x, 78, 20, 4);
    }
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(0, 82, FIELD.width, 6);
    for (let x = 20; x < FIELD.width; x += 90) ctx.fillRect(x, 76, 8, 18);
    // Seeded flowers and pebbles on the grass.
    for (const d of state.decor) {
      if (d.kind === 'flower') {
        ctx.fillStyle = ['#ff7eb6', '#ffffff', '#ffd94d'][Math.floor(d.hue * 3) % 3];
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#9aa38f';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPond(state) {
    const p = LAYOUT.pond;
    ctx.fillStyle = PALETTE.pond;
    roundRect(ctx, p.x, p.y, p.w, p.h, 18);
    ctx.fill();
    ctx.strokeStyle = '#2f7fb8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const yy = p.y + 30 + i * 52;
      const xx = p.x + 30 + ((state.animTick / 6 + i * 40) % 140);
      ctx.beginPath();
      ctx.ellipse(xx, yy, 26, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    text(ctx, '💧 Kolam', p.x + 16, p.y + 22, 17, '#0d3a56');
    text(ctx, 'Kaleng terisi', p.x + 16, p.y + p.h - 40, 13, '#0d3a56', 'left', false);
    text(ctx, 'otomatis di sini', p.x + 16, p.y + p.h - 18, 13, '#0d3a56', 'left', false);
  }

  function drawTopBar(state) {
    const bar = LAYOUT.topBar;
    ctx.fillStyle = 'rgba(46, 93, 35, 0.92)';
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    text(ctx, '🌻 KEBUN SENJA', 16, 26, 24, '#ffe9b8');
    text(ctx, `${SEASON.name} · Hari ${state.day}/${SEASON.days}`, 16, 54, 15, '#d8ecc9', 'left', false);
    text(ctx, `🪙 ${state.coins}`, 300, 30, 22, '#ffd94d');
    text(ctx, `⚡ ${state.energy}/${ENERGY_PER_DAY}`, 420, 30, 20, '#ffffff');
    text(ctx, `💧 ${state.can}/${CAN_CAPACITY}`, 540, 30, 20, '#9fd8f5');
    const w = WEATHER[state.weather];
    text(ctx, `${w.icon} ${w.label}`, 640, 30, 20, '#ffffff');
    text(ctx, `Target ${SEASON.targetCoins} koin`, 300, 56, 14, '#d8ecc9', 'left', false);
    // Season calendar: one cell per day, past and today show their weather.
    const cal = LAYOUT.calendar;
    text(ctx, 'Kalender Musim', cal.x, cal.y + 2, 12, '#d8ecc9', 'left', false);
    const cellW = 48;
    for (let d = 1; d <= SEASON.days; d += 1) {
      const x = cal.x + (d - 1) * (cellW + 3);
      const y = cal.y + 16;
      const isToday = d === state.day;
      ctx.fillStyle = isToday ? '#ffd94d' : 'rgba(255,255,255,0.18)';
      roundRect(ctx, x, y, cellW, 36, 6);
      ctx.fill();
      const weather = state.weatherLog[d - 1];
      text(ctx, String(d), x + cellW / 2, y + 11, 12, isToday ? '#2e2418' : '#ffffff', 'center');
      text(ctx, weather ? WEATHER[weather].icon : '·', x + cellW / 2, y + 27, 13, isToday ? '#2e2418' : '#ffffff', 'center');
    }
  }

  function drawSidePanel(state) {
    const p = LAYOUT.sidePanel;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.w, p.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    let y = p.y + 24;
    text(ctx, '🌱 BENIH', p.x + 14, y, 17, PALETTE.title);
    y += 30;
    for (const type of CROP_ORDER) {
      const crop = CROPS[type];
      const selected = state.seedType === type;
      if (selected) {
        ctx.fillStyle = '#e7f3d8';
        roundRect(ctx, p.x + 8, y - 14, p.w - 16, 28, 6);
        ctx.fill();
      }
      text(ctx, `${crop.name}`, p.x + 14, y, 15, PALETTE.text, 'left', false);
      text(ctx, `×${state.seeds[type]}`, p.x + 130, y, 15, PALETTE.text, 'center', false);
      text(ctx, `${crop.seedPrice} koin`, p.x + p.w - 14, y, 13, PALETTE.muted, 'right', false);
      y += 30;
    }
    text(ctx, 'Tekan B: beli benih terpilih', p.x + 14, y, 12, PALETTE.muted, 'left', false);
    y += 34;
    text(ctx, '🧺 PANEN', p.x + 14, y, 17, PALETTE.title);
    y += 30;
    for (const type of CROP_ORDER) {
      const crop = CROPS[type];
      text(ctx, `${crop.name}`, p.x + 14, y, 15, PALETTE.text, 'left', false);
      text(ctx, `×${state.produce[type]}`, p.x + 130, y, 15, PALETTE.text, 'center', false);
      const sell = Math.round(crop.sellPrice * (1 + crop.bonus));
      text(ctx, `${sell} koin`, p.x + p.w - 14, y, 13, PALETTE.muted, 'right', false);
      y += 30;
    }
    y += 6;
    text(ctx, '🎯 TARGET MUSIM', p.x + 14, y, 17, PALETTE.title);
    y += 28;
    const frac = Math.min(1, state.coins / SEASON.targetCoins);
    ctx.fillStyle = '#e5dcc4';
    roundRect(ctx, p.x + 14, y - 9, p.w - 28, 18, 9);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, p.x + 14, y - 9, (p.w - 28) * frac, 18, 9);
    ctx.fill();
    text(ctx, `${state.coins} / ${SEASON.targetCoins} koin`, p.x + p.w / 2, y + 16, 13, PALETTE.text, 'center', false);
    y += 52;
    text(ctx, 'Cara main', p.x + 14, y, 15, PALETTE.title);
    y += 26;
    const hints = [
      '1-5 pilih alat, klik bedengan',
      'untuk memakai alat itu.',
      'Q ganti benih · B beli benih',
      'J jual panen · N akhiri hari',
      'Siram tiap hari agar tanaman',
      'tumbuh. Hujan menyiram gratis!',
      'Labu +50% di musim kemarau.',
    ];
    for (const h of hints) {
      text(ctx, h, p.x + 14, y, 13, PALETTE.muted, 'left', false);
      y += 20;
    }
  }

  function drawPlots(state) {
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        const plot = state.plots[row * GRID.cols + col];
        const r = plotRect(col, row);
        const isCursor = state.cursor.col === col && state.cursor.row === row;
        ctx.fillStyle = plot.tilled
          ? plot.moisture === 2 ? PALETTE.soilWet : plot.moisture === 1 ? PALETTE.soil : PALETTE.soilDry
          : '#9c7a4e';
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        if (!plot.tilled) {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          for (let i = 0; i < 5; i += 1) {
            ctx.beginPath();
            ctx.ellipse(r.x + 20 + i * 28, r.y + r.h - 14, 10, 4, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Furrows.
          ctx.strokeStyle = 'rgba(0,0,0,0.18)';
          ctx.lineWidth = 3;
          for (let i = 1; i <= 3; i += 1) {
            ctx.beginPath();
            ctx.moveTo(r.x + 10, r.y + (i * r.h) / 4);
            ctx.lineTo(r.x + r.w - 10, r.y + (i * r.h) / 4);
            ctx.stroke();
          }
        }
        if (plot.crop) {
          drawCrop(ctx, plot.crop.type, plot.crop.growth, r.x + r.w / 2, r.y + r.h - 16, 1, state.animTick);
          if (plot.crop.growth >= CROPS[plot.crop.type].days) {
            text(ctx, '✓ SIAP PANEN', r.x + r.w / 2, r.y + 16, 12, '#ffe9b8', 'center');
          } else if (plot.moisture === 0) {
            text(ctx, '💧 haus', r.x + r.w / 2, r.y + 16, 12, '#bfe6ff', 'center');
          } else {
            text(ctx, `${plot.crop.growth}/${CROPS[plot.crop.type].days}`, r.x + r.w / 2, r.y + 16, 12, 'rgba(255,255,255,0.85)', 'center');
          }
        }
        if (plot.weed) drawWeed(ctx, r.x + r.w / 2, r.y + r.h - 12, state.animTick);
        if (isCursor) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 4;
          roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
          ctx.stroke();
        }
      }
    }
    // The gardener stands on the cursor bed, watering can in hand.
    const cr = plotRect(state.cursor.col, state.cursor.row);
    const watering = state.fx && state.fx.kind === 'water' && state.animTick - state.fx.tick < 30;
    drawGardener(ctx, cr.x + cr.w / 2, cr.y + cr.h - 6, state.animTick, watering);
    // Watering / harvest effects on the plot they hit.
    if (state.fx && state.animTick - state.fx.tick < 24) {
      const fr = plotRect(state.fx.col, state.fx.row);
      if (state.fx.kind === 'harvest') {
        ctx.fillStyle = '#ffd94d';
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fr.x + fr.w / 2 + Math.cos(a) * 26, fr.y + 30 + Math.sin(a) * 14, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawBars(state) {
    // Tool bar.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, LAYOUT.toolBar.x, LAYOUT.toolBar.y, LAYOUT.toolBar.w, LAYOUT.toolBar.h, 10);
    ctx.fill();
    TOOL_ORDER.forEach((tool, i) => {
      const r = toolButtonRect(i);
      const selected = state.tool === tool;
      ctx.fillStyle = selected ? '#2e5d23' : '#efe6cf';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      text(ctx, `${TOOLS[tool].icon} ${TOOLS[tool].name} (${TOOLS[tool].key})`, r.x + r.w / 2, r.y + r.h / 2, 15, selected ? '#ffffff' : PALETTE.text, 'center');
    });
    // Seed bar.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, LAYOUT.seedBar.x, LAYOUT.seedBar.y, LAYOUT.seedBar.w, LAYOUT.seedBar.h, 10);
    ctx.fill();
    CROP_ORDER.forEach((type, i) => {
      const r = seedButtonRect(i);
      const crop = CROPS[type];
      const selected = state.seedType === type;
      ctx.fillStyle = selected ? '#2e5d23' : '#efe6cf';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      text(ctx, `🌱 ${crop.name} ×${state.seeds[type]} · ${crop.days} hari`, r.x + r.w / 2, r.y + r.h / 2, 14, selected ? '#ffffff' : PALETTE.text, 'center');
    });
    // Action bar: sell and sleep.
    const a = LAYOUT.actionBar;
    ctx.fillStyle = '#2e5d23';
    roundRect(ctx, a.x + 8, a.y + 8, 240, 44, 8);
    ctx.fill();
    text(ctx, '🧺 Jual Panen (J)', a.x + 128, a.y + 30, 16, '#ffffff', 'center');
    ctx.fillStyle = '#7a4a1f';
    roundRect(ctx, a.x + 264, a.y + 8, 300, 44, 8);
    ctx.fill();
    text(ctx, '🌙 Tidur — Akhiri Hari (N)', a.x + 414, a.y + 30, 16, '#ffffff', 'center');
    // Message toast.
    if (state.message) {
      ctx.fillStyle = 'rgba(46, 36, 24, 0.85)';
      const w = Math.min(760, 12 + state.message.length * 7.5);
      roundRect(ctx, (FIELD.width - w) / 2, FIELD.height - 34, w, 26, 13);
      ctx.fill();
      text(ctx, state.message, FIELD.width / 2, FIELD.height - 21, 14, '#fff8e7', 'center', false);
    }
  }

  function drawOverlay(state, screen, best) {
    const cx = FIELD.width / 2;
    ctx.fillStyle = 'rgba(20, 40, 16, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, cx - 330, 150, 660, 420, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (screen === SCREEN_TITLE) {
      text(ctx, '🌻 KEBUN SENJA', cx, 210, 44, PALETTE.title, 'center');
      text(ctx, 'Panen di Musim Kemarau', cx, 258, 20, PALETTE.muted, 'center', false);
      text(ctx, `Satu musim, ${SEASON.days} hari, satu target: ${SEASON.targetCoins} koin.`, cx, 306, 17, PALETTE.text, 'center', false);
      text(ctx, 'Cangkul, tanam, siram, panen, jual — dan jangan biarkan', cx, 336, 16, PALETTE.text, 'center', false);
      text(ctx, 'tanamanmu kehausan di musim kemarau.', cx, 360, 16, PALETTE.text, 'center', false);
      text(ctx, 'Labu lambat tapi +50% di musim ini. Kangkung cepat cair.', cx, 392, 16, PALETTE.text, 'center', false);
      if (best > 0) text(ctx, `Panen terbaikmu: ${best} koin`, cx, 428, 16, '#7a4a1f', 'center', false);
      text(ctx, 'Tekan Spasi atau klik untuk mulai', cx, 500, 19, '#2e5d23', 'center');
      text(ctx, 'WASD / panah bergerak · 1-5 alat · Q ganti benih · B beli · J jual · N tidur', cx, 532, 13, PALETTE.muted, 'center', false);
    } else if (screen === SCREEN_WIN) {
      text(ctx, '🎉 PANEN RAYA!', cx, 210, 44, PALETTE.title, 'center');
      text(ctx, `Target ${SEASON.targetCoins} koin tercapai di hari ${state.day}.`, cx, 268, 19, PALETTE.text, 'center', false);
      text(ctx, `Koin: ${state.coins}   ·   Ditanam: ${state.stats.planted}   ·   Dipanen: ${state.stats.harvested}`, cx, 320, 17, PALETTE.text, 'center', false);
      text(ctx, `Terjual: ${state.stats.sold} panen   ·   Total hasil: ${state.stats.earned} koin`, cx, 352, 17, PALETTE.text, 'center', false);
      text(ctx, 'Kebunmu subur — musim kemarau takluk!', cx, 404, 17, PALETTE.muted, 'center', false);
      text(ctx, 'Tekan Spasi untuk berkebun lagi', cx, 500, 19, '#2e5d23', 'center');
    } else if (screen === SCREEN_OVER) {
      text(ctx, '🥀 MUSIM BERAKHIR', cx, 210, 40, '#8a3b1f', 'center');
      text(ctx, `Kamu mengumpulkan ${state.coins} koin dari target ${SEASON.targetCoins}.`, cx, 268, 19, PALETTE.text, 'center', false);
      text(ctx, `Ditanam: ${state.stats.planted}   ·   Dipanen: ${state.stats.harvested}   ·   Terjual: ${state.stats.sold}`, cx, 320, 17, PALETTE.text, 'center', false);
      text(ctx, 'Tips: tanam labu lebih awal, siram setiap hari,', cx, 372, 16, PALETTE.text, 'center', false);
      text(ctx, 'dan jual panen sebelum musim berakhir.', cx, 398, 16, PALETTE.text, 'center', false);
      text(ctx, 'Tekan Spasi untuk mencoba lagi', cx, 500, 19, '#2e5d23', 'center');
    } else if (screen === SCREEN_PAUSED) {
      text(ctx, '⏸ JEDA', cx, 260, 44, PALETTE.title, 'center');
      text(ctx, 'Tekan P atau Spasi untuk lanjut berkebun.', cx, 330, 18, PALETTE.text, 'center', false);
    }
  }

  function draw(state, screen, best) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1d2b16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    drawBackground(state);
    drawPlots(state);
    drawPond(state);
    drawTopBar(state);
    drawSidePanel(state);
    drawBars(state);
    if (screen !== SCREEN_PLAY) drawOverlay(state, screen, best);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw };
}
