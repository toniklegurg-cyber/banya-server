
(function() {
'use strict';

// ====== КОНСТАНТЫ ======
const PLAYER_SPEED = 180;
const EAT_DURATION = 3500;
const ZOOM = 1.5;
const CORRIDOR_ZOOM = 1.05;
const STEAM_ZOOM = 0.72;
const SHOWER_ZOOM = 0.88;
const PLAYER_SCALE = 1.3;
const TOUCH_RADIUS = 32;

// Кошка
const CAT_SPEED = 40;
const CAT_TOUCH_RADIUS = 45;
const CAT_PET_DURATION = 2500;
const CAT_FEED_DURATION = 3500;
const CAT_WANDER_MIN = 20000;
const CAT_WANDER_MAX = 40000;
const CAT_SLEEP_MIN = 30000;
const CAT_SLEEP_MAX = 60000;

// Время
const PHASE_DURATION = 600000;
const PHASES = ['morning', 'day', 'evening'];
const PHASE_NAMES = { morning: 'Утро', day: 'День', evening: 'Вечер' };
const PHASE_EMOJI = { morning: '🌅', day: '☀️', evening: '🌇' };

// Гости (+25% ранее и ещё +20% сейчас: 9*1.2=11, 5*1.2=6, 13*1.2=16, пик 30)
const GUEST_SPEED_FACTOR_MIN = 0.42;
const GUEST_SPEED_FACTOR_MAX = 0.56;
const GUEST_GRID_STEP = 16;
const UNDRESS_DURATION = 4000;
const DRESS_DURATION = 4000;
const DOOR_ANIM_DURATION = 700;
const GUEST_MAX_PER_PHASE = { morning: 11, day: 6, evening: 16 };
const GUEST_PEAK = 30;

// Парение и веники
const BROOM_SOAK_DURATION = 8000;
const STEAM_ENERGY_DRAIN_PER_SEC = 0.42;
const BROOM_STROKE_ENERGY_COST = 3.0; // 5 зон * 3 = 15 (плюс пребывание в парной <= 30)
const STEAM_ZONES = [
  { id: 'feet',  label: 'Стопы',  duration: 3000, lx: 0.72, ly: 0.14 },
  { id: 'legs',  label: 'Ноги',   duration: 4000, lx: 0.45, ly: 0.10 },
  { id: 'belly', label: 'Живот',  duration: 2000, lx: 0.12, ly: -0.04 },
  { id: 'chest', label: 'Грудь',  duration: 2000, lx: -0.14, ly: -0.06 },
  { id: 'arms',  label: 'Руки',   duration: 2000, lx: 0.18, ly: 0.24 }
];

// Восстановление энергии в комнате отдыха и душевой
const LOUNGE_REST_INTERVAL = 2000; // каждые 2 сек +1 энергия
const WATER_ENERGY_BONUS = 10;     // +10 энергии в бассейне / купели / душе
const WATER_ENERGY_COOLDOWN = 90000; // 1.5 минуты (90 сек)

// Цвета и стили гостей (мужчины и девушки в купальниках)
const MALE_SKIN_COLORS = ['#ffe0bd', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'];
const FEMALE_SKIN_COLORS = ['#ffe6cc', '#f5cba7', '#e5b887', '#d19a66', '#9c6434'];
const HAIR_COLORS = ['#2b1b0e', '#5a3a1a', '#8b5a2b', '#c49a6c', '#1a1a1a', '#b07d3c', '#d84315'];
const CLOTH_TOP_COLORS = ['#c62828', '#1565c0', '#2e7d32', '#6a1b9a', '#ef6c00', '#37474f', '#ffffff', '#8d6e63'];
const CLOTH_BOTTOM_COLORS = ['#1a237e', '#283593', '#37474f', '#212121', '#5d4037', '#455a64'];
const SWIMSUIT_COLORS = ['#e91e63', '#00acc1', '#ff7043', '#8e24aa', '#00897b', '#fdd835', '#d81b60'];
const SHOES_COLORS = ['#1a1a1a', '#3e2723', '#4e342e', '#263238', '#ffffff', '#8d6e63'];
const BATH_HAT_COLORS = ['#ffffff', '#d7ccc8', '#1b5e20', '#1565c0', '#c62828', '#ef6c00', '#6a1b9a', '#fbc02d'];
const BODY_TYPES = ['thin', 'normal', 'muscular', 'belly'];
const FEMALE_BODY_TYPES = ['slim', 'curvy', 'fit'];
const HAIR_STYLES = ['short', 'medium', 'bald', 'long'];
const FEMALE_HAIR_STYLES = ['long', 'ponytail', 'bun', 'bob'];
const HAT_STYLES = ['none', 'cap', 'beanie', 'bandana'];

const CLOTHING_COLORS = [
  { color: '#212121', label: 'Черный' },
  { color: '#ffffff', label: 'Белый' },
  { color: '#1b5e20', label: 'Т-зеленый' },
  { color: '#1565c0', label: 'Синий' },
  { color: '#d7ccc8', label: 'Бежевый' }
];
const HAT_COLORS = CLOTHING_COLORS;
const START_HAT_COLORS = HAT_COLORS.filter(h => h.color !== '#212121');

const HAIR_OPTIONS = [
  { id: 'none', label: 'Без причёски', color: 'none', style: 'none' }
];

// Необычные и стильные товары магазина (у каждого свой фасон/принт/форма)
const SHOP_CATALOG = {
  shirts: [
    { id: 'sh_telnyashka', name: 'Тельняшка',      sub: 'Морские полосы',   price: 10, color: '#1565c0', style: 'stripes' },
    { id: 'sh_robe',       name: 'Банный халат',   sub: 'Уютный с поясом',  price: 14, color: '#f5efe6', style: 'robe' },
    { id: 'sh_flame',      name: 'Огненный жар',   sub: 'Принт с пламенем', price: 12, color: '#212121', style: 'flame' },
    { id: 'sh_camo',       name: 'Лесной камуфляж',sub: 'Охотничий стиль',  price: 11, color: '#4b6b3c', style: 'camo' },
    { id: 'sh_cyber',      name: 'Неон Кибер',     sub: 'Светящаяся линия', price: 16, color: '#1a1f2c', style: 'cyber' }
  ],
  shorts: [
    { id: 'so_kilt',       name: 'Банный килт',    sub: 'Полотенце на пояс', price: 12, color: '#ffffff', style: 'kilt' },
    { id: 'so_sport',      name: 'С лампасами',    sub: 'Спортивный крой',   price: 10, color: '#1e3a5f', style: 'stripe' },
    { id: 'so_tropical',   name: 'Гавайки',        sub: 'Тропический узор',  price: 13, color: '#00897b', style: 'tropical' },
    { id: 'so_gold',       name: 'Золотой кант',   sub: 'Царский фасон',     price: 15, color: '#283593', style: 'gold' }
  ],
  shoes: [
    { id: 'fw_lapti',      name: 'Лапти',          sub: 'Русская классика',  price: 9,  color: '#c99b5b', style: 'lapti' },
    { id: 'fw_valenki',    name: 'Валенки',        sub: 'Тёплый войлок',     price: 12, color: '#7d6b5d', style: 'valenki' },
    { id: 'fw_crocs',      name: 'Сланцы Мята',    sub: 'Дышащие сланцы',    price: 7,  color: '#26a69a', style: 'crocs' },
    { id: 'fw_neon',       name: 'Неон-кроссовки', sub: 'Светлая подошва',   price: 14, color: '#263238', style: 'neon' }
  ],
  glasses: [
    { id: 'gl_hearts',     name: 'Сердечки',       sub: 'Яркая оправа',      price: 8,  color: '#ec407a', style: 'hearts' },
    { id: 'gl_visor',      name: 'Кибер-визор',    sub: 'Сплошной неон',     price: 12, color: '#00e5ff', style: 'visor' },
    { id: 'gl_stars',      name: 'Звёздные',       sub: 'Золотой блеск',     price: 10, color: '#fbc02d', style: 'stars' },
    { id: 'gl_monocle',    name: 'Монокль',        sub: 'Аристократ',        price: 14, color: '#d4af37', style: 'monocle' }
  ],
  hair: [
    { id: 'hr_pompadour',  name: 'Волна',          sub: 'Объёмный чуб',      price: 20, color: '#4e342e', style: 'wave' },
    { id: 'hr_mohawk',     name: 'Ирокез',         sub: 'Смелый гребень',    price: 20, color: '#c62828', style: 'mohawk' },
    { id: 'hr_braid',      name: 'Косы',           sub: 'Длинные косички',   price: 20, color: '#d8a35d', style: 'braid' },
    { id: 'hr_afro',       name: 'Кудри Афро',     sub: 'Пышная шевелюра',   price: 20, color: '#2b1b0e', style: 'afro' },
    { id: 'hr_bun',        name: 'Пучок самурая',  sub: 'С красной лентой',  price: 20, color: '#1f1a17', style: 'bun' }
  ],
  hats: [
    { id: 'ht_ushanka',    name: 'Шапка-ушанка',   sub: 'Меховая классика',  price: 18, color: '#5d4037', style: 'ushanka' },
    { id: 'ht_viking',     name: 'Шлем викинга',   sub: 'С белыми рогами',   price: 20, color: '#d7ccc8', style: 'viking' },
    { id: 'ht_crown',      name: 'Корона банщика', sub: 'Царское золото',    price: 25, color: '#ffd54f', style: 'crown' },
    { id: 'ht_wreath',     name: 'Дубовый венок',  sub: 'Из свежих листьев', price: 15, color: '#388e3c', style: 'wreath' },
    { id: 'ht_budenovka',  name: 'Будёновка',      sub: 'Войлок со звездой', price: 16, color: '#8d6e63', style: 'budenovka' }
  ],
  gloves: [
    { id: 'gv_mittens',    name: 'Банные рукавицы',sub: 'Плотный войлок',    price: 8,  color: '#e0d6c6', style: 'mitten' },
    { id: 'gv_boxing',     name: 'Боксёрские',     sub: 'Алая кожа',         price: 12, color: '#d32f2f', style: 'boxing' },
    { id: 'gv_claws',      name: 'Кошачьи лапки',  sub: 'Мягкие и пушистые', price: 10, color: '#f59b42', style: 'paws' }
  ]
};

// Еда: минимум 1 (вода), максимум 8 (самая жирная еда), логическая градация
const FOOD_CATEGORIES = [
  { id: 'fastfood', label: 'Фастфуд' },
  { id: 'salads', label: 'Салаты' },
  { id: 'drinks', label: 'Напитки' },
  { id: 'fruits', label: 'Фрукты' },
  { id: 'vegetables', label: 'Овощи' }
];
const FOOD_ITEMS = {
  fastfood: [
    { id: 'burger', label: 'Бургер', emoji: '🍔', energy: 8 },
    { id: 'pizza', label: 'Пицца', emoji: '🍕', energy: 7 },
    { id: 'hotdog', label: 'Хот-дог', emoji: '🌭', energy: 6 }
  ],
  salads: [
    { id: 'olivier', label: 'Оливье', emoji: '🥗', energy: 5 },
    { id: 'crab', label: 'Крабовый', emoji: '🦀', energy: 4 },
    { id: 'vinaigrette', label: 'Винегрет', emoji: '🥙', energy: 3 }
  ],
  drinks: [
    { id: 'water', label: 'Вода', emoji: '💧', energy: 1 },
    { id: 'juice', label: 'Сок', emoji: '🧃', energy: 2 },
    { id: 'beer', label: 'Пивас', emoji: '🍺', energy: 2 }
  ],
  fruits: [
    { id: 'banana', label: 'Банан', emoji: '🍌', energy: 4 },
    { id: 'mango', label: 'Авокадо', emoji: '🥑', energy: 4 },
    { id: 'apple', label: 'Яблоко', emoji: '🍎', energy: 2 }
  ],
  vegetables: [
    { id: 'potato', label: 'Картофель', emoji: '🥔', energy: 5 },
    { id: 'tomato', label: 'Помидор', emoji: '🍅', energy: 2 },
    { id: 'cucumber', label: 'Огурец', emoji: '🥒', energy: 1 }
  ]
};

// ====== СОСТОЯНИЕ ======
const state = {
  screen: 'login',
  nickname: '',
  hatColor: HAT_COLORS[1].color,
  bathHatColor: HAT_COLORS[1].color,
  hatStyle: 'classic',
  shirtColor: '#2e7d32',
  shirtStyle: 'classic',
  shortsColor: '#111111',
  shortsStyle: 'classic',
  hairId: 'none',
  glassesColor: 'none',
  glassesStyle: 'classic',
  shoesColor: 'none',
  shoesStyle: 'classic',
  glovesColor: 'none',
  glovesStyle: 'classic',
  purchasedIds: new Set(),
  activeShopCategory: 'shirts',
  room: 'lobby',
  player: {
    x: 0, y: 0, dir: 0, action: 'idle',
    lyingBed: null, restEntrySide: null,
    activeShowerZone: null, activeToilet: null,
    foodEmoji: '🍔', lastLyingMode: 'vertical',
    lastHeadSide: 'top',
    transition: null,
    speech: null,
    broomState: 'none', // 'none' | 'dry' | 'wet' | 'used'
    whippingUntil: 0,
    whippingZone: null,
    loungeRestAcc: 0,
    waterCooldownUntil: 0
  },
  faucet: {
    state: 'empty', // 'empty' | 'soaking' | 'ready'
    soakStartTime: 0,
    soakDuration: BROOM_SOAK_DURATION
  },
  steamSession: {
    active: false,
    guestId: null,
    partnerId: null,
    phase: 'none', // 'none' | 'waiting_lie' | 'lying' | 'done'
    zoneIndex: 0,
    isStroking: false,
    strokeStartedAt: 0,
    zoneCirclesScreen: []
  },
  steamLevel: 0,
  steamThrowCount: 0,
  lastSteamDropTime: 0,
  pendingRewards: [],
  floatingTexts: [],
  joystick: { active: false, dx: 0, dy: 0, id: null, baseX: 0, baseY: 0 },
  eatingUntil: 0,
  interactTarget: null,
  keys: {},
  walkTime: 0,
  camera: { x: 200, y: 300 },
  energy: 100,
  money: 10,
  userZoom: 1,
  pinch: { active: false, startDist: 0, startZoom: 1 },
  wardrobeView: 'tabs',
  wardrobeAccGroup: null,
  activeFoodCategory: 'fastfood',
  gameTime: 0,
  phase: 'morning',
  phaseStartTime: 0,
  phaseIndex: 0,
  guests: [],
  guestSpawnQueue: [],
  guestIdCounter: 1,
  cat: {
    x: 0, y: 0, dir: 0, action: 'sleeping',
    actionUntil: 0, wanderUntil: 0, sleepUntil: 0,
    path: [], target: null, stuckTimer: 0, hearts: [],
    rugs: null, initialized: false
  }
};

const $ = id => document.getElementById(id);
const loginScreen = $('loginScreen');
const nickInput = $('nickInput');
const loginBtn = $('loginBtn');
const hatScreen = $('hatScreen');
const hatGrid = $('hatGrid');
const wardrobeScreen = $('wardrobeScreen');
const shopScreen = $('shopScreen');
const shopBackBtn = $('shopBackBtn');
const shopBuyNicknameBtn = $('shopBuyNicknameBtn');

function updateShopNicknameBtn() {
  if (shopBuyNicknameBtn) {
    if (state.money >= 50) {
      shopBuyNicknameBtn.disabled = false;
    } else {
      shopBuyNicknameBtn.disabled = true;
    }
  }
}

if (shopBuyNicknameBtn) {
  shopBuyNicknameBtn.onclick = () => {
    if (state.money < 50) return;
    const newNick = prompt('Введите новый ник (1-12 символов):', state.nickname || '');
    if (!newNick) return;
    const trimmed = newNick.trim();
    if (trimmed.length < 1 || trimmed.length > 12) {
      alert('Ник должен быть от 1 до 12 символов!');
      return;
    }
    state.money -= 50;
    state.nickname = trimmed;
    try { localStorage.setItem('banya_nickname', trimmed); } catch (e) {}
    updateUI();
    updateShopNicknameBtn();
    syncCurrentProfileToServer();
    sayPlayer(`Мой новый ник: ${trimmed}!`, 3000);
  };
}
const shopGrid = $('shopGrid');
const gameScreen = $('gameScreen');
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const joystickZone = $('joystickZone');
const joystickBase = $('joystickBase');
const joystickKnob = $('joystickKnob');
const actionBtn = $('actionBtn');
const actionBtn2 = $('actionBtn2');
const energyFill = $('energyFill');
const energyPercent = $('energyPercent');
const moneyText = $('moneyText');
const shopBtn = $('shopBtn');
const foodMenu = $('foodMenu');
const foodCategoriesEl = $('foodCategories');
const foodItemsEl = $('foodItems');
const wardrobeBackBtn = $('wardrobeBackBtn');
const wardrobeTitle = $('wardrobeTitle');
const wardrobeTabs = $('wardrobeTabs');
const phaseBtn = $('phaseBtn');
const phasePopup = $('phasePopup');

// ====== КОМНАТЫ ======
const ROOMS = {
  lobby: {
    name: 'Комната отдыха',
    w: 400, h: 600,
    spawn: { x: 200, y: 300 },
    spawnFromDoor: { x: 200, y: 545 },
    beds: [{ x: 20, y: 250, w: 40, h: 100, type: 'bed', orientation: 'vertical' }],
    sofa: { x: 335, y: 235, w: 50, h: 130, type: 'sofa', orientation: 'vertical' },
    table: { x: 150, y: 20, w: 100, h: 50 },
    wardrobe: { x: 330, y: 425, w: 60, h: 105 },
    broomBox: { x: 18, y: 538, w: 48, h: 48 },
    trashBin: { x: 338, y: 542, w: 44, h: 44 },
    door: { x: 150, y: 570, w: 100, h: 30, target: 'corridor' },
    catRug: { x: 265, y: 35, w: 60, h: 90 },
    centerRug: { x: 95, y: 210, w: 210, h: 185 },
    decor: [
      { kind: 'plant', x: 38, y: 42 },
      { kind: 'samovar', x: 175, y: 32 },
      { kind: 'lantern', x: 95, y: 120 },
      { kind: 'lantern', x: 305, y: 120 }
    ]
  },
  corridor: {
    name: 'Коридор',
    w: 460, h: 320,
    spawn: { x: 230, y: 160 },
    spawnFromDoor: { x: 230, y: 55 },
    backDoor: { x: 180, y: 0, w: 100, h: 30, target: 'lobby' },
    doorLeft: { x: 0, y: 120, w: 30, h: 80, target: 'steam' },
    doorRight: { x: 430, y: 120, w: 30, h: 80, target: 'guests' },
    doorBottom: { x: 180, y: 290, w: 100, h: 30, target: 'shower' },
    rugs: [
      { x: 180, y: 30, w: 100, h: 260 },
      { x: 30, y: 120, w: 150, h: 80 },
      { x: 280, y: 120, w: 150, h: 80 }
    ],
    decor: [
      { kind: 'plant', x: 55, y: 48 },
      { kind: 'plant', x: 405, y: 48 },
      { kind: 'chest', x: 115, y: 46 },
      { kind: 'lantern', x: 345, y: 255 }
    ]
  },
  // Парная с большой русской кирпичной печью
  steam: {
    name: 'Парная',
    w: 680, h: 580,
    spawn: { x: 340, y: 470 },
    spawnFromDoor: { x: 340, y: 520 },
    backDoor: { x: 290, y: 550, w: 100, h: 30, target: 'corridor' },
    faucet: { x: 220, y: 524, w: 48, h: 44 },
    stove: { x: 265, y: 22, w: 150, h: 68, type: 'stove' },
    benches: [
      { id: 'bench0', x: 275, y: 165, w: 130, h: 42, type: 'bench', lyingOrientation: 'horizontal', occupiedBy: null },
      { id: 'bench1', x: 275, y: 265, w: 130, h: 42, type: 'bench', lyingOrientation: 'horizontal', occupiedBy: null },
      { id: 'bench2', x: 275, y: 365, w: 130, h: 42, type: 'bench', lyingOrientation: 'horizontal', occupiedBy: null }
    ],
    get bench() { return this.benches[1]; },
    shelves: [
      { x: 25,  y: 95,  w: 160, h: 48, level: 2, side: 'left' },
      { x: 25,  y: 152, w: 160, h: 68, level: 1, side: 'left' },
      { x: 25,  y: 275, w: 160, h: 48, level: 2, side: 'left' },
      { x: 25,  y: 332, w: 160, h: 68, level: 1, side: 'left' },
      { x: 495, y: 95,  w: 160, h: 48, level: 2, side: 'right' },
      { x: 495, y: 152, w: 160, h: 68, level: 1, side: 'right' },
      { x: 495, y: 275, w: 160, h: 48, level: 2, side: 'right' },
      { x: 495, y: 332, w: 160, h: 68, level: 1, side: 'right' }
    ],
    decor: [
      { kind: 'bucket', x: 110, y: 485 },
      { kind: 'bucket', x: 560, y: 485 },
      { kind: 'lantern', x: 215, y: 55 },
      { kind: 'lantern', x: 465, y: 55 },
      { kind: 'lantern', x: 255, y: 455 },
      { kind: 'lantern', x: 425, y: 455 }
    ]
  },
  // Проработанная Душевая: бассейн, купель, 4 душа и 2 закрывающихся туалета
  shower: {
    name: 'Душевая',
    w: 580, h: 480,
    spawn: { x: 290, y: 115 },
    spawnFromDoor: { x: 290, y: 65 },
    backDoor: { x: 240, y: 0, w: 100, h: 30, target: 'corridor' },
    pool: { x: 165, y: 165, w: 220, h: 165, type: 'pool', label: 'Бассейн' },
    font: { x: 440, y: 210, w: 94, h: 94, type: 'font', label: 'Купель' },
    showers: [
      { id: 'sh0', x: 24, y: 60,  w: 62, h: 56, type: 'shower', label: 'Душ 1', occupiedBy: null },
      { id: 'sh1', x: 24, y: 145, w: 62, h: 56, type: 'shower', label: 'Душ 2', occupiedBy: null },
      { id: 'sh2', x: 24, y: 230, w: 62, h: 56, type: 'shower', label: 'Душ 3', occupiedBy: null },
      { id: 'sh3', x: 24, y: 315, w: 62, h: 56, type: 'shower', label: 'Душ 4', occupiedBy: null }
    ],
    toilets: [
      { id: 'wc0', x: 420, y: 38, w: 62, h: 74, type: 'toilet', label: 'Туалет 1', occupiedBy: null },
      { id: 'wc1', x: 496, y: 38, w: 62, h: 74, type: 'toilet', label: 'Туалет 2', occupiedBy: null }
    ],
    decor: [
      { kind: 'plant', x: 135, y: 48 },
      { kind: 'plant', x: 375, y: 48 },
      { kind: 'towelRack', x: 130, y: 410 },
      { kind: 'towelRack', x: 475, y: 410 },
      { kind: 'lantern', x: 290, y: 135 },
      { kind: 'lantern', x: 488, y: 155 }
    ]
  },
  // Уютный зал с гостями: компании за столами, большая ёлка, декор
  guests: {
    name: 'Зал с гостями',
    w: 660, h: 560,
    spawn: { x: 330, y: 280 },
    spawnFromDoor: { x: 330, y: 495 },
    backDoor: { x: 280, y: 530, w: 100, h: 30, target: 'corridor' },
    entryDoor: { x: 280, y: 0, w: 100, h: 30, target: 'outside' },
    centerRug: { x: 245, y: 70, w: 170, h: 420 },
    treeRug: { x: 480, y: 325, w: 155, h: 175 },
    diningSofas: [
      { x: 48,  y: 65,  w: 120, h: 52, type: 'diningSofa', side: 'top',    seats: 2, faceTo: 'down', tableGroup: 'tableLeft' },
      { x: 48,  y: 198, w: 120, h: 52, type: 'diningSofa', side: 'bottom', seats: 2, faceTo: 'up',   tableGroup: 'tableLeft' },
      { x: 492, y: 65,  w: 120, h: 52, type: 'diningSofa', side: 'top',    seats: 2, faceTo: 'down', tableGroup: 'tableRight' },
      { x: 492, y: 198, w: 120, h: 52, type: 'diningSofa', side: 'bottom', seats: 2, faceTo: 'up',   tableGroup: 'tableRight' }
    ],
    diningTables: [
      { x: 54,  y: 132, w: 108, h: 50, type: 'food', mealSet: 'feast' },
      { x: 498, y: 132, w: 108, h: 50, type: 'food', mealSet: 'tea_and_meat' }
    ],
    armchairs: [
      { x: 48,  y: 342, w: 54, h: 54, type: 'armchair', side: 'left',  faceTo: 'right', tableGroup: 'loungeLeft' },
      { x: 48,  y: 424, w: 54, h: 54, type: 'armchair', side: 'left',  faceTo: 'right', tableGroup: 'loungeLeft' },
      { x: 194, y: 342, w: 54, h: 54, type: 'armchair', side: 'right', faceTo: 'left',  tableGroup: 'loungeLeft' },
      { x: 194, y: 424, w: 54, h: 54, type: 'armchair', side: 'right', faceTo: 'left',  tableGroup: 'loungeLeft' }
    ],
    armchairTables: [
      { x: 118, y: 350, w: 60, h: 120, type: 'food', mealSet: 'drinks' }
    ],
    tree: { x: 513, y: 365, r: 44, collisionR: 28 },
    gifts: [
      { x: 515, y: 452, w: 20, h: 16, c: '#e53935', r: '#ffd54f' },
      { x: 585, y: 448, w: 22, h: 18, c: '#1e88e5', r: '#ffffff' },
      { x: 550, y: 462, w: 18, h: 14, c: '#8e24aa', r: '#ffeb3b' }
    ],
    decor: [
      { kind: 'plant', x: 215, y: 46 },
      { kind: 'plant', x: 445, y: 46 },
      { kind: 'plant', x: 28,  y: 295 },
      { kind: 'plant', x: 632, y: 295 },
      { kind: 'samovar', x: 222, y: 155 },
      { kind: 'samovar', x: 438, y: 155 },
      { kind: 'lantern', x: 245, y: 95 },
      { kind: 'lantern', x: 415, y: 95 },
      { kind: 'lantern', x: 260, y: 455 },
      { kind: 'lantern', x: 425, y: 455 }
    ]
  }
};

const SEAT_META = {};
const STEAM_SPOTS = [];

function buildSeatMeta() {
  for (const k in SEAT_META) delete SEAT_META[k];
  STEAM_SPOTS.length = 0;

  let idx = 0;
  for (const s of ROOMS.guests.diningSofas) {
    const seats = s.seats || 2;
    const faceDir = (s.faceTo === 'down') ? Math.PI / 2 : -Math.PI / 2;
    const approachSide = (s.side === 'top') ? 'top' : 'bottom';
    for (let k = 0; k < seats; k++) {
      const t = (k + 0.5) / seats;
      const cx = s.x + s.w * t;
      const cy = s.y + s.h / 2;
      const standY = (approachSide === 'top') ? (s.y - 26) : (s.y + s.h + 26);
      SEAT_META[`gs${idx}`] = {
        room: 'guests', type: 'diningSofa', obj: s,
        tableGroup: s.tableGroup || 'tableLeft',
        pairGroup: `${s.x}_${s.y < 150 ? 'L1' : 'L2'}`,
        seatX: cx, seatY: cy,
        standX: cx, standY: standY,
        faceDir, occupied: null
      };
      idx++;
    }
  }

  for (const a of ROOMS.guests.armchairs) {
    const faceDir = (a.faceTo === 'right') ? 0 : Math.PI;
    const isUpper = a.y < 390;
    const standY = isUpper ? (a.y - 26) : (a.y + a.h + 26);
    SEAT_META[`ga${idx}`] = {
      room: 'guests', type: 'armchair', obj: a,
      tableGroup: a.tableGroup || 'loungeLeft',
      pairGroup: null,
      seatX: a.x + a.w / 2, seatY: a.y + a.h / 2,
      standX: a.x + a.w / 2, standY: standY,
      faceDir, occupied: null
    };
    idx++;
  }

  // Споты для гостей в парной
  for (const sh of ROOMS.steam.shelves) {
    const cx = sh.x + sh.w / 2;
    const cy = sh.y + sh.h / 2;
    const standY = sh.y + sh.h + 24;
    STEAM_SPOTS.push({ x: cx - sh.w * 0.25, y: cy, standX: cx - sh.w * 0.25, standY, faceDir: Math.PI / 2, type: 'shelf', obj: sh, occupied: null });
    STEAM_SPOTS.push({ x: cx + sh.w * 0.25, y: cy, standX: cx + sh.w * 0.25, standY, faceDir: Math.PI / 2, type: 'shelf', obj: sh, occupied: null });
  }
}

// ====== ИНИЦИАЛИЗАЦИЯ ======
function initCat() {
  const rug = ROOMS.lobby.catRug;
  state.cat.rugs = rug;
  state.cat.x = rug.x + rug.w / 2;
  state.cat.y = rug.y + rug.h / 2;
  state.cat.action = 'sleeping';
  state.cat.sleepUntil = performance.now() + (CAT_SLEEP_MIN + Math.random() * (CAT_SLEEP_MAX - CAT_SLEEP_MIN));
  state.cat.initialized = true;
}
initCat();
buildSeatMeta();

const trees = [];
const forestProps = [];
function generateForest() {
  trees.length = 0;
  forestProps.length = 0;
  for (let i = 0; i < 240; i++) {
    const x = -480 + Math.random() * 1700;
    const y = -480 + Math.random() * 1700;
    if (x > -60 && x < 740 && y > -60 && y < 680) continue;
    const r = Math.random();
    const type = r < 0.48 ? 'spruce' : (r < 0.8 ? 'pine' : 'birch');
    trees.push({
      x, y,
      size: 36 + Math.random() * 44,
      type,
      seed: Math.random() * 10
    });
  }
  trees.sort((a, b) => a.y - b.y);
  for (let i = 0; i < 180; i++) {
    const x = -450 + Math.random() * 1650;
    const y = -450 + Math.random() * 1650;
    if (x > -40 && x < 720 && y > -40 && y < 650) continue;
    const kinds = ['bush', 'fern', 'stone', 'mushroom'];
    forestProps.push({
      x, y,
      kind: kinds[Math.floor(Math.random() * kinds.length)],
      size: 8 + Math.random() * 14
    });
  }
}
generateForest();

function updateUI() {
  energyFill.style.width = state.energy + '%';
  energyPercent.textContent = Math.round(state.energy) + '%';
  moneyText.textContent = state.money;
  const shopMoneyEl = $('shopMoneyText');
  if (shopMoneyEl) shopMoneyEl.textContent = state.money;
  updateShopNicknameBtn();
  if (lastSavedMoney === undefined) {
    lastSavedMoney = state.money;
  } else if (state.money !== lastSavedMoney) {
    lastSavedMoney = state.money;
    syncCurrentProfileToServer();
  }
}
let lastSavedMoney = undefined;
function updatePhaseUI() {
  phaseBtn.childNodes[0].nodeValue = PHASE_EMOJI[state.phase];
  phasePopup.textContent = 'Сейчас: ' + PHASE_NAMES[state.phase];
}

// ====== МАГАЗИН ======
function openShop() {
  state.screen = 'shop';
  shopScreen.style.display = 'flex';
  actionBtn.style.display = 'none';
  actionBtn2.style.display = 'none';
  updateUI();
  renderShopCategory(state.activeShopCategory);
}
function closeShop() {
  shopScreen.style.display = 'none';
  state.screen = 'game';
  updateActionButton();
}
shopBtn.onclick = openShop;
shopBackBtn.onclick = closeShop;

document.querySelectorAll('.shop-cat-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.shop-cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.activeShopCategory = btn.dataset.cat;
    renderShopCategory(state.activeShopCategory);
  };
});

function renderShopCategory(cat) {
  shopGrid.innerHTML = '';
  if (cat === 'stars') {
    const starPackages = [
      { id: 'stars_coins_30', name: '$30', sub: 'Пакет валюты ($30)', priceStars: 10, coins: 30, isCoinPack: true },
      { id: 'stars_coins_70', name: '$70', sub: 'Пакет валюты ($70)', priceStars: 20, coins: 70, isCoinPack: true },
      { id: 'stars_coins_150', name: '$150', sub: 'Пакет валюты ($150)', priceStars: 30, coins: 150, isCoinPack: true }
    ];

    const starItems = [
      ...(SHOP_CATALOG.shirts || []).slice(0, 2),
      ...(SHOP_CATALOG.hats || []).slice(0, 2)
    ];

    starPackages.concat(starItems).forEach(item => {
      const isCoin = item.isCoinPack;
      const owned = !isCoin && state.purchasedIds.has(item.id);
      const card = document.createElement('div');
      card.className = 'shop-card';

      let previewSvg = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="32" fill="#ffd700" stroke="#f57f17" stroke-width="4"/><text x="50" y="60" font-size="38" font-weight="bold" text-anchor="middle" fill="#d63031">⭐</text></svg>`;
      if (!isCoin) {
        previewSvg = getSvgIcon('shirts', item.color, item.style);
      }

      card.innerHTML = `
        <div style="width:46px;height:46px;display:flex;align-items:center;justify-content:center;">${previewSvg}</div>
        <div class="shop-card-name">${item.name}</div>
        <div class="shop-card-sub">${item.sub || 'Эксклюзив за звёзды'}</div>
      `;

      const btn = document.createElement('button');
      btn.className = 'shop-buy-btn' + (owned ? ' owned' : '');
      if (owned) {
        btn.textContent = 'Куплено';
        btn.disabled = true;
      } else {
        const price = isCoin ? item.priceStars : (item.price || 15);
        btn.textContent = `Купить ⭐${price}`;
        btn.disabled = false;
        btn.onclick = async () => {
          const userId = (window.BanyaOnline && window.BanyaOnline.myId) ? window.BanyaOnline.myId : String(Date.now());
          try {
            const resp = await fetch('/api/create-star-invoice', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId,
                itemId: item.id,
                title: item.name,
                description: item.sub || 'Покупка за Звёзды Telegram',
                priceStars: price
              })
            });
            const data = await resp.json();
            if (data && data.ok && data.invoiceUrl) {
              if (window.Telegram && window.Telegram.WebApp && typeof window.Telegram.WebApp.openInvoice === 'function') {
                window.Telegram.WebApp.openInvoice(data.invoiceUrl, (status) => {
                  if (status === 'paid') {
                    alert(isCoin ? `Оплата прошла! Начисляем $${item.coins}...` : 'Оплата прошла! Добавляем предмет в шкаф...');
                  }
                });
              } else {
                window.open(data.invoiceUrl, '_blank');
              }
            } else {
              alert(data.error || 'Не удалось создать инвойс');
            }
          } catch (e) {
            console.error('Star purchase error:', e);
            alert('Ошибка связи с сервером оплаты');
          }
        };
      }
      card.appendChild(btn);
      shopGrid.appendChild(card);
    });
    return;
  }
  const list = SHOP_CATALOG[cat] || [];
  list.forEach(item => {
    const owned = state.purchasedIds.has(item.id);
    const canAfford = state.money >= item.price;
    const card = document.createElement('div');
    card.className = 'shop-card';

    let previewSvg = '';
    if (cat === 'shirts') previewSvg = getSvgIcon('shirts', item.color, item.style);
    else if (cat === 'shorts') previewSvg = getSvgIcon('shorts', item.color, item.style);
    else if (cat === 'shoes') previewSvg = getSvgIcon('shoes', item.color, item.style);
    else if (cat === 'glasses') previewSvg = getSvgIcon('glasses', item.color, item.style);
    else if (cat === 'hats') previewSvg = getSvgIcon('hats', item.color, item.style);
    else if (cat === 'gloves') previewSvg = getSvgIcon('gloves', item.color, item.style);
    else if (cat === 'hair') previewSvg = getHairSvgIcon(item.color, item.style);

    card.innerHTML = `
      <div style="width:46px;height:46px;display:flex;align-items:center;justify-content:center;">${previewSvg}</div>
      <div class="shop-card-name">${item.name}</div>
      <div class="shop-card-sub">${item.sub}</div>
    `;

    const btn = document.createElement('button');
    btn.className = 'shop-buy-btn' + (owned ? ' owned' : '');
    if (owned) {
      btn.textContent = 'В шкафу';
      btn.disabled = true;
    } else {
      btn.textContent = `Купить $${item.price}`;
      btn.disabled = !canAfford;
      btn.onclick = () => {
        if (state.money < item.price || state.purchasedIds.has(item.id)) return;
        state.money -= item.price;
        state.purchasedIds.add(item.id);
        addPurchasedItemToWardrobe(cat, item);
        updateUI();
        renderShopCategory(cat);
        syncCurrentProfileToServer();
      };
    }
    card.appendChild(btn);
    shopGrid.appendChild(card);
  });
}

function addPurchasedItemToWardrobe(cat, item) {
  const entry = { color: item.color, label: item.name, id: item.id, style: item.style || 'classic' };
  if (cat === 'shirts') TAB_ITEMS.shirts.push(entry);
  else if (cat === 'shorts') TAB_ITEMS.shorts.push(entry);
  else if (cat === 'shoes') TAB_ITEMS.shoes.push(entry);
  else if (cat === 'glasses') TAB_ITEMS.glasses.push(entry);
  else if (cat === 'hats') TAB_ITEMS.hats.push(entry);
  else if (cat === 'gloves') TAB_ITEMS.gloves.push(entry);
  else if (cat === 'hair') HAIR_OPTIONS.push({ id: item.id, label: item.name, color: item.color, style: item.style });
  refreshWardrobeItems();
}

phaseBtn.onclick = (e) => {
  e.stopPropagation();
  phasePopup.classList.toggle('show');
};
document.addEventListener('click', () => phasePopup.classList.remove('show'));

// ====== РЕПЛИКИ И ВСПЛЫВАЮЩИЕ ТЕКСТЫ ======
function sayPlayer(text, duration) {
  state.player.speech = { text, until: state.gameTime + (duration || 3200) };
}
function sayGuest(g, text, duration) {
  g.speech = { text, until: state.gameTime + (duration || 3200) };
}
function addFloatingText(room, x, y, text, color) {
  state.floatingTexts.push({
    room, x, y, text, color: color || '#4CAF50',
    startedAt: state.gameTime, duration: 2200
  });
}

// ====== SVG ======
function getHairSvgIcon(color, style) {
  if (color === 'none' || !color) {
    return `<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="24" fill="none" stroke="#888" stroke-width="4" stroke-dasharray="7 7"/><line x1="34" y1="38" x2="66" y2="70" stroke="#888" stroke-width="4"/></svg>`;
  }
  if (style === 'mohawk') {
    return `<svg viewBox="0 0 100 100"><circle cx="50" cy="60" r="22" fill="#ffd8b5" stroke="#333" stroke-width="2"/><path d="M40,40 L50,10 L60,40 Z" fill="${color}" stroke="#333" stroke-width="2"/></svg>`;
  }
  if (style === 'braid') {
    return `<svg viewBox="0 0 100 100"><path d="M26,52 Q50,20 74,52 L78,86 L22,86 Z" fill="${color}" stroke="#333" stroke-width="2"/><circle cx="50" cy="55" r="20" fill="#ffd8b5" stroke="#333" stroke-width="2"/></svg>`;
  }
  if (style === 'afro') {
    return `<svg viewBox="0 0 100 100"><circle cx="50" cy="46" r="32" fill="${color}" stroke="#333" stroke-width="2"/><circle cx="50" cy="60" r="19" fill="#ffd8b5" stroke="#333" stroke-width="2"/></svg>`;
  }
  if (style === 'bun') {
    return `<svg viewBox="0 0 100 100"><circle cx="50" cy="22" r="11" fill="${color}" stroke="#333" stroke-width="2"/><rect x="40" y="29" width="20" height="5" fill="#e53935"/><path d="M28,54 Q50,26 72,54 Z" fill="${color}" stroke="#333" stroke-width="2"/><circle cx="50" cy="58" r="20" fill="#ffd8b5" stroke="#333" stroke-width="2"/></svg>`;
  }
  return `<svg viewBox="0 0 100 100"><path d="M24,56 Q24,20 52,18 Q78,20 76,56 Q72,38 50,38 Q28,38 24,56 Z" fill="${color}" stroke="#333" stroke-width="2"/><circle cx="50" cy="56" r="20" fill="#ffd8b5" stroke="#333" stroke-width="2"/></svg>`;
}

function getSvgIcon(type, color, style) {
  style = style || 'classic';
  if (type === 'hats') {
    if (color === 'none' || style === 'none') {
      return `<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="26" fill="none" stroke="#888" stroke-width="4" stroke-dasharray="7 7"/><line x1="32" y1="34" x2="68" y2="70" stroke="#888" stroke-width="4"/></svg>`;
    }
    if (style === 'ushanka') {
      return `<svg viewBox="0 0 100 100"><rect x="18" y="34" width="16" height="44" rx="6" fill="${color}" stroke="#222" stroke-width="2"/><rect x="66" y="34" width="16" height="44" rx="6" fill="${color}" stroke="#222" stroke-width="2"/><path d="M24,52 Q24,22 50,22 Q76,22 76,52 Z" fill="${color}" stroke="#222" stroke-width="2"/><rect x="30" y="34" width="40" height="16" rx="4" fill="#8d6e63" stroke="#222" stroke-width="1.5"/></svg>`;
    }
    if (style === 'viking') {
      return `<svg viewBox="0 0 100 100"><path d="M26,44 Q10,32 18,14 Q26,28 34,36 Z" fill="#fff8e1" stroke="#333" stroke-width="2"/><path d="M74,44 Q90,32 82,14 Q74,28 66,36 Z" fill="#fff8e1" stroke="#333" stroke-width="2"/><path d="M24,62 Q24,26 50,26 Q76,26 76,62 Z" fill="${color}" stroke="#333" stroke-width="2"/><rect x="24" y="54" width="52" height="8" fill="#8d6e63"/></svg>`;
    }
    if (style === 'crown') {
      return `<svg viewBox="0 0 100 100"><path d="M18,68 L22,30 L38,48 L50,22 L62,48 L78,30 L82,68 Z" fill="${color}" stroke="#6d4c00" stroke-width="2.5"/><circle cx="50" cy="52" r="5" fill="#e53935"/><circle cx="32" cy="56" r="4" fill="#29b6f6"/><circle cx="68" cy="56" r="4" fill="#29b6f6"/></svg>`;
    }
    if (style === 'wreath') {
      return `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="52" rx="30" ry="18" fill="none" stroke="${color}" stroke-width="10"/><circle cx="28" cy="44" r="7" fill="#66bb6a"/><circle cx="50" cy="34" r="7" fill="#43a047"/><circle cx="72" cy="44" r="7" fill="#66bb6a"/><circle cx="38" cy="66" r="6" fill="#2e7d32"/><circle cx="62" cy="66" r="6" fill="#2e7d32"/></svg>`;
    }
    if (style === 'budenovka') {
      return `<svg viewBox="0 0 100 100"><path d="M20,66 Q26,42 50,14 Q74,42 80,66 Z" fill="${color}" stroke="#333" stroke-width="2"/><polygon points="50,36 53,45 62,45 55,50 58,59 50,53 42,59 45,50 38,45 47,45" fill="#e53935"/></svg>`;
    }
    return `<svg viewBox="0 0 100 100"><path d="M20,62 Q20,26 50,26 Q80,26 80,62 Z" fill="${color}" stroke="#333" stroke-width="2"/><ellipse cx="50" cy="64" rx="30" ry="4" fill="rgba(0,0,0,0.18)"/><circle cx="50" cy="22" r="7" fill="#ffffff" stroke="#555" stroke-width="1.5"/></svg>`;
  }
  if (type === 'shirts') {
    if (style === 'stripes') {
      return `<svg viewBox="0 0 100 100"><path d="M30,20 L20,30 L10,50 L20,60 L30,50 L30,90 L70,90 L70,50 L80,60 L90,50 L80,30 L70,20 Z" fill="#ffffff" stroke="#333" stroke-width="2"/><rect x="30" y="34" width="40" height="7" fill="${color}"/><rect x="30" y="50" width="40" height="7" fill="${color}"/><rect x="30" y="66" width="40" height="7" fill="${color}"/><rect x="30" y="80" width="40" height="7" fill="${color}"/></svg>`;
    }
    if (style === 'robe') {
      return `<svg viewBox="0 0 100 100"><path d="M30,18 L18,30 L10,56 L22,64 L30,50 L30,92 L70,92 L70,50 L78,64 L90,56 L82,30 L70,18 Z" fill="${color}" stroke="#555" stroke-width="2"/><line x1="50" y1="22" x2="50" y2="92" stroke="#b0bec5" stroke-width="2"/><rect x="28" y="58" width="44" height="8" fill="#8d6e63"/></svg>`;
    }
    if (style === 'flame') {
      return `<svg viewBox="0 0 100 100"><path d="M30,20 L20,30 L10,50 L20,60 L30,50 L30,90 L70,90 L70,50 L80,60 L90,50 L80,30 L70,20 Z" fill="${color}" stroke="#333" stroke-width="2"/><path d="M32,90 L38,62 L46,74 L52,52 L60,72 L68,62 L68,90 Z" fill="#ff5722"/></svg>`;
    }
    if (style === 'camo') {
      return `<svg viewBox="0 0 100 100"><path d="M30,20 L20,30 L10,50 L20,60 L30,50 L30,90 L70,90 L70,50 L80,60 L90,50 L80,30 L70,20 Z" fill="${color}" stroke="#333" stroke-width="2"/><ellipse cx="42" cy="44" rx="10" ry="6" fill="#2e4223"/><ellipse cx="58" cy="64" rx="11" ry="7" fill="#7c6848"/><ellipse cx="42" cy="76" rx="8" ry="5" fill="#26361c"/></svg>`;
    }
    if (style === 'cyber') {
      return `<svg viewBox="0 0 100 100"><path d="M30,20 L20,30 L10,50 L20,60 L30,50 L30,90 L70,90 L70,50 L80,60 L90,50 L80,30 L70,20 Z" fill="${color}" stroke="#00e5ff" stroke-width="2"/><line x1="34" y1="45" x2="66" y2="45" stroke="#00e5ff" stroke-width="4"/><circle cx="50" cy="64" r="7" fill="none" stroke="#ff4081" stroke-width="3"/></svg>`;
    }
    return `<svg viewBox="0 0 100 100"><path d="M30,20 L20,30 L10,50 L20,60 L30,50 L30,90 L70,90 L70,50 L80,60 L90,50 L80,30 L70,20 Z" fill="${color}" stroke="#333" stroke-width="2"/></svg>`;
  }
  if (type === 'shorts') {
    if (style === 'kilt') {
      return `<svg viewBox="0 0 100 100"><path d="M22,20 L78,20 L86,74 L14,74 Z" fill="${color}" stroke="#333" stroke-width="2"/><line x1="20" y1="40" x2="80" y2="40" stroke="#d32f2f" stroke-width="4"/><line x1="20" y1="56" x2="80" y2="56" stroke="#1976d2" stroke-width="3"/><line x1="56" y1="20" x2="56" y2="74" stroke="#999" stroke-width="2"/></svg>`;
    }
    if (style === 'stripe') {
      return `<svg viewBox="0 0 100 100"><path d="M20,20 L80,20 L85,70 L55,70 L50,40 L45,70 L15,70 Z" fill="${color}" stroke="#333" stroke-width="2"/><line x1="22" y1="22" x2="18" y2="68" stroke="#fff" stroke-width="5"/><line x1="78" y1="22" x2="82" y2="68" stroke="#fff" stroke-width="5"/></svg>`;
    }
    if (style === 'tropical') {
      return `<svg viewBox="0 0 100 100"><path d="M20,20 L80,20 L85,70 L55,70 L50,40 L45,70 L15,70 Z" fill="${color}" stroke="#333" stroke-width="2"/><circle cx="34" cy="44" r="6" fill="#ffca28"/><circle cx="66" cy="52" r="6" fill="#ff7043"/><circle cx="32" cy="58" r="4" fill="#ec407a"/></svg>`;
    }
    if (style === 'gold') {
      return `<svg viewBox="0 0 100 100"><path d="M20,20 L80,20 L85,70 L55,70 L50,40 L45,70 L15,70 Z" fill="${color}" stroke="#ffd54f" stroke-width="3"/><rect x="20" y="20" width="60" height="8" fill="#ffd54f"/></svg>`;
    }
    return `<svg viewBox="0 0 100 100"><path d="M20,20 L80,20 L85,70 L55,70 L50,40 L45,70 L15,70 Z" fill="${color}" stroke="#333" stroke-width="2"/></svg>`;
  }
  if (type === 'glasses') {
    if (color === 'none') return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="#888" stroke-width="4" stroke-dasharray="8 8"/><line x1="30" y1="30" x2="70" y2="70" stroke="#888" stroke-width="4"/></svg>`;
    if (style === 'hearts') {
      return `<svg viewBox="0 0 100 100"><path d="M32,64 C16,52 16,36 26,36 C30,36 32,40 32,42 C32,40 34,36 38,36 C48,36 48,52 32,64 Z" fill="rgba(255,64,129,0.55)" stroke="${color}" stroke-width="3"/><path d="M68,64 C52,52 52,36 62,36 C66,36 68,40 68,42 C68,40 70,36 74,36 C84,36 84,52 68,64 Z" fill="rgba(255,64,129,0.55)" stroke="${color}" stroke-width="3"/><line x1="46" y1="44" x2="54" y2="44" stroke="${color}" stroke-width="3"/></svg>`;
    }
    if (style === 'visor') {
      return `<svg viewBox="0 0 100 100"><rect x="14" y="38" width="72" height="22" rx="8" fill="rgba(0,229,255,0.45)" stroke="${color}" stroke-width="4"/><line x1="22" y1="45" x2="78" y2="45" stroke="#ffffff" stroke-width="2" opacity="0.7"/></svg>`;
    }
    if (style === 'stars') {
      return `<svg viewBox="0 0 100 100"><polygon points="32,32 36,44 48,44 38,52 42,64 32,56 22,64 26,52 16,44 28,44" fill="${color}" stroke="#333" stroke-width="2"/><polygon points="68,32 72,44 84,44 74,52 78,64 68,56 58,64 62,52 52,44 64,44" fill="${color}" stroke="#333" stroke-width="2"/><line x1="44" y1="48" x2="56" y2="48" stroke="${color}" stroke-width="3"/></svg>`;
    }
    if (style === 'monocle') {
      return `<svg viewBox="0 0 100 100"><circle cx="62" cy="44" r="18" fill="rgba(255,255,255,0.22)" stroke="${color}" stroke-width="4"/><path d="M78,52 Q84,74 70,88" fill="none" stroke="${color}" stroke-width="2.5" stroke-dasharray="3 3"/></svg>`;
    }
    return `<svg viewBox="0 0 100 100"><circle cx="32" cy="50" r="14" fill="rgba(0,0,0,0.55)" stroke="${color}" stroke-width="4"/><circle cx="68" cy="50" r="14" fill="rgba(0,0,0,0.55)" stroke="${color}" stroke-width="4"/><line x1="46" y1="50" x2="54" y2="50" stroke="${color}" stroke-width="4"/><line x1="18" y1="48" x2="10" y2="42" stroke="${color}" stroke-width="4"/><line x1="82" y1="48" x2="90" y2="42" stroke="${color}" stroke-width="4"/></svg>`;
  }
  if (type === 'shoes') {
    if (color === 'none') return `<svg viewBox="0 0 100 100"><rect x="20" y="55" width="60" height="22" rx="6" fill="none" stroke="#888" stroke-width="4" stroke-dasharray="8 8"/><line x1="30" y1="30" x2="70" y2="70" stroke="#888" stroke-width="4"/></svg>`;
    if (style === 'lapti') {
      return `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="64" rx="34" ry="14" fill="${color}" stroke="#6d4c41" stroke-width="2"/><line x1="25" y1="58" x2="75" y2="70" stroke="#8d6e63" stroke-width="3"/><line x1="25" y1="70" x2="75" y2="58" stroke="#8d6e63" stroke-width="3"/></svg>`;
    }
    if (style === 'valenki') {
      return `<svg viewBox="0 0 100 100"><path d="M30,24 L56,24 L56,56 L82,58 L82,76 L26,76 Z" fill="${color}" stroke="#3e2723" stroke-width="2"/><rect x="28" y="24" width="30" height="8" fill="#efebe9"/></svg>`;
    }
    if (style === 'neon') {
      return `<svg viewBox="0 0 100 100"><path d="M15,58 L35,58 L42,46 L52,46 L58,58 L85,58 L85,72 L15,72 Z" fill="${color}" stroke="#333" stroke-width="2"/><rect x="15" y="70" width="70" height="7" rx="3" fill="#00e5ff"/></svg>`;
    }
    return `<svg viewBox="0 0 100 100"><path d="M15,60 L35,60 L40,50 L50,50 L55,60 L85,60 L85,75 L15,75 Z" fill="${color}" stroke="#333" stroke-width="2"/><rect x="15" y="72" width="70" height="4" fill="#333"/></svg>`;
  }
  if (type === 'gloves') {
    if (color === 'none') return `<svg viewBox="0 0 100 100"><rect x="30" y="35" width="40" height="40" rx="8" fill="none" stroke="#888" stroke-width="4" stroke-dasharray="8 8"/><line x1="30" y1="30" x2="70" y2="70" stroke="#888" stroke-width="4"/></svg>`;
    if (style === 'mitten') {
      return `<svg viewBox="0 0 100 100"><path d="M34,36 Q34,18 52,18 Q70,18 70,36 L70,74 Q70,82 52,82 Q34,82 34,74 L34,54 L24,48 Q20,42 28,36 Z" fill="${color}" stroke="#5d4037" stroke-width="2.5"/></svg>`;
    }
    if (style === 'boxing') {
      return `<svg viewBox="0 0 100 100"><rect x="28" y="22" width="44" height="44" rx="18" fill="${color}" stroke="#333" stroke-width="2.5"/><rect x="34" y="64" width="32" height="14" rx="4" fill="#ffffff" stroke="#333" stroke-width="2"/></svg>`;
    }
    if (style === 'paws') {
      return `<svg viewBox="0 0 100 100"><circle cx="50" cy="56" r="22" fill="${color}" stroke="#333" stroke-width="2"/><circle cx="36" cy="34" r="7" fill="${color}"/><circle cx="50" cy="28" r="7" fill="${color}"/><circle cx="64" cy="34" r="7" fill="${color}"/><ellipse cx="50" cy="58" rx="9" ry="7" fill="#ffab91"/></svg>`;
    }
    return `<svg viewBox="0 0 100 100"><path d="M35,30 L35,25 Q35,20 40,20 L42,20 L42,35 L44,35 L44,18 Q44,13 49,13 L51,13 L51,35 L53,35 L53,22 Q53,17 58,17 L60,17 L60,35 L62,35 L62,28 Q62,23 67,23 L69,23 L69,55 Q69,80 55,80 L45,80 Q35,80 35,70 L35,55 L30,50 Q28,45 33,42 L35,40 Z" fill="${color}" stroke="#333" stroke-width="2"/></svg>`;
  }
  return '';
}

const TAB_ITEMS = {
  hats: [{ id: 'hat_none', color: 'none', style: 'none', label: 'Без шапки' }, ...CLOTHING_COLORS.map(x => ({ ...x, id: 'hat_' + x.color, style: 'classic' }))],
  shirts: CLOTHING_COLORS.map(x => ({ ...x, id: 'sh_' + x.color, style: 'classic' })),
  shorts: CLOTHING_COLORS.map(x => ({ ...x, id: 'so_' + x.color, style: 'classic' })),
  glasses: [{ id: 'gl_none', color: 'none', style: 'classic', label: 'Нет' }, ...CLOTHING_COLORS.map(x => ({ ...x, id: 'gl_' + x.color, style: 'classic' }))],
  shoes: [{ id: 'fw_none', color: 'none', style: 'classic', label: 'Нет' }, ...CLOTHING_COLORS.map(x => ({ ...x, id: 'fw_' + x.color, style: 'classic' }))],
  gloves: [{ id: 'gv_none', color: 'none', style: 'classic', label: 'Нет' }, ...CLOTHING_COLORS.map(x => ({ ...x, id: 'gv_' + x.color, style: 'classic' }))]
};

// ====== ШКАФ ======
function buildWardrobeTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      $(`tab-${btn.dataset.tab}`).classList.add('active');
      if (btn.dataset.tab === 'accessories') showAccessoriesOverview();
      else showTabsView();
    };
  });
}
const STYLE_STATE_KEYS = {
  hats: 'hatStyle',
  shirts: 'shirtStyle',
  shorts: 'shortsStyle',
  glasses: 'glassesStyle',
  shoes: 'shoesStyle',
  gloves: 'glovesStyle'
};
function renderItems(category, containerId, stateKey) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = '';
  const styleKey = STYLE_STATE_KEYS[category];
  TAB_ITEMS[category].forEach(item => {
    const itemStyle = item.style || 'classic';
    const isSel = state[stateKey] === item.color && (!styleKey || state[styleKey] === itemStyle);
    const el = document.createElement('div');
    el.className = 'item-btn' + (isSel ? ' selected' : '');
    el.innerHTML = `${getSvgIcon(category, item.color, itemStyle)}<span>${item.label}</span>`;
    el.title = item.label;
    el.onclick = () => {
      state[stateKey] = item.color;
      if (styleKey) state[styleKey] = itemStyle;
      if (category === 'hats' && item.color !== 'none') state.bathHatColor = item.color;
      container.querySelectorAll('.item-btn').forEach(x => x.classList.remove('selected'));
      el.classList.add('selected');
      syncCurrentProfileToServer();
    };
    container.appendChild(el);
  });
}
function renderHairItems() {
  const container = $('items-hair');
  if (!container) return;
  container.innerHTML = '';
  HAIR_OPTIONS.forEach(item => {
    const el = document.createElement('div');
    el.className = 'item-btn' + (state.hairId === item.id ? ' selected' : '');
    el.innerHTML = `${getHairSvgIcon(item.color, item.style)}<span>${item.label}</span>`;
    el.onclick = () => {
      state.hairId = item.id;
      container.querySelectorAll('.item-btn').forEach(x => x.classList.remove('selected'));
      el.classList.add('selected');
      syncCurrentProfileToServer();
    };
    container.appendChild(el);
  });
}
function refreshWardrobeItems() {
  renderItems('hats', 'items-hats', 'hatColor');
  renderItems('shirts', 'items-shirts', 'shirtColor');
  renderItems('shorts', 'items-shorts', 'shortsColor');
  renderHairItems();
  renderItems('glasses', 'items-glasses', 'glassesColor');
  renderItems('shoes', 'items-shoes', 'shoesColor');
  renderItems('gloves', 'items-gloves', 'glovesColor');
}
function buildWardrobe() {
  buildWardrobeTabs();
  refreshWardrobeItems();
}
function showTabsView() {
  state.wardrobeView = 'tabs';
  state.wardrobeAccGroup = null;
  wardrobeTabs.style.display = 'flex';
  const accContent = $('tab-accessories');
  accContent.innerHTML = `
    <div class="acc-group"><div class="acc-group-title">Очки</div><div class="items-row" id="items-glasses"></div></div>
    <div class="acc-group"><div class="acc-group-title">Обувь</div><div class="items-row" id="items-shoes"></div></div>
    <div class="acc-group"><div class="acc-group-title">Перчатки</div><div class="items-row" id="items-gloves"></div></div>
  `;
  renderItems('glasses', 'items-glasses', 'glassesColor');
  renderItems('shoes', 'items-shoes', 'shoesColor');
  renderItems('gloves', 'items-gloves', 'glovesColor');
  wardrobeBackBtn.classList.add('hidden');
  wardrobeTitle.textContent = 'Шкаф с одеждой';
}
function showAccessoriesOverview() {
  state.wardrobeView = 'accessoriesOverview';
  state.wardrobeAccGroup = null;
  wardrobeTabs.style.display = 'none';
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  const accContent = $('tab-accessories');
  accContent.classList.add('active');
  accContent.innerHTML = `
    <div class="items-row">
      <div class="item-btn" data-acc="glasses" title="Очки"><svg viewBox="0 0 100 100"><circle cx="32" cy="50" r="14" fill="rgba(0,0,0,0.55)" stroke="#aaa" stroke-width="4"/><circle cx="68" cy="50" r="14" fill="rgba(0,0,0,0.55)" stroke="#aaa" stroke-width="4"/><line x1="46" y1="50" x2="54" y2="50" stroke="#aaa" stroke-width="4"/><line x1="18" y1="48" x2="10" y2="42" stroke="#aaa" stroke-width="4"/><line x1="82" y1="48" x2="90" y2="42" stroke="#aaa" stroke-width="4"/></svg><span>Очки</span></div>
      <div class="item-btn" data-acc="shoes" title="Обувь"><svg viewBox="0 0 100 100"><path d="M15,60 L35,60 L40,50 L50,50 L55,60 L85,60 L85,75 L15,75 Z" fill="#aaa" stroke="#333" stroke-width="2"/><rect x="15" y="72" width="70" height="4" fill="#333"/></svg><span>Обувь</span></div>
      <div class="item-btn" data-acc="gloves" title="Перчатки"><svg viewBox="0 0 100 100"><path d="M35,30 L35,25 Q35,20 40,20 L42,20 L42,35 L44,35 L44,18 Q44,13 49,13 L51,13 L51,35 L53,35 L53,22 Q53,17 58,17 L60,17 L60,35 L62,35 L62,28 Q62,23 67,23 L69,23 L69,55 Q69,80 55,80 L45,80 Q35,80 35,70 L35,55 L30,50 Q28,45 33,42 L35,40 Z" fill="#aaa" stroke="#333" stroke-width="2"/></svg><span>Перчатки</span></div>
    </div>`;
  accContent.querySelectorAll('.item-btn').forEach(btn => { btn.onclick = () => showAccessoriesDetail(btn.dataset.acc); });
  wardrobeBackBtn.classList.remove('hidden');
  wardrobeBackBtn.textContent = '← Назад';
  wardrobeBackBtn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.tab-btn[data-tab="hats"]').classList.add('active');
    showTabsView();
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    $('tab-hats').classList.add('active');
  };
  wardrobeTitle.textContent = 'Аксессуары';
}
function showAccessoriesDetail(group) {
  state.wardrobeView = 'accessoriesDetail';
  state.wardrobeAccGroup = group;
  wardrobeTabs.style.display = 'none';
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  const accContent = $('tab-accessories');
  accContent.classList.add('active');
  const titles = { glasses: 'Очки', shoes: 'Обувь', gloves: 'Перчатки' };
  const stateKeys = { glasses: 'glassesColor', shoes: 'shoesColor', gloves: 'glovesColor' };
  accContent.innerHTML = `<div class="items-row" id="items-acc-detail"></div>`;
  renderItems(group, 'items-acc-detail', stateKeys[group]);
  wardrobeBackBtn.classList.remove('hidden');
  wardrobeBackBtn.textContent = '← Назад';
  wardrobeBackBtn.onclick = () => showAccessoriesOverview();
  wardrobeTitle.textContent = titles[group];
}
buildWardrobe();
wardrobeBackBtn.classList.add('hidden');
$('closeWardrobeBtn').onclick = () => {
  wardrobeScreen.style.display = 'none';
  state.screen = 'game';
  actionBtn.style.display = 'none';
  actionBtn2.style.display = 'none';
  showTabsView();
};

