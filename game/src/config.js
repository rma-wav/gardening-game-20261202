// Kebun Senja — every tuning number, colour and layout rect in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 800 };

/** One season lasts this many days; reach TARGET_COINS before it ends. */
export const SEASON = { name: 'Musim Kemarau', days: 10, targetCoins: 400 };

export const ENERGY_PER_DAY = 20;
export const CAN_CAPACITY = 8;

/** Crops: days to mature, seed price, sell price. Labu pays a season bonus. */
export const CROPS = {
  kangkung: { name: 'Kangkung', days: 2, seedPrice: 4, sellPrice: 10, colour: '#58b368', leaf: '#2f7d3a', bonus: 0 },
  cabai: { name: 'Cabai', days: 3, seedPrice: 8, sellPrice: 22, colour: '#e2483d', leaf: '#3f7d2c', bonus: 0 },
  tomat: { name: 'Tomat', days: 4, seedPrice: 12, sellPrice: 34, colour: '#ef7d2e', leaf: '#4a7d2e', bonus: 0 },
  labu: { name: 'Labu', days: 6, seedPrice: 20, sellPrice: 60, colour: '#f2b705', leaf: '#2e6b2e', bonus: 0.5 },
};
export const CROP_ORDER = ['kangkung', 'cabai', 'tomat', 'labu'];

/** Weather rolled each night for the next day. Rain waters every plot. */
export const WEATHER = {
  cerah: { label: 'Cerah', icon: '☀', rain: false },
  berawan: { label: 'Berawan', icon: '☁', rain: false },
  hujan: { label: 'Hujan', icon: '☂', rain: true },
};

export const TOOLS = {
  till: { name: 'Cangkul', key: '1', icon: '⛏' },
  plant: { name: 'Tanam', key: '2', icon: '🌱' },
  water: { name: 'Siram', key: '3', icon: '💧' },
  harvest: { name: 'Panen', key: '4', icon: '🧺' },
  clear: { name: 'Bersihkan', key: '5', icon: '✂' },
};
export const TOOL_ORDER = ['till', 'plant', 'water', 'harvest', 'clear'];

/** Garden grid: 6 columns x 4 rows of beds. */
export const GRID = { cols: 6, rows: 4, x: 248, y: 96, plotW: 152, plotH: 112, gap: 12 };

/** Layout rects shared by the renderer and the mouse input. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 76 },
  sidePanel: { x: 8, y: 88, w: 224, h: 700 },
  toolBar: { x: 248, y: 592, w: 780, h: 56 },
  seedBar: { x: 248, y: 656, w: 780, h: 56 },
  actionBar: { x: 248, y: 720, w: 780, h: 60 },
  pond: { x: 1052, y: 592, w: 220, h: 188 },
  calendar: { x: 760, y: 10, w: 512, h: 56 },
};

export const PALETTE = {
  sky: '#aee3f5',
  skyWarm: '#ffe9b8',
  grass: '#7ec850',
  grassDark: '#63a83e',
  soil: '#8a5a33',
  soilWet: '#5f3d22',
  soilDry: '#a97a4a',
  bedEdge: '#6b4423',
  fence: '#c89b6a',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  text: '#2e2418',
  muted: '#7a6a52',
  gold: '#f2b705',
  water: '#4db2e8',
  pond: '#5fb8e6',
  title: '#2e5d23',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'kebun-senja.best-coins';