// ====== АВТОРИЗАЦИЯ И ЛОГИН (Telegram WebApp / Browser localStorage) ======
window.state = state;
let tgUserId = null;
let tgUserNick = '';

try {
  if (window.Telegram && window.Telegram.WebApp) {
    const tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();
    if (tg.initDataUnsafe && tg.initDataUnsafe.user) {
      const tgUser = tg.initDataUnsafe.user;
      if (tgUser.id) {
        tgUserId = String(tgUser.id);
        tgUserNick = tgUser.first_name || tgUser.username || ('User_' + tgUser.id);
      }
    }
  }
} catch (e) {
  console.log('[Telegram WebApp] Not in Telegram or initDataUnsafe unavailable');
}

if (tgUserId) {
  if (tgUserNick) nickInput.value = tgUserNick;
} else {
  const savedNick = localStorage.getItem('banya_nickname');
  if (savedNick) nickInput.value = savedNick;
}
refreshLoginBtn();

function refreshLoginBtn() { loginBtn.disabled = nickInput.value.trim().length < 1; }
nickInput.addEventListener('input', refreshLoginBtn);
nickInput.addEventListener('keyup', refreshLoginBtn);
nickInput.addEventListener('change', refreshLoginBtn);
nickInput.addEventListener('paste', () => setTimeout(refreshLoginBtn, 0));
nickInput.addEventListener('compositionend', refreshLoginBtn);
setInterval(refreshLoginBtn, 300);

function syncCurrentProfileToServer() {
  if (!window.BanyaOnline || typeof window.BanyaOnline.save !== 'function' || !window.BanyaOnline.ready || window.BanyaOnline.offline) return;
  window.BanyaOnline.save({
    x: state.player.x,
    y: state.player.y,
    dir: state.player.dir,
    action: state.player.action,
    money: state.money,
    energy: state.energy,
    nickname: state.nickname,
    shirt_color: state.shirtColor,
    shirt_style: state.shirtStyle,
    shorts_color: state.shortsColor,
    shorts_style: state.shortsStyle,
    hat_color: state.hatColor,
    hat_style: state.hatStyle,
    shoes_color: state.shoesColor,
    shoes_style: state.shoesStyle,
    gloves_color: state.glovesColor,
    gloves_style: state.glovesStyle,
    hair_style: state.hairId,
    glasses_style: state.glassesColor,
    broom_state: state.player.broomState,
    purchased_ids: Array.from(state.purchasedIds)
  });
}

const offlineLoginBtn = $('offlineLoginBtn');
if (offlineLoginBtn) {
  offlineLoginBtn.onclick = () => {
    const nick = nickInput.value.trim() || 'Гость';
    state.nickname = nick;
    try {
      localStorage.setItem('banya_nickname', nick);
    } catch (e) {}

    // Load local save if any
    try {
      const savedSave = localStorage.getItem('banya_offline_save');
      if (savedSave) {
        const parsed = JSON.parse(savedSave);
        if (parsed.money !== undefined) state.money = parsed.money;
        if (parsed.energy !== undefined) state.energy = parsed.energy;
        if (parsed.shirtColor) state.shirtColor = parsed.shirtColor;
        if (parsed.shirtStyle) state.shirtStyle = parsed.shirtStyle;
        if (parsed.shortsColor) state.shortsColor = parsed.shortsColor;
        if (parsed.shortsStyle) state.shortsStyle = parsed.shortsStyle;
        if (parsed.hatColor) state.hatColor = parsed.hatColor;
        if (parsed.hatStyle) state.hatStyle = parsed.hatStyle;
        if (parsed.shoesColor) state.shoesColor = parsed.shoesColor;
        if (parsed.shoesStyle) state.shoesStyle = parsed.shoesStyle;
        if (parsed.glovesColor) state.glovesColor = parsed.glovesColor;
        if (parsed.glovesStyle) state.glovesStyle = parsed.glovesStyle;
        if (parsed.hairId) state.hairId = parsed.hairId;
        if (parsed.glassesColor) state.glassesColor = parsed.glassesColor;
        if (parsed.purchasedIds && Array.isArray(parsed.purchasedIds)) {
          state.purchasedIds = new Set(parsed.purchasedIds);
        }
      }
    } catch (e) {}

    if (window.BanyaOnline && window.BanyaOnline.connect) {
      // Keep trying in background without forcing reset
      window.BanyaOnline.connect();
    }

    state.screen = 'hat';
    loginScreen.style.display = 'none';
    hatScreen.style.display = 'flex';
    hatGrid.innerHTML = '';
    START_HAT_COLORS.forEach(item => {
      const el = document.createElement('div');
      el.className = 'hatOption' + (item.color === state.hatColor ? ' selected' : '');
      el.innerHTML = getSvgIcon('hats', item.color);
      el.addEventListener('click', () => {
        hatScreen.style.display = 'none';
        gameScreen.style.display = 'block';
        state.hatColor = item.color;
        state.bathHatColor = item.color;
        state.hatStyle = 'classic';
        document.querySelectorAll('.hatOption').forEach(x => x.classList.remove('selected'));
        el.classList.add('selected');
        startGame();
      });
      hatGrid.appendChild(el);
    });
  };
}

// Auto-login check
async function tryAutoLogin() {
  const checkId = tgUserId || localStorage.getItem('banya_player_id');
  if (!checkId) return;

  if (window.BanyaOnline && window.BanyaOnline.connect) {
    window.BanyaOnline.connect();
  }

  // Wait a bit for socket connection or try checkPlayer
  let attempts = 0;
  const interval = setInterval(async () => {
    attempts++;
    if (window.BanyaOnline && window.BanyaOnline.checkPlayer) {
      clearInterval(interval);
      window.BanyaOnline.checkPlayer(checkId, (existingPlayer) => {
        if (existingPlayer) {
          // Auto login success!
          state.nickname = existingPlayer.nickname || 'Игрок';
          try { localStorage.setItem('banya_nickname', state.nickname); } catch(e){}
          try { localStorage.setItem('banya_player_id', existingPlayer.id); } catch(e){}

          // Perform full join to get live session
          window.BanyaOnline.login(state.nickname, existingPlayer.id, (respData) => {
            const serverPlayer = respData.player || respData;
            if (respData.guests && Array.isArray(respData.guests)) state.guests = respData.guests;
            if (respData.gameTime !== undefined) state.gameTime = respData.gameTime;
            if (respData.phaseIndex !== undefined) {
              state.phaseIndex = respData.phaseIndex;
              state.phase = PHASES[state.phaseIndex];
              updatePhaseUI();
            }
            startGame();
          }, () => {});
        }
      });
    }
    if (attempts > 20) clearInterval(interval);
  }, 300);
}

tryAutoLogin();

loginBtn.addEventListener('click', async () => {
  const nick = nickInput.value.trim();
  if (nick.length < 1) return;
  loginBtn.disabled = true;
  loginBtn.textContent = 'Подключаемся…';

  let persistentId = tgUserId || localStorage.getItem('banya_player_id');

  try {
    localStorage.setItem('banya_nickname', nick);
    if (persistentId) localStorage.setItem('banya_player_id', persistentId);
  } catch (e) {}

  try {
    await new Promise((resolve, reject) => {
      window.BanyaOnline.login(nick, persistentId,
        (respData) => {
          state.nickname = nick;
          const serverPlayer = respData.player || respData;
          if (serverPlayer && serverPlayer.id) {
            try { localStorage.setItem('banya_player_id', serverPlayer.id); } catch (e) {}
          }
      if (respData.guests && Array.isArray(respData.guests) && respData.guests.length > 0) {
            state.guests = respData.guests;
          } else {
            state.guests = state.guests || [];
          }
          if (respData.gameTime !== undefined) state.gameTime = respData.gameTime;
          if (respData.phaseIndex !== undefined) {
            state.phaseIndex = respData.phaseIndex;
            state.phase = PHASES[state.phaseIndex];
            updatePhaseUI();
          }
          state.screen = 'hat';
          loginScreen.style.display = 'none';
          hatScreen.style.display = 'flex';
          hatGrid.innerHTML = '';
          START_HAT_COLORS.forEach(item => {
            const el = document.createElement('div');
            el.className = 'hatOption' + (item.color === state.hatColor ? ' selected' : '');
            el.innerHTML = getSvgIcon('hats', item.color);
            el.addEventListener('click', () => {
              hatScreen.style.display = 'none';
              gameScreen.style.display = 'block';
              state.hatColor = item.color;
              state.bathHatColor = item.color;
              state.hatStyle = 'classic';
              document.querySelectorAll('.hatOption').forEach(x => x.classList.remove('selected'));
              el.classList.add('selected');
              syncCurrentProfileToServer();
              startGame();
            });
            hatGrid.appendChild(el);
          });
          resolve();
        },
        (err) => reject(err || 'Ошибка входа')
      );
    });
  } catch (err) {
    alert(err);
    loginBtn.disabled = false;
    loginBtn.textContent = 'Войти';
  }
});

function startGame() {
  state.screen = 'game';
  hatScreen.style.display = 'none';
  gameScreen.style.display = 'block';

  state.room = 'lobby';
  state.userZoom = 1;
  resizeCanvas();

  state.player.x = 200;
  state.player.y = 300;
  state.camera.x = 200;
  state.camera.y = 300;

  updateUI();
  spawnPlayer(false);

  const roomObj = ROOMS[state.room] || ROOMS['lobby'];
  if (roomObj && roomObj.spawnFromDoor) {
    state.player.x = roomObj.spawnFromDoor.x;
    state.player.y = roomObj.spawnFromDoor.y;
    state.camera.x = state.player.x;
    state.camera.y = state.player.y;
  }

  state.player.action = 'idle';
  state.gameTime = 0;
  state.phaseIndex = 0;
  state.phase = PHASES[0];
  state.phaseStartTime = 0;
  updatePhaseUI();
  if (typeof schedulePhaseGuests === 'function') {
    schedulePhaseGuests('morning');
  }
  lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  requestAnimationFrame(loop);
}

let scale = 1;
let baseScale = 1;
function getRoomZoom(roomName) {
  if (roomName === 'corridor') return CORRIDOR_ZOOM;
  if (roomName === 'steam') return STEAM_ZOOM;
  if (roomName === 'shower') return SHOWER_ZOOM;
  return ZOOM;
}
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!ROOMS[state.room]) {
    state.room = 'lobby';
  }
  const room = ROOMS[state.room];
  baseScale = Math.min(w / room.w, h / room.h);
  scale = baseScale * getRoomZoom(state.room) * state.userZoom;
}
function applyZoom() {
  scale = baseScale * getRoomZoom(state.room) * state.userZoom;
}
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => { setTimeout(resizeCanvas, 100); });

// ====== ПИНЧ И НАЖАТИЕ НА КРУЖКИ ПАРЕНИЯ ======
gameScreen.addEventListener('touchstart', onGameTouchStart, { passive: false });
gameScreen.addEventListener('touchmove', onPinchMove, { passive: false });
gameScreen.addEventListener('touchend', onPinchEnd);
gameScreen.addEventListener('touchcancel', onPinchEnd);
canvas.addEventListener('mousedown', onCanvasClick);

function pinchDist(t1, t2) { return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY); }
function onGameTouchStart(e) {
  if (state.screen !== 'game') return;
  if (e.touches.length === 2) {
    e.preventDefault();
    state.pinch.active = true;
    state.pinch.startDist = pinchDist(e.touches[0], e.touches[1]);
    state.pinch.startZoom = state.userZoom;
    onJoyEnd();
    return;
  }
  if (e.touches.length === 1) {
    const t = e.touches[0];
    if (tryTapSteamCircle(t.clientX, t.clientY)) {
      e.preventDefault();
    }
  }
}
function onCanvasClick(e) {
  if (state.screen !== 'game') return;
  tryTapSteamCircle(e.clientX, e.clientY);
}
function onPinchMove(e) {
  if (!state.pinch.active || e.touches.length < 2) return;
  e.preventDefault();
  const d = pinchDist(e.touches[0], e.touches[1]);
  if (state.pinch.startDist <= 0) return;
  const factor = d / state.pinch.startDist;
  let nz = state.pinch.startZoom * factor;
  nz = Math.max(0.6, Math.min(2.2, nz));
  state.userZoom = nz;
  applyZoom();
}
function onPinchEnd(e) { if (e.touches && e.touches.length >= 2) return; state.pinch.active = false; }

function tryTapSteamCircle(clientX, clientY) {
  const ss = state.steamSession;
  if (state.room !== 'steam' || !ss.active || ss.phase !== 'lying') return false;
  if (ss.isStroking) return false;
  if (state.player.broomState !== 'wet') return false;
  const activeCircle = ss.zoneCirclesScreen[ss.zoneIndex];
  if (!activeCircle) return false;

  const dist = Math.hypot(clientX - activeCircle.sx, clientY - activeCircle.sy);
  if (dist <= activeCircle.hitRadius) {
    const bench = ROOMS.steam.bench;
    if (!isClose(state.player, bench, TOUCH_RADIUS + 28)) {
      sayPlayer('Подойду ближе к лавке', 1800);
      return true;
    }
    if (state.energy < BROOM_STROKE_ENERGY_COST) {
      sayPlayer('Устал, нужно перекусить или в душ!', 2200);
      return true;
    }
    const zone = STEAM_ZONES[ss.zoneIndex];
    ss.isStroking = true;
    ss.strokeStartedAt = state.gameTime;
    state.player.whippingUntil = state.gameTime + zone.duration;
    state.player.whippingZone = zone.id;
    state.player.dir = Math.atan2((bench.y + bench.h / 2) - state.player.y, (bench.x + bench.w / 2) - state.player.x);
    state.energy = Math.max(0, state.energy - BROOM_STROKE_ENERGY_COST);
    updateUI();
    return true;
  }
  return false;
}

function worldToScreen(x, y) {
  const w = window.innerWidth, h = window.innerHeight;
  return { x: w / 2 + (x - state.camera.x) * scale, y: h / 2 + (y - state.camera.y) * scale };
}

function spawnPlayer(fromDoor) {
  const room = ROOMS[state.room];
  const sp = (fromDoor && room.spawnFromDoor) ? room.spawnFromDoor : room.spawn;
  state.player.x = sp.x;
  state.player.y = sp.y;
  state.player.dir = -Math.PI / 2;
  state.player.action = 'idle';
  state.player.lyingBed = null;
  state.player.restEntrySide = null;
  state.player.activeShowerZone = null;
  state.player.activeToilet = null;
  state.eatingUntil = 0;
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
}

// ====== ДЖОЙСТИК ======
const JOY_RADIUS = 23;
joystickZone.addEventListener('touchstart', onJoyStart, { passive: false });
joystickZone.addEventListener('touchmove', onJoyMove, { passive: false });
joystickZone.addEventListener('touchend', onJoyEnd);
joystickZone.addEventListener('touchcancel', onJoyEnd);
joystickZone.addEventListener('mousedown', onJoyStart);
window.addEventListener('mousemove', onJoyMove);
window.addEventListener('mouseup', onJoyEnd);
function getTouch(e) { return e.touches ? e.touches[0] : e; }
function onJoyStart(e) {
  const pa = state.player.action;
  if (state.screen !== 'game' || pa === 'lying' || pa === 'eating' || pa === 'sitting' || pa === 'in_font' || pa === 'showering' || pa === 'in_toilet' || state.player.transition) return;
  if (state.steamSession.isStroking) return;
  if (e.touches && e.touches.length >= 2) return;
  e.preventDefault();
  const rect = joystickBase.getBoundingClientRect();
  state.joystick.active = true;
  state.joystick.baseX = rect.left + rect.width / 2;
  state.joystick.baseY = rect.top + rect.height / 2;
  joystickKnob.style.transform = `translate(0px, 0px)`;
}
function onJoyMove(e) {
  if (!state.joystick.active || (e.touches && e.touches.length >= 2)) return;
  e.preventDefault();
  const t = getTouch(e);
  let dx = t.clientX - state.joystick.baseX;
  let dy = t.clientY - state.joystick.baseY;
  const dist = Math.hypot(dx, dy);
  if (dist > JOY_RADIUS) { dx = dx / dist * JOY_RADIUS; dy = dy / dist * JOY_RADIUS; }
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  state.joystick.dx = dx / JOY_RADIUS;
  state.joystick.dy = dy / JOY_RADIUS;
}
function onJoyEnd() {
  state.joystick.active = false; state.joystick.dx = 0; state.joystick.dy = 0;
  joystickKnob.style.transform = `translate(0px, 0px)`;
}
window.addEventListener('keydown', e => { state.keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { state.keys[e.key.toLowerCase()] = false; });
actionBtn.addEventListener('click', () => { if (state.interactTarget) handleInteract(state.interactTarget, 'primary'); });
actionBtn2.addEventListener('click', () => { if (state.interactTarget) handleInteract(state.interactTarget, 'secondary'); });

// ====== СИСТЕМА ДВЕРЕЙ ======
function getDoorList(roomName) {
  const room = ROOMS[roomName];
  const doors = [];
  for (const key in room) {
    const obj = room[key];
    if (obj && obj.target && obj.w !== undefined && obj.h !== undefined && obj.x !== undefined) {
      if (obj.target === 'outside' || obj.target === 'corridor' || obj.target === 'lobby' || obj.target === 'steam' || obj.target === 'guests' || obj.target === 'shower') {
        doors.push({ key, ...obj });
      }
    }
  }
  return doors;
}

// ====== A* (ПОЛКАМИ В ПАРНОЙ МОЖНО ХОДИТЬ, МЕБЕЛЬ/ЁЛКА/ЛАВКИ/БАССЕЙН/ДУШИ/КУПЕЛЬ — НЕПРОХОДИМЫ) ======
function roomBlockedAt(roomName, x, y, margin) {
  const room = ROOMS[roomName];
  if (!room) return true;
  margin = margin || 16;
  if (x < margin || x > room.w - margin || y < margin || y > room.h - margin) return true;
  if (roomName === 'lobby') {
    const obstacles = [room.table, room.wardrobe, room.sofa, room.broomBox, room.trashBin, ...room.beds].filter(Boolean);
    for (const o of obstacles) {
      if (x > o.x - margin && x < o.x + o.w + margin && y > o.y - margin && y < o.y + o.h + margin) return true;
    }
  }
  if (roomName === 'steam') {
    const obstacles = [...(room.benches || []), room.faucet, room.stove].filter(Boolean);
    for (const o of obstacles) {
      if (x > o.x - margin && x < o.x + o.w + margin && y > o.y - margin && y < o.y + o.h + margin) return true;
    }
  }
  if (roomName === 'shower') {
    const obstacles = [room.pool, room.font, ...(room.showers || []), ...(room.toilets || [])].filter(Boolean);
    for (const o of obstacles) {
      if (x > o.x - margin && x < o.x + o.w + margin && y > o.y - margin && y < o.y + o.h + margin) return true;
    }
  }
  if (roomName === 'guests') {
    const obstacles = [
      ...room.diningSofas,
      ...room.diningTables,
      ...room.armchairs,
      ...room.armchairTables
    ].filter(Boolean);
    for (const o of obstacles) {
      if (x > o.x - margin && x < o.x + o.w + margin && y > o.y - margin && y < o.y + o.h + margin) return true;
    }
    if (room.tree) {
      const cr = room.tree.collisionR || room.tree.r;
      const dx = x - (room.tree.x + room.tree.r);
      const dy = y - (room.tree.y + room.tree.r);
      if (Math.hypot(dx, dy) < cr + margin) return true;
    }
  }
  return false;
}

function findNearestFreePoint(roomName, tx, ty, margin) {
  if (!roomBlockedAt(roomName, tx, ty, margin)) return { x: tx, y: ty };
  const step = 8;
  for (let r = step; r <= 120; r += step) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const nx = tx + Math.cos(a) * r;
      const ny = ty + Math.sin(a) * r;
      if (!roomBlockedAt(roomName, nx, ny, margin)) return { x: nx, y: ny };
    }
  }
  return { x: tx, y: ty };
}

function findPathInRoom(roomName, startX, startY, rawEndX, rawEndY) {
  const step = GUEST_GRID_STEP;
  const margin = 15;
  const safeStart = findNearestFreePoint(roomName, startX, startY, margin);
  const safeEnd = findNearestFreePoint(roomName, rawEndX, rawEndY, margin);

  const sx = Math.round(safeStart.x / step) * step;
  const sy = Math.round(safeStart.y / step) * step;
  const ex = Math.round(safeEnd.x / step) * step;
  const ey = Math.round(safeEnd.y / step) * step;

  const startKey = `${sx},${sy}`;
  const endKey = `${ex},${ey}`;
  if (startKey === endKey) return [{ x: safeEnd.x, y: safeEnd.y }];

  const open = new Map();
  const closed = new Set();
  const gScore = new Map();
  const fScore = new Map();
  const cameFrom = new Map();
  const heuristic = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);

  gScore.set(startKey, 0);
  fScore.set(startKey, heuristic(sx, sy, ex, ey));
  open.set(startKey, { x: sx, y: sy });

  const dirs = [
    { dx: step, dy: 0, cost: step },
    { dx: -step, dy: 0, cost: step },
    { dx: 0, dy: step, cost: step },
    { dx: 0, dy: -step, cost: step },
    { dx: step, dy: step, cost: step * 1.414 },
    { dx: -step, dy: step, cost: step * 1.414 },
    { dx: step, dy: -step, cost: step * 1.414 },
    { dx: -step, dy: -step, cost: step * 1.414 }
  ];

  let iter = 0;
  const MAX_ITER = 7000;
  while (open.size > 0 && iter++ < MAX_ITER) {
    let currentKey = null, currentF = Infinity;
    for (const [k] of open) {
      const f = fScore.get(k) ?? Infinity;
      if (f < currentF) { currentF = f; currentKey = k; }
    }
    if (!currentKey) break;
    const current = open.get(currentKey);
    if (Math.hypot(current.x - ex, current.y - ey) <= step) {
      const path = [];
      let k = currentKey;
      while (k) {
        const parts = k.split(',').map(Number);
        path.push({ x: parts[0], y: parts[1] });
        k = cameFrom.get(k);
      }
      path.reverse();
      path.shift();
      path.push({ x: safeEnd.x, y: safeEnd.y });
      return path;
    }
    open.delete(currentKey);
    closed.add(currentKey);

    for (const d of dirs) {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      const nk = `${nx},${ny}`;
      if (closed.has(nk)) continue;
      if (roomBlockedAt(roomName, nx, ny, margin)) continue;
      if (d.dx !== 0 && d.dy !== 0) {
        if (roomBlockedAt(roomName, current.x + d.dx, current.y, margin) ||
            roomBlockedAt(roomName, current.x, current.y + d.dy, margin)) continue;
      }
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + d.cost;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, currentKey);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + heuristic(nx, ny, ex, ey));
        if (!open.has(nk)) open.set(nk, { x: nx, y: ny });
      }
    }
  }
  return [];
}

// ====== ВРЕМЯ И ОТЛОЖЕННЫЕ НАГРАДЫ ======
function updateGameTime(dt) {
  state.gameTime += dt * 1000;
  if (state.gameTime - state.phaseStartTime >= PHASE_DURATION) {
    state.phaseIndex = (state.phaseIndex + 1) % PHASES.length;
    state.phase = PHASES[state.phaseIndex];
    state.phaseStartTime = state.gameTime;
    if (typeof schedulePhaseGuests === 'function') {
      schedulePhaseGuests(state.phase);
    }
    updatePhaseUI();
  }

  for (let i = state.pendingRewards.length - 1; i >= 0; i--) {
    const r = state.pendingRewards[i];
    if (state.gameTime >= r.atTime) {
      state.money += r.amount;
      updateUI();
      addFloatingText(state.room, state.player.x, state.player.y - 35, `+$${r.amount} Чаевые!`, '#69f0ae');
      state.pendingRewards.splice(i, 1);
    }
  }

  if (Array.isArray(state.floatingTexts)) {
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      if (state.gameTime - ft.startedAt >= ft.duration) {
        state.floatingTexts.splice(i, 1);
      }
    }
  }
}

function schedulePhaseGuests(phase) {
  let remaining = GUEST_MAX_PER_PHASE[phase];
  const isInitial = (phase === 'morning' && state.gameTime < 2000);
  const spawnStart = state.phaseStartTime + (isInitial ? 250 : 2500);
  const spawnEnd = state.phaseStartTime + PHASE_DURATION * 0.65;

  // На старте игры сразу заходит первая компания/пара и еще одна волна в ближайшие секунды
  if (isInitial) {
    const firstBatch = Math.min(remaining, 3);
    for (let k = 0; k < firstBatch; k++) {
      state.guestSpawnQueue.push({ atTime: state.phaseStartTime + 250 + k * 900, phase });
    }
    remaining -= firstBatch;
    if (remaining > 0) {
      const secondBatch = Math.min(remaining, 2);
      for (let k = 0; k < secondBatch; k++) {
        state.guestSpawnQueue.push({ atTime: state.phaseStartTime + 7000 + k * 1000, phase });
      }
      remaining -= secondBatch;
    }
  }

  while (remaining > 0) {
    const waveSize = Math.min(remaining, Math.random() < 0.8 ? (2 + Math.floor(Math.random() * 3)) : 1);
    const waveTime = spawnStart + Math.random() * (spawnEnd - spawnStart);
    for (let k = 0; k < waveSize; k++) {
      state.guestSpawnQueue.push({ atTime: waveTime + k * (800 + Math.random() * 800), phase });
    }
    remaining -= waveSize;
  }
  state.guestSpawnQueue.sort((a, b) => a.atTime - b.atTime);
}

// ====== ИМЕНА ГОСТЕЙ (заканчиваются на #, короче ника игрока) ======
const BASE_GUEST_NAMES = [
  'Иван #', 'Пётр #', 'Сергей #', 'Артём #', 'Максим #', 'Олег #', 'Денис #', 'Роман #',
  'Анна #', 'Мария #', 'Елена #', 'Ольга #', 'Дарья #', 'Алина #', 'София #', 'Вика #'
];

function generateUniqueGuestName() {
  const playerNick = (state.nickname || 'Игрок').trim();
  const maxLen = Math.max(2, playerNick.length - 1);
  const used = new Set(state.guests.map(g => g.name));

  for (let attempt = 0; attempt < 60; attempt++) {
    const rawBase = randomFrom(BASE_GUEST_NAMES).replace(' #', '');
    const num = 1 + Math.floor(Math.random() * 99);
    const suffix = ` ${num}#`;
    const availForBase = Math.max(1, maxLen - suffix.length);
    const shortBase = rawBase.slice(0, availForBase);
    let candidate = `${shortBase}${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
  return `Гот${1 + Math.floor(Math.random()*99)}#`;
}

// ====== ГОСТИ (мужчины, девушки в купальниках, пары) ======
function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

const MEAL_SETS = ['shashlik', 'fish', 'shrimp', 'salad', 'kvass'];
let companyIdCounter = 1;

function createSingleGuest(gender, partnerId, companyId) {
  const speedFactor = GUEST_SPEED_FACTOR_MIN + Math.random() * (GUEST_SPEED_FACTOR_MAX - GUEST_SPEED_FACTOR_MIN);
  const entry = ROOMS.guests.entryDoor;
  const isFemale = gender === 'female';
  return {
    id: state.guestIdCounter++,
    partnerId: partnerId || null,
    companyId: companyId || null,
    name: generateUniqueGuestName(),
    gender: isFemale ? 'female' : 'male',
    x: entry.x + entry.w / 2 + (Math.random() - 0.5) * 18,
    y: 25,
    dir: Math.PI / 2,
    room: 'guests',
    speed: PLAYER_SPEED * speedFactor,
    action: 'entering',
    path: [],
    target: null,
    assignedSeatId: null,
    sitSeatId: null,
    standPosBeforeSit: null,
    steamSpotIdx: null,
    standPosBeforeSteam: null,
    undressUntil: 0,
    eatingUntil: 0,
    dressingUntil: 0,
    showerUntil: 0,
    toiletUntil: 0,
    toiletWaitUntil: 0,
    heated: 0,
    heatingUntil: 0,
    needsToilet: Math.random() < 0.45,
    showerActivity: null, // 'pool' | 'font' | 'shower'
    showerObj: null,
    showerExitPos: null,
    poolAngle: Math.random() * Math.PI * 2,
    targetToilet: null,
    mealKind: randomFrom(MEAL_SETS),
    chatBubbleUntil: 0,
    nextChatAt: 1500 + Math.random() * 2500,
    bodyType: isFemale ? randomFrom(FEMALE_BODY_TYPES) : randomFrom(BODY_TYPES),
    skinColor: isFemale ? randomFrom(FEMALE_SKIN_COLORS) : randomFrom(MALE_SKIN_COLORS),
    hairStyle: isFemale ? randomFrom(FEMALE_HAIR_STYLES) : randomFrom(HAIR_STYLES),
    hairColor: randomFrom(HAIR_COLORS),
    topColor: randomFrom(CLOTH_TOP_COLORS),
    bottomColor: randomFrom(CLOTH_BOTTOM_COLORS),
    swimsuitColor: randomFrom(SWIMSUIT_COLORS),
    shoesColor: randomFrom(SHOES_COLORS),
    hatStyle: isFemale ? 'none' : randomFrom(HAT_STYLES),
    bathHatColor: randomFrom(BATH_HAT_COLORS),
    glasses: Math.random() < 0.25,
    clothed: true,
    walkTime: Math.random() * 10,
    transition: null,
    visitedSteam: false,
    visitedShower: false,
    secondSteamDone: false,
    speech: null,
    offerCooldownUntil: 0,
    dialogState: 'none', // 'none' | 'talking' | 'agreed_going_to_seat' | 'waiting_for_player' | 'following_player' | 'lying_on_bench' | 'done_steaming'
    dialogStep: 0,
    dialogNextStepAt: 0,
    repathTimer: 0
  };
}

function findFreeTableGroup(neededSeats) {
  const byTable = new Map();
  for (const id in SEAT_META) {
    const s = SEAT_META[id];
    if (!s.occupied && s.tableGroup) {
      if (!byTable.has(s.tableGroup)) byTable.set(s.tableGroup, []);
      byTable.get(s.tableGroup).push(id);
    }
  }
  const candidates = [];
  for (const [, ids] of byTable) {
    if (ids.length >= neededSeats) candidates.push(ids.slice(0, neededSeats));
  }
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function findFreeSeat() {
  const free = [];
  for (const id in SEAT_META) {
    if (!SEAT_META[id].occupied) free.push(id);
  }
  if (free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function spawnGuest() {
  if (state.guests.length >= GUEST_PEAK) return;
  const availSlots = GUEST_PEAK - state.guests.length;
  const roll = Math.random();
  const spawned = [];

  // Компания из 3–4 друзей за одним столом
  if (roll < 0.30 && availSlots >= 3) {
    const groupSize = (availSlots >= 4 && Math.random() < 0.5) ? 4 : 3;
    const groupSeats = findFreeTableGroup(groupSize);
    if (groupSeats) {
      const cid = companyIdCounter++;
      for (let k = 0; k < groupSeats.length; k++) {
        const g = createSingleGuest(Math.random() < 0.45 ? 'female' : 'male', null, cid);
        SEAT_META[groupSeats[k]].occupied = g.id;
        g.assignedSeatId = groupSeats[k];
        state.guests.push(g);
        spawned.push(g);
      }
      if (window.BanyaOnline && !window.BanyaOnline.offline && window.BanyaOnline.ready && typeof window.BanyaOnline.guestSpawn === 'function') {
        window.BanyaOnline.guestSpawn(spawned);
      }
      return;
    }
  }

  // Пара вдвоём за одним столом
  if (roll < 0.65 && availSlots >= 2) {
    const pairSeats = findFreeTableGroup(2);
    if (pairSeats) {
      const cid = companyIdCounter++;
      const g1 = createSingleGuest('male', null, cid);
      const g2 = createSingleGuest('female', g1.id, cid);
      g1.partnerId = g2.id;
      SEAT_META[pairSeats[0]].occupied = g1.id;
      SEAT_META[pairSeats[1]].occupied = g2.id;
      g1.assignedSeatId = pairSeats[0];
      g2.assignedSeatId = pairSeats[1];
      state.guests.push(g1, g2);
      spawned.push(g1, g2);
      if (window.BanyaOnline && !window.BanyaOnline.offline && window.BanyaOnline.ready && typeof window.BanyaOnline.guestSpawn === 'function') {
        window.BanyaOnline.guestSpawn(spawned);
      }
      return;
    }
  }

  const freeSeatId = findFreeSeat();
  if (!freeSeatId) return;
  const gender = Math.random() < 0.48 ? 'female' : 'male';
  const g = createSingleGuest(gender, null, null);
  SEAT_META[freeSeatId].occupied = g.id;
  g.assignedSeatId = freeSeatId;
  state.guests.push(g);
  spawned.push(g);
  if (window.BanyaOnline && !window.BanyaOnline.offline && window.BanyaOnline.ready && typeof window.BanyaOnline.guestSpawn === 'function') {
    window.BanyaOnline.guestSpawn(spawned);
  }
}

function findFreeSteamSpot() {
  for (let i = 0; i < STEAM_SPOTS.length; i++) if (!STEAM_SPOTS[i].occupied) return i;
  return null;
}

function releaseGuestSeat(g) {
  if (g.assignedSeatId && SEAT_META[g.assignedSeatId]) {
    if (SEAT_META[g.assignedSeatId].occupied === g.id) {
      SEAT_META[g.assignedSeatId].occupied = null;
    }
    g.assignedSeatId = null;
  }
  g.sitSeatId = null;
}

function sitGuestOnAssignedSeat(g, nextAction, durationMs) {
  const seat = SEAT_META[g.assignedSeatId];
  if (!seat) return;
  g.standPosBeforeSit = { x: seat.standX, y: seat.standY };
  g.sitSeatId = g.assignedSeatId;
  g.x = seat.seatX;
  g.y = seat.seatY;
  g.dir = seat.faceDir;
  g.action = nextAction;
  if (nextAction === 'undressing') g.undressUntil = state.gameTime + durationMs;
  else if (nextAction === 'sitting_eating' || nextAction === 'sitting_eating2') g.eatingUntil = state.gameTime + durationMs;
  else if (nextAction === 'dressing') g.dressingUntil = state.gameTime + durationMs;
  g.path = [];
  g.target = null;
}

function standGuestUpFromSeat(g) {
  if (g.standPosBeforeSit) {
    g.x = g.standPosBeforeSit.x;
    g.y = g.standPosBeforeSit.y;
  } else if (g.assignedSeatId && SEAT_META[g.assignedSeatId]) {
    g.x = SEAT_META[g.assignedSeatId].standX;
    g.y = SEAT_META[g.assignedSeatId].standY;
  }
  g.sitSeatId = null;
}

function getPartnerGuest(g) {
  if (!g || !g.partnerId) return null;
  return state.guests.find(x => x.id === g.partnerId && x.action !== 'gone') || null;
}

function updateGuests(dt) {
  const now = state.gameTime;

  if (window.BanyaOnline && typeof window.BanyaOnline.interpolateGuests === 'function') {
    window.BanyaOnline.interpolateGuests();
  }

  while (state.guestSpawnQueue.length > 0 && state.guestSpawnQueue[0].atTime <= now) {
    if (!findFreeSeat() || state.guests.length >= GUEST_PEAK) {
      state.guestSpawnQueue[0].atTime = now + 3000;
      break;
    }
    state.guestSpawnQueue.shift();
    spawnGuest();
  }

  for (let i = (state.guests ? state.guests.length : 0) - 1; i >= 0; i--) {
    const g = state.guests[i];

    if (window.BanyaOnline && !window.BanyaOnline.offline && window.BanyaOnline.ready && typeof window.BanyaOnline.updateGuest === 'function') {
      if (g.busyBy === window.BanyaOnline.myId || g.dialogState === 'following_player' || g.action === 'following' || g.action === 'heating' || g.action === 'lying' || g.action === 'sitting' || g.action === 'undressing' || g.action === 'dressing') {
        g.lastOnlineSync = g.lastOnlineSync || 0;
        if (now - g.lastOnlineSync > 150) {
          g.lastOnlineSync = now;
          window.BanyaOnline.updateGuest({
            id: g.id,
            x: g.x,
            y: g.y,
            room: g.room,
            action: g.action,
            dir: g.dir,
            targetSeatId: g.assignedSeatId,
            steamSpotIdx: g.steamSpotIdx,
            busyBy: g.busyBy
          });
        }
      }
    }

    if (g.action === 'gone') {
      if (window.BanyaOnline && typeof window.BanyaOnline.unlockGuest === 'function') {
        window.BanyaOnline.unlockGuest(g.id);
      }
      releaseGuestSeat(g);
      if (g.steamSpotIdx !== null && STEAM_SPOTS[g.steamSpotIdx] && STEAM_SPOTS[g.steamSpotIdx].occupied === g.id) {
        STEAM_SPOTS[g.steamSpotIdx].occupied = null;
      }
      for (const sh of (ROOMS.shower.showers || [])) if (sh.occupiedBy === g.id) sh.occupiedBy = null;
      for (const wc of (ROOMS.shower.toilets || [])) if (wc.occupiedBy === g.id) wc.occupiedBy = null;
      state.guests.splice(i, 1);
      continue;
    }

    if (g.transition) {
      updateGuestTransition(g);
      continue;
    }

    if (g.dialogState === 'talking') {
      g.dir = Math.atan2(state.player.y - g.y, state.player.x - g.x);
      if (g.dialogStep === 1 && now >= g.dialogNextStepAt) {
        sayPlayer('Сейчас 1 минутку, веники запарим и за вами подойдём', 3200);
        g.dialogStep = 2;
        g.dialogNextStepAt = now + 2600;
      } else if (g.dialogStep === 2 && now >= g.dialogNextStepAt) {
        sayGuest(g, 'Хорошо!', 2600);
        const partner = getPartnerGuest(g);
        if (partner && partner.dialogState === 'talking') {
          sayGuest(partner, 'Хорошо!', 2600);
          partner.dialogState = 'agreed_going_to_seat';
          partner.action = 'going_to_wait_seat';
          partner.path = [];
        }
        g.dialogState = 'agreed_going_to_seat';
        g.action = 'going_to_wait_seat';
        g.path = [];
        g.target = null;
      }
      continue;
    }

    if (g.dialogState === 'following_player') {
      updateGuestFollowingPlayer(g, dt);
      continue;
    }

    if (g.dialogState === 'lying_on_bench') {
      g.heated = Math.min(1, g.heated + dt * 0.04);
      continue;
    }

    if (g.dialogState === 'waiting_for_player') {
      continue;
    }

    switch (g.action) {
      case 'entering': {
        const seat = SEAT_META[g.assignedSeatId];
        if (!seat) { g.action = 'gone'; break; }
        if (!g.path || g.path.length === 0) {
          g.path = findPathInRoom('guests', g.x, g.y, seat.standX, seat.standY);
          if (g.path.length === 0) g.path = [{ x: seat.standX, y: seat.standY }];
        }
        moveGuest(g, dt, () => {
          sitGuestOnAssignedSeat(g, 'undressing', UNDRESS_DURATION);
        });
        break;
      }

      case 'undressing': {
        if (now >= g.undressUntil) {
          g.clothed = false;
          g.action = 'sitting_eating';
          g.eatingUntil = now + 9000 + Math.random() * 9000;
        }
        break;
      }

      case 'sitting_eating': {
        updateGuestTableChat(g, now);
        if (now >= g.eatingUntil) {
          standGuestUpFromSeat(g);
          g.action = 'walking_to_corridor_door';
          g.path = [];
          g.target = null;
        }
        break;
      }

      case 'going_to_wait_seat': {
        const seat = SEAT_META[g.assignedSeatId];
        if (!seat) { g.dialogState = 'waiting_for_player'; break; }
        if (!g.path || g.path.length === 0) {
          g.path = findPathInRoom('guests', g.x, g.y, seat.standX, seat.standY);
          if (g.path.length === 0) g.path = [{ x: seat.standX, y: seat.standY }];
        }
        moveGuest(g, dt, () => {
          sitGuestOnAssignedSeat(g, 'waiting_on_seat', 0);
          g.dialogState = 'waiting_for_player';
        });
        break;
      }

      case 'waiting_on_seat': {
        break;
      }

      case 'walking_to_corridor_door': {
        if (!g.path || g.path.length === 0) {
          const bd = ROOMS.guests.backDoor;
          const tx = bd.x + bd.w / 2;
          const ty = bd.y - 26;
          g.path = findPathInRoom('guests', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          const door = ROOMS.guests.backDoor;
          startGuestDoorTransition(g, door, 'corridor', () => {
            g.action = 'walking_corridor_to_steam';
          });
        });
        break;
      }

      case 'walking_corridor_to_steam': {
        if (!g.path || g.path.length === 0) {
          const dl = ROOMS.corridor.doorLeft;
          const tx = dl.x + dl.w + 28;
          const ty = dl.y + dl.h / 2;
          g.path = findPathInRoom('corridor', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          const door = ROOMS.corridor.doorLeft;
          startGuestDoorTransition(g, door, 'steam', () => {
            g.action = 'seeking_steam_spot';
            g.path = [];
            g.target = null;
          });
        });
        break;
      }

      case 'seeking_steam_spot': {
        if (!g.path || g.path.length === 0) {
          const idx = findFreeSteamSpot();
          if (idx !== null) {
            const spot = STEAM_SPOTS[idx];
            STEAM_SPOTS[idx].occupied = g.id;
            g.steamSpotIdx = idx;
            g.path = findPathInRoom('steam', g.x, g.y, spot.standX, spot.standY);
            if (g.path.length === 0) g.path = [{ x: spot.standX, y: spot.standY }];
            g.target = { idx };
          } else {
            g.action = 'steam_waiting';
            g.actionUntil = now + 4000;
            break;
          }
        }
        moveGuest(g, dt, () => {
          const spot = STEAM_SPOTS[g.target.idx];
          g.standPosBeforeSteam = { x: spot.standX, y: spot.standY };
          g.x = spot.x;
          g.y = spot.y;
          g.dir = spot.faceDir;
          g.action = 'heating';
          g.heatingUntil = now + 15000 + Math.random() * 15000;
        });
        break;
      }

      case 'heating': {
        g.heated = Math.min(1, g.heated + dt * 0.04);
        if (now >= g.heatingUntil) {
          if (g.steamSpotIdx !== null && STEAM_SPOTS[g.steamSpotIdx] && STEAM_SPOTS[g.steamSpotIdx].occupied === g.id) {
            STEAM_SPOTS[g.steamSpotIdx].occupied = null;
            g.steamSpotIdx = null;
          }
          if (g.standPosBeforeSteam) {
            g.x = g.standPosBeforeSteam.x;
            g.y = g.standPosBeforeSteam.y;
          }
          g.visitedSteam = true;
          // После парной гость идёт в Душевую помыться / поплавать (пункт 7)
          g.action = 'walking_to_corridor_for_shower';
          g.path = [];
          g.target = null;
        }
        break;
      }

      case 'walking_to_corridor_for_shower': {
        if (!g.path || g.path.length === 0) {
          const bd = ROOMS.steam.backDoor;
          const tx = bd.x + bd.w / 2;
          const ty = bd.y - 28;
          g.path = findPathInRoom('steam', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          const door = ROOMS.steam.backDoor;
          startGuestDoorTransition(g, door, 'corridor', () => {
            g.action = 'walking_corridor_to_shower';
          });
        });
        break;
      }

      case 'walking_corridor_to_shower': {
        if (!g.path || g.path.length === 0) {
          const db = ROOMS.corridor.doorBottom;
          const tx = db.x + db.w / 2;
          const ty = db.y - 26;
          g.path = findPathInRoom('corridor', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          const door = ROOMS.corridor.doorBottom;
          startGuestDoorTransition(g, door, 'shower', () => {
            g.action = 'going_to_shower_spot';
            g.path = [];
          });
        });
        break;
      }

      case 'going_to_shower_spot': {
        // Сначала проверяем, не хочет ли гость в туалет
        if (g.needsToilet) {
          const freeWc = (ROOMS.shower.toilets || []).find(wc => !wc.occupiedBy);
          if (freeWc) {
            freeWc.occupiedBy = g.id;
            g.targetToilet = freeWc;
            g.action = 'walking_to_toilet';
            g.path = [];
            break;
          }
          // Если все заняты — ждём у двери туалета
          g.action = 'waiting_toilet';
          g.toiletWaitUntil = now + 7000;
          g.path = [];
          break;
        }
        // Выбираем водную активность: бассейн, купель или свободный душ
        if (!g.showerActivity) {
          const freeShower = (ROOMS.shower.showers || []).find(sh => !sh.occupiedBy);
          const choices = ['pool', 'font'];
          if (freeShower) choices.push('shower', 'shower');
          g.showerActivity = randomFrom(choices);
          if (g.showerActivity === 'shower' && freeShower) {
            freeShower.occupiedBy = g.id;
            g.showerObj = freeShower;
            g.showerExitPos = { x: freeShower.x + freeShower.w + 20, y: freeShower.y + freeShower.h / 2 };
          } else if (g.showerActivity === 'font') {
            const f = ROOMS.shower.font;
            g.showerObj = f;
            g.showerExitPos = { x: f.x - 20, y: f.y + f.h / 2 };
          } else {
            const pl = ROOMS.shower.pool;
            g.showerActivity = 'pool';
            g.showerObj = pl;
            g.showerExitPos = { x: pl.x + pl.w / 2, y: pl.y - 18 };
          }
        }
        if (!g.path || g.path.length === 0) {
          g.path = findPathInRoom('shower', g.x, g.y, g.showerExitPos.x, g.showerExitPos.y);
          if (g.path.length === 0) g.path = [{ x: g.showerExitPos.x, y: g.showerExitPos.y }];
        }
        moveGuest(g, dt, () => {
          if (g.showerActivity === 'pool') {
            const pl = g.showerObj;
            g.x = pl.x + pl.w * (0.35 + Math.random() * 0.3);
            g.y = pl.y + pl.h * (0.35 + Math.random() * 0.3);
            g.action = 'swimming_in_pool';
            g.showerUntil = now + 7500 + Math.random() * 4000;
          } else if (g.showerActivity === 'font') {
            const f = g.showerObj;
            g.x = f.x + f.w / 2;
            g.y = f.y + f.h / 2;
            g.dir = Math.PI / 2;
            g.action = 'cooling_in_font';
            g.showerUntil = now + 5500 + Math.random() * 3000;
          } else {
            const sh = g.showerObj;
            g.x = sh.x + sh.w / 2;
            g.y = sh.y + sh.h / 2 + 4;
            g.dir = 0;
            g.action = 'washing_in_shower';
            g.showerUntil = now + 6000 + Math.random() * 3500;
          }
        });
        break;
      }

      case 'waiting_toilet': {
        if (!g.path || g.path.length === 0) {
          g.path = findPathInRoom('shower', g.x, g.y, 385, 130);
          if (g.path.length === 0) g.path = [{ x: 385, y: 130 }];
        }
        moveGuest(g, dt, () => {
          const freeWc = (ROOMS.shower.toilets || []).find(wc => !wc.occupiedBy);
          if (freeWc) {
            freeWc.occupiedBy = g.id;
            g.targetToilet = freeWc;
            g.action = 'walking_to_toilet';
            g.path = [];
          } else if (now >= g.toiletWaitUntil) {
            g.needsToilet = false;
            g.action = 'going_to_shower_spot';
            g.path = [];
          }
        });
        break;
      }

      case 'walking_to_toilet': {
        const wc = g.targetToilet;
        if (!wc) { g.needsToilet = false; g.action = 'going_to_shower_spot'; break; }
        const entryX = wc.x + wc.w / 2;
        const entryY = wc.y + wc.h + 18;
        if (!g.path || g.path.length === 0) {
          g.path = findPathInRoom('shower', g.x, g.y, entryX, entryY);
          if (g.path.length === 0) g.path = [{ x: entryX, y: entryY }];
        }
        moveGuest(g, dt, () => {
          g.x = wc.x + wc.w / 2;
          g.y = wc.y + wc.h / 2;
          g.action = 'in_toilet';
          g.toiletUntil = now + 3500 + Math.random() * 1500;
        });
        break;
      }

      case 'in_toilet': {
        if (now >= g.toiletUntil) {
          const wc = g.targetToilet;
          if (wc) {
            g.x = wc.x + wc.w / 2;
            g.y = wc.y + wc.h + 20;
            wc.occupiedBy = null;
          }
          g.targetToilet = null;
          g.needsToilet = false;
          g.action = 'going_to_shower_spot';
          g.path = [];
        }
        break;
      }

      case 'swimming_in_pool': {
        const pl = g.showerObj || ROOMS.shower.pool;
        g.poolAngle = (g.poolAngle || 0) + dt * 1.15;
        const rx = Math.max(20, pl.w * 0.28);
        const ry = Math.max(20, pl.h * 0.26);
        const nx = pl.x + pl.w / 2 + Math.cos(g.poolAngle) * rx;
        const ny = pl.y + pl.h / 2 + Math.sin(g.poolAngle * 1.3) * ry;
        g.dir = Math.atan2(ny - g.y, nx - g.x);
        g.x = nx; g.y = ny;
        g.heated = Math.max(0, g.heated - dt * 0.14);
        if (now >= g.showerUntil) {
          if (g.showerExitPos) { g.x = g.showerExitPos.x; g.y = g.showerExitPos.y; }
          g.showerActivity = null; g.showerObj = null;
          g.visitedShower = true;
          g.action = 'walking_shower_to_corridor';
          g.path = [];
        }
        break;
      }

      case 'cooling_in_font': {
        g.heated = Math.max(0, g.heated - dt * 0.25);
        if (now >= g.showerUntil) {
          if (g.showerExitPos) { g.x = g.showerExitPos.x; g.y = g.showerExitPos.y; }
          g.showerActivity = null; g.showerObj = null;
          g.visitedShower = true;
          g.action = 'walking_shower_to_corridor';
          g.path = [];
        }
        break;
      }

      case 'washing_in_shower': {
        g.heated = Math.max(0, g.heated - dt * 0.16);
        if (now >= g.showerUntil) {
          if (g.showerObj && g.showerObj.occupiedBy === g.id) g.showerObj.occupiedBy = null;
          if (g.showerExitPos) { g.x = g.showerExitPos.x; g.y = g.showerExitPos.y; }
          g.showerActivity = null; g.showerObj = null;
          g.visitedShower = true;
          g.action = 'walking_shower_to_corridor';
          g.path = [];
        }
        break;
      }

      case 'walking_shower_to_corridor': {
        if (!g.path || g.path.length === 0) {
          const bd = ROOMS.shower.backDoor;
          const tx = bd.x + bd.w / 2;
          const ty = bd.y + bd.h + 26;
          g.path = findPathInRoom('shower', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          const door = ROOMS.shower.backDoor;
          startGuestDoorTransition(g, door, 'corridor', () => {
            g.action = 'walking_corridor_to_guests';
          });
        });
        break;
      }

      case 'walking_to_corridor_from_steam': {
        if (!g.path || g.path.length === 0) {
          const bd = ROOMS.steam.backDoor;
          const tx = bd.x + bd.w / 2;
          const ty = bd.y - 28;
          g.path = findPathInRoom('steam', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          const door = ROOMS.steam.backDoor;
          startGuestDoorTransition(g, door, 'corridor', () => {
            g.action = 'walking_corridor_to_guests';
          });
        });
        break;
      }

      case 'walking_corridor_to_guests': {
        if (!g.path || g.path.length === 0) {
          const dr = ROOMS.corridor.doorRight;
          const tx = dr.x - 28;
          const ty = dr.y + dr.h / 2;
          g.path = findPathInRoom('corridor', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          const door = ROOMS.corridor.doorRight;
          startGuestDoorTransition(g, door, 'guests', () => {
            g.action = 'seeking_seat2';
            g.path = [];
            g.target = null;
          });
        });
        break;
      }

      case 'seeking_seat2': {
        const seat = SEAT_META[g.assignedSeatId];
        if (!seat) {
          g.action = 'dressing';
          g.dressingUntil = now + DRESS_DURATION;
          break;
        }
        if (!g.path || g.path.length === 0) {
          g.path = findPathInRoom('guests', g.x, g.y, seat.standX, seat.standY);
          if (g.path.length === 0) g.path = [{ x: seat.standX, y: seat.standY }];
        }
        moveGuest(g, dt, () => {
          sitGuestOnAssignedSeat(g, 'sitting_eating2', 7000 + Math.random() * 7000);
        });
        break;
      }

      case 'sitting_eating2': {
        updateGuestTableChat(g, now);
        if (now >= g.eatingUntil) {
          if (!g.secondSteamDone && Math.random() < 0.5) {
            g.secondSteamDone = true;
            standGuestUpFromSeat(g);
            g.action = 'walking_to_corridor_door';
            g.path = [];
            g.target = null;
          } else {
            g.action = 'dressing';
            g.dressingUntil = now + DRESS_DURATION;
          }
        }
        break;
      }

      case 'dressing': {
        if (now >= g.dressingUntil) {
          g.clothed = true;
          standGuestUpFromSeat(g);
          releaseGuestSeat(g);
          g.action = 'walking_to_exit';
          g.path = [];
          g.target = null;
        }
        break;
      }

      case 'walking_to_exit': {
        if (!g.path || g.path.length === 0) {
          const ed = ROOMS.guests.entryDoor;
          const tx = ed.x + ed.w / 2;
          const ty = ed.y + ed.h + 15;
          g.path = findPathInRoom('guests', g.x, g.y, tx, ty);
          if (g.path.length === 0) g.path = [{ x: tx, y: ty }];
        }
        moveGuest(g, dt, () => {
          g.action = 'gone';
        });
        break;
      }

      case 'steam_waiting': {
        if (now >= g.actionUntil) {
          g.action = 'seeking_steam_spot';
          g.path = [];
        }
        break;
      }
    }
  }
}

function updateGuestFollowingPlayer(g, dt) {
  const p = state.player;
  if (g.room !== state.room && !p.transition) {
    const entryDoors = getDoorList(state.room);
    const door = entryDoors.find(d => d.target === g.room) || entryDoors[0];
    g.room = state.room;
    if (door) {
      const cx = door.x + door.w / 2, cy = door.y + door.h / 2;
      let px = cx, py = cy;
      const gap = 36;
      if (door.y <= 5) py = door.y + door.h + gap;
      else if (door.y >= ROOMS[state.room].h - 35) py = door.y - gap;
      else if (door.x <= 5) px = door.x + door.w + gap;
      else if (door.x >= ROOMS[state.room].w - 35) px = door.x - gap;
      g.x = px; g.y = py;
    } else {
      g.x = p.x; g.y = p.y;
    }
    g.path = [];
    return;
  }

  if (g.room !== state.room) return;

  const distToPlayer = Math.hypot(p.x - g.x, p.y - g.y);
  if (distToPlayer <= 42) {
    g.path = [];
    g.dir = Math.atan2(p.y - g.y, p.x - g.x);
    return;
  }

  g.repathTimer = (g.repathTimer || 0) - dt;
  if (g.repathTimer <= 0 || !g.path || g.path.length === 0) {
    g.repathTimer = 0.45;
    g.path = findPathInRoom(g.room, g.x, g.y, p.x, p.y);
    if (g.path.length === 0) g.path = [{ x: p.x, y: p.y }];
  }

  const followSpeed = PLAYER_SPEED * 0.85;
  const node = g.path[0];
  if (!node) return;
  const dx = node.x - g.x, dy = node.y - g.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    g.x = node.x; g.y = node.y;
    g.path.shift();
    return;
  }
  g.dir = Math.atan2(dy, dx);
  const move = Math.min(followSpeed * dt, d);
  g.x += (dx / d) * move;
  g.y += (dy / d) * move;
  g.walkTime += dt * 14;
}

function startGuestDoorTransition(g, door, targetRoom, cb) {
  const targetDoors = getDoorList(targetRoom);
  let targetDoor = targetDoors.find(d => d.target === g.room) || targetDoors[0];
  g.transition = {
    doorFrom: door,
    doorTo: targetDoor,
    toRoom: targetRoom,
    startedAt: state.gameTime,
    duration: DOOR_ANIM_DURATION,
    onDone: cb
  };
}

function updateGuestTransition(g) {
  const t = g.transition;
  const elapsed = state.gameTime - t.startedAt;
  const half = t.duration / 2;
  if (elapsed < half) {
    t.doorFrom.open = Math.min(1, elapsed / (half * 0.5));
    const cx = t.doorFrom.x + t.doorFrom.w / 2;
    const cy = t.doorFrom.y + t.doorFrom.h / 2;
    g.x += (cx - g.x) * 0.15;
    g.y += (cy - g.y) * 0.15;
  } else if (elapsed < t.duration) {
    t.doorFrom.open = Math.max(0, 1 - (elapsed - half) / (half * 0.5));
    const cx = t.doorFrom.x + t.doorFrom.w / 2;
    const cy = t.doorFrom.y + t.doorFrom.h / 2;
    g.x += (cx - g.x) * 0.2;
    g.y += (cy - g.y) * 0.2;
  } else {
    g.room = t.toRoom;
    const d = t.doorTo;
    if (d) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      let px = cx, py = cy;
      const gap = 36;
      if (d.y <= 5) py = d.y + d.h + gap;
      else if (d.y >= ROOMS[t.toRoom].h - 35) py = d.y - gap;
      else if (d.x <= 5) px = d.x + d.w + gap;
      else if (d.x >= ROOMS[t.toRoom].w - 35) px = d.x - gap;
      g.x = px;
      g.y = py;
    }
    g.path = [];
    g.target = null;
    g.transition = null;
    if (t.onDone) t.onDone();
    return true;
  }
  return false;
}

function moveGuest(g, dt, onArrive) {
  if (!g.path || g.path.length === 0) { if (onArrive) onArrive(); return; }
  const node = g.path[0];
  const dx = node.x - g.x, dy = node.y - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) {
    g.x = node.x; g.y = node.y;
    g.path.shift();
    if (g.path.length === 0 && onArrive) onArrive();
    return;
  }
  g.dir = Math.atan2(dy, dx);
  const move = Math.min(g.speed * dt, dist);
  g.x += (dx / dist) * move;
  g.y += (dy / dist) * move;
  g.walkTime += dt * 12;
}

// ====== ОБНОВЛЕНИЕ ИГРОКА (дверной переход) ======
function updatePlayerTransition(dt) {
  const p = state.player;
  if (!p.transition) return;
  const t = p.transition;
  const elapsed = state.gameTime - t.startedAt;
  const half = t.duration / 2;
  if (elapsed < half) {
    t.doorFrom.open = Math.min(1, elapsed / (half * 0.5));
    const cx = t.doorFrom.x + t.doorFrom.w / 2;
    const cy = t.doorFrom.y + t.doorFrom.h / 2;
    p.x += (cx - p.x) * 0.15;
    p.y += (cy - p.y) * 0.15;
  } else if (elapsed < t.duration) {
    t.doorFrom.open = Math.max(0, 1 - (elapsed - half) / (half * 0.5));
    const cx = t.doorFrom.x + t.doorFrom.w / 2;
    const cy = t.doorFrom.y + t.doorFrom.h / 2;
    p.x += (cx - p.x) * 0.2;
    p.y += (cy - p.y) * 0.2;
  } else {
    state.room = t.toRoom;
    resizeCanvas();
    spawnPlayer(true);
    p.transition = null;
    if (window.BanyaOnline && window.BanyaOnline.ready && typeof window.BanyaOnline.sync === 'function') {
      window.BanyaOnline.sync(state.player);
      if (typeof window.BanyaOnline.notifyRoomChange === 'function') {
        window.BanyaOnline.notifyRoomChange(state.room, state.player);
      }
    }
  }
}

// ====== КОШКА ======
function spawnHearts(x, y, count) {
  for (let i = 0; i < count; i++) {
    state.cat.hearts.push({
      x: x + (Math.random() - 0.5) * 30, y: y - 10 - Math.random() * 10,
      vy: -18 - Math.random() * 14, vx: (Math.random() - 0.5) * 10,
      life: 1.4 + Math.random() * 0.6, age: 0
    });
  }
}
function updateCat(dt) {
  const c = state.cat;
  if (!c.initialized) return;
  for (let i = c.hearts.length - 1; i >= 0; i--) {
    const h = c.hearts[i];
    h.age += dt; h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 8 * dt;
    if (h.age >= h.life) c.hearts.splice(i, 1);
  }
  const now = performance.now();
  if (c.action === 'being_petted') {
    if (now >= c.actionUntil) { c.action = 'idle'; c.wanderUntil = now + CAT_WANDER_MIN + Math.random() * (CAT_WANDER_MAX - CAT_WANDER_MIN); }
    return;
  }
  if (c.action === 'eating') {
    if (now >= c.actionUntil) { c.eatFish = false; c.action = 'idle'; c.wanderUntil = now + CAT_WANDER_MIN + Math.random() * (CAT_WANDER_MAX - CAT_WANDER_MIN); }
    return;
  }
  if (c.action === 'sleeping') {
    if (now >= c.sleepUntil) { c.action = 'idle'; c.wanderUntil = now + CAT_WANDER_MIN + Math.random() * (CAT_WANDER_MAX - CAT_WANDER_MIN); }
    return;
  }
  if (c.action === 'walking') {
    if (now >= c.wanderUntil) {
      const rug = ROOMS.lobby.catRug;
      const tx = rug.x + rug.w / 2, ty = rug.y + rug.h / 2;
      if (Math.hypot(c.x - tx, c.y - ty) < 6) {
        c.x = tx; c.y = ty; c.action = 'sleeping'; c.path = []; c.target = null;
        c.sleepUntil = now + CAT_SLEEP_MIN + Math.random() * (CAT_SLEEP_MAX - CAT_SLEEP_MIN);
      } else {
        if (!c.target || c.target.kind !== 'rug') {
          c.target = { x: tx, y: ty, kind: 'rug' };
          c.path = findPathInRoom('lobby', c.x, c.y, tx, ty);
          if (c.path.length === 0) c.path = [{ x: tx, y: ty }];
        }
        followCatPath(dt);
      }
      return;
    }
    if (!c.target || c.path.length === 0) pickCatWanderTarget();
    followCatPath(dt);
    return;
  }
  if (c.action === 'idle') {
    if (now >= c.wanderUntil) {
      const rug = ROOMS.lobby.catRug;
      c.target = { x: rug.x + rug.w / 2, y: rug.y + rug.h / 2, kind: 'rug' };
      c.path = findPathInRoom('lobby', c.x, c.y, c.target.x, c.target.y);
      if (c.path.length === 0) c.path = [{ x: c.target.x, y: c.target.y }];
      c.action = 'walking';
      return;
    }
    if (!c.nextMoveAt || now >= c.nextMoveAt) {
      pickCatWanderTarget();
      c.action = 'walking';
      c.nextMoveAt = now + 200 + Math.random() * 800;
    }
    return;
  }
}
function pickCatWanderTarget() {
  const c = state.cat;
  const room = ROOMS.lobby;
  let tries = 0;
  while (tries++ < 40) {
    const tx = 30 + Math.random() * (room.w - 60);
    const ty = 30 + Math.random() * (room.h - 60);
    if (roomBlockedAt('lobby', tx, ty, 12)) continue;
    const path = findPathInRoom('lobby', c.x, c.y, tx, ty);
    if (path.length > 0) {
      c.target = { x: tx, y: ty, kind: 'wander' };
      c.path = path; c.stuckTimer = 0; return;
    }
  }
  c.path = []; c.target = null;
}
function followCatPath(dt) {
  const c = state.cat;
  if (c.path.length === 0) { c.action = c.target && c.target.kind === 'rug' ? 'walking' : 'idle'; return; }
  const node = c.path[0];
  const dx = node.x - c.x, dy = node.y - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    c.x = node.x; c.y = node.y; c.path.shift();
    if (c.path.length === 0) {
      if (c.target && c.target.kind === 'rug') {
        c.action = 'sleeping';
        c.sleepUntil = performance.now() + CAT_SLEEP_MIN + Math.random() * (CAT_SLEEP_MAX - CAT_SLEEP_MIN);
        c.target = null;
      } else {
        c.action = 'idle';
        c.nextMoveAt = performance.now() + 300 + Math.random() * 1200;
        c.target = null;
      }
    }
    return;
  }
  c.dir = Math.atan2(dy, dx);
  const move = Math.min(CAT_SPEED * dt, dist);
  c.x += (dx / dist) * move;
  c.y += (dy / dist) * move;
}

// ====== ВЗАИМОДЕЙСТВИЕ ИГРОКА ======
function getEntrySide(px, py, obj) {
  const cx = obj.x + obj.w / 2, cy = obj.y + obj.h / 2;
  const dx = px - cx, dy = py - cy;
  const normX = dx / (obj.w / 2 + 1);
  const normY = dy / (obj.h / 2 + 1);
  if (Math.abs(normX) > Math.abs(normY)) return normX < 0 ? 'left' : 'right';
  return normY < 0 ? 'top' : 'bottom';
}

function getLyingPose(obj, side) {
  const cx = obj.x + obj.w / 2;
  const cy = obj.y + obj.h / 2;
  if (state.room === 'steam') {
    return { x: cx, y: cy, drawMode: 'horizontal', headToSide: (side === 'left' || side === 'top') ? 'right' : 'left' };
  }
  if (state.room === 'lobby') {
    return { x: cx, y: cy, drawMode: 'vertical', headToSide: 'top' };
  }
  return { x: cx, y: cy, drawMode: 'horizontal', headToSide: 'left' };
}

function getSittingPose(obj, side) {
  const inset = 4;
  let x, y;
  switch (side) {
    case 'left': x = obj.x + inset; y = obj.y + obj.h / 2; break;
    case 'right': x = obj.x + obj.w - inset; y = obj.y + obj.h / 2; break;
    case 'top': x = obj.x + obj.w / 2; y = obj.y + inset; break;
    case 'bottom': x = obj.x + obj.w / 2; y = obj.y + obj.h - inset; break;
    default: x = obj.x + obj.w / 2; y = obj.y + obj.h - inset;
  }
  let faceDir;
  switch (side) {
    case 'left': faceDir = 0; break;
    case 'right': faceDir = Math.PI; break;
    case 'top': faceDir = Math.PI / 2; break;
    case 'bottom': faceDir = -Math.PI / 2; break;
    default: faceDir = Math.PI;
  }
  return { x, y, dir: faceDir };
}

function getStandPosition(obj, side) {
  const gap = 42;
  let pos;
  switch (side) {
    case 'left': pos = { x: obj.x - gap, y: obj.y + obj.h / 2 }; break;
    case 'right': pos = { x: obj.x + obj.w + gap, y: obj.y + obj.h / 2 }; break;
    case 'top': pos = { x: obj.x + obj.w / 2, y: obj.y - gap }; break;
    case 'bottom': pos = { x: obj.x + obj.w / 2, y: obj.y + obj.h + gap }; break;
    default: pos = { x: obj.x + obj.w / 2, y: obj.y + obj.h + gap };
  }
  const room = ROOMS[state.room];
  const free = findNearestFreePoint(state.room, pos.x, pos.y, 15);
  pos.x = Math.max(20, Math.min(room.w - 20, free.x));
  pos.y = Math.max(20, Math.min(room.h - 20, free.y));
  return pos;
}

function updateGuestTableChat(g, now) {
  if (!g.sitSeatId || !SEAT_META[g.sitSeatId]) return;
  const mySeat = SEAT_META[g.sitSeatId];
  const partnerAtTable = state.guests.find(other => {
    if (other.id === g.id || other.room !== 'guests') return false;
    if (!other.sitSeatId || !SEAT_META[other.sitSeatId]) return false;
    if (other.action !== 'sitting_eating' && other.action !== 'sitting_eating2' && other.action !== 'waiting_on_seat') return false;
    return SEAT_META[other.sitSeatId].tableGroup === mySeat.tableGroup;
  });
  if (!partnerAtTable) return;
  if (now >= (g.nextChatAt || 0)) {
    g.chatBubbleUntil = now + 2000 + Math.random() * 1000;
    g.nextChatAt = now + 3800 + Math.random() * 4200;
  }
}

function triggerWaterEnergyBoost(label) {
  const p = state.player;
  const now = state.gameTime;
  if (now < p.waterCooldownUntil) {
    const leftSec = Math.ceil((p.waterCooldownUntil - now) / 1000);
    sayPlayer(`${label}: повторно без энергии (откат ${leftSec}с)`, 2200);
    return;
  }
  p.waterCooldownUntil = now + WATER_ENERGY_COOLDOWN;
  state.energy = Math.min(100, state.energy + WATER_ENERGY_BONUS);
  updateUI();
  sayPlayer(`${label}: +${WATER_ENERGY_BONUS} энергии! 💧`, 2400);
  addFloatingText('shower', p.x, p.y - 35, `+${WATER_ENERGY_BONUS} Энергии`, '#4fc3f7');
}

function handleInteract(target, buttonKind) {
  const p = state.player;
  const now = state.gameTime;

  if (target.type === 'stove') {
    if (state.steamThrowCount >= 5) {
      sayPlayer('Парку уже на максимуме (5/5)!', 2000);
      return;
    }
    if (state.energy < 2) {
      sayPlayer('Устал! Нужно перекусить или отдохнуть.', 2000);
      return;
    }
    state.energy = Math.max(0, state.energy - 2);
    state.steamThrowCount = Math.min(5, (state.steamThrowCount || 0) + 1);
    state.lastSteamDropTime = now;
    updateUI();
    sayPlayer(`Поддал парку! (${state.steamThrowCount}/5)`, 2400);
    const room = ROOMS['steam'];
    if (room && room.stove) {
      addFloatingText('steam', room.stove.x + room.stove.w / 2, room.stove.y - 15, `Поддал парку! (${state.steamThrowCount}/5)`, '#ffffff');
    }
    updateActionButton();
    return;
  }

  if (target.type === 'exitShowerActivity') {
    const obj = p.activeShowerZone || p.activeToilet;
    if (obj && obj.occupiedBy === 'player') obj.occupiedBy = null;
    if (obj) {
      const side = obj.type === 'toilet' ? 'bottom' : (obj.type === 'shower' ? 'right' : (p.restEntrySide || 'top'));
      const stand = getStandPosition(obj, side);
      p.x = stand.x; p.y = stand.y;
    }
    p.action = 'idle';
    p.activeShowerZone = null;
    p.activeToilet = null;
    p.restEntrySide = null;
    updateActionButton();
    return;
  }

  if (target.type === 'waterZone') {
    const obj = target.obj;
    p.restEntrySide = obj ? getEntrySide(p.x, p.y, obj) : 'top';
    triggerWaterEnergyBoost(target.label || 'Вода');
    if (target.zoneKind === 'pool' && obj) {
      p.action = 'swimming';
      p.activeShowerZone = obj;
      p.x = obj.x + obj.w / 2;
      p.y = obj.y + obj.h / 2;
    } else if (target.zoneKind === 'font' && obj) {
      p.action = 'in_font';
      p.activeShowerZone = obj;
      p.x = obj.x + obj.w / 2;
      p.y = obj.y + obj.h / 2;
      p.dir = Math.PI / 2;
    } else if (target.zoneKind === 'shower' && obj) {
      if (obj.occupiedBy && obj.occupiedBy !== 'player') {
        sayPlayer('Кабинка занята гостем!', 1800);
        return;
      }
      obj.occupiedBy = 'player';
      p.action = 'showering';
      p.activeShowerZone = obj;
      p.x = obj.x + obj.w / 2;
      p.y = obj.y + obj.h / 2 + 4;
      p.dir = 0;
    }
    updateActionButton();
    return;
  }

  if (target.type === 'toilet') {
    const wc = target.obj;
    if (!wc) return;
    if (wc.occupiedBy && wc.occupiedBy !== 'player') {
      sayPlayer('Занято!', 1600);
      return;
    }
    wc.occupiedBy = 'player';
    p.activeToilet = wc;
    p.action = 'in_toilet';
    p.x = wc.x + wc.w / 2;
    p.y = wc.y + wc.h / 2;
    updateActionButton();
    return;
  }

  if (target.type === 'broomBox') {
    if (p.broomState === 'none') {
      p.broomState = 'dry';
      sayPlayer('Взял дубовые веники 🌿', 2200);
    } else if (p.broomState === 'used') {
      sayPlayer('Сначала выкину старые веники в мусорку', 2400);
    } else {
      sayPlayer('Веники уже в руках!', 1800);
    }
    updateActionButton();
    return;
  }

  if (target.type === 'trashBin') {
    if (p.broomState !== 'none') {
      p.broomState = 'none';
      sayPlayer('Выкинул веники в мусорку 🗑️', 2200);
    }
    updateActionButton();
    return;
  }

  if (target.type === 'faucet') {
    if (state.faucet.state === 'empty' && p.broomState === 'dry') {
      p.broomState = 'none';
      state.faucet.state = 'soaking';
      state.faucet.soakStartTime = now;
      sayPlayer('Положил веники запариваться! Иду за гостем', 2600);
    } else if (state.faucet.state === 'ready' && p.broomState === 'none') {
      state.faucet.state = 'empty';
      p.broomState = 'wet';
      sayPlayer('Взял горячие запаренные веники! 🔥🌿', 2400);
    }
    updateActionButton();
    return;
  }

  if (target.type === 'guest') {
    const g = target.guest;
    if (!g) return;
    const myId = window.BanyaOnline && window.BanyaOnline.ready ? window.BanyaOnline.myId : null;
    if (g.busyBy && g.busyBy !== myId) {
      sayPlayer('Этот гость уже занят другим банщиком!', 2400);
      return;
    }
    
    // Блокируем гостя на сервере
    if (window.BanyaOnline && typeof window.BanyaOnline.lockGuest === 'function') {
      window.BanyaOnline.lockGuest(g.id);
    }
    g.busyBy = myId;

    const partner = getPartnerGuest(g);

    if (target.subType === 'offer') {
      sayPlayer(partner ? 'Не хотите попариться вместе?' : 'Не хотите попариться?', 2400);
      const wants = Math.random() < 0.75;
      if (!wants) {
        g.offerCooldownUntil = now + 60000;
        if (partner) partner.offerCooldownUntil = now + 60000;
        sayGuest(g, 'Не хочу', 2600);
      } else {
        if (g.sitSeatId) standGuestUpFromSeat(g);
        g.path = []; g.target = null;
        g.dialogState = 'talking';
        g.dialogStep = 1;
        g.dialogNextStepAt = now + 1800;
        sayGuest(g, partner ? 'Да, давай вдвоём!' : 'Да, давай!', 2400);

        if (partner) {
          if (partner.sitSeatId) standGuestUpFromSeat(partner);
          partner.path = []; partner.target = null;
          partner.dialogState = 'talking';
          partner.dialogStep = 99;
          sayGuest(partner, 'Да, пойдём!', 2400);
        }
      }
      updateActionButton();
      return;
    }

    if (target.subType === 'readyCheck') {
      sayPlayer('Вы готовы?', 2200);
      sayGuest(g, 'Да!', 2400);
      if (g.sitSeatId) standGuestUpFromSeat(g);
      g.dialogState = 'following_player';
      g.action = 'following';
      g.path = []; g.target = null;

      if (partner && partner.dialogState === 'waiting_for_player') {
        sayGuest(partner, 'Идём!', 2400);
        if (partner.sitSeatId) standGuestUpFromSeat(partner);
        partner.dialogState = 'following_player';
        partner.action = 'following';
        partner.path = []; partner.target = null;
      }

      state.steamSession.active = true;
      state.steamSession.guestId = g.id;
      state.steamSession.partnerId = partner ? partner.id : null;
      state.steamSession.phase = 'waiting_lie';
      state.steamSession.zoneIndex = 0;
      state.steamSession.isStroking = false;
      updateActionButton();
      return;
    }
  }

  if (target.type === 'steamCommandLie') {
    const g = state.guests.find(x => x.id === state.steamSession.guestId);
    const partner = state.steamSession.partnerId ? state.guests.find(x => x.id === state.steamSession.partnerId) : null;
    const benches = ROOMS.steam.benches;
    const mainBench = benches[1];
    if (g && mainBench) {
      sayPlayer('Ложитесь на лавку!', 2200);
      sayGuest(g, 'С удовольствием!', 2200);
      g.dialogState = 'lying_on_bench';
      g.action = 'lying_bench';
      g.clothed = false;
      g.x = mainBench.x + mainBench.w / 2;
      g.y = mainBench.y + mainBench.h / 2;
      g.path = [];

      if (partner) {
        const sideBench = benches[0] || benches[2];
        sayGuest(partner, 'Я рядом прилягу погреться!', 2400);
        partner.dialogState = 'lying_on_bench';
        partner.action = 'lying_bench';
        partner.clothed = false;
        partner.x = sideBench.x + sideBench.w / 2;
        partner.y = sideBench.y + sideBench.h / 2;
        partner.path = [];
      }

      state.steamSession.phase = 'lying';
      state.steamSession.zoneIndex = 0;
      state.steamSession.isStroking = false;
    }
    updateActionButton();
    return;
  }

  if (target.type === 'steamCommandFinish') {
    const g = state.guests.find(x => x.id === state.steamSession.guestId);
    const partner = state.steamSession.partnerId ? state.guests.find(x => x.id === state.steamSession.partnerId) : null;
    const mainBench = ROOMS.steam.benches[1];
    sayPlayer('Парение закончили! С лёгким паром!', 2600);
    if (p.broomState === 'wet') p.broomState = 'used';

    if (g) {
      if (window.BanyaOnline && typeof window.BanyaOnline.unlockGuest === 'function') {
        window.BanyaOnline.unlockGuest(g.id);
      }
      g.busyBy = null;
    }
    if (partner) {
      if (window.BanyaOnline && typeof window.BanyaOnline.unlockGuest === 'function') {
        window.BanyaOnline.unlockGuest(partner.id);
      }
      partner.busyBy = null;
    }

    if (g && mainBench) {
      sayGuest(g, 'Спасибо, классный пар!', 2800);
      const stand = getStandPosition(mainBench, 'bottom');
      g.x = stand.x; g.y = stand.y;
      g.visitedSteam = true;
      g.dialogState = 'done_steaming';
      g.action = 'walking_to_corridor_for_shower';
      g.path = []; g.target = null;
    }
    if (partner) {
      const sideBench = ROOMS.steam.benches[0];
      const pStand = getStandPosition(sideBench, 'bottom');
      partner.x = pStand.x; partner.y = pStand.y;
      partner.visitedSteam = true;
      partner.dialogState = 'done_steaming';
      partner.action = 'walking_to_corridor_for_shower';
      partner.path = []; partner.target = null;
    }

    state.pendingRewards.push({ atTime: now + 10000, amount: partner ? 4 : 2 });

    state.steamSession.active = false;
    state.steamSession.guestId = null;
    state.steamSession.partnerId = null;
    state.steamSession.phase = 'none';
    state.steamSession.zoneIndex = 0;
    state.steamSession.isStroking = false;
    state.steamSession.zoneCirclesScreen = [];
    updateActionButton();
    return;
  }

  if (target.type === 'cat') {
    if (buttonKind === 'primary') {
      state.cat.action = 'being_petted';
      state.cat.actionUntil = performance.now() + CAT_PET_DURATION;
      state.cat.path = []; state.cat.target = null;
      spawnHearts(state.cat.x, state.cat.y, 6);
    } else {
      state.cat.action = 'eating';
      state.cat.actionUntil = performance.now() + CAT_FEED_DURATION;
      state.cat.path = []; state.cat.target = null;
      state.cat.eatFish = true;
      spawnHearts(state.cat.x, state.cat.y, 8);
    }
    return;
  }

  if (target.type === 'bed') {
    if (p.action === 'lying') {
      const stand = getStandPosition(target.bed, p.restEntrySide || 'right');
      p.x = stand.x; p.y = stand.y; p.action = 'idle'; p.lyingBed = null; p.restEntrySide = null;
    } else {
      const side = getEntrySide(p.x, p.y, target.bed);
      p.restEntrySide = side;
      p.action = 'lying'; p.lyingBed = target.bed;
      const pose = getLyingPose(target.bed, side);
      p.x = pose.x; p.y = pose.y;
      p.lastLyingMode = pose.drawMode;
      p.lastHeadSide = pose.headToSide;
    }
  } else if (target.type === 'sofa' || target.type === 'shelf' || target.type === 'bench') {
    const obj = target.sofa || target.shelf || target.bench;
    const side = (p.action === 'lying' || p.action === 'sitting') ? (p.restEntrySide || getEntrySide(p.x, p.y, obj)) : getEntrySide(p.x, p.y, obj);
    if (p.action === 'lying' || p.action === 'sitting') {
      if (buttonKind === 'primary') {
        const stand = getStandPosition(obj, side);
        p.x = stand.x; p.y = stand.y; p.action = 'idle'; p.lyingBed = null; p.restEntrySide = null;
      }
    } else {
      p.restEntrySide = side;
      if (buttonKind === 'primary') {
        p.action = 'lying'; p.lyingBed = obj;
        const pose = getLyingPose(obj, side);
        p.x = pose.x; p.y = pose.y;
        p.lastLyingMode = pose.drawMode;
        p.lastHeadSide = pose.headToSide;
      } else {
        p.action = 'sitting'; p.lyingBed = obj;
        const pose = getSittingPose(obj, side);
        p.x = pose.x; p.y = pose.y; p.dir = pose.dir;
      }
    }
  } else if (target.type === 'diningSofa' || target.type === 'armchair') {
    const obj = target.sofa || target.armchair;
    const side = (p.action === 'sitting') ? (p.restEntrySide || getEntrySide(p.x, p.y, obj)) : getEntrySide(p.x, p.y, obj);
    if (p.action === 'sitting' || p.action === 'lying') {
      if (buttonKind === 'primary') {
        const stand = getStandPosition(obj, side);
        p.x = stand.x; p.y = stand.y; p.action = 'idle'; p.lyingBed = null; p.restEntrySide = null;
      }
    } else {
      p.restEntrySide = side;
      p.action = 'sitting'; p.lyingBed = obj;
      const pose = getSittingPose(obj, side);
      p.x = pose.x; p.y = pose.y; p.dir = pose.dir;
    }
  } else if (target.type === 'table') {
    if (p.action === 'eating') return;
    openFoodMenu();
  } else if (target.type === 'wardrobe') {
    state.screen = 'wardrobe';
    wardrobeScreen.style.display = 'flex';
    actionBtn.style.display = 'none';
    actionBtn2.style.display = 'none';
    refreshWardrobeItems();
    showTabsView();
  } else if (target.type === 'door') {
    const room = ROOMS[state.room];
    let door = null;
    for (const key in room) {
      const obj = room[key];
      if (obj && obj.target === target.target && obj.x !== undefined && obj.w !== undefined) { door = obj; break; }
    }
    if (door) {
      const targetDoors = getDoorList(target.target);
      const targetDoor = targetDoors.find(d => d.target === state.room) || targetDoors[0];
      state.player.transition = {
        doorFrom: door, doorTo: targetDoor, toRoom: target.target,
        startedAt: state.gameTime, duration: DOOR_ANIM_DURATION
      };
    }
  }
  updateActionButton();
}

function updateActionButton() {
  const target = state.interactTarget;
  actionBtn.style.display = 'none';
  actionBtn2.style.display = 'none';
  if (!target) return;

  if (target.type === 'exitShowerActivity') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = target.btnText || 'Выйти';
  } else if (target.type === 'waterZone') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = target.btnText || 'Освежиться';
  } else if (target.type === 'toilet') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = target.btnText || 'Зайти в туалет';
  } else if (target.type === 'broomBox') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = 'Взять веники 🌿';
  } else if (target.type === 'trashBin') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = 'Выкинуть веники 🗑️';
  } else if (target.type === 'stove') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = 'Добавить парку';
  } else if (target.type === 'faucet') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = target.label;
  } else if (target.type === 'guest') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = target.subType === 'offer' ? 'Предложить попариться' : 'Вы готовы?';
  } else if (target.type === 'steamCommandLie') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = 'Ложитесь';
  } else if (target.type === 'steamCommandFinish') {
    actionBtn.style.display = 'block';
    actionBtn.textContent = 'Парение закончили';
  } else if (target.type === 'cat') {
    const busy = (state.cat.action === 'eating' || state.cat.action === 'being_petted');
    if (busy) return;
    actionBtn.style.display = 'block'; actionBtn.textContent = 'Погладить';
    actionBtn2.style.display = 'block'; actionBtn2.textContent = 'Покормить';
  } else if (target.type === 'bed') {
    actionBtn.style.display = 'block'; actionBtn.textContent = state.player.action === 'lying' ? 'Встать' : 'Лечь';
  } else if (target.type === 'sofa' || target.type === 'shelf' || target.type === 'bench') {
    const resting = (state.player.action === 'lying' || state.player.action === 'sitting');
    if (resting) { actionBtn.style.display = 'block'; actionBtn.textContent = 'Встать'; }
    else { actionBtn.style.display = 'block'; actionBtn.textContent = 'Лечь'; actionBtn2.style.display = 'block'; actionBtn2.textContent = 'Сесть'; }
  } else if (target.type === 'diningSofa' || target.type === 'armchair') {
    const resting = state.player.action === 'sitting' || state.player.action === 'lying';
    if (resting) { actionBtn.style.display = 'block'; actionBtn.textContent = 'Встать'; }
    else { actionBtn.style.display = 'block'; actionBtn.textContent = 'Сесть'; }
  } else if (target.type === 'table') { actionBtn.style.display = 'block'; actionBtn.textContent = 'Покушать'; }
  else if (target.type === 'wardrobe') { actionBtn.style.display = 'block'; actionBtn.textContent = 'Открыть шкаф'; }
  else if (target.type === 'door') {
    actionBtn.style.display = 'block';
    if (target.target === 'corridor') actionBtn.textContent = 'В коридор';
    else if (target.target === 'lobby') actionBtn.textContent = 'В Комнату отдыха';
    else if (target.target === 'steam') actionBtn.textContent = 'В Парную';
    else if (target.target === 'guests') actionBtn.textContent = 'В Зал';
    else if (target.target === 'shower') actionBtn.textContent = 'В Душевую';
  }
}

function isClose(p, obj, extra) {
  const ex = extra === undefined ? TOUCH_RADIUS : extra;
  const cx = Math.max(obj.x, Math.min(p.x, obj.x + obj.w));
  const cy = Math.max(obj.y, Math.min(p.y, obj.y + obj.h));
  return Math.hypot(p.x - cx, p.y - cy) < ex;
}
function isCloseToCat(p, c, extra) { return Math.hypot(p.x - c.x, p.y - c.y) < extra; }

function findInteractTarget() {
  if (state.screen !== 'game') return null;
  const p = state.player;
  if (p.action === 'eating' || p.transition || state.steamSession.isStroking) return null;
  const room = ROOMS[state.room];
  const now = state.gameTime;

  if ((p.action === 'lying' || p.action === 'sitting') && p.lyingBed) {
    const bed = p.lyingBed;
    if (bed.type === 'sofa') return { type: 'sofa', sofa: bed };
    if (bed.type === 'bed') return { type: 'bed', bed };
    if (bed.level) return { type: 'shelf', shelf: bed };
    if (bed.type === 'bench') return { type: 'bench', bench: bed };
    if (bed.type === 'diningSofa') return { type: 'diningSofa', sofa: bed };
    if (bed.type === 'armchair') return { type: 'armchair', armchair: bed };
  }

  if (p.action === 'swimming') {
    return { type: 'exitShowerActivity', btnText: 'Выйти из бассейна' };
  }
  if (p.action === 'in_font') {
    return { type: 'exitShowerActivity', btnText: 'Выйти из купели' };
  }
  if (p.action === 'showering') {
    return { type: 'exitShowerActivity', btnText: 'Выйти из душа' };
  }
  if (p.action === 'in_toilet') {
    return { type: 'exitShowerActivity', btnText: 'Выйти из туалета' };
  }

  // Душевая: бассейн, купель, 4 душа и 2 туалета (повторно можно без энергии)
  if (state.room === 'shower') {
    const canEnergy = now >= p.waterCooldownUntil;
    const eTag = canEnergy ? ' (+10⚡)' : '';
    if (room.pool && isClose(p, room.pool, TOUCH_RADIUS + 8)) {
      return { type: 'waterZone', zoneKind: 'pool', obj: room.pool, label: 'Бассейн', btnText: `Поплавать${eTag}` };
    }
    if (room.font && isClose(p, room.font, TOUCH_RADIUS + 8)) {
      return { type: 'waterZone', zoneKind: 'font', obj: room.font, label: 'Купель', btnText: `Окунуться в купель${eTag}` };
    }
    for (const sh of (room.showers || [])) {
      if (!sh.occupiedBy && isClose(p, sh, TOUCH_RADIUS + 8)) {
        return { type: 'waterZone', zoneKind: 'shower', obj: sh, label: sh.label, btnText: `Принять ${sh.label}${eTag}` };
      }
    }
    for (const wc of (room.toilets || [])) {
      if (!wc.occupiedBy && isClose(p, wc, TOUCH_RADIUS + 8)) {
        return { type: 'toilet', obj: wc, btnText: `Зайти в ${wc.label}` };
      }
    }
  }

  if (state.room === 'steam') {
    if (room.stove && isClose(p, room.stove, TOUCH_RADIUS + 12)) {
      return { type: 'stove', label: 'Добавить парку' };
    }
    if (room.faucet && isClose(p, room.faucet, TOUCH_RADIUS + 12)) {
      if (state.faucet.state === 'empty' && p.broomState === 'dry') {
        return { type: 'faucet', label: 'Запарить веник' };
      } else if (state.faucet.state === 'ready' && p.broomState === 'none') {
        return { type: 'faucet', label: 'Взять запаренный веник' };
      }
    }
  }

  if (state.room === 'lobby') {
    if (room.broomBox && isClose(p, room.broomBox, TOUCH_RADIUS + 6) && p.broomState !== 'dry' && p.broomState !== 'wet') {
      return { type: 'broomBox' };
    }
    if (room.trashBin && isClose(p, room.trashBin, TOUCH_RADIUS + 6) && p.broomState !== 'none') {
      return { type: 'trashBin' };
    }
  }

  if (state.room === 'steam' && state.steamSession.active && room.bench) {
    const g = state.guests.find(x => x.id === state.steamSession.guestId);
    if (g && g.room === 'steam') {
      if (state.steamSession.phase === 'waiting_lie' && isClose(p, room.bench, TOUCH_RADIUS + 20) && Math.hypot(g.x - p.x, g.y - p.y) < 90) {
        return { type: 'steamCommandLie' };
      }
      if (state.steamSession.phase === 'done' && isClose(p, room.bench, TOUCH_RADIUS + 20)) {
        return { type: 'steamCommandFinish' };
      }
    }
  }

  let nearestGuest = null;
  let nearestDist = 48;
  for (const g of state.guests) {
    if (g.room !== state.room) continue;
    if (g.action === 'gone' || g.action === 'walking_to_exit' || g.transition) continue;
    const d = Math.hypot(p.x - g.x, p.y - g.y);
    if (d < nearestDist) {
      if (g.dialogState === 'waiting_for_player') {
        nearestDist = d;
        nearestGuest = { type: 'guest', subType: 'readyCheck', guest: g };
      } else if (g.dialogState === 'none' && !state.steamSession.active && now >= g.offerCooldownUntil && state.room === 'guests') {
        nearestDist = d;
        nearestGuest = { type: 'guest', subType: 'offer', guest: g };
      }
    }
  }
  if (nearestGuest) return nearestGuest;

  if (state.room === 'lobby') {
    if (state.cat.initialized && isCloseToCat(p, state.cat, CAT_TOUCH_RADIUS)) return { type: 'cat' };
    for (const bed of room.beds) if (isClose(p, bed, TOUCH_RADIUS + 5)) return { type: 'bed', bed };
    if (room.sofa && isClose(p, room.sofa, TOUCH_RADIUS + 5)) return { type: 'sofa', sofa: room.sofa };
    if (isClose(p, room.table, TOUCH_RADIUS)) return { type: 'table' };
    if (isClose(p, room.wardrobe, TOUCH_RADIUS)) return { type: 'wardrobe' };
  }
  if (state.room === 'steam') {
    for (const shelf of room.shelves) if (isClose(p, shelf, TOUCH_RADIUS)) return { type: 'shelf', shelf };
    for (const b of (room.benches || [])) {
      if (!state.steamSession.active && isClose(p, b, TOUCH_RADIUS)) return { type: 'bench', bench: b };
    }
  }
  if (state.room === 'guests') {
    for (const sofa of room.diningSofas) if (isClose(p, sofa, TOUCH_RADIUS)) return { type: 'diningSofa', sofa };
    for (const a of room.armchairs) if (isClose(p, a, TOUCH_RADIUS)) return { type: 'armchair', armchair: a };
  }
  for (const key in room) {
    const obj = room[key];
    if (obj && obj.target && obj.target !== 'outside') {
      if (isClose(p, obj, TOUCH_RADIUS + 5)) return { type: 'door', target: obj.target };
    }
  }
  return null;
}

function checkCollision(newX, newY) {
  const r = 15;
  const room = ROOMS[state.room];
  if (newX < r || newX > room.w - r || newY < r || newY > room.h - r) return true;
  if (state.room === 'lobby') {
    const obstacles = [room.table, room.wardrobe, room.sofa, room.broomBox, room.trashBin, ...room.beds].filter(Boolean);
    for (const o of obstacles) if (newX > o.x - r && newX < o.x + o.w + r && newY > o.y - r && newY < o.y + o.h + r) return true;
  }
  if (state.room === 'steam') {
    const obstacles = [...(room.benches || []), room.faucet, room.stove].filter(Boolean);
    for (const o of obstacles) if (newX > o.x - r && newX < o.x + o.w + r && newY > o.y - r && newY < o.y + o.h + r) return true;
  }
  if (state.room === 'shower') {
    const obstacles = [room.pool, room.font, ...(room.showers || []), ...(room.toilets || [])].filter(Boolean);
    for (const o of obstacles) if (newX > o.x - r && newX < o.x + o.w + r && newY > o.y - r && newY < o.y + o.h + r) return true;
  }
  if (state.room === 'guests') {
    const obstacles = [...room.diningSofas, ...room.diningTables, ...room.armchairs, ...room.armchairTables].filter(Boolean);
    for (const o of obstacles) if (newX > o.x - r && newX < o.x + o.w + r && newY > o.y - r && newY < o.y + o.h + r) return true;
    if (room.tree) {
      const cr = room.tree.collisionR || room.tree.r;
      const dx = newX - (room.tree.x + room.tree.r);
      const dy = newY - (room.tree.y + room.tree.r);
      if (Math.hypot(dx, dy) < cr + r) return true;
    }
  }
  return false;
}

// ====== ОБНОВЛЕНИЕ ======
let lastTime = 0;
function update(dt) {
  if (state.screen !== 'login' && state.screen !== 'hat') {
    updateGameTime(dt);
    updateCat(dt);
    updateGuests(dt);
  }

  if (state.screen !== 'game') return;

  const p = state.player;
  const room = ROOMS[state.room];

  updatePlayerTransition(dt);

  // Восстановление энергии при лежании или сидении в Комнате отдыха (+1 каждые 2 секунды)
  if (state.room === 'lobby' && (p.action === 'lying' || p.action === 'sitting')) {
    p.loungeRestAcc = (p.loungeRestAcc || 0) + dt * 1000;
    if (p.loungeRestAcc >= LOUNGE_REST_INTERVAL) {
      const steps = Math.floor(p.loungeRestAcc / LOUNGE_REST_INTERVAL);
      p.loungeRestAcc -= steps * LOUNGE_REST_INTERVAL;
      if (state.energy < 100) {
        state.energy = Math.min(100, state.energy + steps);
        updateUI();
        addFloatingText('lobby', p.x, p.y - 30, `+${steps}⚡`, '#a5d6a7');
      }
    }
  } else {
    p.loungeRestAcc = 0;
  }

  if (state.faucet.state === 'soaking') {
    if (state.gameTime - state.faucet.soakStartTime >= state.faucet.soakDuration) {
      state.faucet.state = 'ready';
    }
  }

  if (state.room === 'steam') {
    if (state.steamThrowCount > 0) {
      if (!state.lastSteamDropTime) {
        state.lastSteamDropTime = state.gameTime;
      } else if (state.gameTime - state.lastSteamDropTime >= 4000) {
        state.steamThrowCount = Math.max(0, state.steamThrowCount - 1);
        state.lastSteamDropTime = state.gameTime;
      }
    } else {
      state.lastSteamDropTime = state.gameTime;
    }

    const fogOpacity = state.steamThrowCount * 0.10; // 0 to 0.50
    // Additional energy drain: +0.15 energy/sec for each level from 1 to 5
    if (state.steamThrowCount > 0 && state.energy > 0) {
      const extraDrain = state.steamThrowCount * 0.15 * dt;
      state.energy = Math.max(0, state.energy - extraDrain);
      updateUI();
    }
  } else {
    state.steamThrowCount = 0;
    state.lastSteamDropTime = 0;
  }

  if (state.room === 'steam' && state.energy > 0) {
    state.energy = Math.max(0, state.energy - STEAM_ENERGY_DRAIN_PER_SEC * dt);
    updateUI();
  }

  const ss = state.steamSession;
  if (ss.active && ss.phase === 'lying' && ss.isStroking) {
    const zone = STEAM_ZONES[ss.zoneIndex];
    if (zone && state.gameTime - ss.strokeStartedAt >= zone.duration) {
      ss.isStroking = false;
      p.whippingZone = null;
      ss.zoneIndex++;
      if (ss.zoneIndex >= STEAM_ZONES.length) {
        ss.phase = 'done';
      }
    }
  }

  if (p.action === 'eating' && performance.now() >= state.eatingUntil) p.action = 'idle';

  if (p.action === 'swimming' && p.activeShowerZone) {
    let dx = 0, dy = 0;
    if (state.joystick.active) { dx = state.joystick.dx; dy = state.joystick.dy; }
    if (state.keys['w'] || state.keys['arrowup']) dy -= 1;
    if (state.keys['s'] || state.keys['arrowdown']) dy += 1;
    if (state.keys['a'] || state.keys['arrowleft']) dx -= 1;
    if (state.keys['d'] || state.keys['arrowright']) dx += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0.1) {
      const pl = p.activeShowerZone;
      const pad = 20;
      p.x = Math.max(pl.x + pad, Math.min(pl.x + pl.w - pad, p.x + (dx / len) * PLAYER_SPEED * 0.72 * dt));
      p.y = Math.max(pl.y + pad, Math.min(pl.y + pl.h - pad, p.y + (dy / len) * PLAYER_SPEED * 0.72 * dt));
      p.dir = Math.atan2(dy, dx);
      state.walkTime += dt * 10;
    }
  } else if (!p.transition && !ss.isStroking && p.action !== 'lying' && p.action !== 'eating' && p.action !== 'sitting' && p.action !== 'in_font' && p.action !== 'showering' && p.action !== 'in_toilet') {
    let dx = 0, dy = 0;
    if (state.joystick.active) { dx = state.joystick.dx; dy = state.joystick.dy; }
    if (state.keys['w'] || state.keys['arrowup']) dy -= 1;
    if (state.keys['s'] || state.keys['arrowdown']) dy += 1;
    if (state.keys['a'] || state.keys['arrowleft']) dx -= 1;
    if (state.keys['d'] || state.keys['arrowright']) dx += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0.1) {
      const moveX = (dx / len) * PLAYER_SPEED * dt;
      const moveY = (dy / len) * PLAYER_SPEED * dt;
      if (!checkCollision(p.x + moveX, p.y)) p.x += moveX;
      if (!checkCollision(p.x, p.y + moveY)) p.y += moveY;
      p.dir = Math.atan2(dy, dx);
      p.action = 'walking';
      state.walkTime += dt * 15;
    } else { p.action = 'idle'; state.walkTime = 0; }
  }

  state.camera.x += (p.x - state.camera.x) * dt * 10;
  state.camera.y += (p.y - state.camera.y) * dt * 10;
  const w = window.innerWidth, h = window.innerHeight;
  const halfViewW = (w / 2) / scale, halfViewH = (h / 2) / scale;
  if (room.w > halfViewW * 2) state.camera.x = Math.max(halfViewW, Math.min(room.w - halfViewW, state.camera.x));
  else state.camera.x = room.w / 2;
  if (room.h > halfViewH * 2) state.camera.y = Math.max(halfViewH, Math.min(room.h - halfViewH, state.camera.y));
  else state.camera.y = room.h / 2;

  state.interactTarget = findInteractTarget();
  updateActionButton();
  updateFog(dt);

  if (room && room.w && room.h) {
    p.x = Math.max(30, Math.min(room.w - 30, p.x));
    p.y = Math.max(30, Math.min(room.h - 30, p.y));
  }
}

// ====== ЕДА ИГРОКА ======
function openFoodMenu() {
  state.screen = 'foodMenu';
  foodMenu.style.display = 'flex';
  actionBtn.style.display = 'none'; actionBtn2.style.display = 'none';
  state.activeFoodCategory = 'fastfood';
  buildFoodCategories(); buildFoodItems('fastfood');
}
function closeFoodMenu() { foodMenu.style.display = 'none'; state.screen = 'game'; }
$('closeFoodBtn').onclick = () => closeFoodMenu();
function buildFoodCategories() {
  foodCategoriesEl.innerHTML = '';
  FOOD_CATEGORIES.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'food-cat-btn' + (cat.id === state.activeFoodCategory ? ' active' : '');
    btn.textContent = cat.label;
    btn.onclick = () => { state.activeFoodCategory = cat.id; foodCategoriesEl.querySelectorAll('.food-cat-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); buildFoodItems(cat.id); };
    foodCategoriesEl.appendChild(btn);
  });
}
function buildFoodItems(categoryId) {
  foodItemsEl.innerHTML = '';
  const items = FOOD_ITEMS[categoryId] || [];
  items.forEach(item => {
    const el = document.createElement('div');
    el.className = 'food-item';
    el.innerHTML = `<div class="food-emoji">${item.emoji}</div><div class="food-name">${item.label}</div><div class="food-energy">+${item.energy}⚡</div>`;
    el.onclick = () => chooseFood(item);
    foodItemsEl.appendChild(el);
  });
}
function chooseFood(item) {
  closeFoodMenu();
  const p = state.player;
  p.action = 'eating'; p.foodEmoji = item.emoji;
  state.eatingUntil = performance.now() + EAT_DURATION;
  state.joystick.dx = 0; state.joystick.dy = 0;
  state.energy = Math.max(0, Math.min(100, state.energy + item.energy));
  updateUI();
}

// ====== ТУМАН ======
const fogParticles = [];
for (let i = 0; i < 140; i++) fogParticles.push({ x: Math.random() * 680, y: Math.random() * 580, r: 28 + Math.random() * 65, a: 0.04 + Math.random() * 0.075, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 3 });

let cachedFogCanvas = null;
const cachedFogSize = 128;
function getCachedFogParticleCanvas() {
  if (!cachedFogCanvas) {
    cachedFogCanvas = document.createElement('canvas');
    cachedFogCanvas.width = cachedFogSize;
    cachedFogCanvas.height = cachedFogSize;
    const fCtx = cachedFogCanvas.getContext('2d');
    const r = cachedFogSize / 2;
    const grd = fCtx.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, 'rgba(255,250,240,1)');
    grd.addColorStop(1, 'rgba(255,250,240,0)');
    fCtx.fillStyle = grd;
    fCtx.beginPath();
    fCtx.arc(r, r, r, 0, Math.PI * 2);
    fCtx.fill();
  }
  return cachedFogCanvas;
}

function updateFog(dt) {
  if (state.room !== 'steam') return;
  for (const p of fogParticles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < -50) p.x = 680 + 50; if (p.x > 680 + 50) p.x = -50;
    if (p.y < -50) p.y = 580 + 50; if (p.y > 580 + 50) p.y = -50;
  }
}
function drawFog() {
  if (state.room !== 'steam') return;
  ctx.save();
  const fogImg = getCachedFogParticleCanvas();
  for (const p of fogParticles) {
    const s = worldToScreen(p.x, p.y);
    const sz = p.r * scale * 2;
    ctx.globalAlpha = p.a * 2.2;
    ctx.drawImage(fogImg, s.x - sz/2, s.y - sz/2, sz, sz);
  }
  ctx.globalAlpha = 1.0;
  if (state.room === 'steam') {
    const alpha = (state.steamThrowCount / 5) * 0.50;
    if (alpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      const room = ROOMS.steam;
      const s1 = worldToScreen(0, 0);
      const s2 = worldToScreen(room.w, room.h);
      ctx.fillRect(s1.x, s1.y, s2.x - s1.x, s2.y - s1.y);
    }
  }
  ctx.restore();
}

// ====== МЯГКАЯ БАННАЯ АТМОСФЕРА И ДЕКОР ======
function drawWarmBathAtmosphere() {
  const w = window.innerWidth, h = window.innerHeight;
  ctx.save();
  const warmTint = state.room === 'steam'
    ? 'rgba(255, 168, 92, 0.12)'
    : state.room === 'shower'
      ? 'rgba(130, 215, 235, 0.08)'
      : 'rgba(255, 198, 125, 0.09)';
  ctx.fillStyle = warmTint;
  ctx.fillRect(0, 0, w, h);

  // Мягкое виньетирование по краям экрана для уюта
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(26, 15, 8, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawDecorItem(d) {
  const s = worldToScreen(d.x, d.y);
  const t = performance.now() / 1000;
  ctx.save();
  if (d.kind === 'plant') {
    const r = 12 * scale;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + r * 0.65, r * 0.8, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(s.x - r * 0.45, s.y + r * 0.05, r * 0.9, r * 0.6);
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath(); ctx.arc(s.x - r * 0.35, s.y - r * 0.15, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + r * 0.35, s.y - r * 0.15, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#43a047';
    ctx.beginPath(); ctx.arc(s.x, s.y - r * 0.45, r * 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (d.kind === 'lantern') {
    const glowR = (28 + Math.sin(t * 4 + d.x) * 3) * scale;
    const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, glowR);
    g.addColorStop(0, 'rgba(255, 210, 110, 0.45)');
    g.addColorStop(1, 'rgba(255, 180, 70, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb300';
    ctx.beginPath(); ctx.arc(s.x, s.y, 5 * scale, 0, Math.PI * 2); ctx.fill();
  } else if (d.kind === 'samovar') {
    const r = 12 * scale;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + r * 0.7, r * 0.85, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d6e63';
    drawRoundRect(ctx, s.x - r * 0.9, s.y - r * 0.3, r * 1.8, r * 1.0, 3 * scale); ctx.fill();
    const sg = ctx.createRadialGradient(s.x - r * 0.2, s.y - r * 0.2, r * 0.1, s.x, s.y, r * 0.75);
    sg.addColorStop(0, '#fff3b0'); sg.addColorStop(0.6, '#d4af37'); sg.addColorStop(1, '#8c6a10');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(s.x, s.y - r * 0.1, r * 0.65, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffeb99';
    ctx.beginPath(); ctx.arc(s.x, s.y - r * 0.65, r * 0.25, 0, Math.PI * 2); ctx.fill();
    const steamOff = Math.sin(t * 2 + d.x) * 3 * scale;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(s.x + steamOff, s.y - r * 1.1, r * 0.22, 0, Math.PI * 2); ctx.fill();
  } else if (d.kind === 'bucket') {
    const r = 9 * scale;
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2; ctx.stroke();
  } else if (d.kind === 'chest') {
    drawVolumetricBlock(s.x - 16 * scale, s.y - 10 * scale, 32 * scale, 20 * scale, '#795548', '#3e2723', 'rgba(0,0,0,0.35)');
  } else if (d.kind === 'towelRack') {
    drawVolumetricBlock(s.x - 14 * scale, s.y - 8 * scale, 28 * scale, 16 * scale, '#fff8e1', '#bcaaa4', 'rgba(0,0,0,0.3)');
  }
  ctx.restore();
}

// ====== РЕАЛИСТИЧНЫЙ ЛЕС ======
function drawRealisticForest(w, h) {
  const t = performance.now() / 1000;
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 50, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
  bg.addColorStop(0, '#36582f');
  bg.addColorStop(0.6, '#274322');
  bg.addColorStop(1, '#1a2f17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Мелкие лесные детали (кустики, камни, грибы, папоротник)
  for (const prop of forestProps) {
    const s = worldToScreen(prop.x, prop.y);
    if (s.x < -60 || s.x > w + 60 || s.y < -60 || s.y > h + 60) continue;
    const sz = prop.size * scale;
    if (prop.kind === 'stone') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(s.x + 2, s.y + 3, sz * 0.7, sz * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78909c';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, sz * 0.65, sz * 0.42, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#90a4ae';
      ctx.beginPath(); ctx.ellipse(s.x - sz * 0.15, s.y - sz * 0.1, sz * 0.3, sz * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    } else if (prop.kind === 'mushroom') {
      ctx.fillStyle = '#efebe9';
      ctx.fillRect(s.x - sz * 0.12, s.y, sz * 0.24, sz * 0.35);
      ctx.fillStyle = '#d84315';
      ctx.beginPath(); ctx.arc(s.x, s.y, sz * 0.35, Math.PI, 0); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(s.x + 2, s.y + sz * 0.35, sz * 0.75, sz * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = prop.kind === 'fern' ? '#33691e' : '#2e5c26';
      ctx.beginPath(); ctx.arc(s.x - sz * 0.3, s.y, sz * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s.x + sz * 0.3, s.y, sz * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a8538';
      ctx.beginPath(); ctx.arc(s.x, s.y - sz * 0.18, sz * 0.46, 0, Math.PI * 2); ctx.fill();
    }
  }

  for (const tree of trees) {
    const s = worldToScreen(tree.x, tree.y);
    const sz = tree.size * scale;
    if (s.x < -140 || s.x > w + 140 || s.y < -160 || s.y > h + 140) continue;
    const sway = Math.sin(t * 1.4 + tree.seed) * 1.8 * scale;

    // Тень на земле
    ctx.fillStyle = 'rgba(10, 20, 10, 0.32)';
    ctx.beginPath();
    ctx.ellipse(s.x + sz * 0.28, s.y + sz * 0.26, sz * 0.62, sz * 0.26, 0.15, 0, Math.PI * 2);
    ctx.fill();

    if (tree.type === 'spruce') {
      // Ствол ели с корой
      ctx.fillStyle = '#4e342e';
      ctx.fillRect(s.x - sz * 0.1, s.y - sz * 0.08, sz * 0.2, sz * 0.4);
      const tiers = [
        { yOff: 0.14, top: -0.45, w: 0.62, c1: '#1b4d21', c2: '#2e6f34' },
        { yOff: -0.2, top: -0.78, w: 0.5,  c1: '#235e29', c2: '#38843f' },
        { yOff: -0.5, top: -1.08, w: 0.36, c1: '#2d7234', c2: '#469b4e' }
      ];
      for (const tr of tiers) {
        const g = ctx.createLinearGradient(s.x - sz * tr.w, s.y + sz * tr.yOff, s.x + sz * tr.w, s.y + sz * tr.top);
        g.addColorStop(0, tr.c1);
        g.addColorStop(1, tr.c2);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(s.x + sway * 0.6, s.y + sz * tr.top);
        ctx.lineTo(s.x + sz * tr.w + sway * 0.3, s.y + sz * tr.yOff);
        ctx.quadraticCurveTo(s.x, s.y + sz * (tr.yOff + 0.08), s.x - sz * tr.w + sway * 0.3, s.y + sz * tr.yOff);
        ctx.closePath();
        ctx.fill();
      }
    } else if (tree.type === 'birch') {
      // Берёза: белый ствол с чёрными засечками и ажурная золотисто-зелёная крона
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(s.x - sz * 0.08, s.y - sz * 0.45, sz * 0.16, sz * 0.78);
      ctx.fillStyle = '#263238';
      ctx.fillRect(s.x - sz * 0.08, s.y - sz * 0.2, sz * 0.09, sz * 0.04);
      ctx.fillRect(s.x - sz * 0.02, s.y + sz * 0.04, sz * 0.1, sz * 0.04);
      ctx.fillRect(s.x - sz * 0.06, s.y + sz * 0.18, sz * 0.08, sz * 0.04);
      const blobs = [
        [-0.24, -0.52, 0.32, '#43a047'],
        [0.24, -0.48, 0.30, '#558b2f'],
        [0, -0.74, 0.35, '#7cb342'],
        [-0.12, -0.62, 0.25, '#9ccc65']
      ];
      for (const [bx, by, br, col] of blobs) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(s.x + sz * bx + sway, s.y + sz * by, sz * br, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Объёмная сосна
      const tg = ctx.createLinearGradient(s.x - sz * 0.12, s.y, s.x + sz * 0.12, s.y);
      tg.addColorStop(0, '#5d4037'); tg.addColorStop(1, '#8d6e63');
      ctx.fillStyle = tg;
      ctx.fillRect(s.x - sz * 0.1, s.y - sz * 0.45, sz * 0.2, sz * 0.8);
      const blobs = [
        [-0.26, -0.48, 0.32, '#1b5e20'],
        [0.26, -0.46, 0.32, '#256b29'],
        [0, -0.72, 0.38, '#2e7d32'],
        [-0.08, -0.78, 0.26, '#43a047']
      ];
      for (const [bx, by, br, col] of blobs) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(s.x + sz * bx + sway, s.y + sz * by, sz * br, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// ====== РЕНДЕР ======
function render() {
  const w = window.innerWidth, h = window.innerHeight;
  ctx.clearRect(0, 0, w, h);
  drawRealisticForest(w, h);
  drawCurrentRoom();
  drawGuestsInRoom(state.room);
  if (state.room === 'lobby') drawCat();
  drawPlayer();
  if (state.room === 'shower') drawShowerForegroundEffects(ROOMS.shower);
  drawWarmBathAtmosphere();
  drawSteamSessionOverlay();
  drawSpeechBubbles();
  drawFloatingTexts();
}

function drawSpeechBubble(sx, sy, text, bgColor, textColor) {
  ctx.save();
  const fontSize = Math.max(10, 11 * scale);
  ctx.font = `600 ${fontSize}px sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 8 * scale;
  const padY = 5 * scale;
  const bw = metrics.width + padX * 2;
  const bh = fontSize + padY * 2;
  const bx = sx - bw / 2;
  const by = sy - bh;

  ctx.fillStyle = bgColor || 'rgba(255,255,255,0.95)';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, bx, by, bw, bh, 8 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sx - 4 * scale, by + bh);
  ctx.lineTo(sx, by + bh + 5 * scale);
  ctx.lineTo(sx + 4 * scale, by + bh);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = textColor || '#1a1a1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, sx, by + bh / 2);
  ctx.restore();
}

function drawSilentChatBubble(sx, sy, id) {
  ctx.save();
  const bw = 34 * scale;
  const bh = 18 * scale;
  const bx = sx - bw / 2;
  const by = sy - bh;
  ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
  ctx.strokeStyle = 'rgba(90, 65, 45, 0.45)';
  ctx.lineWidth = 1.3;
  drawRoundRect(ctx, bx, by, bw, bh, 8 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sx - 3.5 * scale, by + bh);
  ctx.lineTo(sx, by + bh + 4.5 * scale);
  ctx.lineTo(sx + 3.5 * scale, by + bh);
  ctx.closePath();
  ctx.fill();

  const phase = Math.floor(performance.now() / 280 + id) % 3;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === phase ? '#4e342e' : '#a1887f';
    const rDot = (i === phase ? 2.4 : 1.8) * scale;
    ctx.beginPath();
    ctx.arc(sx + (i - 1) * 7.5 * scale, by + bh / 2, rDot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpeechBubbles() {
  const now = state.gameTime;
  for (const g of state.guests) {
    if (g.room !== state.room) continue;
    if (g.speech && now < g.speech.until) {
      const s = worldToScreen(g.x, g.y);
      drawSpeechBubble(s.x, s.y - 54 * scale * PLAYER_SCALE, g.speech.text, 'rgba(255,252,245,0.96)', '#1b1b1b');
    } else if (g.chatBubbleUntil && now < g.chatBubbleUntil && (g.action === 'sitting_eating' || g.action === 'sitting_eating2')) {
      const s = worldToScreen(g.x, g.y);
      drawSilentChatBubble(s.x + 14 * scale, s.y - 46 * scale * PLAYER_SCALE, g.id);
    }
  }
  const p = state.player;
  if (p.speech && now < p.speech.until) {
    const s = worldToScreen(p.x, p.y);
    drawSpeechBubble(s.x, s.y - 62 * scale * PLAYER_SCALE, p.speech.text, 'rgba(46,125,50,0.95)', '#ffffff');
  }
}

function drawFloatingTexts() {
  if (!Array.isArray(state.floatingTexts)) state.floatingTexts = [];
  const now = state.gameTime;
  for (const ft of state.floatingTexts) {
    if (ft.room !== state.room) continue;
    const progress = (now - ft.startedAt) / ft.duration;
    const s = worldToScreen(ft.x, ft.y - progress * 28);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.font = `bold ${15 * scale}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 3 * scale;
    ctx.fillStyle = ft.color;
    ctx.strokeText(ft.text, s.x, s.y);
    ctx.fillText(ft.text, s.x, s.y);
    ctx.restore();
  }
}

function drawSteamSessionOverlay() {
  state.steamSession.zoneCirclesScreen = [];
  if (state.room !== 'steam') return;
  const ss = state.steamSession;
  if (!ss.active || ss.phase !== 'lying') return;
  const g = state.guests.find(x => x.id === ss.guestId);
  if (!g || g.room !== 'steam') return;

  const s = worldToScreen(g.x, g.y);
  const r = 18 * scale * PLAYER_SCALE;
  const pulse = 0.88 + 0.16 * Math.sin(performance.now() / 180);

  for (let i = 0; i < STEAM_ZONES.length; i++) {
    const z = STEAM_ZONES[i];
    const cx = s.x + z.lx * r * 2.2;
    const cy = s.y + z.ly * r * 2.2;
    const circleR = 11 * scale * (i === ss.zoneIndex ? pulse : 1);
    state.steamSession.zoneCirclesScreen.push({ sx: cx, sy: cy, hitRadius: Math.max(22, circleR * 1.8) });

    if (i !== ss.zoneIndex) continue;

    ctx.save();
    ctx.fillStyle = ss.isStroking ? 'rgba(255, 152, 0, 0.88)' : 'rgba(229, 57, 53, 0.88)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, circleR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (ss.isStroking) {
      const prog = Math.min(1, (state.gameTime - ss.strokeStartedAt) / z.duration);
      ctx.strokeStyle = '#69f0ae';
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, circleR + 4 * scale, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
      ctx.stroke();
    }

    drawHintText(z.label, cx, cy - circleR - 8 * scale, 8);
    ctx.restore();
  }
}

function drawHintText(text, x, y, size) {
  ctx.save();
  ctx.font = `bold ${size * scale}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3 * scale;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
  ctx.restore();
}

function drawVolumetricFloor(ox, oy, rw, rh, topColor, sideColor, shadowColor) {
  ctx.save(); ctx.fillStyle = shadowColor; ctx.fillRect(ox + 6, oy + 6, rw, rh); ctx.restore();
  ctx.fillStyle = sideColor;
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + rw, oy); ctx.lineTo(ox + rw + 6, oy + 6); ctx.lineTo(ox + 6, oy + 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(ox, oy + rh); ctx.lineTo(ox + rw, oy + rh); ctx.lineTo(ox + rw + 6, oy + rh + 6); ctx.lineTo(ox + 6, oy + rh + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = topColor; ctx.fillRect(ox, oy, rw, rh);
}

function drawVolumetricBlock(x, y, w, h, topColor, sideColor, shadowColor) {
  const depth = 6;
  ctx.save(); ctx.fillStyle = shadowColor; ctx.fillRect(x + depth, y + depth, w, h); ctx.restore();
  ctx.fillStyle = sideColor;
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + depth, y + depth); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + depth, y + h + depth); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, topColor); g.addColorStop(1, shade(topColor, -12));
  ctx.fillStyle = g;
  const rad = Math.min(w, h) * 0.10;
  ctx.beginPath();
  ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad); ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad); ctx.quadraticCurveTo(x, y, x + rad, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + rad, y + 2, w - rad * 2, 3);
}

function shade(hex, percent) {
  if (!hex || typeof hex !== 'string') hex = '#888888';
  const num = parseInt(hex.replace('#',''), 16);
  let r = (num >> 16) + percent; let g = ((num >> 8) & 0x00FF) + percent; let b = (num & 0x0000FF) + percent;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function drawSofa(x, y, w, h) {
  const depth = 7;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + depth, y + depth, w, h); ctx.restore();
  ctx.fillStyle = '#006B52';
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + depth, y + depth); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + depth, y + h + depth); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#009B77'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#00B88A'; ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
}
function drawDiningSofa(x, y, w, h) {
  const depth = 7;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + depth, y + depth, w, h); ctx.restore();
  ctx.fillStyle = '#00838f';
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + depth, y + depth); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + depth, y + h + depth); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26c6da'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#00acc1'; ctx.fillRect(x, y, w, h * 0.32);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 3, y + 3, w - 6, 2);
}
function drawSoftFurniture(x, y, w, h, topColor, sideColor, shadowColor, isSofa) {
  const depth = 7;
  ctx.save(); ctx.fillStyle = shadowColor; ctx.fillRect(x + depth, y + depth, w, h); ctx.restore();
  ctx.fillStyle = sideColor;
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + depth, y + depth); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + depth, y + h + depth); ctx.closePath(); ctx.fill();
  ctx.fillStyle = topColor; ctx.fillRect(x, y, w, h);
  if (!isSofa) { ctx.fillStyle = '#ecf0f1'; ctx.fillRect(x + 6, y + 6, w - 12, h * 0.22); }
}
function drawPlankShelf(x, y, w, h, level) {
  const depth = 6;
  const baseColor = level === 2 ? '#b08968' : '#8d6e63';
  const sideColor = level === 2 ? '#5d4037' : '#4e342e';
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + depth, y + depth, w, h); ctx.restore();
  ctx.fillStyle = sideColor;
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + depth, y + depth); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w + depth, y + h + depth); ctx.lineTo(x + depth, y + h + depth); ctx.closePath(); ctx.fill();
  const plankH = Math.max(5, h / 6);
  for (let py = 0; py < h; py += plankH) {
    const g = ctx.createLinearGradient(x, y + py, x, y + py + plankH);
    g.addColorStop(0, baseColor); g.addColorStop(1, shade(baseColor, -18));
    ctx.fillStyle = g; ctx.fillRect(x, y + py, w, plankH - 1);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + py + plankH - 1.5, w, 1.5);
  }
}
function drawRug(x, y, w, h, warm) {
  if (warm) { ctx.fillStyle = '#e8d3b0'; } else { ctx.fillStyle = '#c9b896'; }
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = warm ? 'rgba(120,90,60,0.5)' : 'rgba(80,60,40,0.5)';
  ctx.lineWidth = 1;
  const step = 12 * scale;
  for (let gx = 0; gx <= w; gx += step) { ctx.beginPath(); ctx.moveTo(x + gx, y); ctx.lineTo(x + gx, y + h); ctx.stroke(); }
  for (let gy = 0; gy <= h; gy += step) { ctx.beginPath(); ctx.moveTo(x, y + gy); ctx.lineTo(x + w, y + gy); ctx.stroke(); }
  ctx.strokeStyle = warm ? 'rgba(110,80,50,0.6)' : 'rgba(60,40,20,0.6)';
  ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
}

function drawNewYearTree(cx, cy, r, sc) {
  const t = performance.now() / 1000;
  ctx.save();
  // Тень под большой ёлкой
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.78, r * 1.15, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();

  // Ствол
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(cx - r * 0.14, cy + r * 0.38, r * 0.28, r * 0.48);

  // 4 пышных яруса с мягким градиентом и объёмом
  const layers = [
    { top: -r * 0.20, bot:  r * 0.68, w: 1.18, c1: '#2e7d32', c2: '#144d19' },
    { top: -r * 0.55, bot:  r * 0.34, w: 1.00, c1: '#388e3c', c2: '#1b5e20' },
    { top: -r * 0.88, bot:  r * 0.02, w: 0.78, c1: '#43a047', c2: '#236b27' },
    { top: -r * 1.22, bot: -r * 0.32, w: 0.54, c1: '#4caf50', c2: '#2e7d32' }
  ];
  for (const L of layers) {
    const g = ctx.createLinearGradient(cx - r * L.w, cy + L.top, cx + r * L.w, cy + L.bot);
    g.addColorStop(0, L.c1); g.addColorStop(1, L.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy + L.top);
    ctx.lineTo(cx + r * L.w, cy + L.bot);
    ctx.quadraticCurveTo(cx, cy + L.bot + r * 0.1, cx - r * L.w, cy + L.bot);
    ctx.closePath(); ctx.fill();
  }

  // Гирлянда-лента
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.55)';
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.38, cy - r * 0.55); ctx.quadraticCurveTo(cx, cy - r * 0.42, cx + r * 0.44, cy - r * 0.48);
  ctx.moveTo(cx - r * 0.65, cy - r * 0.12); ctx.quadraticCurveTo(cx, cy + r * 0.04, cx + r * 0.72, cy - r * 0.04);
  ctx.moveTo(cx - r * 0.90, cy + r * 0.32); ctx.quadraticCurveTo(cx, cy + r * 0.48, cx + r * 0.95, cy + r * 0.38);
  ctx.stroke();

  // Огоньки и шары
  const lights = [
    [-0.28, -0.68], [0.26, -0.62], [-0.46, -0.24], [0.44, -0.20],
    [-0.16, -0.34], [0.18, -0.02], [-0.62, 0.18],  [0.64, 0.22],
    [-0.28, 0.38],  [0.32, 0.42],  [-0.82, 0.52],  [0.80, 0.50], [0.0, 0.22]
  ];
  const colors = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb'];
  for (let i = 0; i < lights.length; i++) {
    const [lx, ly] = lights[i];
    const phase = Math.sin(t * 3 + i * 1.4);
    const c = colors[i % colors.length];
    ctx.globalAlpha = 0.6 + 0.4 * (0.5 + 0.5 * phase);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cx + r * lx, cy + r * ly, Math.max(2, r * 0.075), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Звезда на макушке
  const starY = cy - r * 1.28;
  const starR = r * 0.26;
  const starGrad = ctx.createRadialGradient(cx, starY, starR * 0.2, cx, starY, starR * 1.8);
  starGrad.addColorStop(0, 'rgba(255,235,120,0.95)');
  starGrad.addColorStop(1, 'rgba(255,235,120,0)');
  ctx.fillStyle = starGrad;
  ctx.beginPath(); ctx.arc(cx, starY, starR * 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = -Math.PI / 2 + i * (Math.PI * 2 / 5);
    const a2 = a1 + Math.PI / 5;
    const p1x = cx + Math.cos(a1) * starR;
    const p1y = starY + Math.sin(a1) * starR;
    const p2x = cx + Math.cos(a2) * starR * 0.45;
    const p2y = starY + Math.sin(a2) * starR * 0.45;
    if (i === 0) ctx.moveTo(p1x, p1y); else ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffab00'; ctx.lineWidth = Math.max(1, r * 0.04); ctx.stroke();
  ctx.restore();
}

function drawDoor(obj, roomName) {
  const ds = worldToScreen(obj.x, obj.y);
  const dw = obj.w * scale, dh = obj.h * scale;
  const openK = obj.open || 0;
  if (obj.w < obj.h) {
    const openW = dw * openK;
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(ds.x, ds.y, dw - (obj.x <= 5 ? openW : 0), dh);
    if (obj.x >= ROOMS[roomName].w - 35) {
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(ds.x, ds.y, dw - openW, dh);
      ctx.fillStyle = '#3e2723';
      ctx.fillRect(ds.x + dw - openW, ds.y, openW, dh);
    }
  } else {
    const openH = dh * openK;
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(ds.x, ds.y, dw, dh - openH);
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(ds.x, ds.y + dh - openH, dw, openH);
  }
  let doorText = "";
  if (obj.target === 'corridor') doorText = "В коридор";
  else if (obj.target === 'lobby') doorText = "В Комнату отдыха";
  else if (obj.target === 'steam') doorText = "В Парную";
  else if (obj.target === 'guests') doorText = "В Зал";
  else if (obj.target === 'shower') doorText = "В Душевую";
  else if (obj.target === 'outside') doorText = "Вход / Выход";
  if (doorText) {
    if (obj.w < obj.h) {
      ctx.save(); ctx.translate(ds.x + dw / 2, ds.y + dh / 2); ctx.rotate(-Math.PI / 2);
      drawHintText(doorText, 0, 0, 9); ctx.restore();
    } else {
      drawHintText(doorText, ds.x + dw / 2, ds.y + dh / 2, 9);
    }
  }
}

function drawOakBroomGraphic(x, y, sz, broomState) {
  ctx.save();
  ctx.translate(x, y);
  // Ручка из связанных веток + бечёвка
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = Math.max(1.5, sz * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-sz * 0.36, sz * 0.32); ctx.lineTo(sz * 0.02, -sz * 0.02);
  ctx.moveTo(-sz * 0.32, sz * 0.38); ctx.lineTo(sz * 0.06, sz * 0.02);
  ctx.stroke();
  // Перевязь шпагатом
  ctx.strokeStyle = '#d7ccc8';
  ctx.lineWidth = Math.max(1.5, sz * 0.08);
  ctx.beginPath();
  ctx.moveTo(-sz * 0.24, sz * 0.14); ctx.lineTo(-sz * 0.12, sz * 0.28);
  ctx.stroke();

  const cDark = broomState === 'dry' ? '#6d5c32' : (broomState === 'used' ? '#4e3b28' : '#1b5e20');
  const cMid  = broomState === 'dry' ? '#8c763e' : (broomState === 'used' ? '#685037' : '#2e7d32');
  const cTop  = broomState === 'dry' ? '#a68c4a' : (broomState === 'used' ? '#7d6346' : '#43a047');

  const leaves = [
    { ox: 0.05, oy: -0.05, ang: -0.9, s: 0.9, c: cDark },
    { ox: 0.20, oy: 0.08,  ang: -0.2, s: 0.9, c: cDark },
    { ox: 0.02, oy: -0.22, ang: -1.3, s: 0.85, c: cMid },
    { ox: 0.26, oy: -0.06, ang: -0.5, s: 0.95, c: cMid },
    { ox: 0.16, oy: -0.22, ang: -0.8, s: 1.0,  c: cTop }
  ];
  for (const lf of leaves) {
    ctx.save();
    ctx.translate(lf.ox * sz, lf.oy * sz);
    ctx.rotate(lf.ang);
    const lw = sz * 0.24 * lf.s;
    const lh = sz * 0.14 * lf.s;
    ctx.fillStyle = lf.c;
    // Лопастный силуэт дубового листа
    ctx.beginPath();
    ctx.moveTo(-lw * 0.5, 0);
    ctx.quadraticCurveTo(-lw * 0.2, -lh, 0, -lh * 0.65);
    ctx.quadraticCurveTo(lw * 0.25, -lh * 1.1, lw * 0.55, -lh * 0.45);
    ctx.quadraticCurveTo(lw * 0.8, 0, lw * 0.55, lh * 0.45);
    ctx.quadraticCurveTo(lw * 0.25, lh * 1.1, 0, lh * 0.65);
    ctx.quadraticCurveTo(-lw * 0.2, lh, -lw * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-lw * 0.35, 0); ctx.lineTo(lw * 0.45, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawBroomBox(box) {
  const s = worldToScreen(box.x, box.y);
  const w = box.w * scale, h = box.h * scale;
  drawVolumetricBlock(s.x, s.y, w, h, '#8d6e63', '#5d4037', 'rgba(0,0,0,0.4)');
  drawOakBroomGraphic(s.x + w / 2, s.y + h / 2, Math.min(w, h) * 0.72, 'dry');
  drawHintText('Веники', s.x + w / 2, s.y - 8 * scale, 8);
}

function drawTrashBin(bin) {
  const s = worldToScreen(bin.x, bin.y);
  const w = bin.w * scale, h = bin.h * scale;
  drawVolumetricBlock(s.x, s.y, w, h, '#455a64', '#263238', 'rgba(0,0,0,0.4)');
  ctx.save();
  ctx.font = `${20 * scale}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🗑️', s.x + w / 2, s.y + h / 2);
  ctx.restore();
  drawHintText('Мусорка', s.x + w / 2, s.y - 8 * scale, 8);
}

function drawFaucet(faucetObj) {
  const s = worldToScreen(faucetObj.x, faucetObj.y);
  const w = faucetObj.w * scale, h = faucetObj.h * scale;
  drawVolumetricBlock(s.x, s.y, w, h, '#6d4c41', '#3e2723', 'rgba(0,0,0,0.45)');
  ctx.fillStyle = state.faucet.state === 'ready' ? '#4fc3f7' : '#0288d1';
  ctx.fillRect(s.x + 5 * scale, s.y + 5 * scale, w - 10 * scale, h - 10 * scale);
  ctx.fillStyle = '#cfd8dc';
  ctx.fillRect(s.x + w * 0.35, s.y - 4 * scale, w * 0.3, 8 * scale);

  if (state.faucet.state === 'soaking') {
    drawOakBroomGraphic(s.x + w / 2, s.y + h / 2, Math.min(w, h) * 0.65, 'wet');
    ctx.save();
    const prog = Math.min(1, (state.gameTime - state.faucet.soakStartTime) / state.faucet.soakDuration);
    const barW = w * 1.1;
    const barH = 5 * scale;
    const bx = s.x + w / 2 - barW / 2;
    const by = s.y - 14 * scale;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(bx, by, barW * prog, barH);
    ctx.restore();
    drawHintText('Запаривается...', s.x + w / 2, s.y - 23 * scale, 7.5);
  } else if (state.faucet.state === 'ready') {
    drawOakBroomGraphic(s.x + w / 2, s.y + h / 2, Math.min(w, h) * 0.68, 'wet');
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(s.x + w * 0.45, s.y - 3 * scale, 4 * scale, 0, Math.PI * 2); ctx.fill();
    drawHintText('Готово!', s.x + w / 2, s.y - 10 * scale, 8);
  } else {
    drawHintText('Кран', s.x + w / 2, s.y - 10 * scale, 8);
  }
}

function drawRussianBrickStove(stove) {
  const s = worldToScreen(stove.x, stove.y);
  const w = stove.w * scale, h = stove.h * scale;
  const t = performance.now() / 1000;
  ctx.save();
  // Тёплое свечение огня на пол вокруг печи
  const glowR = w * 0.95;
  const floorGlow = ctx.createRadialGradient(s.x + w / 2, s.y + h * 0.9, 4, s.x + w / 2, s.y + h * 0.9, glowR);
  floorGlow.addColorStop(0, 'rgba(255, 110, 30, 0.35)');
  floorGlow.addColorStop(1, 'rgba(255, 110, 30, 0)');
  ctx.fillStyle = floorGlow;
  ctx.beginPath(); ctx.arc(s.x + w / 2, s.y + h * 0.9, glowR, 0, Math.PI * 2); ctx.fill();

  // Основная массивная кирпичная кладка
  drawVolumetricBlock(s.x, s.y, w, h, '#a6462b', '#6d2a18', 'rgba(0,0,0,0.48)');

  // Кирпичные швы по фасаду и верху
  const rows = 4;
  const rowH = h / rows;
  ctx.strokeStyle = 'rgba(235, 210, 185, 0.38)';
  ctx.lineWidth = Math.max(1, 1.2 * scale);
  for (let r = 1; r < rows; r++) {
    ctx.beginPath(); ctx.moveTo(s.x + 2, s.y + r * rowH); ctx.lineTo(s.x + w - 2, s.y + r * rowH); ctx.stroke();
  }
  const brickW = w / 5;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (brickW * 0.5);
    for (let bx = offset + brickW; bx < w - 2; bx += brickW) {
      ctx.beginPath(); ctx.moveTo(s.x + bx, s.y + r * rowH); ctx.lineTo(s.x + bx, s.y + (r + 1) * rowH); ctx.stroke();
    }
  }

  // Ниша каменки с раскалёнными камнями сверху-слева
  const stonesX = s.x + w * 0.10, stonesY = s.y + h * 0.14, stonesW = w * 0.42, stonesH = h * 0.36;
  ctx.fillStyle = '#261c19';
  drawRoundRect(ctx, stonesX, stonesY, stonesW, stonesH, 5 * scale); ctx.fill();
  const stonePositions = [
    [0.2, 0.35], [0.45, 0.3], [0.7, 0.36], [0.32, 0.68], [0.58, 0.68], [0.82, 0.65], [0.16, 0.7]
  ];
  for (let i = 0; i < stonePositions.length; i++) {
    const [sxRatio, syRatio] = stonePositions[i];
    const stx = stonesX + stonesW * sxRatio;
    const sty = stonesY + stonesH * syRatio;
    ctx.fillStyle = i % 2 === 0 ? '#546e7a' : '#455a64';
    ctx.beginPath(); ctx.ellipse(stx, sty, 7 * scale, 5 * scale, 0.2 * i, 0, Math.PI * 2); ctx.fill();
    // Подсветка раскалённых камней снизу
    ctx.fillStyle = `rgba(255, 100, 30, ${0.4 + 0.25 * Math.sin(t * 4 + i)})`;
    ctx.beginPath(); ctx.arc(stx, sty + 1.5 * scale, 3 * scale, 0, Math.PI * 2); ctx.fill();
  }

  // Топка со сводчатой чугунной дверцей и живым огнём
  const fx = s.x + w * 0.60, fy = s.y + h * 0.44, fw = w * 0.28, fh = h * 0.48;
  ctx.fillStyle = '#212121';
  drawRoundRect(ctx, fx, fy, fw, fh, 6 * scale); ctx.fill();
  const firePulse = 0.75 + 0.25 * Math.sin(t * 7);
  const fg = ctx.createRadialGradient(fx + fw / 2, fy + fh * 0.65, 2, fx + fw / 2, fy + fh * 0.55, fw * 0.55);
  fg.addColorStop(0, `rgba(255, 238, 88, ${firePulse})`);
  fg.addColorStop(0.55, `rgba(255, 112, 67, ${firePulse})`);
  fg.addColorStop(1, 'rgba(183, 28, 28, 0.2)');
  ctx.fillStyle = fg;
  ctx.fillRect(fx + 3 * scale, fy + 4 * scale, fw - 6 * scale, fh - 6 * scale);

  // Дымоходная труба
  ctx.fillStyle = '#37474f';
  ctx.beginPath(); ctx.arc(s.x + w * 0.76, s.y + h * 0.20, 10 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#78909c'; ctx.lineWidth = 2 * scale; ctx.stroke();

  drawHintText('Русская печь', s.x + w / 2, s.y + h + 10 * scale, 8.5);
  ctx.restore();
}

function drawShowerRoomObjects(room) {
  const t = performance.now() / 1000;
  // Декоративные деревянные трапики на полу перед душевыми и купелью
  ctx.save();
  ctx.fillStyle = '#a1887f';
  for (const sh of (room.showers || [])) {
    const ds = worldToScreen(sh.x + sh.w + 4, sh.y + 8);
    drawRoundRect(ctx, ds.x, ds.y, 18 * scale, (sh.h - 16) * scale, 3 * scale);
    ctx.fill();
  }
  ctx.restore();

  // Бассейн с бортиками, лесенкой и анимированной водой
  if (room.pool) {
    const p = room.pool;
    const s = worldToScreen(p.x, p.y);
    const w = p.w * scale, h = p.h * scale;
    drawVolumetricBlock(s.x, s.y, w, h, '#eceff1', '#90a4ae', 'rgba(0,0,0,0.35)');
    const wg = ctx.createLinearGradient(s.x, s.y, s.x + w, s.y + h);
    wg.addColorStop(0, '#4fc3f7'); wg.addColorStop(0.5, '#039be5'); wg.addColorStop(1, '#0277bd');
    ctx.fillStyle = wg;
    ctx.fillRect(s.x + 8 * scale, s.y + 8 * scale, w - 16 * scale, h - 16 * scale);

    // Подводная мозаика и блики
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    const step = 22 * scale;
    for (let x = s.x + 14 * scale; x < s.x + w - 10 * scale; x += step) {
      ctx.beginPath(); ctx.moveTo(x, s.y + 10 * scale); ctx.lineTo(x, s.y + h - 10 * scale); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 2; row++) {
      const waveY = s.y + h * (0.35 + row * 0.35) + Math.sin(t * 2.4 + row) * 3.5 * scale;
      ctx.beginPath();
      ctx.moveTo(s.x + 18 * scale, waveY);
      ctx.quadraticCurveTo(s.x + w * 0.5, waveY - 6 * scale, s.x + w - 18 * scale, waveY);
      ctx.stroke();
    }
    // Хромированная лесенка сверху бассейна
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.moveTo(s.x + w * 0.45, s.y + 2 * scale); ctx.lineTo(s.x + w * 0.45, s.y + 18 * scale);
    ctx.moveTo(s.x + w * 0.55, s.y + 2 * scale); ctx.lineTo(s.x + w * 0.55, s.y + 18 * scale);
    ctx.stroke();
    drawHintText('Бассейн', s.x + w / 2, s.y - 8 * scale, 9);
  }

  // Деревянная купель с обручами и прохладной водой
  if (room.font) {
    const f = room.font;
    const s = worldToScreen(f.x, f.y);
    const w = f.w * scale, h = f.h * scale;
    const cx = s.x + w / 2, cy = s.y + h / 2, rad = Math.min(w, h) * 0.48;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx + 4 * scale, cy + 5 * scale, rad, rad * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 2.5 * scale;
    ctx.beginPath(); ctx.arc(cx, cy, rad * 0.96, 0, Math.PI * 2); ctx.stroke();
    const fg = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad * 0.8);
    fg.addColorStop(0, '#4dd0e1'); fg.addColorStop(1, '#0288d1');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(cx, cy, rad * 0.8, 0, Math.PI * 2); ctx.fill();
    drawHintText('Купель', cx, s.y - 8 * scale, 9);
  }

  // 4 душевые кабинки
  for (const sh of (room.showers || [])) {
    const s = worldToScreen(sh.x, sh.y);
    const w = sh.w * scale, h = sh.h * scale;
    drawVolumetricBlock(s.x, s.y, w, h, '#cfd8dc', '#78909c', 'rgba(0,0,0,0.3)');
    ctx.fillStyle = sh.occupiedBy ? '#4fc3f7' : '#b2ebf2';
    ctx.fillRect(s.x + 5 * scale, s.y + 5 * scale, w - 10 * scale, h - 10 * scale);
    // Слив и лейка душа
    ctx.fillStyle = '#455a64';
    ctx.beginPath(); ctx.arc(s.x + w * 0.35, s.y + h * 0.5, 4 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath(); ctx.arc(s.x + w * 0.25, s.y + h * 0.25, 6 * scale, 0, Math.PI * 2); ctx.fill();
    drawHintText(sh.label, s.x + w / 2, s.y - 7 * scale, 7.5);
  }

  // 2 кабинки туалета (основание, унитаз внутри, рамки)
  for (const wc of (room.toilets || [])) {
    const s = worldToScreen(wc.x, wc.y);
    const w = wc.w * scale, h = wc.h * scale;
    drawVolumetricBlock(s.x, s.y, w, h, '#eceff1', '#90a4ae', 'rgba(0,0,0,0.32)');
    ctx.fillStyle = '#cfd8dc';
    ctx.fillRect(s.x + 5 * scale, s.y + 5 * scale, w - 10 * scale, h - 10 * scale);
    // Унитаз внутри
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x + w * 0.3, s.y + 8 * scale, w * 0.4, 10 * scale);
    ctx.beginPath(); ctx.ellipse(s.x + w * 0.5, s.y + 26 * scale, w * 0.18, 11 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 1.5; ctx.stroke();
    drawHintText('WC', s.x + w / 2, s.y - 8 * scale, 8);
  }
}

function drawShowerForegroundEffects(room) {
  const t = performance.now() / 1000;
  // Струи воды и пузырьки в занятых душах
  for (const sh of (room.showers || [])) {
    if (!sh.occupiedBy) continue;
    const s = worldToScreen(sh.x, sh.y);
    const w = sh.w * scale, h = sh.h * scale;
    ctx.save();
    ctx.strokeStyle = 'rgba(225, 245, 254, 0.85)';
    ctx.lineWidth = 1.6 * scale;
    for (let i = 0; i < 6; i++) {
      const dropX = s.x + w * (0.28 + i * 0.08);
      const offset = ((t * 4 + i * 0.3) % 1) * (h * 0.45);
      ctx.beginPath();
      ctx.moveTo(dropX, s.y + h * 0.22 + offset);
      ctx.lineTo(dropX, s.y + h * 0.32 + offset);
      ctx.stroke();
    }
    // Мыльные пузыри
    for (let b = 0; b < 4; b++) {
      const bx = s.x + w * (0.3 + ((b * 0.23 + t * 0.4) % 0.5));
      const by = s.y + h * (0.65 - ((t * 0.7 + b * 0.25) % 0.45));
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.arc(bx, by, (2.5 + (b % 2)) * scale, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Закрывающиеся двери туалетных кабинок и индикатор Свободно/Занято
  for (const wc of (room.toilets || [])) {
    const s = worldToScreen(wc.x, wc.y);
    const w = wc.w * scale, h = wc.h * scale;
    const isBusy = !!wc.occupiedBy;
    ctx.save();
    if (isBusy) {
      // Дверь закрыта полностью!
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(s.x + 4 * scale, s.y + h - 18 * scale, w - 8 * scale, 14 * scale);
      ctx.fillStyle = 'rgba(121, 85, 72, 0.94)';
      drawRoundRect(ctx, s.x + 4 * scale, s.y + 4 * scale, w - 8 * scale, h - 8 * scale, 4 * scale);
      ctx.fill();
      ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 2; ctx.stroke();
      // Табличка ЗАНЯТО
      ctx.fillStyle = '#e53935';
      drawRoundRect(ctx, s.x + w * 0.16, s.y + h * 0.36, w * 0.68, 15 * scale, 4 * scale);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${7.5 * scale}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ЗАНЯТО', s.x + w / 2, s.y + h * 0.36 + 7.5 * scale);
    } else {
      // Дверца приоткрыта сбоку, зелёный индикатор
      ctx.fillStyle = '#a1887f';
      ctx.fillRect(s.x + 4 * scale, s.y + h - 22 * scale, 8 * scale, 20 * scale);
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath(); ctx.arc(s.x + w - 10 * scale, s.y + h - 6 * scale, 3.5 * scale, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawTableMealSet(sx, sy, tw, th, mealSet, vertical) {
  ctx.save();
  // Скатерть / дорожка на столе
  ctx.fillStyle = 'rgba(255, 248, 231, 0.86)';
  drawRoundRect(ctx, sx + tw * 0.08, sy + th * 0.12, tw * 0.84, th * 0.76, 4 * scale);
  ctx.fill();

  const drawPlate = (px, py, pr, kind) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 1; ctx.stroke();
    if (kind === 'meat') {
      ctx.fillStyle = '#8d4e2a';
      ctx.beginPath(); ctx.ellipse(px - pr * 0.2, py, pr * 0.35, pr * 0.22, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a0522d';
      ctx.beginPath(); ctx.ellipse(px + pr * 0.22, py + pr * 0.1, pr * 0.32, pr * 0.2, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#43a047';
      ctx.beginPath(); ctx.arc(px, py - pr * 0.28, pr * 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'salad') {
      ctx.fillStyle = '#66bb6a';
      ctx.beginPath(); ctx.arc(px, py, pr * 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef5350';
      ctx.beginPath(); ctx.arc(px - pr * 0.2, py - pr * 0.1, pr * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + pr * 0.25, py + pr * 0.15, pr * 0.16, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#ff7043';
      ctx.beginPath(); ctx.arc(px - pr * 0.15, py, pr * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + pr * 0.2, py + pr * 0.1, pr * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.arc(px, py - pr * 0.25, pr * 0.18, 0, Math.PI * 2); ctx.fill();
    }
  };

  const drawMug = (mx, my, mr) => {
    ctx.fillStyle = '#b87333';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath(); ctx.arc(mx, my, mr * 0.72, 0, Math.PI * 2); ctx.fill();
  };

  const pr = Math.min(tw, th) * (vertical ? 0.18 : 0.26);
  if (vertical) {
    drawPlate(sx + tw * 0.5, sy + th * 0.22, pr, 'shrimp');
    drawMug(sx + tw * 0.35, sy + th * 0.5, pr * 0.65);
    drawMug(sx + tw * 0.65, sy + th * 0.55, pr * 0.65);
    drawPlate(sx + tw * 0.5, sy + th * 0.78, pr, 'salad');
  } else {
    drawPlate(sx + tw * 0.22, sy + th * 0.45, pr, 'meat');
    drawPlate(sx + tw * 0.50, sy + th * 0.52, pr * 0.95, mealSet === 'tea_and_meat' ? 'salad' : 'shrimp');
    drawPlate(sx + tw * 0.78, sy + th * 0.45, pr, 'meat');
    drawMug(sx + tw * 0.36, sy + th * 0.30, pr * 0.55);
    drawMug(sx + tw * 0.64, sy + th * 0.70, pr * 0.55);
  }
  ctx.restore();
}

function drawSoftWoodFloor(ox, oy, rw, rh, baseHex, plankColorHex, warm) {
  const fg = ctx.createLinearGradient(ox, oy, ox, oy + rh);
  fg.addColorStop(0, shade(baseHex, 8));
  fg.addColorStop(1, shade(baseHex, -10));
  ctx.fillStyle = fg;
  ctx.fillRect(ox, oy, rw, rh);

  const plankH = 26 * scale;
  const plankW = 86 * scale;
  for (let row = 0; row * plankH < rh; row++) {
    const shift = (row % 2) * (plankW * 0.45);
    for (let col = -1; col * plankW < rw + plankW; col++) {
      const px = ox + col * plankW + shift;
      const py = oy + row * plankH;
      const tone = ((row * 7 + col * 3) % 3) * 4 - 4;
      ctx.fillStyle = shade(plankColorHex, tone);
      ctx.fillRect(px + 1, py + 1, plankW - 2, plankH - 2);
      // Мягкая текстура волокон дерева
      ctx.fillStyle = warm ? 'rgba(255, 240, 215, 0.10)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(px + 4, py + plankH * 0.35, plankW - 8, 1.5 * scale);
      ctx.fillStyle = 'rgba(70, 42, 22, 0.14)';
      ctx.fillRect(px, py + plankH - 1.5, plankW, 1.5);
    }
  }
  // Мягкая тень вдоль стен комнаты
  const edge = 18 * scale;
  ctx.fillStyle = 'rgba(40, 22, 10, 0.14)';
  ctx.fillRect(ox, oy, rw, edge * 0.5);
  ctx.fillRect(ox, oy, edge * 0.45, rh);
  ctx.fillRect(ox + rw - edge * 0.45, oy, edge * 0.45, rh);
}

function drawCurrentRoom() {
  const room = ROOMS[state.room];
  const ox = worldToScreen(0, 0).x;
  const oy = worldToScreen(0, 0).y;
  const rw = room.w * scale, rh = room.h * scale;

  if (state.room === 'corridor') drawVolumetricFloor(ox, oy, rw, rh, '#d9c9a8', '#8b6b45', 'rgba(0,0,0,0.4)');
  else if (state.room === 'steam') drawVolumetricFloor(ox, oy, rw, rh, '#8d6e63', '#4e342e', 'rgba(0,0,0,0.45)');
  else if (state.room === 'shower') drawVolumetricFloor(ox, oy, rw, rh, '#d8edf2', '#8aa3ad', 'rgba(0,0,0,0.32)');
  else if (state.room === 'guests') drawVolumetricFloor(ox, oy, rw, rh, '#c59d70', '#7e5936', 'rgba(0,0,0,0.38)');
  else drawVolumetricFloor(ox, oy, rw, rh, '#d2b285', '#8b6b45', 'rgba(0,0,0,0.4)');

  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, rw, rh); ctx.clip();
  if (state.room === 'corridor') {
    drawSoftWoodFloor(ox, oy, rw, rh, '#dcc9a5', '#d2be96', true);
    for (const rug of room.rugs) { const rs = worldToScreen(rug.x, rug.y); drawRug(rs.x, rs.y, rug.w * scale, rug.h * scale, false); }
  } else if (state.room === 'steam') {
    drawSoftWoodFloor(ox, oy, rw, rh, '#946d54', '#866149', false);
  } else if (state.room === 'shower') {
    ctx.fillStyle = '#e0f2f4'; ctx.fillRect(ox, oy, rw, rh);
    const tile = 36 * scale, gap = 2.5 * scale;
    for (let y = oy; y < oy + rh; y += tile) {
      for (let x = ox; x < ox + rw; x += tile) {
        const alt = ((Math.round(x / tile) + Math.round(y / tile)) % 2 === 0);
        ctx.fillStyle = alt ? '#c8eaef' : '#bfe3ea';
        drawRoundRect(ctx, x + gap, y + gap, tile - gap * 2, tile - gap * 2, 4 * scale);
        ctx.fill();
      }
    }
  } else if (state.room === 'guests') {
    drawSoftWoodFloor(ox, oy, rw, rh, '#caa274', '#be9565', true);
    if (room.centerRug) {
      const rs = worldToScreen(room.centerRug.x, room.centerRug.y);
      drawRug(rs.x, rs.y, room.centerRug.w * scale, room.centerRug.h * scale, true);
    }
    if (room.treeRug) {
      const tr = room.treeRug;
      const rs = worldToScreen(tr.x, tr.y);
      drawRug(rs.x, rs.y, tr.w * scale, tr.h * scale, true);
    }
  } else {
    drawSoftWoodFloor(ox, oy, rw, rh, '#d2b285', '#c8a576', true);
    if (room.centerRug) {
      const cr = room.centerRug;
      const rs = worldToScreen(cr.x, cr.y);
      drawRug(rs.x, rs.y, cr.w * scale, cr.h * scale, true);
    }
  }
  if (state.room === 'lobby' && room.catRug) { const r = room.catRug; const rs = worldToScreen(r.x, r.y); drawRug(rs.x, rs.y, r.w * scale, r.h * scale, true); }
  ctx.restore();

  if (state.room === 'lobby') {
    for (const bed of room.beds) { const s = worldToScreen(bed.x, bed.y); drawSoftFurniture(s.x, s.y, bed.w * scale, bed.h * scale, '#2e7d32', '#1b4d24', 'rgba(0,0,0,0.35)', false); }
    if (room.sofa) { const s = worldToScreen(room.sofa.x, room.sofa.y); drawSofa(s.x, s.y, room.sofa.w * scale, room.sofa.h * scale); }
    const t = room.table; const ts = worldToScreen(t.x, t.y); drawVolumetricBlock(ts.x, ts.y, t.w * scale, t.h * scale, '#6d4c41', '#3e2723', 'rgba(0,0,0,0.4)');
    const wd = room.wardrobe; const ws = worldToScreen(wd.x, wd.y); drawVolumetricBlock(ws.x, ws.y, wd.w * scale, wd.h * scale, '#8d6e63', '#5d4037', 'rgba(0,0,0,0.45)');
    if (room.broomBox) drawBroomBox(room.broomBox);
    if (room.trashBin) drawTrashBin(room.trashBin);
  }
  if (state.room === 'steam') {
    if (room.stove) drawRussianBrickStove(room.stove);
    for (const shelf of room.shelves) { const s = worldToScreen(shelf.x, shelf.y); drawPlankShelf(s.x, s.y, shelf.w * scale, shelf.h * scale, shelf.level); }
    for (const b of (room.benches || [])) { const bs = worldToScreen(b.x, b.y); drawPlankShelf(bs.x, bs.y, b.w * scale, b.h * scale, 1); }
    if (room.faucet) drawFaucet(room.faucet);
  }
  if (state.room === 'shower') {
    drawShowerRoomObjects(room);
  }
  if (state.room === 'guests') {
    for (const sofa of room.diningSofas) { const s = worldToScreen(sofa.x, sofa.y); drawDiningSofa(s.x, s.y, sofa.w * scale, sofa.h * scale); }
    for (const t of room.diningTables) {
      const s = worldToScreen(t.x, t.y);
      const tw = t.w * scale, th = t.h * scale;
      drawVolumetricBlock(s.x, s.y, tw, th, '#6d4c41', '#3e2723', 'rgba(0,0,0,0.4)');
      drawTableMealSet(s.x, s.y, tw, th, t.mealSet, false);
    }
    for (const a of room.armchairs) {
      const s = worldToScreen(a.x, a.y);
      drawSoftFurniture(s.x, s.y, a.w * scale, a.h * scale, '#009B77', '#006B52', 'rgba(0,0,0,0.35)', true);
    }
    for (const t of room.armchairTables) {
      const s = worldToScreen(t.x, t.y);
      const tw = t.w * scale, th = t.h * scale;
      drawVolumetricBlock(s.x, s.y, tw, th, '#6d4c41', '#3e2723', 'rgba(0,0,0,0.4)');
      drawTableMealSet(s.x, s.y, tw, th, t.mealSet, true);
    }
    for (const gf of (room.gifts || [])) {
      const gs = worldToScreen(gf.x, gf.y);
      drawVolumetricBlock(gs.x, gs.y, gf.w * scale, gf.h * scale, gf.c, shade(gf.c, -25), 'rgba(0,0,0,0.3)');
      ctx.fillStyle = gf.r;
      ctx.fillRect(gs.x + gf.w * scale * 0.42, gs.y, gf.w * scale * 0.16, gf.h * scale);
      ctx.fillRect(gs.x, gs.y + gf.h * scale * 0.4, gf.w * scale, gf.h * scale * 0.18);
    }
    if (room.tree) {
      const s = worldToScreen(room.tree.x + room.tree.r, room.tree.y + room.tree.r);
      drawNewYearTree(s.x, s.y, room.tree.r * scale, scale);
    }
  }

  for (const d of (room.decor || [])) drawDecorItem(d);

  for (const key in room) {
    const obj = room[key];
    if (obj && obj.target && obj.x !== undefined && obj.w !== undefined && obj.y !== undefined && obj.h !== undefined) {
      drawDoor(obj, state.room);
    }
  }
  drawFog();
}

function drawGuestsInRoom(roomName) {
  if (!state.guests || !Array.isArray(state.guests)) return;
  for (const g of state.guests) {
    if (!g || g.room !== roomName || g.x === undefined || g.y === undefined || isNaN(g.x) || isNaN(g.y)) continue;
    drawGuest(g);
  }
}

function drawGuestNameTag(sx, sy, g) {
  const isWaiting = g.dialogState === 'waiting_for_player';
  ctx.save();
  ctx.font = `bold ${10.5 * scale}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  if (isWaiting) {
    const pulse = 0.78 + 0.22 * Math.sin(performance.now() / 180);
    const tw = ctx.measureText(`⏳ ${g.name}`).width + 10 * scale;
    const th = 14 * scale;
    ctx.fillStyle = `rgba(255, 193, 7, ${pulse})`;
    drawRoundRect(ctx, sx - tw / 2, sy - th, tw, th, 5 * scale);
    ctx.fill();
    ctx.fillStyle = '#1a1208';
    ctx.fillText(`⏳ ${g.name}`, sx, sy - 2 * scale);
  } else {
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 2.5 * scale;
    ctx.fillStyle = g.gender === 'female' ? '#ffe0ec' : '#ffffff';
    ctx.strokeText(g.name, sx, sy);
    ctx.fillText(g.name, sx, sy);
  }
  ctx.restore();
}

function drawGuestInWater(sx, sy, r, g, skin, kind) {
  const t = performance.now() / 1000;
  ctx.save();
  ctx.translate(sx, sy);

  // Круги на воде
  const rip1 = ((t * 0.9 + g.id * 0.3) % 1);
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - rip1)})`;
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.15, r * (0.65 + rip1 * 0.75), r * (0.28 + rip1 * 0.35), 0, 0, Math.PI * 2);
  ctx.stroke();

  if (kind === 'pool') {
    const a = Math.atan2(Math.sin(g.dir), Math.cos(g.dir));
    if (a > Math.PI / 2 || a < -Math.PI / 2) ctx.scale(-1, 1);
    const stroke = Math.sin(t * 6 + g.id) * 0.65;
    // Гребущие руки в воде
    ctx.fillStyle = skin;
    ctx.save(); ctx.translate(r * 0.35, 0); ctx.rotate(stroke);
    drawRoundRect(ctx, 0, -r * 0.14, r * 0.65, r * 0.28, r * 0.14); ctx.fill();
    ctx.restore();
  }

  // Плечи и верх груди над водой
  const headSize = r * 0.85;
  ctx.fillStyle = skin;
  drawRoundRect(ctx, -r * 0.52, -r * 0.15, r * 1.04, r * 0.42, r * 0.2); ctx.fill();
  if (g.gender === 'female') {
    ctx.fillStyle = g.swimsuitColor;
    drawRoundRect(ctx, -r * 0.48, 0, r * 0.96, r * 0.2, r * 0.08); ctx.fill();
  }

  // Водная кромка поверх плеч
  ctx.fillStyle = 'rgba(3, 155, 229, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.18, r * 0.68, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  const headCY = -r * 0.48;
  const headGrad = ctx.createRadialGradient(-headSize * 0.2, headCY - headSize * 0.2, headSize * 0.1, 0, headCY, headSize * 0.6);
  headGrad.addColorStop(0, shade(skin, 20)); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad;
  ctx.beginPath(); ctx.arc(0, headCY, headSize * 0.55, 0, Math.PI * 2); ctx.fill();

  ctx.save(); ctx.translate(0, headCY);
  drawGuestHair(ctx, g, headSize, 0);
  drawCuteFace(headSize, 0, { smileStyle: 'default' });
  drawGuestGlasses(ctx, g, headSize);
  ctx.restore();

  if (kind === 'font') {
    // Лёгкий бодрящий парок над купелью
    ctx.fillStyle = 'rgba(225, 245, 254, 0.55)';
    ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.9 + Math.sin(t * 2 + g.id) * 3, 4 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.85 + Math.cos(t * 2 + g.id) * 3, 3.5 * scale, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawGuest(g) {
  if (!g || g.x === undefined || g.y === undefined || isNaN(g.x) || isNaN(g.y) || !ROOMS[g.room]) return;
  if (g.action === 'in_toilet') return; // Скрыт за закрытой дверью туалета

  const s = worldToScreen(g.x, g.y);
  const r = 18 * scale * PLAYER_SCALE;

  if (g.action === 'swimming_in_pool' || g.action === 'cooling_in_font') {
    let skin = g.skinColor;
    drawGuestInWater(s.x, s.y, r, g, skin, g.action === 'swimming_in_pool' ? 'pool' : 'font');
    drawGuestNameTag(s.x, s.y - 34 * scale * PLAYER_SCALE, g);
    return;
  }

  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + r * 0.9, r * 0.85, r * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  drawGuestNameTag(s.x, s.y - 40 * scale * PLAYER_SCALE, g);

  const sitting = (g.action === 'sitting_eating' || g.action === 'sitting_eating2' || g.action === 'waiting_on_seat');
  const isEating = (g.action === 'sitting_eating' || g.action === 'sitting_eating2');
  const lyingBench = (g.action === 'lying_bench' || g.dialogState === 'lying_on_bench');
  const undressing = g.action === 'undressing';
  const dressing = g.action === 'dressing';
  const heating = (g.action === 'heating' || lyingBench);
  const walking = g.action.startsWith('walking') || g.action.startsWith('going_') || g.action === 'entering' || g.action === 'seeking_steam_spot' || g.action === 'seeking_seat2' || (g.dialogState === 'following_player' && g.path && g.path.length > 0);

  let skin = g.skinColor;
  if (heating && g.heated > 0) {
    const t = Math.min(1, g.heated);
    const base = hexToRgb(skin);
    const target = { r: 230, g: 150, b: 130 };
    skin = `rgb(${Math.round(base.r + (target.r - base.r) * t * 0.55)}, ${Math.round(base.g + (target.g - base.g) * t * 0.55)}, ${Math.round(base.b + (target.b - base.b) * t * 0.55)})`;
  }

  if (lyingBench) drawGuestLying(s.x, s.y, r, g, skin);
  else if (sitting) drawGuestSeated(s.x, s.y, r, g, skin, isEating);
  else drawGuestStanding(s.x, s.y, r, g, skin, undressing, dressing, walking);
}

function hexToRgb(hex) {
  const num = parseInt(hex.replace('#',''), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function drawGuestBody(ctx, g, skin, torsoW, torsoH) {
  const skinColor = g.skinColor || skin || '#f1c27d';
  const swimsuitColor = g.swimsuitColor || '#e91e63';
  const clothTopColor = g.topColor || g.clothTopColor || '#c62828';
  const clothBottomColor = g.bottomColor || g.clothBottomColor || '#1a237e';
  const hairColor = g.hairColor || '#5a3a1a';
  const shoesColor = g.shoesColor || '#3e2723';
  const bathHatColor = g.bathHatColor || '#ffffff';

  let tw = torsoW, th = torsoH;
  if (g.gender === 'female') {
    if (g.bodyType === 'slim') { tw *= 0.78; th *= 1.02; }
    else if (g.bodyType === 'curvy') { tw *= 0.96; th *= 0.98; }
    else { tw *= 0.86; th *= 1.0; }
  } else {
    if (g.bodyType === 'thin') { tw *= 0.8; th *= 1.05; }
    else if (g.bodyType === 'muscular') { tw *= 1.2; th *= 1.0; }
    else if (g.bodyType === 'belly') { tw *= 1.15; th *= 0.95; }
  }

  if (g.clothed) {
    const topGrad = ctx.createLinearGradient(-tw/2, -th/2, tw/2, th/2);
    topGrad.addColorStop(0, shade(clothTopColor, 12)); topGrad.addColorStop(1, clothTopColor);
    ctx.fillStyle = topGrad;
    drawRoundRect(ctx, -tw/2, -th/2, tw, th, tw * 0.18); ctx.fill();
  } else if (g.gender === 'female') {
    // Девушка в купальнике!
    ctx.fillStyle = skinColor;
    drawRoundRect(ctx, -tw/2, -th/2, tw, th, tw * 0.18); ctx.fill();
    ctx.fillStyle = swimsuitColor;
    drawRoundRect(ctx, -tw * 0.48, -th * 0.25, tw * 0.96, th * 0.28, tw * 0.1); ctx.fill();
    drawRoundRect(ctx, -tw * 0.5, th * 0.22, tw, th * 0.3, tw * 0.12); ctx.fill();
  } else {
    ctx.fillStyle = skinColor;
    drawRoundRect(ctx, -tw/2, -th/2, tw, th, tw * 0.18); ctx.fill();
    if (g.bodyType === 'muscular') { ctx.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 2; i++) ctx.fillRect(-tw*0.1, -th*0.15 + i * th * 0.15, tw * 0.2, 2); }
    if (g.bodyType === 'belly') { ctx.fillStyle = skinColor; ctx.beginPath(); ctx.ellipse(0, th * 0.15, tw * 0.4, th * 0.2, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = clothBottomColor;
    drawRoundRect(ctx, -tw/2, th*0.25, tw, th*0.3, tw*0.1); ctx.fill();
  }
}

function drawGuestHair(ctx, g, headSize, headY) {
  if (g.hairStyle === 'bald') return;
  ctx.fillStyle = g.hairColor;
  if (g.gender === 'female') {
    if (g.hairStyle === 'long') {
      ctx.beginPath(); ctx.arc(0, headY - headSize * 0.05, headSize * 0.62, Math.PI, 0); ctx.fill();
      ctx.fillRect(-headSize*0.62, headY - headSize*0.05, headSize*0.22, headSize*0.95);
      ctx.fillRect(headSize*0.4, headY - headSize*0.05, headSize*0.22, headSize*0.95);
    } else if (g.hairStyle === 'ponytail') {
      ctx.beginPath(); ctx.arc(0, headY - headSize * 0.1, headSize * 0.58, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(-headSize * 0.55, headY - headSize * 0.15, headSize * 0.28, 0, Math.PI * 2); ctx.fill();
    } else if (g.hairStyle === 'bun') {
      ctx.beginPath(); ctx.arc(0, headY - headSize * 0.12, headSize * 0.56, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(0, headY - headSize * 0.68, headSize * 0.25, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(0, headY - headSize * 0.1, headSize * 0.6, Math.PI, 0); ctx.fill();
      ctx.fillRect(-headSize*0.6, headY - headSize*0.1, headSize*0.18, headSize*0.55);
      ctx.fillRect(headSize*0.42, headY - headSize*0.1, headSize*0.18, headSize*0.55);
    }
    return;
  }
  if (g.hairStyle === 'short') { ctx.beginPath(); ctx.arc(0, headY - headSize * 0.15, headSize * 0.56, Math.PI, 0); ctx.fill(); }
  else if (g.hairStyle === 'medium') { ctx.beginPath(); ctx.arc(0, headY - headSize * 0.1, headSize * 0.58, Math.PI, 0); ctx.fill(); ctx.fillRect(-headSize*0.58, headY - headSize*0.1, headSize*0.15, headSize*0.5); ctx.fillRect(headSize*0.43, headY - headSize*0.1, headSize*0.15, headSize*0.5); }
  else if (g.hairStyle === 'long') { ctx.beginPath(); ctx.arc(0, headY - headSize * 0.05, headSize * 0.6, Math.PI, 0); ctx.fill(); ctx.fillRect(-headSize*0.6, headY - headSize*0.05, headSize*0.2, headSize*0.8); ctx.fillRect(headSize*0.4, headY - headSize*0.05, headSize*0.2, headSize*0.8); }
}

function drawGuestHat(ctx, g, headSize, headY) {
  if (g.room === 'steam' || g.dialogState === 'lying_on_bench') {
    ctx.save();
    ctx.translate(0, headY);
    drawBathHat(ctx, headSize, g.bathHatColor);
    ctx.restore();
    return;
  }
  if (g.hatStyle === 'none') return;
  if (g.hatStyle === 'cap') { ctx.fillStyle = '#2e4a8a'; ctx.beginPath(); ctx.arc(0, headY - headSize * 0.35, headSize * 0.55, Math.PI, 0); ctx.fill(); ctx.fillRect(-headSize*0.55, headY - headSize*0.35, headSize*0.55, headSize*0.1); }
  else if (g.hatStyle === 'beanie') { ctx.fillStyle = '#a8322e'; ctx.beginPath(); ctx.arc(0, headY - headSize * 0.3, headSize * 0.55, Math.PI, 0); ctx.fill(); ctx.fillRect(-headSize*0.55, headY - headSize*0.3, headSize*1.1, headSize*0.15); }
  else if (g.hatStyle === 'bandana') { ctx.fillStyle = '#3e7d3e'; ctx.fillRect(-headSize*0.55, headY - headSize*0.35, headSize*1.1, headSize*0.18); }
}

function drawGuestGlasses(ctx, g, headSize) {
  if (!g.glasses) return;
  const eyeY = -headSize * 0.05; const eyeDx = headSize * 0.16; const lensR = headSize * 0.15;
  ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(1.2, headSize * 0.05);
  ctx.beginPath(); ctx.arc(-eyeDx, eyeY, lensR, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(eyeDx, eyeY, lensR, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-eyeDx + lensR, eyeY); ctx.lineTo(eyeDx - lensR, eyeY); ctx.stroke();
}

function drawGuestStanding(sx, sy, r, g, skin, undressing, dressing, walking) {
  ctx.save();
  ctx.translate(sx, sy);
  let faceLeft = false;
  const a = Math.atan2(Math.sin(g.dir), Math.cos(g.dir));
  if (a > Math.PI / 2 || a < -Math.PI / 2) faceLeft = true;
  if (faceLeft) ctx.scale(-1, 1);
  if (walking) ctx.rotate(Math.sin(g.walkTime * 0.5) * 0.05);
  let legSwing = 0, armSwing = 0;
  if (walking) { legSwing = Math.sin(g.walkTime) * 0.4; armSwing = Math.cos(g.walkTime) * 0.4; }
  const headSize = r * 0.85;
  const torsoW = r * 1.1, torsoH = r * 1.3;
  const limbW = r * 0.38, limbH = r * 1.0;

  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * torsoW/4, torsoH/2);
    ctx.rotate(s === -1 ? legSwing : -legSwing);
    ctx.fillStyle = g.clothed ? g.bottomColor : (g.gender === 'female' ? g.swimsuitColor : g.bottomColor);
    drawRoundRect(ctx, -limbW/2, 0, limbW, limbH * 0.42, limbW/2); ctx.fill();
    ctx.fillStyle = skin;
    drawRoundRect(ctx, -limbW/2, limbH * 0.38, limbW, limbH * 0.62, limbW/2); ctx.fill();
    if (g.clothed) { ctx.fillStyle = g.shoesColor; drawRoundRect(ctx, -limbW/2 - 1, limbH * 0.82, limbW + 2, limbH * 0.18, limbW/2); ctx.fill(); }
    ctx.restore();
  }
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * (torsoW/2 + limbW/2), -torsoH/2 + limbW/2);
    ctx.rotate(s === -1 ? -armSwing : armSwing);
    ctx.fillStyle = g.clothed ? g.topColor : skin;
    drawRoundRect(ctx, -limbW/2, 0, limbW, limbH * 0.4, limbW/2); ctx.fill();
    ctx.fillStyle = skin;
    drawRoundRect(ctx, -limbW/2, limbH * 0.35, limbW, limbH * 0.65, limbW/2); ctx.fill();
    ctx.restore();
  }
  drawGuestBody(ctx, g, skin, torsoW, torsoH);
  const headCY = -torsoH/2 - headSize * 0.4;
  const headGrad = ctx.createRadialGradient(-headSize*0.2, headCY - headSize*0.2, headSize*0.1, 0, headCY, headSize*0.6);
  headGrad.addColorStop(0, shade(skin, 20)); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad;
  ctx.beginPath(); ctx.arc(0, headCY, headSize * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(0, headCY);
  drawGuestHair(ctx, g, headSize, 0);
  drawCuteFace(headSize, 0, { smileStyle: 'default' });
  drawGuestGlasses(ctx, g, headSize);
  drawGuestHat(ctx, g, headSize, 0);
  ctx.restore();

  if (undressing) {
    ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(performance.now()/150) * 0.3;
    ctx.font = `${r * 0.8}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('👕', 0, -torsoH * 0.3);
    ctx.restore();
  }
  if (dressing) {
    ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(performance.now()/150) * 0.3;
    ctx.font = `${r * 0.8}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🧥', 0, -torsoH * 0.3);
    ctx.restore();
  }
  ctx.restore();
}

function drawGuestSeated(sx, sy, r, g, skin, isEating) {
  ctx.save();
  ctx.translate(sx, sy);
  const headSize = r * 0.85;
  const torsoW = r * 1.0, torsoH = r * 1.1;
  const limbW = r * 0.38, limbH = r * 1.0;

  let faceLeft = false;
  if (Math.abs(Math.cos(g.dir)) > 0.3) {
    if (Math.cos(g.dir) < 0) faceLeft = true;
  } else {
    if (g.dir === -Math.PI / 2) faceLeft = true;
  }
  if (faceLeft) ctx.scale(-1, 1);

  ctx.fillStyle = g.clothed ? g.bottomColor : (g.gender === 'female' ? g.swimsuitColor : g.bottomColor);
  drawRoundRect(ctx, -torsoW * 0.35, torsoH * 0.25, torsoW * 0.7, limbW * 1.1, limbW/2); ctx.fill();
  ctx.fillStyle = skin;
  drawRoundRect(ctx, torsoW * 0.15, torsoH * 0.25 + limbW, limbW, limbH * 0.55, limbW/2); ctx.fill();
  drawRoundRect(ctx, -torsoW * 0.5, torsoH * 0.25 + limbW, limbW, limbH * 0.55, limbW/2); ctx.fill();

  const eatWave = isEating ? Math.sin(performance.now() / 160 + g.id) : 0;
  ctx.save();
  ctx.translate(torsoW * 0.42, -torsoH * 0.05);
  if (isEating) ctx.rotate(-0.45 + eatWave * 0.35);
  ctx.fillStyle = g.clothed ? g.topColor : skin;
  drawRoundRect(ctx, 0, 0, limbW, limbH * 0.45, limbW/2); ctx.fill();
  ctx.fillStyle = skin;
  drawRoundRect(ctx, limbW * 0.2, limbH * 0.35, limbW * 0.8, limbH * 0.4, limbW/3); ctx.fill();
  if (isEating) {
    // Настоящая еда/кружка в руке у гостя
    ctx.save();
    ctx.translate(limbW * 0.65, limbH * 0.72);
    if (g.mealKind === 'kvass') {
      ctx.fillStyle = '#a1642a';
      drawRoundRect(ctx, -limbW * 0.45, -limbW * 0.5, limbW * 0.9, limbW * 1.0, 2); ctx.fill();
      ctx.fillStyle = '#fff8e1';
      ctx.beginPath(); ctx.ellipse(0, -limbW * 0.5, limbW * 0.48, limbW * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = Math.max(1.5, limbW * 0.18);
      ctx.beginPath(); ctx.moveTo(-limbW * 0.2, limbW * 0.3); ctx.lineTo(limbW * 0.4, -limbW * 0.7); ctx.stroke();
      ctx.fillStyle = g.mealKind === 'salad' ? '#66bb6a' : (g.mealKind === 'shrimp' ? '#ff7043' : '#8d4e2a');
      ctx.beginPath(); ctx.arc(limbW * 0.28, -limbW * 0.52, limbW * 0.34, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  drawGuestBody(ctx, g, skin, torsoW, torsoH);

  const headCY = -torsoH/2 - headSize * 0.4;
  const headGrad = ctx.createRadialGradient(-headSize*0.2, headCY - headSize*0.2, headSize*0.1, 0, headCY, headSize*0.6);
  headGrad.addColorStop(0, shade(skin, 20)); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad;
  ctx.beginPath(); ctx.arc(0, headCY, headSize * 0.55, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.translate(0, headCY);
  if (isEating) ctx.rotate(Math.sin(performance.now() / 220 + g.id) * 0.07);
  drawGuestHair(ctx, g, headSize, 0);
  drawCuteFace(headSize, 0, isEating ? { smileStyle: 'open', chew: Math.abs(Math.sin(performance.now() / 140 + g.id)) * headSize * 0.05 } : { smileStyle: 'default' });
  drawGuestGlasses(ctx, g, headSize);
  drawGuestHat(ctx, g, headSize, 0);
  ctx.restore();

  ctx.restore();
}

function drawGuestLying(sx, sy, r, g, skin) {
  ctx.save();
  ctx.translate(sx, sy);
  const headSize = r * 0.85, torsoW = r * 1.0, torsoH = r * 1.2, limbW = r * 0.38, limbH = r * 1.0;

  ctx.fillStyle = g.gender === 'female' ? g.swimsuitColor : g.bottomColor;
  drawRoundRect(ctx, torsoW * 0.4, -torsoH * 0.35, limbH * 0.45, limbW, limbW/2); ctx.fill();
  drawRoundRect(ctx, torsoW * 0.4, torsoH * 0.05, limbH * 0.45, limbW, limbW/2); ctx.fill();
  ctx.fillStyle = skin;
  drawRoundRect(ctx, torsoW * 0.4 + limbH * 0.35, -torsoH * 0.35, limbH * 0.65, limbW, limbW/2); ctx.fill();
  drawRoundRect(ctx, torsoW * 0.4 + limbH * 0.35, torsoH * 0.05, limbH * 0.65, limbW, limbW/2); ctx.fill();

  ctx.fillStyle = skin;
  drawRoundRect(ctx, -torsoW * 0.1, -torsoH * 0.48, limbH * 0.75, limbW * 0.85, limbW/2); ctx.fill();
  drawRoundRect(ctx, -torsoW * 0.1, torsoH * 0.28, limbH * 0.75, limbW * 0.85, limbW/2); ctx.fill();

  ctx.fillStyle = skin;
  drawRoundRect(ctx, -torsoW * 0.4, -torsoH * 0.4, torsoW * 0.8, torsoH * 0.85, torsoW * 0.18); ctx.fill();
  ctx.fillStyle = g.gender === 'female' ? g.swimsuitColor : g.bottomColor;
  drawRoundRect(ctx, torsoW * 0.15, -torsoH * 0.4, torsoW * 0.28, torsoH * 0.85, torsoW * 0.1); ctx.fill();
  if (g.gender === 'female') {
    drawRoundRect(ctx, -torsoW * 0.15, -torsoH * 0.4, torsoW * 0.22, torsoH * 0.85, torsoW * 0.08); ctx.fill();
  }

  const headCX = -torsoW * 0.4 - headSize * 0.5, headCY = 0;
  const headGrad = ctx.createRadialGradient(headCX - headSize*0.2, headCY - headSize*0.2, headSize*0.1, headCX, headCY, headSize*0.6);
  headGrad.addColorStop(0, shade(skin, 20)); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad; ctx.beginPath(); ctx.arc(headCX, headCY, headSize * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(headCX, headCY); ctx.rotate(-Math.PI / 2);
  drawCuteFace(headSize, 0, { smileStyle: 'sleep' });
  drawGuestGlasses(ctx, g, headSize);
  drawBathHat(ctx, headSize, g.bathHatColor);
  ctx.restore();
  ctx.restore();
}

function drawCat() {
  const c = state.cat;
  if (!c.initialized) return;
  const s = worldToScreen(c.x, c.y);
  const baseR = 14 * scale * 1.1;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + baseR * 0.9, baseR * 1.1, baseR * 0.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const sleeping = c.action === 'sleeping';
  const petting = c.action === 'being_petted';
  const eating = c.action === 'eating';
  ctx.save(); ctx.translate(s.x, s.y);
  let faceLeft = false;
  if (!sleeping) { const a = Math.atan2(Math.sin(c.dir), Math.cos(c.dir)); if (a > Math.PI / 2 || a < -Math.PI / 2) faceLeft = true; }
  if (faceLeft) ctx.scale(-1, 1);
  if (petting) { ctx.scale(1.06, 0.94); } else if (sleeping) { ctx.scale(1.05, 0.85); ctx.translate(0, baseR * 0.25); }
  const fur = '#f59b42'; const furDark = '#c97224'; const earInner = '#e89ba3';
  const bodyW = baseR * 1.4, bodyH = baseR * 0.95, headR = baseR * 0.65, headX = bodyW * 0.35, headY = -bodyH * 0.35;
  ctx.save(); ctx.translate(-bodyW * 0.45, -bodyH * 0.1);
  const tailSwing = sleeping ? 0.1 : Math.sin(performance.now() / 220) * 0.35;
  ctx.rotate(tailSwing); ctx.strokeStyle = fur; ctx.lineWidth = Math.max(2, baseR * 0.22); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-baseR * 0.7, -baseR * 0.3, -baseR * 0.55, -baseR * 0.95); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = fur; drawRoundRect(ctx, -bodyW/2, -bodyH/2, bodyW, bodyH, bodyH * 0.45); ctx.fill();
  ctx.fillStyle = furDark;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(i * baseR * 0.28, -bodyH * 0.25, baseR * 0.08, bodyH * 0.28, 0, 0, Math.PI * 2); ctx.fill(); }
  if (!sleeping) {
    const step = c.action === 'walking' ? Math.sin(performance.now() / 120) * 0.25 : 0;
    ctx.fillStyle = furDark; drawRoundRect(ctx, -bodyW * 0.35 + step * baseR, bodyH * 0.3, baseR * 0.25, baseR * 0.45, baseR * 0.1); ctx.fill();
    ctx.fillStyle = fur; drawRoundRect(ctx, bodyW * 0.2 - step * baseR, bodyH * 0.3, baseR * 0.25, baseR * 0.45, baseR * 0.1); ctx.fill();
  }
  ctx.save(); ctx.translate(headX, headY);
  if (eating) { ctx.rotate(Math.sin(performance.now() / 150) * 0.15); }
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.moveTo(-headR * 0.55, -headR * 0.3); ctx.lineTo(-headR * 0.75, -headR * 0.95); ctx.lineTo(-headR * 0.1, -headR * 0.55); ctx.closePath(); ctx.fill();
  ctx.fillStyle = earInner;
  ctx.beginPath(); ctx.moveTo(-headR * 0.5, -headR * 0.38); ctx.lineTo(-headR * 0.65, -headR * 0.82); ctx.lineTo(-headR * 0.2, -headR * 0.52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.moveTo(headR * 0.55, -headR * 0.3); ctx.lineTo(headR * 0.75, -headR * 0.95); ctx.lineTo(headR * 0.1, -headR * 0.55); ctx.closePath(); ctx.fill();
  ctx.fillStyle = earInner;
  ctx.beginPath(); ctx.moveTo(headR * 0.5, -headR * 0.38); ctx.lineTo(headR * 0.65, -headR * 0.82); ctx.lineTo(headR * 0.2, -headR * 0.52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = fur; ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1, baseR * 0.06);
  ctx.beginPath(); ctx.moveTo(-headR * 0.25, headR * 0.1); ctx.lineTo(-headR * 0.85, -headR * 0.05); ctx.moveTo(-headR * 0.25, headR * 0.22); ctx.lineTo(-headR * 0.85, headR * 0.25); ctx.moveTo(headR * 0.25, headR * 0.1); ctx.lineTo(headR * 0.85, -headR * 0.05); ctx.moveTo(headR * 0.25, headR * 0.22); ctx.lineTo(headR * 0.85, headR * 0.25); ctx.stroke();
  if (sleeping) { ctx.strokeStyle = '#333'; ctx.lineWidth = Math.max(1.5, baseR * 0.09); ctx.beginPath(); ctx.arc(-headR * 0.35, -headR * 0.05, headR * 0.18, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(headR * 0.35, -headR * 0.05, headR * 0.18, 0.2, Math.PI - 0.2); ctx.stroke(); }
  else if (petting) { ctx.strokeStyle = '#333'; ctx.lineWidth = Math.max(1.5, baseR * 0.09); ctx.beginPath(); ctx.arc(-headR * 0.35, -headR * 0.05, headR * 0.18, Math.PI + 0.2, -0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(headR * 0.35, -headR * 0.05, headR * 0.18, Math.PI + 0.2, -0.2); ctx.stroke(); }
  else { ctx.fillStyle = '#2b542c'; ctx.beginPath(); ctx.arc(-headR * 0.35, -headR * 0.05, headR * 0.2, 0, Math.PI * 2); ctx.arc(headR * 0.35, -headR * 0.05, headR * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#111'; ctx.fillRect(-headR * 0.38, -headR * 0.18, headR * 0.06, headR * 0.26); ctx.fillRect(headR * 0.32, -headR * 0.18, headR * 0.06, headR * 0.26); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-headR * 0.42, -headR * 0.12, headR * 0.06, 0, Math.PI * 2); ctx.arc(headR * 0.28, -headR * 0.12, headR * 0.06, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#e57373'; ctx.beginPath(); ctx.moveTo(-headR * 0.12, headR * 0.1); ctx.lineTo(headR * 0.12, headR * 0.1); ctx.lineTo(0, headR * 0.24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#333'; ctx.lineWidth = Math.max(1.2, baseR * 0.07); ctx.beginPath(); ctx.moveTo(0, headR * 0.24); ctx.lineTo(0, headR * 0.36); ctx.arc(-headR * 0.12, headR * 0.36, headR * 0.12, 0, Math.PI); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, headR * 0.36); ctx.arc(headR * 0.12, headR * 0.36, headR * 0.12, 0, Math.PI); ctx.stroke();
  if (eating && c.eatFish) { ctx.font = `${baseR * 1.1}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🐟', headR * 0.85, headR * 0.35); }
  ctx.restore(); ctx.restore();
  for (const h of c.hearts) { const hs = worldToScreen(h.x, h.y); const alpha = 1 - (h.age / h.life); ctx.save(); ctx.globalAlpha = Math.max(0, alpha); ctx.font = `${12 * scale}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❤️', hs.x, hs.y); ctx.restore(); }
}

function drawBathHat(ctx, headSize, hatColor) {
  ctx.save();
  ctx.fillStyle = hatColor || state.hatColor;
  ctx.beginPath();
  ctx.moveTo(-headSize * 0.45, -headSize * 0.38);
  ctx.quadraticCurveTo(-headSize * 0.55, -headSize * 0.95, 0, -headSize * 1.02);
  ctx.quadraticCurveTo(headSize * 0.55, -headSize * 0.95, headSize * 0.45, -headSize * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = Math.max(1, headSize * 0.04);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -headSize * 1.06, headSize * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCuteFace(headSize, headY, opts) {
  opts = opts || {};
  const smileStyle = opts.smileStyle || 'default';
  const chew = opts.chew || 0;
  const eyeY = headY - headSize * 0.05;
  const eyeDx = headSize * 0.16;
  const eyeR = Math.max(2, headSize * 0.13);
  const pupilR = Math.max(1.2, headSize * 0.07);
  const hlR = Math.max(0.8, headSize * 0.035);

  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-eyeDx, eyeY, eyeR, 0, Math.PI * 2); ctx.arc(eyeDx, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-eyeDx, eyeY, pupilR, 0, Math.PI * 2); ctx.arc(eyeDx, eyeY, pupilR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-eyeDx - pupilR * 0.35, eyeY - pupilR * 0.35, hlR, 0, Math.PI * 2); ctx.arc(eyeDx - pupilR * 0.35, eyeY - pupilR * 0.35, hlR, 0, Math.PI * 2); ctx.fill();

  const cheekY = eyeY + headSize * 0.16;
  const cheekDx = headSize * 0.25;
  ctx.fillStyle = 'rgba(255, 110, 130, 0.35)';
  ctx.beginPath(); ctx.ellipse(-cheekDx, cheekY, eyeR * 0.85, eyeR * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cheekDx, cheekY, eyeR * 0.85, eyeR * 0.5, 0, 0, Math.PI * 2); ctx.fill();

  const mouthY = eyeY + headSize * 0.24 + chew;
  ctx.strokeStyle = '#333';
  ctx.lineWidth = Math.max(1.4, headSize * 0.06);
  ctx.lineCap = 'round';
  if (smileStyle === 'open') {
    ctx.fillStyle = '#c94a5a';
    ctx.beginPath();
    ctx.ellipse(0, mouthY + headSize * 0.03, headSize * 0.11, headSize * 0.08 + chew * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (smileStyle === 'sleep') {
    ctx.beginPath(); ctx.arc(0, mouthY - headSize * 0.02, headSize * 0.08, 0.2, Math.PI - 0.2); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, mouthY - headSize * 0.05, headSize * 0.12, 0.15, Math.PI - 0.15); ctx.stroke();
  }
}

function getP(p) {
  if (!p) return {
    shirtColor: state.shirtColor,
    shirtStyle: state.shirtStyle,
    shortsColor: state.shortsColor,
    shortsStyle: state.shortsStyle,
    hatColor: state.hatColor,
    hatStyle: state.hatStyle,
    bathHatColor: state.bathHatColor,
    shoesColor: state.shoesColor,
    shoesStyle: state.shoesStyle,
    glovesColor: state.glovesColor,
    glovesStyle: state.glovesStyle,
    hairId: state.hairId,
    glassesColor: state.glassesColor,
    glassesStyle: state.glassesStyle,
    broomState: state.player.broomState,
    room: state.room
  };
  return {
    shirtColor: p.shirt_color || p.shirtColor || state.shirtColor,
    shirtStyle: p.shirt_style || p.shirtStyle || state.shirtStyle,
    shortsColor: p.shorts_color || p.shortsColor || state.shortsColor,
    shortsStyle: p.shorts_style || p.shortsStyle || state.shortsStyle,
    hatColor: p.hat_color !== undefined ? p.hat_color : (p.hatColor !== undefined ? p.hatColor : state.hatColor),
    hatStyle: p.hat_style || p.hatStyle || state.hatStyle,
    bathHatColor: p.bath_hat_color || p.bathHatColor || state.bathHatColor,
    shoesColor: p.shoes_color || p.shoesColor || state.shoesColor,
    shoesStyle: p.shoes_style || p.shoesStyle || state.shoesStyle,
    glovesColor: p.gloves_color || p.glovesColor || state.glovesColor,
    glovesStyle: p.gloves_style || p.glovesStyle || state.glovesStyle,
    hairId: p.hair_id || p.hairId || p.hair_style || p.hairStyle || state.hairId,
    glassesColor: p.glasses_color || p.glassesColor || state.glassesColor,
    glassesStyle: p.glasses_style || p.glassesStyle || state.glassesStyle,
    broomState: p.broom_state || p.broomState || 'none',
    room: p.room || state.room
  };
}

function drawPlayerHair(ctx, headSize, headY, pData) {
  const d = getP(pData);
  if (!d.hairId || d.hairId === 'none') return;
  const opt = HAIR_OPTIONS.find(h => h.id === d.hairId);
  if (!opt || opt.color === 'none') return;
  ctx.save();
  ctx.fillStyle = opt.color;
  if (opt.style === 'mohawk') {
    ctx.beginPath();
    ctx.moveTo(-headSize * 0.16, headY - headSize * 0.42);
    ctx.lineTo(0, headY - headSize * 1.18);
    ctx.lineTo(headSize * 0.16, headY - headSize * 0.42);
    ctx.closePath(); ctx.fill();
  } else if (opt.style === 'braid') {
    ctx.beginPath(); ctx.arc(0, headY - headSize * 0.1, headSize * 0.59, Math.PI, 0); ctx.fill();
    drawRoundRect(ctx, -headSize * 0.62, headY - headSize * 0.08, headSize * 0.22, headSize * 0.92, headSize * 0.1); ctx.fill();
    drawRoundRect(ctx, headSize * 0.40, headY - headSize * 0.08, headSize * 0.22, headSize * 0.92, headSize * 0.1); ctx.fill();
  } else if (opt.style === 'afro') {
    ctx.beginPath();
    ctx.arc(0, headY - headSize * 0.22, headSize * 0.78, Math.PI * 0.95, Math.PI * 2.05);
    ctx.arc(-headSize * 0.48, headY - headSize * 0.12, headSize * 0.34, 0, Math.PI * 2);
    ctx.arc(headSize * 0.48, headY - headSize * 0.12, headSize * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (opt.style === 'bun') {
    ctx.beginPath(); ctx.arc(0, headY - headSize * 0.12, headSize * 0.58, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(0, headY - headSize * 0.72, headSize * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.fillRect(-headSize * 0.2, headY - headSize * 0.56, headSize * 0.4, headSize * 0.09);
  } else if (opt.style === 'wave') {
    ctx.beginPath();
    ctx.arc(0, headY - headSize * 0.12, headSize * 0.60, Math.PI, 0);
    ctx.quadraticCurveTo(headSize * 0.3, headY - headSize * 0.85, -headSize * 0.15, headY - headSize * 0.76);
    ctx.fill();
    ctx.fillRect(-headSize * 0.58, headY - headSize * 0.1, headSize * 0.16, headSize * 0.42);
    ctx.fillRect(headSize * 0.42, headY - headSize * 0.1, headSize * 0.16, headSize * 0.42);
  } else {
    ctx.beginPath(); ctx.arc(0, headY - headSize * 0.1, headSize * 0.59, Math.PI, 0); ctx.fill();
    ctx.fillRect(-headSize * 0.58, headY - headSize * 0.1, headSize * 0.16, headSize * 0.45);
    ctx.fillRect(headSize * 0.42, headY - headSize * 0.1, headSize * 0.16, headSize * 0.45);
  }
  ctx.restore();
}

function drawPlayerGlasses(ctx, headSize, headY, pData) {
  const d = getP(pData);
  if (d.glassesColor === 'none') return;
  const st = d.glassesStyle || 'classic';
  const eyeY = headY - headSize * 0.05;
  const eyeDx = headSize * 0.17;
  const lensR = headSize * 0.15;
  ctx.save();
  ctx.strokeStyle = d.glassesColor;
  ctx.lineWidth = Math.max(1.5, headSize * 0.06);

  if (st === 'visor') {
    ctx.fillStyle = 'rgba(0, 229, 255, 0.48)';
    drawRoundRect(ctx, -eyeDx * 1.9, eyeY - lensR * 0.9, eyeDx * 3.8, lensR * 1.8, lensR * 0.5);
    ctx.fill(); ctx.stroke();
  } else if (st === 'hearts') {
    ctx.fillStyle = 'rgba(236, 64, 122, 0.52)';
    for (const sx of [-eyeDx, eyeDx]) {
      ctx.beginPath();
      ctx.arc(sx - lensR * 0.4, eyeY - lensR * 0.25, lensR * 0.6, 0, Math.PI * 2);
      ctx.arc(sx + lensR * 0.4, eyeY - lensR * 0.25, lensR * 0.6, 0, Math.PI * 2);
      ctx.lineTo(sx, eyeY + lensR * 1.05);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-eyeDx + lensR * 0.7, eyeY); ctx.lineTo(eyeDx - lensR * 0.7, eyeY); ctx.stroke();
  } else if (st === 'stars') {
    ctx.fillStyle = d.glassesColor;
    for (const sx of [-eyeDx, eyeDx]) {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = -Math.PI / 2 + i * (Math.PI * 2 / 5);
        const a2 = a1 + Math.PI / 5;
        const px = sx + Math.cos(a1) * lensR * 1.15, py = eyeY + Math.sin(a1) * lensR * 1.15;
        const qx = sx + Math.cos(a2) * lensR * 0.5,  qy = eyeY + Math.sin(a2) * lensR * 0.5;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        ctx.lineTo(qx, qy);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(-eyeDx + lensR * 0.8, eyeY); ctx.lineTo(eyeDx - lensR * 0.8, eyeY); ctx.stroke();
  } else if (st === 'monocle') {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(eyeDx, eyeY, lensR * 1.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(eyeDx + lensR, eyeY + lensR * 0.3); ctx.quadraticCurveTo(eyeDx + lensR * 1.5, eyeY + lensR * 2.1, eyeDx + lensR * 0.6, eyeY + lensR * 3); ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath(); ctx.arc(-eyeDx, eyeY, lensR, 0, Math.PI * 2); ctx.arc(eyeDx, eyeY, lensR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-eyeDx, eyeY, lensR, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(eyeDx, eyeY, lensR, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-eyeDx + lensR, eyeY); ctx.lineTo(eyeDx - lensR, eyeY); ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerHat(ctx, headSize, headY, pData, room) {
  const d = getP(pData);
  const inSteam = (room || d.room) === 'steam';
  if (!inSteam && (d.hatColor === 'none' || d.hatStyle === 'none')) return;
  const col = (d.hatColor === 'none' ? (d.bathHatColor || '#ffffff') : d.hatColor);
  const st = (d.hatColor === 'none' ? 'classic' : (d.hatStyle || 'classic'));

  ctx.save();
  ctx.translate(0, headY);
  if (st === 'ushanka') {
    ctx.fillStyle = col;
    drawRoundRect(ctx, -headSize * 0.58, -headSize * 0.45, headSize * 0.24, headSize * 0.72, headSize * 0.1); ctx.fill();
    drawRoundRect(ctx, headSize * 0.34, -headSize * 0.45, headSize * 0.24, headSize * 0.72, headSize * 0.1); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -headSize * 0.35, headSize * 0.52, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#8d6e63';
    drawRoundRect(ctx, -headSize * 0.38, -headSize * 0.62, headSize * 0.76, headSize * 0.28, headSize * 0.08); ctx.fill();
  } else if (st === 'viking') {
    ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-headSize * 0.38, -headSize * 0.42); ctx.quadraticCurveTo(-headSize * 0.85, -headSize * 0.65, -headSize * 0.62, -headSize * 1.05); ctx.quadraticCurveTo(-headSize * 0.45, -headSize * 0.75, -headSize * 0.28, -headSize * 0.56); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(headSize * 0.38, -headSize * 0.42); ctx.quadraticCurveTo(headSize * 0.85, -headSize * 0.65, headSize * 0.62, -headSize * 1.05); ctx.quadraticCurveTo(headSize * 0.45, -headSize * 0.75, headSize * 0.28, -headSize * 0.56); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -headSize * 0.36, headSize * 0.48, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(-headSize * 0.48, -headSize * 0.44, headSize * 0.96, headSize * 0.12);
  } else if (st === 'crown') {
    ctx.fillStyle = col; ctx.strokeStyle = '#795500'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-headSize * 0.44, -headSize * 0.36);
    ctx.lineTo(-headSize * 0.48, -headSize * 0.88);
    ctx.lineTo(-headSize * 0.20, -headSize * 0.62);
    ctx.lineTo(0, -headSize * 1.02);
    ctx.lineTo(headSize * 0.20, -headSize * 0.62);
    ctx.lineTo(headSize * 0.48, -headSize * 0.88);
    ctx.lineTo(headSize * 0.44, -headSize * 0.36);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(0, -headSize * 0.54, headSize * 0.08, 0, Math.PI * 2); ctx.fill();
  } else if (st === 'wreath') {
    ctx.strokeStyle = col; ctx.lineWidth = headSize * 0.16;
    ctx.beginPath(); ctx.ellipse(0, -headSize * 0.42, headSize * 0.48, headSize * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#66bb6a';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.arc(i * headSize * 0.18, -headSize * 0.45 + Math.abs(i) * headSize * 0.04, headSize * 0.1, 0, Math.PI * 2); ctx.fill();
    }
  } else if (st === 'budenovka') {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-headSize * 0.48, -headSize * 0.35);
    ctx.quadraticCurveTo(-headSize * 0.4, -headSize * 0.72, 0, -headSize * 1.18);
    ctx.quadraticCurveTo(headSize * 0.4, -headSize * 0.72, headSize * 0.48, -headSize * 0.35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.beginPath(); ctx.arc(0, -headSize * 0.56, headSize * 0.1, 0, Math.PI * 2); ctx.fill();
  } else {
    drawBathHat(ctx, headSize, col);
  }
  ctx.restore();
}

function drawPlayerShirtTorso(ctx, tw, th) {
  const st = state.shirtStyle || 'classic';
  const baseCol = state.shirtColor;
  const g = ctx.createLinearGradient(-tw / 2, -th / 2, tw / 2, th / 2);
  g.addColorStop(0, shade(baseCol, 18));
  g.addColorStop(1, shade(baseCol, -10));
  ctx.fillStyle = st === 'stripes' ? '#ffffff' : g;
  drawRoundRect(ctx, -tw / 2, -th / 2, tw, th, tw * 0.22);
  ctx.fill();

  ctx.save();
  drawRoundRect(ctx, -tw / 2, -th / 2, tw, th, tw * 0.22);
  ctx.clip();
  if (st === 'stripes') {
    ctx.fillStyle = baseCol;
    for (let sy = -th * 0.35; sy < th * 0.4; sy += th * 0.22) {
      ctx.fillRect(-tw / 2, sy, tw, th * 0.1);
    }
  } else if (st === 'robe') {
    ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -th * 0.45); ctx.lineTo(0, th * 0.5); ctx.stroke();
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(-tw / 2, th * 0.05, tw, th * 0.14);
  } else if (st === 'flame') {
    ctx.fillStyle = '#ff5722';
    ctx.beginPath();
    ctx.moveTo(-tw / 2, th * 0.5);
    ctx.lineTo(-tw * 0.25, th * 0.05);
    ctx.lineTo(0, th * 0.25);
    ctx.lineTo(tw * 0.2, -th * 0.05);
    ctx.lineTo(tw / 2, th * 0.5);
    ctx.closePath(); ctx.fill();
  } else if (st === 'camo') {
    ctx.fillStyle = '#2e4223'; ctx.beginPath(); ctx.ellipse(-tw * 0.18, -th * 0.15, tw * 0.24, th * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c6848'; ctx.beginPath(); ctx.ellipse(tw * 0.18, th * 0.1, tw * 0.22, th * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  } else if (st === 'cyber') {
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-tw / 2, -th * 0.05, tw, th * 0.1);
    ctx.strokeStyle = '#ff4081'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -th * 0.22, tw * 0.14, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  // Аккуратный воротничок
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, -th * 0.48, tw * 0.22, 0.1, Math.PI - 0.1); ctx.stroke();
}

function drawPlayerShortsWaist(ctx, tw, th) {
  const st = state.shortsStyle || 'classic';
  const w = st === 'kilt' ? tw * 1.12 : tw;
  const h = st === 'kilt' ? th * 0.42 : th * 0.32;
  ctx.fillStyle = state.shortsColor;
  drawRoundRect(ctx, -w / 2, th * 0.22, w, h, w * 0.12); ctx.fill();
  if (st === 'kilt') {
    ctx.fillStyle = '#d32f2f'; ctx.fillRect(-w * 0.46, th * 0.34, w * 0.92, h * 0.16);
    ctx.fillStyle = '#1976d2'; ctx.fillRect(-w * 0.46, th * 0.48, w * 0.92, h * 0.12);
  } else if (st === 'gold') {
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(-w / 2, th * 0.22, w, h * 0.22);
  } else if (st === 'tropical') {
    ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.arc(-w * 0.2, th * 0.36, w * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(w * 0.2, th * 0.4, w * 0.08, 0, Math.PI * 2); ctx.fill();
  } else if (st === 'stripe') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-w * 0.46, th * 0.24, w * 0.1, h * 0.85);
    ctx.fillRect(w * 0.36, th * 0.24, w * 0.1, h * 0.85);
  }
}

function drawPlayerShoe(ctx, limbW, limbH, skin) {
  if (state.shoesColor === 'none') {
    ctx.fillStyle = skin;
    drawRoundRect(ctx, -limbW * 0.52, limbH * 0.84, limbW * 1.18, limbH * 0.18, limbW * 0.4);
    ctx.fill();
    return;
  }
  const st = state.shoesStyle || 'classic';
  if (st === 'valenki') {
    ctx.fillStyle = state.shoesColor;
    drawRoundRect(ctx, -limbW * 0.65, limbH * 0.56, limbW * 1.45, limbH * 0.46, limbW * 0.3); ctx.fill();
    ctx.fillStyle = '#efebe9';
    ctx.fillRect(-limbW * 0.62, limbH * 0.56, limbW * 1.24, limbH * 0.1);
  } else if (st === 'lapti') {
    ctx.fillStyle = state.shoesColor;
    drawRoundRect(ctx, -limbW * 0.6, limbH * 0.78, limbW * 1.4, limbH * 0.24, limbW * 0.4); ctx.fill();
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-limbW * 0.4, limbH * 0.65); ctx.lineTo(limbW * 0.4, limbH * 0.8);
    ctx.moveTo(limbW * 0.4, limbH * 0.65); ctx.lineTo(-limbW * 0.4, limbH * 0.8);
    ctx.stroke();
  } else if (st === 'neon') {
    ctx.fillStyle = state.shoesColor;
    drawRoundRect(ctx, -limbW * 0.6, limbH * 0.76, limbW * 1.4, limbH * 0.24, limbW * 0.35); ctx.fill();
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-limbW * 0.55, limbH * 0.94, limbW * 1.32, limbH * 0.08);
  } else {
    ctx.fillStyle = state.shoesColor;
    drawRoundRect(ctx, -limbW * 0.6, limbH * 0.78, limbW * 1.35, limbH * 0.24, limbW * 0.35); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(-limbW * 0.55, limbH * 0.95, limbW * 1.25, limbH * 0.06);
  }
}

function drawPlayerGlove(ctx, limbW, limbH, skin) {
  if (state.glovesColor === 'none') {
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, limbH * 0.92, limbW * 0.58, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const st = state.glovesStyle || 'classic';
  if (st === 'boxing') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-limbW * 0.55, limbH * 0.66, limbW * 1.1, limbH * 0.12);
    ctx.fillStyle = state.glovesColor;
    ctx.beginPath(); ctx.arc(0, limbH * 0.88, limbW * 0.85, 0, Math.PI * 2); ctx.fill();
  } else if (st === 'mitten') {
    ctx.fillStyle = state.glovesColor;
    drawRoundRect(ctx, -limbW * 0.72, limbH * 0.68, limbW * 1.44, limbH * 0.36, limbW * 0.65); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.stroke();
  } else if (st === 'paws') {
    ctx.fillStyle = state.glovesColor;
    ctx.beginPath(); ctx.arc(0, limbH * 0.88, limbW * 0.76, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffab91';
    ctx.beginPath(); ctx.arc(0, limbH * 0.9, limbW * 0.32, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = state.glovesColor;
    drawRoundRect(ctx, -limbW * 0.62, limbH * 0.70, limbW * 1.24, limbH * 0.32, limbW * 0.5); ctx.fill();
  }
}

function drawBroomInHand(ctx, r, broomState, whipping) {
  if (!broomState || broomState === 'none') return;
  ctx.save();
  const baseX = r * 0.85;
  const baseY = -r * 0.1;
  const swing = whipping ? Math.sin(performance.now() / 65) * 0.85 : 0;
  ctx.translate(baseX, baseY);
  ctx.rotate(-0.2 + swing);

  // Настоящий дубовый веник
  drawOakBroomGraphic(r * 0.55, -r * 0.35, r * 1.45, broomState);

  if (broomState === 'wet') {
    const t = performance.now() / 400;
    ctx.fillStyle = 'rgba(225, 245, 254, 0.75)';
    ctx.beginPath(); ctx.arc(r * 0.85, -r * 0.55 + Math.sin(t) * 2, r * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.55, -r * 0.78 + Math.cos(t) * 2, r * 0.08, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPlayerInWater(sx, sy, r, isSwimming) {
  const t = performance.now() / 1000;
  const p = state.player;
  const skin = '#ffd8b5';
  const headSize = r * 0.82;
  ctx.save();
  ctx.translate(sx, sy);

  const rip = (t * 0.9) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - rip)})`;
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.18, r * (0.68 + rip * 0.75), r * (0.3 + rip * 0.35), 0, 0, Math.PI * 2);
  ctx.stroke();

  if (isSwimming) {
    const a = Math.atan2(Math.sin(p.dir), Math.cos(p.dir));
    if (a > Math.PI / 2 || a < -Math.PI / 2) ctx.scale(-1, 1);
    const stroke = Math.sin(state.walkTime * 0.8) * 0.7;
    ctx.fillStyle = skin;
    ctx.save(); ctx.translate(r * 0.32, 0); ctx.rotate(stroke);
    drawRoundRect(ctx, 0, -r * 0.14, r * 0.65, r * 0.28, r * 0.14); ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = state.shirtColor;
  drawRoundRect(ctx, -r * 0.52, -r * 0.14, r * 1.04, r * 0.4, r * 0.18); ctx.fill();

  ctx.fillStyle = 'rgba(3, 155, 229, 0.46)';
  ctx.beginPath(); ctx.ellipse(0, r * 0.18, r * 0.7, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();

  const headCY = -r * 0.48;
  const headGrad = ctx.createRadialGradient(-headSize * 0.2, headCY - headSize * 0.2, headSize * 0.1, 0, headCY, headSize * 0.6);
  headGrad.addColorStop(0, '#ffe8d2'); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad;
  ctx.beginPath(); ctx.arc(0, headCY, headSize * 0.54, 0, Math.PI * 2); ctx.fill();
  drawPlayerHair(ctx, headSize, headCY);
  drawCuteFace(headSize, headCY, { smileStyle: 'default' });
  drawPlayerGlasses(ctx, headSize, headCY);
  drawPlayerHat(ctx, headSize, headCY);
  ctx.restore();
}

function drawPlayer() {
  const p = state.player;
  const s = worldToScreen(p.x, p.y);
  const r = 18 * scale * PLAYER_SCALE;

  if (p.action === 'in_toilet') {
    if (state.nickname) {
      ctx.save();
      ctx.font = `bold ${11 * scale}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 2.5 * scale;
      ctx.fillStyle = '#fff';
      ctx.strokeText(state.nickname, s.x, s.y - 44 * scale);
      ctx.fillText(state.nickname, s.x, s.y - 44 * scale);
      ctx.restore();
    }
    return;
  }

  if (p.action === 'swimming' || p.action === 'in_font') {
    drawPlayerInWater(s.x, s.y, r, p.action === 'swimming');
    if (state.nickname) {
      ctx.save();
      ctx.font = `bold ${11 * scale}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 2.5 * scale;
      ctx.fillStyle = '#fff';
      ctx.strokeText(state.nickname, s.x, s.y - 36 * scale * PLAYER_SCALE);
      ctx.fillText(state.nickname, s.x, s.y - 36 * scale * PLAYER_SCALE);
      ctx.restore();
    }
    return;
  }

  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + r * 0.94, r * 0.82, r * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  const isWhipping = state.gameTime < p.whippingUntil;

  if (p.action === 'lying') {
    const mode = p.lastLyingMode || 'vertical';
    const headSide = p.lastHeadSide || 'top';
    drawPlayerLying(s.x, s.y, r, mode, headSide, isWhipping);
  }
  else if (p.action === 'eating') drawPlayerEating(s.x, s.y, r, p.foodEmoji);
  else if (p.action === 'sitting') drawPlayerSeated(s.x, s.y, r, isWhipping);
  else drawPlayerStanding(s.x, s.y, r, isWhipping);

  if (state.nickname) {
    ctx.save();
    ctx.font = `bold ${11 * scale}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 2.5 * scale;
    ctx.fillStyle = '#fff';
    ctx.strokeText(state.nickname, s.x, s.y - 44 * scale * PLAYER_SCALE);
    ctx.fillText(state.nickname, s.x, s.y - 44 * scale * PLAYER_SCALE);
    ctx.restore();
  }
}

function drawPlayerStanding(sx, sy, r, isWhipping) {
  ctx.save(); ctx.translate(sx, sy);
  let faceLeft = false;
  if (state.player.action === 'walking') { const a = Math.atan2(Math.sin(state.player.dir), Math.cos(state.player.dir)); if (a > Math.PI / 2 || a < -Math.PI / 2) faceLeft = true; }
  if (faceLeft) ctx.scale(-1, 1);
  if (state.player.action === 'walking') ctx.rotate(Math.sin(state.walkTime * 0.5) * 0.04);
  let legSwing = 0, armSwing = 0;
  if (state.player.action === 'walking') { legSwing = Math.sin(state.walkTime) * 0.38; armSwing = Math.cos(state.walkTime) * 0.38; }

  const headSize = r * 0.80, torsoW = r * 1.02, torsoH = r * 1.24, limbW = r * 0.34, limbH = r * 1.02, skin = '#ffd8b5';

  // Ноги и обувь
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * torsoW * 0.25, torsoH * 0.48); ctx.rotate(s === -1 ? legSwing : -legSwing);
    ctx.fillStyle = state.shortsColor; drawRoundRect(ctx, -limbW / 2, 0, limbW, limbH * 0.40, limbW / 2); ctx.fill();
    ctx.fillStyle = skin; drawRoundRect(ctx, -limbW * 0.45, limbH * 0.36, limbW * 0.9, limbH * 0.54, limbW * 0.4); ctx.fill();
    drawPlayerShoe(ctx, limbW, limbH, skin);
    ctx.restore();
  }

  // Руки, рукава и перчатки/рукавицы
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * (torsoW * 0.52 + limbW * 0.42), -torsoH * 0.42); ctx.rotate(s === -1 ? -armSwing : armSwing);
    ctx.fillStyle = state.shirtColor; drawRoundRect(ctx, -limbW * 0.52, 0, limbW * 1.04, limbH * 0.38, limbW * 0.45); ctx.fill();
    ctx.fillStyle = skin; drawRoundRect(ctx, -limbW * 0.42, limbH * 0.32, limbW * 0.84, limbH * 0.56, limbW * 0.4); ctx.fill();
    drawPlayerGlove(ctx, limbW, limbH, skin);
    ctx.restore();
  }

  // Шея и туловище с одеждой
  ctx.fillStyle = shade(skin, -12);
  ctx.fillRect(-headSize * 0.16, -torsoH * 0.58, headSize * 0.32, headSize * 0.24);
  drawPlayerShirtTorso(ctx, torsoW, torsoH);
  drawPlayerShortsWaist(ctx, torsoW, torsoH);

  // Голова с ушами и чертами лица
  const headCY = -torsoH / 2 - headSize * 0.46;
  ctx.fillStyle = shade(skin, -10);
  ctx.beginPath(); ctx.arc(-headSize * 0.5, headCY + headSize * 0.03, headSize * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headSize * 0.5, headCY + headSize * 0.03, headSize * 0.12, 0, Math.PI * 2); ctx.fill();
  const headGrad = ctx.createRadialGradient(-headSize * 0.18, headCY - headSize * 0.18, headSize * 0.1, 0, headCY, headSize * 0.58);
  headGrad.addColorStop(0, '#ffe8d2'); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad; ctx.beginPath(); ctx.arc(0, headCY, headSize * 0.53, 0, Math.PI * 2); ctx.fill();

  drawPlayerHair(ctx, headSize, headCY);
  drawCuteFace(headSize, headCY, { smileStyle: 'default' });
  drawPlayerGlasses(ctx, headSize, headCY);
  drawPlayerHat(ctx, headSize, headCY);

  drawBroomInHand(ctx, r, state.player.broomState, isWhipping);
  ctx.restore();
}

function drawPlayerEating(sx, sy, r, foodEmoji) {
  ctx.save(); ctx.translate(sx, sy);
  const headSize = r * 0.80, torsoW = r * 1.02, torsoH = r * 1.24, limbW = r * 0.34, limbH = r * 1.02, skin = '#ffd8b5';
  const now = performance.now();
  const armWave = Math.sin(now / 150); const headTilt = Math.sin(now / 220) * 0.08; const chew = Math.abs(Math.sin(now / 140)) * headSize * 0.05;

  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * torsoW * 0.25, torsoH * 0.48);
    ctx.fillStyle = state.shortsColor; drawRoundRect(ctx, -limbW / 2, 0, limbW, limbH * 0.40, limbW / 2); ctx.fill();
    ctx.fillStyle = skin; drawRoundRect(ctx, -limbW * 0.45, limbH * 0.36, limbW * 0.9, limbH * 0.54, limbW * 0.4); ctx.fill();
    drawPlayerShoe(ctx, limbW, limbH, skin);
    ctx.restore();
  }
  ctx.fillStyle = shade(skin, -12);
  ctx.fillRect(-headSize * 0.16, -torsoH * 0.58, headSize * 0.32, headSize * 0.24);
  drawPlayerShirtTorso(ctx, torsoW, torsoH);
  drawPlayerShortsWaist(ctx, torsoW, torsoH);

  ctx.save(); ctx.translate(-torsoW * 0.52 - limbW * 0.42, -torsoH * 0.42); ctx.rotate(0.2);
  ctx.fillStyle = state.shirtColor; drawRoundRect(ctx, -limbW * 0.52, 0, limbW * 1.04, limbH * 0.38, limbW * 0.45); ctx.fill();
  ctx.fillStyle = skin; drawRoundRect(ctx, -limbW * 0.42, limbH * 0.32, limbW * 0.84, limbH * 0.56, limbW * 0.4); ctx.fill();
  drawPlayerGlove(ctx, limbW, limbH, skin);
  ctx.restore();

  ctx.save(); ctx.translate(torsoW * 0.52 + limbW * 0.42, -torsoH * 0.42); ctx.rotate(-0.65 + armWave * 0.35);
  ctx.fillStyle = state.shirtColor; drawRoundRect(ctx, -limbW * 0.52, 0, limbW * 1.04, limbH * 0.38, limbW * 0.45); ctx.fill();
  ctx.fillStyle = skin; drawRoundRect(ctx, -limbW * 0.42, limbH * 0.32, limbW * 0.84, limbH * 0.56, limbW * 0.4); ctx.fill();
  drawPlayerGlove(ctx, limbW, limbH, skin);
  if (foodEmoji) { ctx.font = `${limbW * 2.4}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(foodEmoji, 0, limbH * 0.96); }
  ctx.restore();

  const headCY = -torsoH / 2 - headSize * 0.46;
  ctx.save(); ctx.translate(0, headCY); ctx.rotate(headTilt);
  const headGrad = ctx.createRadialGradient(-headSize * 0.18, -headSize * 0.18, headSize * 0.1, 0, 0, headSize * 0.58); headGrad.addColorStop(0, '#ffe8d2'); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad; ctx.beginPath(); ctx.arc(0, 0, headSize * 0.53, 0, Math.PI * 2); ctx.fill();
  drawPlayerHair(ctx, headSize, 0);
  drawCuteFace(headSize, 0, { smileStyle: 'open', chew });
  drawPlayerGlasses(ctx, headSize, 0);
  drawPlayerHat(ctx, headSize, 0);
  ctx.restore(); ctx.restore();
}

function drawPlayerSeated(sx, sy, r, isWhipping) {
  ctx.save(); ctx.translate(sx, sy);
  const headSize = r * 0.80, torsoW = r * 0.98, torsoH = r * 1.12, limbW = r * 0.34, limbH = r * 0.96, skin = '#ffd8b5';
  let faceLeft = false;
  if (Math.abs(Math.cos(state.player.dir)) > 0.3) { if (Math.cos(state.player.dir) < 0) faceLeft = true; }
  else { if (state.player.dir === -Math.PI / 2) faceLeft = true; }
  if (faceLeft) ctx.scale(-1, 1);

  ctx.fillStyle = state.shortsColor; drawRoundRect(ctx, -torsoW * 0.35, torsoH * 0.25, torsoW * 0.7, limbW * 1.1, limbW / 2); ctx.fill();
  for (const lx of [-torsoW * 0.33, torsoW * 0.22]) {
    ctx.save(); ctx.translate(lx, torsoH * 0.25 + limbW * 0.35);
    ctx.fillStyle = skin; drawRoundRect(ctx, -limbW * 0.45, 0, limbW * 0.9, limbH * 0.55, limbW * 0.4); ctx.fill();
    drawPlayerShoe(ctx, limbW, limbH * 0.65, skin);
    ctx.restore();
  }
  ctx.fillStyle = shade(skin, -12);
  ctx.fillRect(-headSize * 0.15, -torsoH * 0.55, headSize * 0.3, headSize * 0.22);
  drawPlayerShirtTorso(ctx, torsoW, torsoH);
  drawPlayerShortsWaist(ctx, torsoW, torsoH);

  ctx.save(); ctx.translate(torsoW * 0.54, -torsoH * 0.14);
  ctx.fillStyle = skin; drawRoundRect(ctx, -limbW * 0.4, 0, limbW * 0.8, limbH * 0.5, limbW * 0.4); ctx.fill();
  drawPlayerGlove(ctx, limbW, limbH * 0.58, skin);
  ctx.restore();

  const headCY = -torsoH / 2 - headSize * 0.46;
  const headGrad = ctx.createRadialGradient(-headSize * 0.18, headCY - headSize * 0.18, headSize * 0.1, 0, headCY, headSize * 0.58); headGrad.addColorStop(0, '#ffe8d2'); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad; ctx.beginPath(); ctx.arc(0, headCY, headSize * 0.53, 0, Math.PI * 2); ctx.fill();
  drawPlayerHair(ctx, headSize, headCY);
  drawCuteFace(headSize, headCY, { smileStyle: 'default' });
  drawPlayerGlasses(ctx, headSize, headCY);
  drawPlayerHat(ctx, headSize, headCY);

  drawBroomInHand(ctx, r, state.player.broomState, isWhipping);
  ctx.restore();
}

function drawPlayerLying(sx, sy, r, mode, headSide, isWhipping) {
  ctx.save(); ctx.translate(sx, sy);
  const headSize = r * 0.80, torsoW = r * 0.98, torsoH = r * 1.15, limbW = r * 0.34, limbH = r * 0.96, skin = '#ffd8b5';

  if (mode === 'horizontal') {
    if (headSide === 'left') ctx.scale(-1, 1);
    ctx.fillStyle = state.shortsColor; drawRoundRect(ctx, torsoW * 0.4, -torsoH * 0.35, limbH * 0.45, limbW, limbW / 2); ctx.fill();
    drawRoundRect(ctx, torsoW * 0.4, torsoH * 0.05, limbH * 0.45, limbW, limbW / 2); ctx.fill();
    ctx.fillStyle = skin; drawRoundRect(ctx, torsoW * 0.4 + limbH * 0.35, -torsoH * 0.35, limbH * 0.65, limbW, limbW / 2); ctx.fill();
    drawRoundRect(ctx, torsoW * 0.4 + limbH * 0.35, torsoH * 0.05, limbH * 0.65, limbW, limbW / 2); ctx.fill();
    if (state.shoesColor !== 'none') { ctx.fillStyle = state.shoesColor; drawRoundRect(ctx, torsoW * 0.4 + limbH * 0.82, -torsoH * 0.35 - 1, limbH * 0.2, limbW + 2, limbW / 2); ctx.fill(); drawRoundRect(ctx, torsoW * 0.4 + limbH * 0.82, torsoH * 0.05 - 1, limbH * 0.2, limbW + 2, limbW / 2); ctx.fill(); }
    ctx.fillStyle = skin; drawRoundRect(ctx, -torsoW * 0.1, -torsoH * 0.48, limbH * 0.75, limbW * 0.85, limbW / 2); ctx.fill();
    drawRoundRect(ctx, -torsoW * 0.1, torsoH * 0.28, limbH * 0.75, limbW * 0.85, limbW / 2); ctx.fill();
    if (state.glovesColor !== 'none') { ctx.fillStyle = state.glovesColor; drawRoundRect(ctx, -torsoW * 0.1 + limbH * 0.55, -torsoH * 0.48 - 1, limbH * 0.24, limbW * 0.85 + 2, limbW / 2); ctx.fill(); drawRoundRect(ctx, -torsoW * 0.1 + limbH * 0.55, torsoH * 0.28 - 1, limbH * 0.24, limbW * 0.85 + 2, limbW / 2); ctx.fill(); }
    ctx.save(); ctx.rotate(Math.PI / 2);
    drawPlayerShirtTorso(ctx, torsoH * 0.82, torsoW * 0.85);
    drawPlayerShortsWaist(ctx, torsoH * 0.82, torsoW * 0.85);
    ctx.restore();
    const headCX = -torsoW * 0.42 - headSize * 0.5, headCY = 0;
    const headGrad = ctx.createRadialGradient(headCX - headSize * 0.2, headCY - headSize * 0.2, headSize * 0.1, headCX, headCY, headSize * 0.58); headGrad.addColorStop(0, '#ffe8d2'); headGrad.addColorStop(1, skin);
    ctx.fillStyle = headGrad; ctx.beginPath(); ctx.arc(headCX, headCY, headSize * 0.53, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(headCX, headCY); ctx.rotate(-Math.PI / 2);
    drawPlayerHair(ctx, headSize, 0);
    drawCuteFace(headSize, 0, { smileStyle: 'sleep' });
    drawPlayerGlasses(ctx, headSize, 0);
    drawPlayerHat(ctx, headSize, 0);
    ctx.restore();
    drawBroomInHand(ctx, r, state.player.broomState, isWhipping);
    ctx.restore();
    return;
  }

  ctx.fillStyle = state.shortsColor; drawRoundRect(ctx, -torsoH * 0.35, torsoW * 0.4, limbW, limbH * 0.45, limbW / 2); ctx.fill();
  drawRoundRect(ctx, torsoH * 0.05, torsoW * 0.4, limbW, limbH * 0.45, limbW / 2); ctx.fill();
  ctx.fillStyle = skin; drawRoundRect(ctx, -torsoH * 0.35, torsoW * 0.4 + limbH * 0.35, limbW, limbH * 0.65, limbW / 2); ctx.fill();
  drawRoundRect(ctx, torsoH * 0.05, torsoW * 0.4 + limbH * 0.35, limbW, limbH * 0.65, limbW / 2); ctx.fill();
  if (state.shoesColor !== 'none') { ctx.fillStyle = state.shoesColor; drawRoundRect(ctx, -torsoH * 0.35 - 1, torsoW * 0.4 + limbH * 0.82, limbW + 2, limbH * 0.2, limbW / 2); ctx.fill(); drawRoundRect(ctx, torsoH * 0.05 - 1, torsoW * 0.4 + limbH * 0.82, limbW + 2, limbH * 0.2, limbW / 2); ctx.fill(); }
  ctx.fillStyle = skin; drawRoundRect(ctx, -torsoH * 0.48, -torsoW * 0.1, limbW * 0.85, limbH * 0.75, limbW / 2); ctx.fill();
  drawRoundRect(ctx, torsoH * 0.28, -torsoW * 0.1, limbW * 0.85, limbH * 0.75, limbW / 2); ctx.fill();
  if (state.glovesColor !== 'none') { ctx.fillStyle = state.glovesColor; drawRoundRect(ctx, -torsoH * 0.48 - 1, -torsoW * 0.1 + limbH * 0.55, limbW * 0.85 + 2, limbH * 0.24, limbW / 2); ctx.fill(); drawRoundRect(ctx, torsoH * 0.28 - 1, -torsoW * 0.1 + limbH * 0.55, limbW * 0.85 + 2, limbH * 0.24, limbW / 2); ctx.fill(); }
  drawPlayerShirtTorso(ctx, torsoH * 0.85, torsoW * 0.82);
  drawPlayerShortsWaist(ctx, torsoH * 0.85, torsoW * 0.82);
  const headCX = 0, headCY = -torsoW * 0.42 - headSize * 0.5;
  const headGrad = ctx.createRadialGradient(headCX - headSize * 0.2, headCY - headSize * 0.2, headSize * 0.1, headCX, headCY, headSize * 0.58); headGrad.addColorStop(0, '#ffe8d2'); headGrad.addColorStop(1, skin);
  ctx.fillStyle = headGrad; ctx.beginPath(); ctx.arc(headCX, headCY, headSize * 0.53, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(headCX, headCY);
  drawPlayerHair(ctx, headSize, 0);
  drawCuteFace(headSize, 0, { smileStyle: 'sleep' });
  drawPlayerGlasses(ctx, headSize, 0);
  drawPlayerHat(ctx, headSize, 0);
  ctx.restore();
  drawBroomInHand(ctx, r, state.player.broomState, isWhipping);
  ctx.restore();
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

 window.BanyaDraw = {
  standing: (r, isWhipping) => drawPlayerStanding(0, 0, r, isWhipping),
  seated: (r, isWhipping) => drawPlayerSeated(0, 0, r, isWhipping),
  lying: (r, mode, headSide, isWhipping) => drawPlayerLying(0, 0, r, mode || 'vertical', headSide || 'top', isWhipping),
  eating: (r, foodEmoji) => drawPlayerEating(0, 0, r, foodEmoji || '🍔')
};

window.GameRender = {
  standing: (ctx, x, y, r, isWhipping, pData, scale, walkTime) => drawPlayerStanding(x, y, r, isWhipping, pData, scale, walkTime),
  seated: (ctx, x, y, r, isWhipping, pData, scale) => drawPlayerSeated(x, y, r, isWhipping, pData, scale),
  lying: (ctx, x, y, r, mode, headSide, isWhipping, pData, scale) => drawPlayerLying(x, y, r, mode || 'vertical', headSide || 'top', isWhipping, pData, scale),
  eating: (ctx, x, y, r, foodEmoji, pData, scale) => drawPlayerEating(x, y, r, foodEmoji || '🍔', pData, scale),
  inWater: (ctx, x, y, r, isSwimming, pData, scale, walkTime) => drawPlayerInWater(ctx, x, y, r, isSwimming, pData, scale, walkTime),
  drawPlayerStanding: (ctx, x, y, r, isWhipping, pData, scale, walkTime) => drawPlayerStanding(x, y, r, isWhipping, pData, scale, walkTime),
  drawPlayerSeated: (ctx, x, y, r, isWhipping, pData, scale) => drawPlayerSeated(x, y, r, isWhipping, pData, scale),
  drawPlayerLying: (ctx, x, y, r, mode, headSide, isWhipping, pData, scale) => drawPlayerLying(x, y, r, mode || 'vertical', headSide || 'top', isWhipping, pData, scale),
  drawPlayerEating: (ctx, x, y, r, foodEmoji, pData, scale) => drawPlayerEating(x, y, r, foodEmoji || '🍔', pData, scale),
  drawPlayerInWater: (ctx, x, y, r, isSwimming, pData, scale, walkTime) => drawPlayerInWater(ctx, x, y, r, isSwimming, pData, scale, walkTime),
  drawBroomInHand: (ctx, x, y, r, broomState, whipping, scale) => {
    ctx.save();
    ctx.translate(x, y);
    drawBroomInHand(ctx, r, broomState, whipping);
    ctx.restore();
  },
  drawPlayerHat: (ctx, headSize, headY, pData, room) => drawPlayerHat(ctx, headSize, headY, pData, room),
  drawPlayerHair: (ctx, headSize, headY, pData) => drawPlayerHair(ctx, headSize, headY, pData),
  drawPlayerGlasses: (ctx, headSize, headY, pData) => drawPlayerGlasses(ctx, headSize, headY, pData),
  drawPlayerShirtTorso: (ctx, tw, th, pData) => drawPlayerShirtTorso(ctx, tw, th, pData),
  drawPlayerShortsWaist: (ctx, tw, th, pData) => drawPlayerShortsWaist(ctx, tw, th, pData),
  drawPlayerShoe: (ctx, limbW, limbH, skin, pData) => drawPlayerShoe(ctx, limbW, limbH, skin, pData),
  drawPlayerGlove: (ctx, limbW, limbH, skin, pData) => drawPlayerGlove(ctx, limbW, limbH, skin, pData)
};

// ====== ГЛАВНЫЙ ЦИКЛ ======
// Автосохранение каждые 2000 мс (2 секунды)
setInterval(() => {
  if (window.BanyaOnline && window.BanyaOnline.ready && !window.BanyaOnline.offline) {
    syncCurrentProfileToServer();
  }
}, 2000);

let lastProfileSave = 0;
function loop(now) {
  try {
    state.userZoom = state.userZoom || 1;
    const dt = Math.min(0.05, (now - (lastTime || now)) / 1000);
    lastTime = now;
    update(dt);
    render();
    if (window.BanyaOnline && window.BanyaOnline.ready) {
      window.BanyaOnline.sync(state.player);
      window.BanyaOnline.renderRemote(ctx, worldToScreen, scale);
    }
  } catch (err) {
    console.error('[Game Loop Error]:', err);
    const stackLines = err && err.stack ? err.stack.split('\n').slice(0, 3).join('\n') : '';
    if (typeof ctx !== 'undefined' && ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('Game Error: ' + (err.message || err), 20, 50);
      ctx.font = '12px monospace';
      const lines = stackLines.split('\n');
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], 20, 80 + i * 20);
      }
      ctx.restore();
    }
  }
  requestAnimationFrame(loop);
}
})();
