/**
 * Jungle — Web Ormanı (Classic 10x10 Floating Isometric Square Island)
 *  - 12 Trees + 4 Isometric Objects (Campfire, Stone Lantern, Signpost, Pond)
 *  - 6 Weather/Season VFX + Season-Reactive Trees
 *  - 6-Channel Procedural Web Audio Mixer
 *  - Live Time & Weather Sync (Open-Meteo), SVG QR Share, PIN Lock
 *  - Zero Overflow / Zero Scrollbars / Pure Outlined SVG UI / GitHub Pages Ready
 */

(function () {
  'use strict';

  const GRID_MIN = -1000000;
  const GRID_MAX = 1000000;
  const TILE_HALF_W = 46;
  const TILE_HALF_H = 23;
  const MIN_SCALE = 0.5;
  const MAX_SCALE = 2.2;
  const HOME_ROW = 4;
  const HOME_COL = 4;

  const STORAGE_KEY = 'jungle_forest_trees_v3';
  const LEGACY_STORAGE_KEYS = ['jungle_forest_trees_v2', 'jungle_forest_trees_v1'];
  const PENDING_STORAGE_KEY = 'jungle_pending_trees_v1';
  const SEED_ID_RE = /^seed-[1-8]$/;
  const CLOUD_CONFIG_KEY = 'jungle_cloud_config_v1';
  const THEME_KEY = 'jungle_theme_v1';
  const WEATHER_KEY = 'jungle_weather_v1';
  const SOUND_KEY = 'jungle_sound_v1';
  const MIXER_KEY = 'jungle_mixer_v1';
  const AUTOSYNC_KEY = 'jungle_autosync_v1';

  const THEMES = ['day', 'sunset', 'night'];
  const WEATHERS = ['clear', 'rain', 'storm', 'autumn', 'snow', 'blossom'];
  const GREEN_TREE_IDS = new Set([
    'pine', 'oak', 'cypress', 'palm', 'willow', 'cactus', 'bamboo', 'olive', 'baobab'
  ]);

  const WEATHER_MIX_PRESETS = {
    clear:   { rain: 0,  storm: 0,  wind: 18, fire: 0,  birds: 55, chimes: 0  },
    rain:    { rain: 72, storm: 0,  wind: 20, fire: 0,  birds: 0,  chimes: 0  },
    storm:   { rain: 85, storm: 80, wind: 48, fire: 0,  birds: 0,  chimes: 0  },
    autumn:  { rain: 0,  storm: 0,  wind: 75, fire: 18, birds: 15, chimes: 0  },
    snow:    { rain: 0,  storm: 0,  wind: 42, fire: 22, birds: 0,  chimes: 60 },
    blossom: { rain: 0,  storm: 0,  wind: 24, fire: 0,  birds: 42, chimes: 50 }
  };

  // Application State
  const state = {
    trees: [],
    treeMap: new Map(),
    storageMode: 'local',
    apiBaseUrl: '',
    supabase: { url: '', anonKey: '' },
    github: { owner: '', repo: '', branch: 'main', siteUrl: '' },
    selectedSpecies: 'pine',
    pickerCategory: 'tree',
    activeTreeId: null,
    activeQrSvg: '',
    activeQrUrl: '',
    pendingPinAction: null,
    hoveredTile: null,
    highlightedPlotKey: null,
    newlyPlantedId: null,
    themeIndex: 0,
    weather: 'clear',
    autoSync: false,
    soundEnabled: true,
    mix: { ...WEATHER_MIX_PRESETS.clear },
    dirPage: 1,
    rssPage: 1,
    lastSyncAt: 0,
    camera: { x: 0, y: 0, scale: 1 },
    cameraAnim: null
  };

  // DOM References
  const dom = {
    body: document.body,
    forestViewport: document.getElementById('forestViewport'),
    gridCanvas: document.getElementById('gridCanvas'),
    treesLayer: document.getElementById('treesLayer'),
    weatherCanvas: document.getElementById('weatherCanvas'),
    treeCountLabel: document.getElementById('treeCountLabel'),
    coordLabel: document.getElementById('coordLabel'),
    weatherBar: document.getElementById('weatherBar'),
    btnAutoSync: document.getElementById('btnAutoSync'),
    btnMixer: document.getElementById('btnMixer'),

    btnSearchToggle: document.getElementById('btnSearchToggle'),
    searchPanel: document.getElementById('searchPanel'),
    searchInput: document.getElementById('searchInput'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    searchResults: document.getElementById('searchResults'),

    btnRandomTree: document.getElementById('btnRandomTree'),
    btnDirectory: document.getElementById('btnDirectory'),
    btnRss: document.getElementById('btnRss'),
    btnTheme: document.getElementById('btnTheme'),
    themeIcon: document.getElementById('themeIcon'),
    btnSound: document.getElementById('btnSound'),
    soundIcon: document.getElementById('soundIcon'),

    btnZoomIn: document.getElementById('btnZoomIn'),
    btnZoomOut: document.getElementById('btnZoomOut'),
    btnZoomReset: document.getElementById('btnZoomReset'),
    btnQuickPlant: document.getElementById('btnQuickPlant'),

    plantModal: document.getElementById('plantModal'),
    plantModalTitle: document.getElementById('plantModalTitle'),
    plantPlotSubtitle: document.getElementById('plantPlotSubtitle'),
    plantForm: document.getElementById('plantForm'),
    categoryTabs: document.getElementById('categoryTabs'),
    speciesGrid: document.getElementById('speciesGrid'),
    formTreeId: document.getElementById('formTreeId'),
    formRow: document.getElementById('formRow'),
    formCol: document.getElementById('formCol'),
    formVerifiedPin: document.getElementById('formVerifiedPin'),
    inputName: document.getElementById('inputName'),
    inputWebsite: document.getElementById('inputWebsite'),
    inputEmail: document.getElementById('inputEmail'),
    inputTreeTitle: document.getElementById('inputTreeTitle'),
    inputNote: document.getElementById('inputNote'),
    pinFieldLabel: document.getElementById('pinFieldLabel'),
    inputPin: document.getElementById('inputPin'),
    plantFormError: document.getElementById('plantFormError'),
    btnSubmitPlant: document.getElementById('btnSubmitPlant'),
    btnSubmitPlantText: document.getElementById('btnSubmitPlantText'),

    pinModal: document.getElementById('pinModal'),
    pinModalTitle: document.getElementById('pinModalTitle'),
    pinForm: document.getElementById('pinForm'),
    inputVerifyPin: document.getElementById('inputVerifyPin'),
    pinFormError: document.getElementById('pinFormError'),
    btnSubmitPin: document.getElementById('btnSubmitPin'),

    detailModal: document.getElementById('detailModal'),
    detailTreeArtwork: document.getElementById('detailTreeArtwork'),
    detailSpecies: document.getElementById('detailSpecies'),
    detailPlot: document.getElementById('detailPlot'),
    detailGrowth: document.getElementById('detailGrowth'),
    detailLockBadge: document.getElementById('detailLockBadge'),
    detailOwnerName: document.getElementById('detailOwnerName'),
    detailTreeTitle: document.getElementById('detailTreeTitle'),
    detailNote: document.getElementById('detailNote'),
    cardWebsite: document.getElementById('cardWebsite'),
    detailWebsiteLink: document.getElementById('detailWebsiteLink'),
    detailWebsiteVisitBtn: document.getElementById('detailWebsiteVisitBtn'),
    cardEmail: document.getElementById('cardEmail'),
    detailEmailLink: document.getElementById('detailEmailLink'),
    btnCopyEmail: document.getElementById('btnCopyEmail'),
    detailDate: document.getElementById('detailDate'),
    detailPublishBanner: document.getElementById('detailPublishBanner'),
    btnPublishPending: document.getElementById('btnPublishPending'),
    detailActions: document.getElementById('detailActions'),
    btnQrTree: document.getElementById('btnQrTree'),
    btnShareTree: document.getElementById('btnShareTree'),
    btnEditTree: document.getElementById('btnEditTree'),
    btnDeleteTree: document.getElementById('btnDeleteTree'),

    rssModal: document.getElementById('rssModal'),
    rssCountTag: document.getElementById('rssCountTag'),
    rssUrlText: document.getElementById('rssUrlText'),
    btnCopyRssUrl: document.getElementById('btnCopyRssUrl'),
    linkOpenRss: document.getElementById('linkOpenRss'),
    rssFeedList: document.getElementById('rssFeedList'),
    rssPager: document.getElementById('rssPager'),
    btnRssPrev: document.getElementById('btnRssPrev'),
    btnRssNext: document.getElementById('btnRssNext'),
    rssPageLabel: document.getElementById('rssPageLabel'),
    btnRefreshForest: document.getElementById('btnRefreshForest'),

    publishModal: document.getElementById('publishModal'),
    publishModalTitle: document.getElementById('publishModalTitle'),
    publishModalDesc: document.getElementById('publishModalDesc'),
    linkGithubPublish: document.getElementById('linkGithubPublish'),
    publishBtnLabel: document.getElementById('publishBtnLabel'),

    qrModal: document.getElementById('qrModal'),
    qrOwnerName: document.getElementById('qrOwnerName'),
    qrPlotTag: document.getElementById('qrPlotTag'),
    qrArtwork: document.getElementById('qrArtwork'),
    btnQrCopy: document.getElementById('btnQrCopy'),
    btnQrDownload: document.getElementById('btnQrDownload'),

    mixerModal: document.getElementById('mixerModal'),
    mixRain: document.getElementById('mixRain'),
    mixRainVal: document.getElementById('mixRainVal'),
    mixStorm: document.getElementById('mixStorm'),
    mixStormVal: document.getElementById('mixStormVal'),
    mixWind: document.getElementById('mixWind'),
    mixWindVal: document.getElementById('mixWindVal'),
    mixFire: document.getElementById('mixFire'),
    mixFireVal: document.getElementById('mixFireVal'),
    mixBirds: document.getElementById('mixBirds'),
    mixBirdsVal: document.getElementById('mixBirdsVal'),
    mixChimes: document.getElementById('mixChimes'),
    mixChimesVal: document.getElementById('mixChimesVal'),
    btnMixerReset: document.getElementById('btnMixerReset'),

    directoryModal: document.getElementById('directoryModal'),
    directorySubtitle: document.getElementById('directorySubtitle'),
    directorySearch: document.getElementById('directorySearch'),
    directoryList: document.getElementById('directoryList'),
    directoryPager: document.getElementById('directoryPager'),
    btnDirPrev: document.getElementById('btnDirPrev'),
    btnDirNext: document.getElementById('btnDirNext'),
    dirPageLabel: document.getElementById('dirPageLabel'),
    btnExportJson: document.getElementById('btnExportJson'),
    inputImportJson: document.getElementById('inputImportJson'),

    toastContainer: document.getElementById('toastContainer')
  };

  // =========================================================
  // Infinite Isometric Projection & Utilities
  // =========================================================
  function plotKey(row, col) {
    return `${row},${col}`;
  }

  function plotCode(row, col) {
    return `${col}, ${row}`;
  }

  function tileToWorld(row, col) {
    return {
      x: (col - row) * TILE_HALF_W,
      y: (col + row) * TILE_HALF_H
    };
  }

  function tileToScreen(row, col) {
    const w = tileToWorld(row, col);
    return {
      x: window.innerWidth * 0.5 + state.camera.x + w.x * state.camera.scale,
      y: window.innerHeight * 0.5 + state.camera.y + w.y * state.camera.scale
    };
  }

  function screenToTile(sx, sy) {
    const wx = (sx - window.innerWidth * 0.5 - state.camera.x) / state.camera.scale;
    const wy = (sy - window.innerHeight * 0.5 - state.camera.y) / state.camera.scale;
    const u = wx / TILE_HALF_W;
    const v = wy / TILE_HALF_H;
    return {
      row: Math.round((v - u) * 0.5),
      col: Math.round((u + v) * 0.5)
    };
  }

  function getVisibleTileBounds(pad = 2) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const corners = [
      screenToTile(0, 0),
      screenToTile(vw, 0),
      screenToTile(0, vh),
      screenToTile(vw, vh)
    ];
    let minRow = Infinity, maxRow = -Infinity, minCol = Infinity, maxCol = -Infinity;
    for (const c of corners) {
      if (c.row < minRow) minRow = c.row;
      if (c.row > maxRow) maxRow = c.row;
      if (c.col < minCol) minCol = c.col;
      if (c.col > maxCol) maxCol = c.col;
    }
    return { minRow: minRow - pad, maxRow: maxRow + pad, minCol: minCol - pad, maxCol: maxCol + pad };
  }

  function tileHash(r, c) {
    let h = Math.imul(r, 374761393) ^ Math.imul(c, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0);
  }

  function generateId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'tree-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function sha256Hex(ascii) {
    const str = unescape(encodeURIComponent(ascii));
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    const words = [];
    const bitLen = str.length * 8;
    for (let i = 0; i < str.length; i++) {
      words[i >> 2] |= str.charCodeAt(i) << (24 - (i % 4) * 8);
    }
    words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
    words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

    const W = new Array(64);
    for (let j = 0; j < words.length; j += 16) {
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        if (i < 16) {
          W[i] = words[j + i] | 0;
        } else {
          const w15 = W[i - 15];
          const w2 = W[i - 2];
          const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
          const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
          W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
        }
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[i] + W[i]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H = [
        (H[0] + a) | 0, (H[1] + b) | 0, (H[2] + c) | 0, (H[3] + d) | 0,
        (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0
      ];
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  function createLocalPinHash(pin) {
    const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    return `sha256$${salt}$${sha256Hex(`${salt}:${pin}`)}`;
  }

  function verifyLocalPinHash(pin, storedHash) {
    if (!storedHash || !pin) return false;
    const parts = String(storedHash).split('$');
    if (parts.length !== 3 || parts[0] !== 'sha256') return false;
    return sha256Hex(`${parts[1]}:${pin}`) === parts[2];
  }

  function sanitizeUrl(raw) {
    const trimmed = (raw || '').trim();
    if (!trimmed) return '';
    if (/\s/.test(trimmed)) return null;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) return null;
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
      if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) return null;
      return parsed.href;
    } catch {
      return null;
    }
  }

  function displayDomain(url) {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
      return parsed.hostname.replace(/^www\./, '') + path;
    } catch {
      return url;
    }
  }

  function isValidEmail(raw) {
    const trimmed = (raw || '').trim();
    if (!trimmed) return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
  }

  function formatDateTR(isoStr) {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(isoStr));
    } catch {
      return isoStr || '—';
    }
  }

  function getGrowthStage(isoStr) {
    const ageHours = Math.max(0, (Date.now() - new Date(isoStr || Date.now()).getTime()) / 3600000);
    if (ageHours < 24) return { label: 'Fidan', scale: 0.9 };
    if (ageHours < 24 * 7) return { label: 'Genç', scale: 1.0 };
    return { label: 'Ulu', scale: 1.08 };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    dom.toastContainer.innerHTML = '';
    dom.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.22s';
      setTimeout(() => el.remove(), 240);
    }, 2100);
  }

  // =========================================================
  // Procedural 6-Channel Web Audio Mixer + Spatial Audio + SFX
  // =========================================================
  const SoundEngine = (function () {
    let ctx = null;
    let masterGain = null;
    let bedBuilt = false;
    let noiseBuffer = null;
    let channels = null;

    function ensureContext() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!ctx) {
        ctx = new Ctx();
        masterGain = ctx.createGain();
        masterGain.gain.value = state.soundEnabled ? 1 : 0;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function getNoiseBuffer(ac) {
      if (noiseBuffer) return noiseBuffer;
      const len = ac.sampleRate * 3;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
      noiseBuffer = buf;
      return buf;
    }

    function buildContinuousBeds(ac) {
      if (bedBuilt) return;
      bedBuilt = true;
      const buf = getNoiseBuffer(ac);
      const now = ac.currentTime;

      const rainSrc = ac.createBufferSource();
      rainSrc.buffer = buf;
      rainSrc.loop = true;
      const rainBp = ac.createBiquadFilter();
      rainBp.type = 'bandpass';
      rainBp.frequency.value = 1320;
      rainBp.Q.value = 0.55;
      const rainGain = ac.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainBp);
      rainBp.connect(rainGain);
      rainGain.connect(masterGain);
      rainSrc.start(now);

      const rainLowSrc = ac.createBufferSource();
      rainLowSrc.buffer = buf;
      rainLowSrc.loop = true;
      const rainLp = ac.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 310;
      const rainLowGain = ac.createGain();
      rainLowGain.gain.value = 0;
      rainLowSrc.connect(rainLp);
      rainLp.connect(rainLowGain);
      rainLowGain.connect(masterGain);
      rainLowSrc.start(now);

      const windSrc = ac.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      const windBp = ac.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 540;
      windBp.Q.value = 1.65;
      const windLfo = ac.createOscillator();
      const windLfoG = ac.createGain();
      windLfo.frequency.value = 0.15;
      windLfoG.gain.value = 260;
      windLfo.connect(windLfoG);
      windLfoG.connect(windBp.frequency);
      const windGain = ac.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windBp);
      windBp.connect(windGain);
      windGain.connect(masterGain);
      windSrc.start(now);
      windLfo.start(now);

      const fireSrc = ac.createBufferSource();
      fireSrc.buffer = buf;
      fireSrc.loop = true;
      const fireLp = ac.createBiquadFilter();
      fireLp.type = 'lowpass';
      fireLp.frequency.value = 210;
      const fireGain = ac.createGain();
      fireGain.gain.value = 0;
      fireSrc.connect(fireLp);
      fireLp.connect(fireGain);
      fireGain.connect(masterGain);
      fireSrc.start(now);

      channels = { rainGain, rainLowGain, windGain, fireGain };
      applyMixGains();
      setInterval(() => runAccents(ac), 520);
    }

    function applyMixGains() {
      if (!ctx || !channels) return;
      const now = ctx.currentTime;
      const active = state.soundEnabled ? 1 : 0;
      const r = (state.mix.rain / 100) * active;
      const s = (state.mix.storm / 100) * active;
      const w = (state.mix.wind / 100) * active;
      const f = (state.mix.fire / 100) * active;

      channels.rainGain.gain.setTargetAtTime(Math.min(0.45, r * 0.36 + s * 0.16), now, 0.2);
      channels.rainLowGain.gain.setTargetAtTime(Math.min(0.38, r * 0.24 + s * 0.22), now, 0.2);
      channels.windGain.gain.setTargetAtTime(w * 0.28, now, 0.22);
      channels.fireGain.gain.setTargetAtTime(f * 0.32, now, 0.2);
    }

    function playThunder(ac, vol) {
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac);
      src.loop = true;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(165, now);
      lp.frequency.exponentialRampToValueAtTime(48, now + 2.5);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.45 * vol, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.18 * vol, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.65);
      src.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + 2.75);
    }

    function playFireCrackle(ac, vol) {
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac);
      const hp = ac.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 2600 + Math.random() * 2600;
      hp.Q.value = 3.2;
      const g = ac.createGain();
      const peak = (0.14 + Math.random() * 0.18) * vol;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035 + Math.random() * 0.03);
      src.connect(hp);
      hp.connect(g);
      g.connect(masterGain);
      src.start(now, Math.random() * 2.2, 0.08);
    }

    function runAccents(ac) {
      if (!state.soundEnabled || ac.state !== 'running') return;
      const now = ac.currentTime;
      const m = state.mix;
      const isNight = THEMES[state.themeIndex] === 'night';

      if (m.rain > 10 && Math.random() < (m.rain / 100) * 0.48) {
        const vol = m.rain / 100;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        const f = 820 + Math.random() * 1050;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.48, now + 0.065);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.028 * vol, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.11);
      }

      if (m.storm > 15 && Math.random() < (m.storm / 100) * 0.09) {
        const vol = m.storm / 100;
        if (state.weather === 'storm') WeatherVFX.triggerFlash();
        setTimeout(() => playThunder(ac, vol), 180 + Math.random() * 380);
      }

      if (m.wind > 35 && Math.random() < (m.wind / 100) * 0.22) {
        const vol = m.wind / 100;
        const src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac);
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1750 + Math.random() * 1200;
        bp.Q.value = 2.1;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11 * vol, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        src.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        src.start(now, Math.random() * 1.5, 0.45);
      }

      if (m.fire > 5 && Math.random() < 0.35 + (m.fire / 100) * 0.45) {
        const vol = m.fire / 100;
        playFireCrackle(ac, vol);
        if (Math.random() < 0.45) {
          setTimeout(() => playFireCrackle(ac, vol * 0.8), 65 + Math.random() * 140);
        }
      }

      if (m.birds > 5 && Math.random() < (m.birds / 100) * 0.18) {
        const vol = m.birds / 100;
        if (isNight) {
          for (let k = 0; k < 3; k++) {
            const t0 = now + k * 0.075;
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(4150 + Math.random() * 140, t0);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(0.015 * vol, t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(t0);
            osc.stop(t0 + 0.06);
          }
        } else {
          const base = 1750 + Math.random() * 720;
          [0, 0.14].forEach((offset, idx) => {
            const osc = ac.createOscillator();
            const g = ac.createGain();
            const f = idx === 0 ? base : base * 0.84;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now + offset);
            osc.frequency.exponentialRampToValueAtTime(f * 1.18, now + offset + 0.055);
            g.gain.setValueAtTime(0.0001, now + offset);
            g.gain.exponentialRampToValueAtTime(0.022 * vol, now + offset + 0.018);
            g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(now + offset);
            osc.stop(now + offset + 0.14);
          });
        }
      }

      if (m.chimes > 5 && Math.random() < (m.chimes / 100) * 0.16) {
        const vol = m.chimes / 100;
        const isSnow = state.weather === 'snow';
        const scale = isSnow
          ? [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5]
          : [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
        const freq = scale[Math.floor(Math.random() * scale.length)];
        const layers = isSnow ? [freq, freq * 1.5] : [freq];
        layers.forEach((f, idx) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = isSnow && idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, now + idx * 0.055);
          g.gain.setValueAtTime(0.0001, now + idx * 0.055);
          g.gain.exponentialRampToValueAtTime((idx === 0 ? 0.028 : 0.014) * vol, now + idx * 0.055 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, now + (isSnow ? 1.25 : 0.72));
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now + idx * 0.055);
          osc.stop(now + 1.3);
        });
      }
    }

    function unlock() {
      if (!state.soundEnabled) return;
      const ac = ensureContext();
      if (ac) {
        buildContinuousBeds(ac);
        applyMixGains();
      }
    }

    function updateMix() {
      if (ctx) applyMixGains();
    }

    function setEnabled(enabled) {
      if (!enabled) {
        if (masterGain && ctx) masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        applyMixGains();
      } else {
        const ac = ensureContext();
        if (ac && masterGain) {
          buildContinuousBeds(ac);
          masterGain.gain.setTargetAtTime(1, ac.currentTime, 0.08);
          applyMixGains();
        }
      }
    }

    function playTone(type) {
      if (!state.soundEnabled) return;
      try {
        const ac = ensureContext();
        if (!ac) return;
        const now = ac.currentTime;
        const notes =
          type === 'plant'
            ? [329.63, 440, 523.25, 659.25]
            : type === 'delete'
            ? [330, 261.63, 196]
            : type === 'select'
            ? [587.33]
            : type === 'weather'
            ? [392, 493.88]
            : [523.25, 659.25];
        notes.forEach((freq, idx) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = type === 'select' ? 'triangle' : 'sine';
          const step = type === 'select' ? 0 : idx * 0.055;
          osc.frequency.setValueAtTime(freq, now + step);
          gain.gain.setValueAtTime(0.0001, now + step);
          gain.gain.exponentialRampToValueAtTime(type === 'select' ? 0.04 : 0.068, now + step + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + step + (type === 'select' ? 0.1 : 0.23));
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(now + step);
          osc.stop(now + step + 0.25);
        });
      } catch {
        // ignore
      }
    }

    return { unlock, updateMix, setEnabled, playTone };
  })();

  // =========================================================
  // Weather VFX Canvas Overlay (Rain, Storm, Autumn, Snow, Blossom)
  // =========================================================
  const WeatherVFX = (function () {
    let ctx = null;
    let dpr = 1;
    let particles = [];
    let ripples = [];
    let mode = 'clear';
    let lastTime = 0;
    let flashAlpha = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      dom.weatherCanvas.width = Math.floor(vw * dpr);
      dom.weatherCanvas.height = Math.floor(vh * dpr);
      dom.weatherCanvas.style.width = `${vw}px`;
      dom.weatherCanvas.style.height = `${vh}px`;
      ctx = dom.weatherCanvas.getContext('2d');
    }

    function triggerFlash() {
      flashAlpha = 0.45;
    }

    function spawnParticle(m, randomY = false) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (m === 'rain' || m === 'storm') {
        const heavy = m === 'storm';
        return {
          x: Math.random() * (vw + 240) - 60,
          y: randomY ? Math.random() * vh : -30 - Math.random() * 60,
          len: (heavy ? 18 : 14) + Math.random() * 14,
          vx: (heavy ? -4.8 : -2.6) - Math.random() * 1.6,
          vy: (heavy ? 20 : 15) + Math.random() * 8,
          alpha: (heavy ? 0.34 : 0.28) + Math.random() * 0.35
        };
      }
      if (m === 'autumn') {
        const colors = ['#e67e22', '#d35400', '#c0392b', '#f39c12', '#d99126'];
        return {
          x: Math.random() * (vw + 120) - 60,
          y: randomY ? Math.random() * vh : -20 - Math.random() * 40,
          size: 5.5 + Math.random() * 5,
          vx: 0.7 + Math.random() * 1.1,
          vy: 1.1 + Math.random() * 1.2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.08,
          phase: Math.random() * Math.PI * 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 0.75 + Math.random() * 0.25
        };
      }
      if (m === 'snow') {
        return {
          x: Math.random() * vw,
          y: randomY ? Math.random() * vh : -12 - Math.random() * 30,
          r: 1.8 + Math.random() * 3.4,
          vy: 0.75 + Math.random() * 1.35,
          drift: 0.3 + Math.random() * 0.8,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.5 + Math.random() * 0.45
        };
      }
      if (m === 'blossom') {
        const colors = ['#ffb7d1', '#ffc9de', '#ff9ec2', '#ffe0ec'];
        return {
          x: Math.random() * (vw + 120) - 60,
          y: randomY ? Math.random() * vh : -16 - Math.random() * 40,
          size: 4 + Math.random() * 4,
          vx: 0.5 + Math.random() * 0.9,
          vy: 0.8 + Math.random() * 0.9,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.06,
          phase: Math.random() * Math.PI * 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 0.75 + Math.random() * 0.25
        };
      }
      return null;
    }

    function setMode(nextMode) {
      mode = nextMode;
      ripples = [];
      flashAlpha = 0;
      const count =
        mode === 'storm' ? 180 :
        mode === 'rain' ? 125 :
        mode === 'snow' ? 92 :
        mode === 'autumn' ? 50 :
        mode === 'blossom' ? 54 : 0;
      particles = [];
      for (let i = 0; i < count; i++) {
        const p = spawnParticle(mode, true);
        if (p) particles.push(p);
      }
    }

    function step(ts) {
      const dt = Math.min(2.2, lastTime ? (ts - lastTime) / 16.67 : 1);
      lastTime = ts;

      if (ctx) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);

        if (mode === 'rain' || mode === 'storm') {
          ctx.fillStyle = mode === 'storm' ? 'rgba(20, 40, 58, 0.18)' : 'rgba(38, 66, 86, 0.1)';
          ctx.fillRect(0, 0, vw, vh);
          if (flashAlpha > 0.01) {
            ctx.fillStyle = `rgba(235, 246, 255, ${flashAlpha.toFixed(3)})`;
            ctx.fillRect(0, 0, vw, vh);
            flashAlpha *= Math.pow(0.86, dt);
          }

          ctx.lineCap = 'round';
          ctx.lineWidth = mode === 'storm' ? 1.4 : 1.25;
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            ctx.strokeStyle = `rgba(210, 238, 255, ${p.alpha})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + p.vx * 1.25, p.y + p.len);
            ctx.stroke();
            if (p.y > vh + 20) {
              if (ripples.length < 28 && Math.random() < 0.22) {
                ripples.push({
                  x: vw * 0.2 + Math.random() * vw * 0.6,
                  y: vh * 0.3 + Math.random() * vh * 0.45,
                  r: 2,
                  maxR: 12 + Math.random() * 9
                });
              }
              particles[i] = spawnParticle(mode, false);
            }
          }

          ctx.lineWidth = 1.1;
          for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += 0.55 * dt;
            const a = Math.max(0, 1 - rp.r / rp.maxR) * 0.4;
            ctx.strokeStyle = `rgba(225, 245, 255, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.48, 0, 0, Math.PI * 2);
            ctx.stroke();
            if (rp.r >= rp.maxR) ripples.splice(i, 1);
          }
        } else if (mode === 'autumn' || mode === 'blossom') {
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.phase += 0.03 * dt;
            p.x += (p.vx + Math.sin(p.phase) * 0.9) * dt;
            p.y += p.vy * dt;
            p.rot += p.vrot * dt;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            if (mode === 'autumn') {
              ctx.moveTo(0, -p.size);
              ctx.quadraticCurveTo(p.size * 0.9, -p.size * 0.2, 0, p.size);
              ctx.quadraticCurveTo(-p.size * 0.9, -p.size * 0.2, 0, -p.size);
            } else {
              ctx.ellipse(0, 0, p.size * 0.58, p.size, 0, 0, Math.PI * 2);
            }
            ctx.fill();
            ctx.restore();

            if (p.y > vh + 25 || p.x > vw + 80) {
              particles[i] = spawnParticle(mode, false);
            }
          }
        } else if (mode === 'snow') {
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.phase += 0.022 * dt;
            p.x += Math.sin(p.phase) * p.drift * dt;
            p.y += p.vy * dt;

            ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();

            if (p.y > vh + 12) {
              particles[i] = spawnParticle('snow', false);
            }
          }
        }
      }

      requestAnimationFrame(step);
    }

    function start() {
      resize();
      setMode(state.weather);
      requestAnimationFrame(step);
    }

    return { resize, setMode, start, triggerFlash };
  })();

  // =========================================================
  // Infinite Checkered Square Grid Canvas + Virtualized Trees
  // =========================================================
  let gridCtx = null;
  let gridDpr = 1;
  const mountedTreeEls = new Map();

  function resizeGridCanvas() {
    gridDpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    dom.gridCanvas.width = Math.floor(vw * gridDpr);
    dom.gridCanvas.height = Math.floor(vh * gridDpr);
    dom.gridCanvas.style.width = `${vw}px`;
    dom.gridCanvas.style.height = `${vh}px`;
    gridCtx = dom.gridCanvas.getContext('2d');
  }

  function drawGrid() {
    if (!gridCtx) return;
    const ctx = gridCtx;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cs = getComputedStyle(document.body);
    const tileA = cs.getPropertyValue('--tile-a').trim() || '#8fd182';
    const tileB = cs.getPropertyValue('--tile-b').trim() || '#82c676';
    const tileStroke = cs.getPropertyValue('--tile-stroke').trim() || 'rgba(255,255,255,0.32)';
    const tileHover = cs.getPropertyValue('--tile-hover').trim() || '#a7e498';

    ctx.setTransform(gridDpr, 0, 0, gridDpr, 0, 0);
    ctx.fillStyle = tileB;
    ctx.fillRect(0, 0, vw, vh);

    const bounds = getVisibleTileBounds(2);
    const hw = TILE_HALF_W * state.camera.scale;
    const hh = TILE_HALF_H * state.camera.scale;
    const cx0 = vw * 0.5 + state.camera.x;
    const cy0 = vh * 0.5 + state.camera.y;

    ctx.lineWidth = Math.max(0.8, 1.05 * state.camera.scale);
    ctx.strokeStyle = tileStroke;

    for (let r = bounds.minRow; r <= bounds.maxRow; r++) {
      for (let c = bounds.minCol; c <= bounds.maxCol; c++) {
        const sx = cx0 + (c - r) * hw;
        const sy = cy0 + (c + r) * hh;
        if (sx + hw < 0 || sx - hw > vw || sy + hh < 0 || sy - hh > vh) continue;

        const key = plotKey(r, c);
        const isHighlighted = state.highlightedPlotKey === key;
        const isHovered =
          state.hoveredTile &&
          state.hoveredTile.row === r &&
          state.hoveredTile.col === c &&
          !state.treeMap.has(key);

        ctx.beginPath();
        ctx.moveTo(sx, sy - hh);
        ctx.lineTo(sx + hw, sy);
        ctx.lineTo(sx, sy + hh);
        ctx.lineTo(sx - hw, sy);
        ctx.closePath();

        if (isHighlighted) {
          ctx.fillStyle = '#ffe382';
        } else if (isHovered) {
          ctx.fillStyle = tileHover;
        } else {
          ctx.fillStyle = ((r + c) & 1) === 0 ? tileA : tileB;
        }
        ctx.fill();
        ctx.stroke();

        // Subtle meadow dot accent on deterministic empty squares
        if (!state.treeMap.has(key) && state.camera.scale > 0.62) {
          const h = tileHash(r, c) % 17;
          if (h === 0 || h === 7) {
            ctx.fillStyle = 'rgba(255, 248, 200, 0.62)';
            ctx.beginPath();
            ctx.arc(sx, sy, 2 * state.camera.scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Hover "+" circle on empty square
        if (isHovered && state.camera.scale >= 0.65) {
          const rad = 9.5 * state.camera.scale;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
          ctx.beginPath();
          ctx.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#2d7a4c';
          ctx.lineWidth = Math.max(1.5, 2 * state.camera.scale);
          ctx.beginPath();
          ctx.moveTo(sx - rad * 0.45, sy);
          ctx.lineTo(sx + rad * 0.45, sy);
          ctx.moveTo(sx, sy - rad * 0.45);
          ctx.lineTo(sx, sy + rad * 0.45);
          ctx.stroke();
          ctx.lineWidth = Math.max(0.8, 1.05 * state.camera.scale);
          ctx.strokeStyle = tileStroke;
        }
      }
    }

    const centerTile = screenToTile(vw * 0.5, vh * 0.5);
    dom.coordLabel.textContent = plotCode(centerTile.row, centerTile.col);
  }

  function rebuildTreeMap() {
    state.treeMap.clear();
    for (const t of state.trees) {
      state.treeMap.set(plotKey(t.row, t.col), t);
    }
  }

  function syncVisibleTrees(forceRebuild = false) {
    if (forceRebuild) {
      dom.treesLayer.innerHTML = '';
      mountedTreeEls.clear();
    }

    const bounds = getVisibleTileBounds(3);
    const visible = [];
    for (const tree of state.trees) {
      if (
        tree.row >= bounds.minRow &&
        tree.row <= bounds.maxRow &&
        tree.col >= bounds.minCol &&
        tree.col <= bounds.maxCol
      ) {
        visible.push(tree);
      }
    }

    visible.sort((a, b) => a.row + a.col - (b.row + b.col) || a.row - b.row);

    const visibleIds = new Set(visible.map((t) => t.id));
    for (const [id, el] of mountedTreeEls.entries()) {
      if (!visibleIds.has(id)) {
        el.remove();
        mountedTreeEls.delete(id);
      }
    }

    const lockSvg =
      '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

    for (const tree of visible) {
      let el = mountedTreeEls.get(tree.id);
      const pos = tileToScreen(tree.row, tree.col);
      const key = plotKey(tree.row, tree.col);

      if (!el) {
        const species = window.getSpeciesById(tree.species);
        const isObj = species.category === 'object';
        const growth = getGrowthStage(tree.plantedAt);

        el = document.createElement('button');
        el.type = 'button';
        el.className = `tree-node ${isObj ? 'is-object' : 'is-tree'}`;
        if (!isObj && GREEN_TREE_IDS.has(species.id)) el.classList.add('is-green-tree');
        if (species.glow === 'warm') el.classList.add('has-warm-glow');
        el.dataset.treeId = tree.id;
        el.setAttribute('aria-label', `${tree.ownerName} (${plotCode(tree.row, tree.col)})`);

        const sway = document.createElement('div');
        sway.className = 'tree-sway';
        const h = tileHash(tree.row, tree.col);
        sway.style.setProperty('--sway-dur', `${(3.6 + (h % 5) * 0.45).toFixed(2)}s`);
        sway.style.setProperty('--sway-delay', `${((h % 7) * -0.5).toFixed(2)}s`);
        const drawSize = isObj ? 74 : Math.round(76 * growth.scale);
        sway.innerHTML = species.svg(drawSize) + (isObj ? '' : '<span class="season-snow-cap"></span>');
        el.appendChild(sway);

        const tip = document.createElement('span');
        tip.className = 'tree-tooltip';
        tip.innerHTML = `${tree.hasPin ? lockSvg : ''}<span>${escapeHtml(tree.ownerName)}</span>`;
        el.appendChild(tip);

        mountedTreeEls.set(tree.id, el);
      }

      el.classList.toggle('highlighted', state.highlightedPlotKey === key);
      el.classList.toggle('newly-planted', state.newlyPlantedId === tree.id);
      el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -84%) scale(${state.camera.scale.toFixed(3)})`;
      dom.treesLayer.appendChild(el);
    }

    dom.treeCountLabel.textContent = String(state.trees.length);

    if (state.newlyPlantedId) {
      setTimeout(() => {
        state.newlyPlantedId = null;
        syncVisibleTrees(false);
      }, 650);
    }
  }

  function renderForest(forceRebuild = true) {
    rebuildTreeMap();
    drawGrid();
    syncVisibleTrees(forceRebuild);
  }

  // =========================================================
  // Camera Glide, Pan / Zoom / Pinch & Infinite Square Picking
  // =========================================================
  let camRafId = null;

  function stepCameraAnim(ts) {
    const a = state.cameraAnim;
    if (!a) {
      camRafId = null;
      return;
    }
    const p = Math.min(1, (ts - a.start) / a.dur);
    const ease = 1 - Math.pow(1 - p, 3);
    state.camera.x = a.x0 + (a.x1 - a.x0) * ease;
    state.camera.y = a.y0 + (a.y1 - a.y0) * ease;
    state.camera.scale = a.s0 + (a.s1 - a.s0) * ease;
    drawGrid();
    syncVisibleTrees(false);
    if (p < 1) {
      camRafId = requestAnimationFrame(stepCameraAnim);
    } else {
      state.cameraAnim = null;
      camRafId = null;
    }
  }

  function animateCameraTo(x, y, scale, dur = 380) {
    state.cameraAnim = {
      start: performance.now(),
      dur,
      x0: state.camera.x,
      y0: state.camera.y,
      s0: state.camera.scale,
      x1: x,
      y1: y,
      s1: Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale))
    };
    if (!camRafId) camRafId = requestAnimationFrame(stepCameraAnim);
  }

  function resetCamera(smooth = true) {
    let targetR = HOME_ROW;
    let targetC = HOME_COL;
    if (state.trees.length > 0) {
      let sumR = 0, sumC = 0;
      for (const t of state.trees) { sumR += t.row; sumC += t.col; }
      targetR = sumR / state.trees.length;
      targetC = sumC / state.trees.length;
    }
    const targetScale = window.innerWidth < 520 ? 0.86 : 1.02;
    const w = tileToWorld(targetR, targetC);
    const tx = -w.x * targetScale;
    const ty = -w.y * targetScale;

    if (smooth) {
      animateCameraTo(tx, ty, targetScale, 420);
    } else {
      state.cameraAnim = null;
      state.camera.x = tx;
      state.camera.y = ty;
      state.camera.scale = targetScale;
      drawGrid();
      syncVisibleTrees(false);
    }
  }

  function zoomBy(factor) {
    const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, state.camera.scale * factor));
    const ratio = next / state.camera.scale;
    animateCameraTo(state.camera.x * ratio, state.camera.y * ratio, next, 200);
  }

  function focusOnPlot(row, col) {
    const w = tileToWorld(row, col);
    const targetScale = Math.max(state.camera.scale, window.innerWidth < 520 ? 1.05 : 1.18);
    state.highlightedPlotKey = plotKey(row, col);
    animateCameraTo(-w.x * targetScale, -w.y * targetScale, targetScale, 420);
  }

  function initViewportInteractions() {
    let isPointerDown = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let originCamX = 0;
    let originCamY = 0;
    const activePointers = new Map();
    let pinchStartDist = 0;
    let pinchStartScale = 1;

    function pointerDist() {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    dom.forestViewport.addEventListener('pointerdown', (e) => {
      SoundEngine.unlock();
      state.cameraAnim = null;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        isPointerDown = true;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        originCamX = state.camera.x;
        originCamY = state.camera.y;
      } else if (activePointers.size === 2) {
        isPointerDown = false;
        moved = true;
        pinchStartDist = pointerDist();
        pinchStartScale = state.camera.scale;
      }
    });

    dom.forestViewport.addEventListener('pointermove', (e) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 2 && pinchStartDist > 0) {
          const ratio = pointerDist() / pinchStartDist;
          state.camera.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, pinchStartScale * ratio));
          drawGrid();
          syncVisibleTrees(false);
          return;
        }

        if (isPointerDown) {
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if (Math.hypot(dx, dy) > 6) {
            moved = true;
            dom.forestViewport.classList.add('dragging');
          }
          if (moved) {
            state.camera.x = originCamX + dx;
            state.camera.y = originCamY + dy;
            drawGrid();
            syncVisibleTrees(false);
          }
          return;
        }
      }

      if (e.pointerType === 'mouse') {
        const t = screenToTile(e.clientX, e.clientY);
        if (!state.hoveredTile || state.hoveredTile.row !== t.row || state.hoveredTile.col !== t.col) {
          state.hoveredTile = t;
          drawGrid();
        }
      }
    });

    dom.forestViewport.addEventListener('pointerleave', () => {
      if (state.hoveredTile) {
        state.hoveredTile = null;
        drawGrid();
      }
    });

    function endPointer(e) {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchStartDist = 0;
      if (activePointers.size === 0) {
        isPointerDown = false;
        dom.forestViewport.classList.remove('dragging');
      }
    }

    dom.forestViewport.addEventListener('pointerup', (e) => {
      const wasDrag = moved;
      endPointer(e);
      if (wasDrag) return;

      const treeBtn = e.target.closest('.tree-node');
      if (treeBtn && treeBtn.dataset.treeId) {
        const tree = getTreeById(treeBtn.dataset.treeId);
        if (tree) {
          SoundEngine.playTone('open');
          openDetailModal(tree);
          return;
        }
      }

      const tile = screenToTile(e.clientX, e.clientY);
      handlePlotClick(tile.row, tile.col);
    });

    dom.forestViewport.addEventListener('pointercancel', endPointer);

    dom.forestViewport.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        state.cameraAnim = null;
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, state.camera.scale * factor));
        const ratio = next / state.camera.scale;
        const mx = e.clientX - window.innerWidth * 0.5;
        const my = e.clientY - window.innerHeight * 0.5;
        state.camera.x = mx - (mx - state.camera.x) * ratio;
        state.camera.y = my - (my - state.camera.y) * ratio;
        state.camera.scale = next;
        drawGrid();
        syncVisibleTrees(false);
      },
      { passive: false }
    );

    window.addEventListener('resize', () => {
      resizeGridCanvas();
      WeatherVFX.resize();
      drawGrid();
      syncVisibleTrees(false);
      if (!dom.directoryModal.classList.contains('hidden')) renderDirectory();
    });
  }

  function handlePlotClick(row, col) {
    const existing = state.treeMap.get(plotKey(row, col));
    SoundEngine.playTone('open');
    if (existing) {
      openDetailModal(existing);
    } else {
      openPlantModal(row, col, null, '');
    }
  }

  // =========================================================
  // Rooms, Storage & Multi-Backend API
  // =========================================================
  function getEffectiveConfig() {
    const fileCfg = window.JUNGLE_CONFIG || {};
    let savedCfg = null;
    try {
      const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
      if (raw) savedCfg = JSON.parse(raw);
    } catch {
      savedCfg = null;
    }

    const sbUrl = ((savedCfg && savedCfg.supabaseUrl) || (fileCfg.supabase && fileCfg.supabase.url) || '')
      .trim()
      .replace(/\/+$/, '');
    const sbKey = ((savedCfg && savedCfg.supabaseKey) || (fileCfg.supabase && fileCfg.supabase.anonKey) || '').trim();
    const apiBase = ((savedCfg && savedCfg.apiBaseUrl) || fileCfg.apiBaseUrl || '')
      .trim()
      .replace(/\/+$/, '');
    const ghCfg = fileCfg.github || {};
    const githubOwner = String(ghCfg.owner || '').trim();
    const githubRepo = String(ghCfg.repo || '').trim();
    const githubBranch = String(ghCfg.branch || 'main').trim();
    const githubSiteUrl = String(ghCfg.siteUrl || '').trim().replace(/\/+$/, '');

    return {
      supabaseUrl: sbUrl,
      supabaseKey: sbKey,
      apiBaseUrl: apiBase,
      githubOwner,
      githubRepo,
      githubBranch,
      githubSiteUrl
    };
  }

  function normalizeTreeRecord(raw) {
    return {
      id: raw.id,
      island: raw.island || 'meadow',
      row: Number(raw.row),
      col: Number(raw.col),
      species: raw.species || 'pine',
      ownerName: raw.ownerName ?? raw.owner_name ?? '',
      treeTitle: raw.treeTitle ?? raw.tree_title ?? '',
      website: raw.website || '',
      email: raw.email || '',
      note: raw.note || '',
      hasPin: Boolean(raw.hasPin ?? raw.has_pin ?? raw.pinHash),
      pinHash: raw.pinHash || undefined,
      githubAuthor: raw.githubAuthor || undefined,
      _pending: Boolean(raw._pending),
      plantedAt: raw.plantedAt ?? raw.planted_at ?? new Date().toISOString()
    };
  }

  function supabaseHeaders() {
    return {
      'Content-Type': 'application/json',
      apikey: state.supabase.anonKey,
      Authorization: `Bearer ${state.supabase.anonKey}`
    };
  }

  async function fetchSupabaseTrees(url, anonKey) {
    const res = await fetch(`${url}/rest/v1/trees_public?select=*&order=planted_at.asc`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` }
    });
    if (!res.ok) throw new Error(`Supabase hatası (${res.status})`);
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error('Geçersiz yanıt.');
    return rows.map(normalizeTreeRecord);
  }

  async function fetchServerTrees(apiBaseUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`${apiBaseUrl}/api/trees`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`Sunucu hatası (${res.status})`);
    const data = await res.json();
    if (!Array.isArray(data.trees)) throw new Error('Geçersiz yanıt.');
    return data.trees.map(normalizeTreeRecord);
  }

  function isStaticHostingOrigin() {
    const host = (window.location.hostname || '').toLowerCase();
    return (
      window.location.protocol === 'file:' ||
      host.endsWith('.github.io') ||
      host.endsWith('.netlify.app') ||
      host.endsWith('.vercel.app') ||
      host.endsWith('.pages.dev')
    );
  }

  async function fetchGithubForestTrees() {
    const res = await fetch(`./data/trees.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Orman verisi okunamadı (${res.status})`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data && Array.isArray(data.trees) ? data.trees : [];
    return list
      .filter((t) => t && !SEED_ID_RE.test(String(t.id || '')))
      .map((t) => normalizeTreeRecord({ ...t, _pending: false }));
  }

  function loadPendingTrees() {
    try {
      const raw = localStorage.getItem(PENDING_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((t) => t && !SEED_ID_RE.test(String(t.id || '')))
        .map((t) => normalizeTreeRecord({ ...t, _pending: true }));
    } catch {
      return [];
    }
  }

  function savePendingTrees(list) {
    try {
      const clean = list.filter((t) => t && t._pending).map((t) => ({ ...t, _pending: true }));
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore
    }
  }

  function mergePublishedAndPending(published) {
    const pubIds = new Set(published.map((t) => t.id));
    const pubPlots = new Set(published.map((t) => plotKey(t.row, t.col)));
    const pending = loadPendingTrees().filter(
      (t) => !pubIds.has(t.id) && !pubPlots.has(plotKey(t.row, t.col))
    );
    savePendingTrees(pending);
    return [...published, ...pending];
  }

  function buildGithubIssueUrl(action, data) {
    const owner = state.github.owner;
    const repo = state.github.repo;
    if (!owner || !repo) return '';

    let label = 'jungle-tree';
    let title = `[Jungle:Plant] ${data.ownerName || 'Fidan'} (${data.col ?? 0}, ${data.row ?? 0})`;
    let payload = {};
    let intro = 'Jungle Web Ormanı yeni fidan kaydı (aşağıdaki "Submit new issue" butonuna tıklayın):';

    if (action === 'plant') {
      payload = {
        id: data.id,
        row: data.row,
        col: data.col,
        species: data.species,
        ownerName: data.ownerName,
        treeTitle: data.treeTitle || '',
        website: data.website || '',
        email: data.email || '',
        note: data.note || ''
      };
      if (data.pinHash) payload.pinHash = data.pinHash;
    } else if (action === 'edit') {
      label = 'jungle-edit';
      title = `[Jungle:Edit] ${data.ownerName || 'Ağaç'} (${String(data.id || '').slice(0, 8)})`;
      intro = 'Jungle Web Ormanı PIN korumalı ağaç güncelleme isteği:';
      payload = {
        id: data.id,
        species: data.species,
        ownerName: data.ownerName,
        treeTitle: data.treeTitle || '',
        website: data.website || '',
        email: data.email || '',
        note: data.note || ''
      };
      if (data.newPinHash) payload.newPinHash = data.newPinHash;
    } else if (action === 'delete') {
      label = 'jungle-delete';
      title = `[Jungle:Delete] ${data.ownerName || 'Ağaç'} (${String(data.id || '').slice(0, 8)})`;
      intro = 'Jungle Web Ormanı PIN korumalı ağaç silme isteği:';
      payload = { id: data.id };
    }

    const body = `${intro}\n\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\`\n`;
    const params = new URLSearchParams({ labels: label, title, body });
    return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/new?${params.toString()}`;
  }

  function openPublishModal(action, data) {
    const href = buildGithubIssueUrl(action, data);
    if (!href) return;
    if (action === 'plant') {
      dom.publishModalTitle.textContent = 'Herkesle & RSS ile Yayınla';
      dom.publishModalDesc.textContent = data.website
        ? "Fidanınız ve web siteniz tüm ziyaretçilere açılıp RSS akışına eklensin diye GitHub'da onaylayın."
        : "Fidanınızın tüm ziyaretçiler tarafından görülmesi için GitHub'da onaylayın.";
      dom.publishBtnLabel.textContent = "GitHub'da Yayınla";
    } else if (action === 'edit') {
      dom.publishModalTitle.textContent = 'Güncellemeyi Yayınla';
      dom.publishModalDesc.textContent = "PIN doğrulandı. Değişikliğin herkese ve RSS akışına yansıması için GitHub'da onaylayın.";
      dom.publishBtnLabel.textContent = "GitHub'da Onayla";
    } else {
      dom.publishModalTitle.textContent = 'Silme İşlemini Onayla';
      dom.publishModalDesc.textContent = "PIN doğrulandı. Ağacın paylaşılan ormandan ve RSS akışından kaldırılması için GitHub'da onaylayın.";
      dom.publishBtnLabel.textContent = "GitHub'da Sil";
    }
    dom.linkGithubPublish.href = href;
    openModal(dom.publishModal);
  }

  async function refreshSharedForest(showFeedback = false) {
    if (state.storageMode === 'local') {
      if (showFeedback) showToast('Yerel mod aktif');
      return;
    }
    try {
      const prevIds = new Set(state.trees.filter((t) => !t._pending).map((t) => t.id));
      let fresh = [];
      if (state.storageMode === 'supabase') {
        fresh = await fetchSupabaseTrees(state.supabase.url, state.supabase.anonKey);
      } else if (state.storageMode === 'server') {
        fresh = await fetchServerTrees(state.apiBaseUrl);
      } else if (state.storageMode === 'github') {
        const published = await fetchGithubForestTrees();
        fresh = mergePublishedAndPending(published);
      }
      state.lastSyncAt = Date.now();
      const addedCount = fresh.filter((t) => !t._pending && !prevIds.has(t.id)).length;
      const changed =
        fresh.length !== state.trees.length ||
        addedCount > 0 ||
        JSON.stringify(fresh.map((t) => [t.id, t.ownerName, t.website, t.species, t._pending])) !==
          JSON.stringify(state.trees.map((t) => [t.id, t.ownerName, t.website, t.species, t._pending]));

      if (changed) {
        state.trees = fresh;
        renderForest(true);
        if (!dom.directoryModal.classList.contains('hidden')) renderDirectory();
        if (!dom.rssModal.classList.contains('hidden')) renderRssModal();
        if (addedCount > 0) {
          showToast(addedCount === 1 ? '1 yeni ağaç ormana katıldı' : `${addedCount} yeni ağaç ormana katıldı`);
        } else if (showFeedback) {
          showToast('Orman güncellendi');
        }
      } else if (showFeedback) {
        showToast('Orman güncel');
      }
    } catch {
      if (showFeedback) showToast('Güncellenemedi');
    }
  }

  let forestPollTimer = null;

  function startForestPolling() {
    if (forestPollTimer || state.storageMode === 'local') return;
    forestPollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshSharedForest(false);
      }
    }, 60000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - state.lastSyncAt > 30000) {
        refreshSharedForest(false);
      }
    });
  }

  async function initStorage() {
    const cfg = getEffectiveConfig();
    state.supabase = { url: cfg.supabaseUrl, anonKey: cfg.supabaseKey };
    state.apiBaseUrl = cfg.apiBaseUrl;
    state.github = {
      owner: cfg.githubOwner,
      repo: cfg.githubRepo,
      branch: cfg.githubBranch,
      siteUrl: cfg.githubSiteUrl
    };

    if (cfg.supabaseUrl && cfg.supabaseKey) {
      try {
        state.trees = await fetchSupabaseTrees(cfg.supabaseUrl, cfg.supabaseKey);
        state.storageMode = 'supabase';
        state.lastSyncAt = Date.now();
        startForestPolling();
        return;
      } catch {
        // Fallback silently
      }
    }

    if (cfg.apiBaseUrl || (window.location.protocol.startsWith('http') && !isStaticHostingOrigin())) {
      try {
        state.trees = await fetchServerTrees(cfg.apiBaseUrl);
        state.storageMode = 'server';
        state.lastSyncAt = Date.now();
        startForestPolling();
        return;
      } catch {
        // Fallback
      }
    }

    if (isStaticHostingOrigin() && window.location.protocol.startsWith('http') && cfg.githubOwner && cfg.githubRepo) {
      try {
        const published = await fetchGithubForestTrees();
        state.trees = mergePublishedAndPending(published);
        state.storageMode = 'github';
        state.lastSyncAt = Date.now();
        startForestPolling();
        return;
      } catch {
        // Fallback to localStorage
      }
    }

    state.storageMode = 'local';
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          state.trees = parsed
            .filter((t) => t && !SEED_ID_RE.test(String(t.id || '')))
            .map(normalizeTreeRecord);
          return;
        }
      }
      // Migrate non-seed user trees from legacy storage keys (strip default seeded trees)
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const legacyRaw = localStorage.getItem(legacyKey);
        if (!legacyRaw) continue;
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed)) {
          state.trees = parsed
            .filter((t) => t && !SEED_ID_RE.test(String(t.id || '')))
            .map(normalizeTreeRecord);
          saveLocalTrees();
          return;
        }
      }
    } catch {
      // ignore
    }

    state.trees = [];
    saveLocalTrees();
  }

  function saveLocalTrees() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.trees));
    } catch {
      showToast('Kaydedilemedi');
    }
  }

  function getTreeById(id) {
    return state.trees.find((t) => t.id === id) || null;
  }

  async function apiVerifyPin(treeId, pin) {
    const cleanPin = (pin || '').trim();
    if (state.storageMode === 'supabase') {
      const res = await fetch(`${state.supabase.url}/rest/v1/rpc/verify_tree_pin`, {
        method: 'POST',
        headers: supabaseHeaders(),
        body: JSON.stringify({ p_id: treeId, p_pin: cleanPin })
      });
      if (!res.ok) throw new Error('PIN hatalı');
      const ok = await res.json();
      if (!ok) throw new Error('PIN hatalı');
      return true;
    }

    if (state.storageMode === 'server') {
      const res = await fetch(`${state.apiBaseUrl}/api/trees/${encodeURIComponent(treeId)}/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Tree-Pin': cleanPin },
        body: JSON.stringify({ pin: cleanPin })
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || 'PIN hatalı');
      }
      return true;
    }

    const tree = getTreeById(treeId);
    if (!tree) throw new Error('Bulunamadı');
    if (!tree.hasPin || !tree.pinHash) {
      throw new Error('Yalnızca PIN tanımlı ağaçlarda işlem yapılabilir');
    }
    if (!verifyLocalPinHash(cleanPin, tree.pinHash)) {
      throw new Error('PIN hatalı');
    }
    return true;
  }

  async function apiSaveTree(tree, isEdit, options = {}) {
    const currentPin = (options.pin || '').trim();
    const newPin = (options.newPin || '').trim();

    if (state.storageMode === 'supabase') {
      const rpcName = isEdit ? 'update_tree_with_pin' : 'plant_tree';
      const rpcBody = isEdit
        ? {
            p_id: tree.id,
            p_pin: currentPin,
            p_species: tree.species,
            p_owner_name: tree.ownerName,
            p_tree_title: tree.treeTitle,
            p_website: tree.website,
            p_email: tree.email,
            p_note: tree.note,
            p_new_pin: newPin
          }
        : {
            p_island: 'meadow',
            p_row: tree.row,
            p_col: tree.col,
            p_species: tree.species,
            p_owner_name: tree.ownerName,
            p_tree_title: tree.treeTitle,
            p_website: tree.website,
            p_email: tree.email,
            p_note: tree.note,
            p_pin: newPin
          };
      const res = await fetch(`${state.supabase.url}/rest/v1/rpc/${rpcName}`, {
        method: 'POST',
        headers: supabaseHeaders(),
        body: JSON.stringify(rpcBody)
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.message || 'Kaydedilemedi');
      return normalizeTreeRecord(payload);
    }

    if (state.storageMode === 'server') {
      const url = isEdit
        ? `${state.apiBaseUrl}/api/trees/${encodeURIComponent(tree.id)}`
        : `${state.apiBaseUrl}/api/trees`;
      const method = isEdit ? 'PUT' : 'POST';
      const bodyPayload = isEdit
        ? { ...tree, pin: currentPin, newPin }
        : { ...tree, island: 'meadow', pin: newPin };
      const headers = { 'Content-Type': 'application/json' };
      if (isEdit && currentPin) headers['X-Tree-Pin'] = currentPin;

      const res = await fetch(url, { method, headers, body: JSON.stringify(bodyPayload) });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || 'Sunucu hatası');
      return normalizeTreeRecord(payload.tree);
    }

    if (state.storageMode === 'github') {
      if (isEdit) {
        const idx = state.trees.findIndex((t) => t.id === tree.id);
        if (idx === -1) throw new Error('Bulunamadı');
        const existing = state.trees[idx];
        if (!existing.hasPin || !existing.pinHash) {
          throw new Error('Yalnızca PIN tanımlı ağaçlar düzenlenebilir');
        }
        if (!verifyLocalPinHash(currentPin, existing.pinHash)) {
          throw new Error('PIN hatalı');
        }
        const nextPinHash = newPin ? createLocalPinHash(newPin) : existing.pinHash;
        const updated = normalizeTreeRecord({
          ...existing,
          ...tree,
          pinHash: nextPinHash,
          hasPin: true,
          _pending: Boolean(existing._pending)
        });
        state.trees[idx] = updated;
        if (existing._pending) {
          savePendingTrees(state.trees);
        } else {
          updated._githubPublishAction = 'edit';
          updated._newPinHash = newPin ? nextPinHash : '';
        }
        return updated;
      } else {
        const pinHash = newPin ? createLocalPinHash(newPin) : undefined;
        const created = normalizeTreeRecord({
          ...tree,
          island: 'meadow',
          pinHash,
          hasPin: Boolean(pinHash),
          _pending: true
        });
        state.trees.push(created);
        savePendingTrees(state.trees);
        created._githubPublishAction = 'plant';
        return created;
      }
    }

    if (isEdit) {
      const idx = state.trees.findIndex((t) => t.id === tree.id);
      if (idx === -1) throw new Error('Bulunamadı');
      const existing = state.trees[idx];
      if (!existing.hasPin || !existing.pinHash) {
        throw new Error('Yalnızca PIN tanımlı ağaçlar düzenlenebilir');
      }
      if (!verifyLocalPinHash(currentPin, existing.pinHash)) {
        throw new Error('PIN hatalı');
      }
      const nextPinHash = newPin ? createLocalPinHash(newPin) : existing.pinHash;
      const updated = normalizeTreeRecord({ ...tree, pinHash: nextPinHash, hasPin: Boolean(nextPinHash) });
      state.trees[idx] = updated;
      saveLocalTrees();
      return updated;
    } else {
      const pinHash = newPin ? createLocalPinHash(newPin) : undefined;
      const created = normalizeTreeRecord({ ...tree, island: 'meadow', pinHash, hasPin: Boolean(pinHash) });
      state.trees.push(created);
      saveLocalTrees();
      return created;
    }
  }

  async function apiDeleteTree(treeId, pin = '') {
    const cleanPin = (pin || '').trim();
    if (state.storageMode === 'supabase') {
      const res = await fetch(`${state.supabase.url}/rest/v1/rpc/delete_tree_with_pin`, {
        method: 'POST',
        headers: supabaseHeaders(),
        body: JSON.stringify({ p_id: treeId, p_pin: cleanPin })
      });
      if (!res.ok) throw new Error('Silinemedi');
      state.trees = state.trees.filter((t) => t.id !== treeId);
      return;
    }

    if (state.storageMode === 'server') {
      const headers = { 'Content-Type': 'application/json' };
      if (cleanPin) headers['X-Tree-Pin'] = cleanPin;
      const res = await fetch(`${state.apiBaseUrl}/api/trees/${encodeURIComponent(treeId)}`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ pin: cleanPin })
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || 'Silinemedi');
      }
      state.trees = state.trees.filter((t) => t.id !== treeId);
      return;
    }

    const existing = getTreeById(treeId);
    if (!existing) throw new Error('Bulunamadı');
    if (!existing.hasPin || !existing.pinHash) {
      throw new Error('Yalnızca PIN tanımlı ağaçlar silinebilir');
    }
    if (!verifyLocalPinHash(cleanPin, existing.pinHash)) {
      throw new Error('PIN hatalı');
    }
    if (state.storageMode === 'github') {
      if (existing._pending) {
        state.trees = state.trees.filter((t) => t.id !== treeId);
        savePendingTrees(state.trees);
        return { deletedLocally: true };
      }
      return { githubDeleteTarget: existing };
    }
    state.trees = state.trees.filter((t) => t.id !== treeId);
    saveLocalTrees();
    return { deletedLocally: true };
  }

  // =========================================================
  // Species & Objects Picker + Plant / Edit Modal
  // =========================================================
  function renderSpeciesPicker() {
    const cat = state.pickerCategory;
    dom.categoryTabs.querySelectorAll('.cat-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.cat === cat);
    });
    const list = window.JUNGLE_SPECIES.filter((sp) => (sp.category || 'tree') === cat);
    if (!list.some((sp) => sp.id === state.selectedSpecies) && list.length > 0) {
      state.selectedSpecies = list[0].id;
    }

    dom.speciesGrid.classList.toggle('objects-mode', cat === 'object');
    dom.speciesGrid.innerHTML = '';
    list.forEach((sp) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `species-card ${sp.id === state.selectedSpecies ? 'selected' : ''}`;
      btn.dataset.species = sp.id;
      btn.innerHTML = `${sp.svg(cat === 'object' ? 40 : 34)}<span>${escapeHtml(sp.name)}</span>`;
      btn.addEventListener('click', () => {
        state.selectedSpecies = sp.id;
        SoundEngine.playTone('select');
        dom.speciesGrid.querySelectorAll('.species-card').forEach((card) => {
          card.classList.toggle('selected', card.dataset.species === sp.id);
        });
      });
      dom.speciesGrid.appendChild(btn);
    });
  }

  function openPlantModal(row, col, editTree, verifiedPin = '') {
    dom.plantFormError.classList.add('hidden');
    dom.plantFormError.textContent = '';

    if (editTree) {
      const sp = window.getSpeciesById(editTree.species);
      state.pickerCategory = sp.category === 'object' ? 'object' : 'tree';
      dom.plantModalTitle.textContent = 'Düzenle';
      dom.plantPlotSubtitle.textContent = plotCode(editTree.row, editTree.col);
      dom.btnSubmitPlantText.textContent = 'Kaydet';
      dom.formTreeId.value = editTree.id;
      dom.formRow.value = String(editTree.row);
      dom.formCol.value = String(editTree.col);
      dom.formVerifiedPin.value = verifiedPin || '';
      state.selectedSpecies = editTree.species || 'pine';
      dom.inputName.value = editTree.ownerName || '';
      dom.inputWebsite.value = editTree.website || '';
      dom.inputEmail.value = editTree.email || '';
      dom.inputTreeTitle.value = editTree.treeTitle || '';
      dom.inputNote.value = editTree.note || '';
      dom.inputPin.value = '';
      dom.pinFieldLabel.textContent = editTree.hasPin ? 'Yeni PIN' : 'PIN';
      dom.inputPin.placeholder = editTree.hasPin ? 'Boş = mevcut' : '4-16 hane';
    } else {
      state.pickerCategory = 'tree';
      dom.plantModalTitle.textContent = 'Fidan Dik';
      dom.plantPlotSubtitle.textContent = plotCode(row, col);
      dom.btnSubmitPlantText.textContent = 'Dik';
      dom.formTreeId.value = '';
      dom.formRow.value = String(row);
      dom.formCol.value = String(col);
      dom.formVerifiedPin.value = '';
      state.selectedSpecies = 'pine';
      dom.inputName.value = '';
      dom.inputWebsite.value = '';
      dom.inputEmail.value = '';
      dom.inputTreeTitle.value = '';
      dom.inputNote.value = '';
      dom.inputPin.value = '';
      dom.pinFieldLabel.textContent = 'PIN';
      dom.inputPin.placeholder = '4-16 hane (düzenle/sil için)';
    }

    renderSpeciesPicker();
    openModal(dom.plantModal);
    setTimeout(() => dom.inputName.focus(), 100);
  }

  async function handlePlantSubmit(e) {
    e.preventDefault();
    dom.plantFormError.classList.add('hidden');

    const ownerName = dom.inputName.value.trim();
    const rawWebsite = dom.inputWebsite.value.trim();
    const email = dom.inputEmail.value.trim();
    const treeTitle = dom.inputTreeTitle.value.trim();
    const note = dom.inputNote.value.trim();
    const newPin = dom.inputPin.value.trim();

    if (!ownerName) {
      showFormError('Ad soyad gerekli.');
      dom.inputName.focus();
      return;
    }

    const website = sanitizeUrl(rawWebsite);
    if (rawWebsite && website === null) {
      showFormError('Geçersiz web sitesi.');
      dom.inputWebsite.focus();
      return;
    }

    if (!isValidEmail(email)) {
      showFormError('Geçersiz e-posta.');
      dom.inputEmail.focus();
      return;
    }

    if (newPin && (newPin.length < 4 || newPin.length > 16)) {
      showFormError('PIN 4-16 karakter olmalı.');
      dom.inputPin.focus();
      return;
    }

    const editId = dom.formTreeId.value.trim();
    const isEdit = Boolean(editId);
    const row = Number(dom.formRow.value);
    const col = Number(dom.formCol.value);
    const verifiedPin = dom.formVerifiedPin.value.trim();

    if (!isEdit && state.treeMap.has(plotKey(row, col))) {
      showFormError('Bu alan dolu.');
      return;
    }

    const existing = isEdit ? getTreeById(editId) : null;
    const payload = {
      id: isEdit ? editId : generateId(),
      island: 'meadow',
      row,
      col,
      species: state.selectedSpecies,
      ownerName,
      treeTitle,
      website: website || '',
      email,
      note,
      plantedAt: existing ? existing.plantedAt : new Date().toISOString()
    };

    dom.btnSubmitPlant.disabled = true;
    try {
      const saved = await apiSaveTree(payload, isEdit, { pin: verifiedPin, newPin });
      if (state.storageMode !== 'local' && state.storageMode !== 'github') {
        if (isEdit) {
          const idx = state.trees.findIndex((t) => t.id === saved.id);
          if (idx !== -1) state.trees[idx] = saved;
        } else {
          state.trees.push(saved);
        }
      }
      state.newlyPlantedId = saved.id;
      state.highlightedPlotKey = plotKey(saved.row, saved.col);
      closeModal(dom.plantModal);
      renderForest();
      SoundEngine.playTone('plant');
      showToast(isEdit ? 'Güncellendi' : `${ownerName} dikildi`);
      if (state.storageMode === 'github' && saved._githubPublishAction) {
        const publishAction = saved._githubPublishAction;
        const publishPayload =
          publishAction === 'edit'
            ? { ...saved, newPinHash: saved._newPinHash || '' }
            : saved;
        delete saved._githubPublishAction;
        delete saved._newPinHash;
        openPublishModal(publishAction, publishPayload);
      }
    } catch (err) {
      showFormError(err.message || 'Hata oluştu.');
    } finally {
      dom.btnSubmitPlant.disabled = false;
    }
  }

  function showFormError(msg) {
    dom.plantFormError.textContent = msg;
    dom.plantFormError.classList.remove('hidden');
  }

  // =========================================================
  // PIN Verification Modal
  // =========================================================
  function openPinModal(tree, action) {
    state.pendingPinAction = { action, treeId: tree.id };
    dom.pinFormError.classList.add('hidden');
    dom.pinFormError.textContent = '';
    dom.inputVerifyPin.value = '';
    dom.pinModalTitle.textContent = action === 'delete' ? 'Silmek için PIN' : 'Düzenlemek için PIN';
    dom.btnSubmitPin.textContent = action === 'delete' ? 'Sil' : 'Devam';
    openModal(dom.pinModal);
    setTimeout(() => dom.inputVerifyPin.focus(), 100);
  }

  async function handlePinSubmit(e) {
    e.preventDefault();
    dom.pinFormError.classList.add('hidden');
    const pending = state.pendingPinAction;
    if (!pending) return;

    const pin = dom.inputVerifyPin.value.trim();
    if (!pin) {
      dom.pinFormError.textContent = 'PIN girin.';
      dom.pinFormError.classList.remove('hidden');
      return;
    }

    const tree = getTreeById(pending.treeId);
    if (!tree) {
      closeModal(dom.pinModal);
      return;
    }

    dom.btnSubmitPin.disabled = true;
    try {
      await apiVerifyPin(tree.id, pin);
      if (pending.action === 'edit') {
        closeModal(dom.pinModal);
        closeModal(dom.detailModal);
        openPlantModal(tree.row, tree.col, tree, pin);
      } else if (pending.action === 'delete') {
        const res = await apiDeleteTree(tree.id, pin);
        closeModal(dom.pinModal);
        closeModal(dom.detailModal);
        if (res && res.githubDeleteTarget) {
          openPublishModal('delete', res.githubDeleteTarget);
        } else {
          renderForest();
          SoundEngine.playTone('delete');
          showToast('Silindi');
        }
      }
      state.pendingPinAction = null;
    } catch (err) {
      dom.pinFormError.textContent = err.message || 'PIN hatalı.';
      dom.pinFormError.classList.remove('hidden');
      dom.inputVerifyPin.select();
    } finally {
      dom.btnSubmitPin.disabled = false;
    }
  }

  // =========================================================
  // Tree Detail Modal
  // =========================================================
  function openDetailModal(tree) {
    state.activeTreeId = tree.id;
    state.highlightedPlotKey = plotKey(tree.row, tree.col);
    renderForest();

    const species = window.getSpeciesById(tree.species);
    const growth = getGrowthStage(tree.plantedAt);

    dom.detailTreeArtwork.innerHTML = species.svg(82);
    dom.detailSpecies.textContent = species.name;
    dom.detailPlot.textContent = plotCode(tree.row, tree.col);
    dom.detailGrowth.textContent = species.category === 'object' ? 'Obje' : growth.label;
    dom.detailLockBadge.classList.toggle('hidden', !tree.hasPin);
    dom.detailOwnerName.textContent = tree.ownerName;

    if (tree.treeTitle) {
      dom.detailTreeTitle.textContent = tree.treeTitle;
      dom.detailTreeTitle.classList.remove('hidden');
    } else {
      dom.detailTreeTitle.classList.add('hidden');
    }

    if (tree.note) {
      dom.detailNote.textContent = tree.note;
      dom.detailNote.classList.remove('hidden');
    } else {
      dom.detailNote.classList.add('hidden');
    }

    if (tree.website) {
      dom.cardWebsite.classList.remove('hidden');
      dom.detailWebsiteLink.href = tree.website;
      dom.detailWebsiteLink.textContent = displayDomain(tree.website);
      dom.detailWebsiteVisitBtn.href = tree.website;
    } else {
      dom.cardWebsite.classList.add('hidden');
    }

    if (tree.email) {
      dom.cardEmail.classList.remove('hidden');
      dom.detailEmailLink.href = `mailto:${tree.email}`;
      dom.detailEmailLink.textContent = tree.email;
    } else {
      dom.cardEmail.classList.add('hidden');
    }

    dom.detailDate.textContent = formatDateTR(tree.plantedAt);

    const canModify = Boolean(tree.hasPin);
    dom.btnEditTree.classList.toggle('hidden', !canModify);
    dom.btnDeleteTree.classList.toggle('hidden', !canModify);
    dom.detailActions.classList.toggle('readonly', !canModify);
    dom.detailPublishBanner.classList.toggle('hidden', !(state.storageMode === 'github' && tree._pending));

    openModal(dom.detailModal);
  }

  // =========================================================
  // Dynamic RSS Feed Modal (Zero Scroll, Paginated)
  // =========================================================
  function getRssFeedUrl() {
    if (state.storageMode === 'server' && state.apiBaseUrl) {
      return `${state.apiBaseUrl}/rss.xml`;
    }
    if (window.location.protocol.startsWith('http')) {
      return new URL('./rss.xml', window.location.href).href;
    }
    if (state.github.siteUrl) {
      return `${state.github.siteUrl}/rss.xml`;
    }
    return './rss.xml';
  }

  function renderRssModal() {
    const feedUrl = getRssFeedUrl();
    dom.rssUrlText.textContent = feedUrl;
    dom.linkOpenRss.href = feedUrl;

    const webTrees = state.trees
      .filter((t) => t.website && /^https?:\/\//i.test(t.website))
      .sort((a, b) => new Date(b.plantedAt).getTime() - new Date(a.plantedAt).getTime());

    dom.rssCountTag.textContent = `${webTrees.length} site`;

    const perPage = window.innerWidth <= 520 ? 4 : 5;
    const totalPages = Math.max(1, Math.ceil(webTrees.length / perPage));
    if (state.rssPage > totalPages) state.rssPage = totalPages;
    if (state.rssPage < 1) state.rssPage = 1;

    if (webTrees.length === 0) {
      dom.rssFeedList.innerHTML = '<div class="search-empty">Henüz web sitesi eklenmedi</div>';
      dom.rssPager.classList.add('hidden');
      return;
    }

    const start = (state.rssPage - 1) * perPage;
    const pageItems = webTrees.slice(start, start + perPage);

    dom.rssFeedList.innerHTML = '';
    pageItems.forEach((tree) => {
      const sp = window.getSpeciesById(tree.species);
      const row = document.createElement('div');
      row.className = 'rss-item';
      const titleText = tree.treeTitle ? `${tree.treeTitle} — ${tree.ownerName}` : tree.ownerName;
      const statusText = tree._pending ? 'Taslak' : formatDateTR(tree.plantedAt);
      row.innerHTML = `
        ${sp.svg(30)}
        <div class="rss-item-main">
          <div class="rss-item-title">${escapeHtml(titleText)}</div>
          <div class="rss-item-meta">${escapeHtml(displayDomain(tree.website))} · ${escapeHtml(statusText)}</div>
        </div>
        <a class="visit-chip" href="${escapeHtml(tree.website)}" target="_blank" rel="noopener noreferrer">Aç</a>
      `;
      row.querySelector('.rss-item-main').addEventListener('click', () => {
        closeModal(dom.rssModal);
        focusOnPlot(tree.row, tree.col);
        setTimeout(() => openDetailModal(tree), 300);
      });
      dom.rssFeedList.appendChild(row);
    });

    dom.rssPager.classList.toggle('hidden', totalPages <= 1);
    dom.rssPageLabel.textContent = `${state.rssPage} / ${totalPages}`;
    dom.btnRssPrev.disabled = state.rssPage <= 1;
    dom.btnRssNext.disabled = state.rssPage >= totalPages;
  }

  // =========================================================
  // Search & Paginated Directory (Zero Scroll)
  // =========================================================
  function filterTrees(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return state.trees.slice();
    return state.trees.filter((t) => {
      const sp = window.getSpeciesById(t.species).name.toLowerCase();
      return (
        (t.ownerName || '').toLowerCase().includes(q) ||
        (t.website || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        (t.treeTitle || '').toLowerCase().includes(q) ||
        sp.includes(q) ||
        plotCode(t.row, t.col).toLowerCase().includes(q)
      );
    });
  }

  function renderSearchResults() {
    const q = dom.searchInput.value;
    dom.btnClearSearch.classList.toggle('hidden', !q);
    if (!q.trim()) {
      dom.searchResults.innerHTML = '';
      return;
    }

    const matches = filterTrees(q);
    if (matches.length === 0) {
      dom.searchResults.innerHTML = '<div class="search-empty">Sonuç yok</div>';
      return;
    }

    dom.searchResults.innerHTML = '';
    matches.slice(0, 5).forEach((tree) => {
      const sp = window.getSpeciesById(tree.species);
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'search-item';
      item.innerHTML = `
        ${sp.svg(30)}
        <div class="search-item-meta">
          <div class="search-item-name">${escapeHtml(tree.ownerName)}</div>
          <div class="search-item-sub">${escapeHtml(displayDomain(tree.website) || plotCode(tree.row, tree.col))}</div>
        </div>
      `;
      item.addEventListener('click', () => {
        dom.searchPanel.classList.add('hidden');
        dom.btnSearchToggle.classList.remove('active');
        focusOnPlot(tree.row, tree.col);
        setTimeout(() => openDetailModal(tree), 300);
      });
      dom.searchResults.appendChild(item);
    });
  }

  function renderDirectory() {
    const q = dom.directorySearch.value;
    const matches = filterTrees(q).sort(
      (a, b) => new Date(b.plantedAt).getTime() - new Date(a.plantedAt).getTime()
    );

    const perPage = window.innerWidth <= 520 ? 4 : 6;
    const totalPages = Math.max(1, Math.ceil(matches.length / perPage));
    if (state.dirPage > totalPages) state.dirPage = totalPages;
    if (state.dirPage < 1) state.dirPage = 1;

    dom.directorySubtitle.textContent = String(state.trees.length);

    if (matches.length === 0) {
      dom.directoryList.innerHTML = '<div class="search-empty">Ağaç yok</div>';
      dom.directoryPager.classList.add('hidden');
      return;
    }

    const start = (state.dirPage - 1) * perPage;
    const pageItems = matches.slice(start, start + perPage);

    dom.directoryList.innerHTML = '';
    pageItems.forEach((tree) => {
      const sp = window.getSpeciesById(tree.species);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'dir-card';
      card.innerHTML = `
        ${sp.svg(36)}
        <div class="dir-card-info">
          <div class="dir-card-top">
            <span class="dir-card-name">${escapeHtml(tree.ownerName)}</span>
            <span class="dir-card-plot">${plotCode(tree.row, tree.col)}</span>
          </div>
          <div class="dir-card-meta">${escapeHtml(displayDomain(tree.website) || sp.name)}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        closeModal(dom.directoryModal);
        focusOnPlot(tree.row, tree.col);
        setTimeout(() => openDetailModal(tree), 300);
      });
      dom.directoryList.appendChild(card);
    });

    dom.directoryPager.classList.toggle('hidden', totalPages <= 1);
    dom.dirPageLabel.textContent = `${state.dirPage} / ${totalPages}`;
    dom.btnDirPrev.disabled = state.dirPage <= 1;
    dom.btnDirNext.disabled = state.dirPage >= totalPages;
  }

  // =========================================================
  // Export / Import JSON
  // =========================================================
  function exportForestJson() {
    const safeTrees = state.trees.map((t) => ({
      id: t.id,
      island: 'meadow',
      row: t.row,
      col: t.col,
      species: t.species,
      ownerName: t.ownerName,
      treeTitle: t.treeTitle,
      website: t.website,
      email: t.email,
      note: t.note,
      plantedAt: t.plantedAt
    }));
    const blob = new Blob([JSON.stringify({ version: 3, trees: safeTrees }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jungle-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Dışa aktarıldı');
  }

  async function importForestJson(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = Array.isArray(parsed) ? parsed : parsed.trees;
      if (!Array.isArray(incoming)) throw new Error('Geçersiz dosya');

      let count = 0;
      for (const item of incoming) {
        const row = Number(item.row);
        const col = Number(item.col);
        if (!Number.isInteger(row) || !Number.isInteger(col) || row < GRID_MIN || row > GRID_MAX || col < GRID_MIN || col > GRID_MAX || !item.ownerName) {
          continue;
        }
        if (state.treeMap.has(plotKey(row, col))) continue;
        const cleanWebsite = sanitizeUrl(item.website || '');
        const newTree = {
          id: item.id || generateId(),
          island: 'meadow',
          row,
          col,
          species: window.getSpeciesById(item.species).id,
          ownerName: String(item.ownerName).slice(0, 60),
          treeTitle: String(item.treeTitle || '').slice(0, 40),
          website: cleanWebsite || '',
          email: isValidEmail(item.email) ? String(item.email || '').slice(0, 120) : '',
          note: String(item.note || '').slice(0, 140),
          plantedAt: item.plantedAt || new Date().toISOString()
        };
        const saved = await apiSaveTree(newTree, false);
        if (state.storageMode !== 'local' && state.storageMode !== 'github') state.trees.push(saved);
        state.treeMap.set(plotKey(row, col), saved);
        count++;
      }

      renderForest();
      renderDirectory();
      showToast(count > 0 ? `${count} ağaç eklendi` : 'Yeni ağaç yok');
    } catch {
      showToast('Dosya okunamadı');
    }
  }

  // =========================================================
  // Theme, Weather, Mixer, Live Sync, Rooms, Zen, Timelapse, QR
  // =========================================================
  function openModal(el) {
    el.classList.remove('hidden');
  }

  function closeModal(el) {
    el.classList.add('hidden');
    if (el === dom.detailModal) {
      state.highlightedPlotKey = null;
      renderForest();
    }
    if (el === dom.pinModal) {
      state.pendingPinAction = null;
    }
  }

  function updateThemeIcon(theme) {
    if (theme === 'night') {
      dom.themeIcon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    } else if (theme === 'sunset') {
      dom.themeIcon.innerHTML = '<path d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 18a4 4 0 0 1 8 0"/>';
    } else {
      dom.themeIcon.innerHTML = '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>';
    }
  }

  function applyTheme(idx) {
    state.themeIndex = idx % THEMES.length;
    const name = THEMES[state.themeIndex];
    dom.body.setAttribute('data-theme', name);
    updateThemeIcon(name);
    drawGrid();
    try {
      localStorage.setItem(THEME_KEY, name);
    } catch {
      // ignore
    }
  }

  function applyWeather(weather, notify = false, resetMix = true) {
    const next = WEATHERS.includes(weather) ? weather : 'clear';
    state.weather = next;
    dom.body.setAttribute('data-weather', next);
    dom.weatherBar.querySelectorAll('.weather-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === next);
    });
    WeatherVFX.setMode(next);
    if (resetMix && WEATHER_MIX_PRESETS[next]) {
      state.mix = { ...WEATHER_MIX_PRESETS[next] };
      syncMixerUI();
      saveMix();
    }
    SoundEngine.updateMix();
    drawGrid();
    try {
      localStorage.setItem(WEATHER_KEY, next);
    } catch {
      // ignore
    }
    if (notify) {
      SoundEngine.playTone('weather');
      const names = { clear: 'Açık', rain: 'Yağmur', storm: 'Fırtına', autumn: 'Sonbahar', snow: 'Kar', blossom: 'Bahar' };
      showToast(names[next]);
    }
  }

  function saveMix() {
    try {
      localStorage.setItem(MIXER_KEY, JSON.stringify(state.mix));
    } catch {
      // ignore
    }
  }

  function syncMixerUI() {
    [
      ['rain', dom.mixRain, dom.mixRainVal],
      ['storm', dom.mixStorm, dom.mixStormVal],
      ['wind', dom.mixWind, dom.mixWindVal],
      ['fire', dom.mixFire, dom.mixFireVal],
      ['birds', dom.mixBirds, dom.mixBirdsVal],
      ['chimes', dom.mixChimes, dom.mixChimesVal]
    ].forEach(([key, input, label]) => {
      const val = Math.max(0, Math.min(100, Math.round(Number(state.mix[key]) || 0)));
      input.value = String(val);
      label.textContent = String(val);
    });
  }

  let autoSyncTimer = null;

  function themeForCurrentHour() {
    const h = new Date().getHours();
    if (h >= 21 || h < 5) return 2;
    if (h >= 18 || h === 5) return 1;
    return 0;
  }

  function weatherForWmoCode(code) {
    if (code >= 95) return 'storm';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    const month = new Date().getMonth();
    if (month >= 8 && month <= 10) return 'autumn';
    if (month >= 2 && month <= 4) return 'blossom';
    return 'clear';
  }

  async function runLiveSync(showFeedback = true) {
    const themeIdx = themeForCurrentHour();
    applyTheme(themeIdx);
    const themeNames = { day: 'Gündüz', sunset: 'Gün Batımı', night: 'Gece' };
    const weatherNames = { clear: 'Açık', rain: 'Yağmur', storm: 'Fırtına', autumn: 'Sonbahar', snow: 'Kar', blossom: 'Bahar' };

    if (!navigator.geolocation || !window.location.protocol.startsWith('http')) {
      if (showFeedback) showToast(`Canlı: ${themeNames[THEMES[themeIdx]]}`);
      return;
    }

    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5500, maximumAge: 600000 });
      });
      const lat = pos.coords.latitude.toFixed(3);
      const lon = pos.coords.longitude.toFixed(3);
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code`
      );
      if (!res.ok) throw new Error('weather error');
      const data = await res.json();
      const code = Number(data && data.current && data.current.weather_code);
      if (!Number.isNaN(code) && state.autoSync) {
        const w = weatherForWmoCode(code);
        applyWeather(w, false, true);
        if (showFeedback) showToast(`Canlı: ${weatherNames[w]} · ${themeNames[THEMES[themeIdx]]}`);
        return;
      }
    } catch {
      // Fallback to clock sync
    }

    if (showFeedback) showToast(`Saat eşitlendi · ${themeNames[THEMES[themeIdx]]}`);
  }

  function setAutoSync(enabled, showFeedback = true) {
    state.autoSync = Boolean(enabled);
    dom.btnAutoSync.classList.toggle('active', state.autoSync);
    try {
      localStorage.setItem(AUTOSYNC_KEY, state.autoSync ? '1' : '0');
    } catch {
      // ignore
    }
    if (autoSyncTimer) {
      clearInterval(autoSyncTimer);
      autoSyncTimer = null;
    }
    if (state.autoSync) {
      runLiveSync(showFeedback);
      autoSyncTimer = setInterval(() => runLiveSync(false), 300000);
    } else if (showFeedback) {
      showToast('Otomatik senkron kapalı');
    }
  }

  function getTreeShareUrl(tree) {
    const url = new URL(window.location.href);
    url.searchParams.set('tree', tree.id);
    return url.href;
  }

  function openQrModal(tree) {
    const shareUrl = getTreeShareUrl(tree);
    state.activeQrUrl = shareUrl;
    state.activeQrSvg = window.generateQrSvg ? window.generateQrSvg(shareUrl, 196) : '';
    dom.qrOwnerName.textContent = tree.ownerName;
    dom.qrPlotTag.textContent = plotCode(tree.row, tree.col);
    dom.qrArtwork.innerHTML = state.activeQrSvg;
    openModal(dom.qrModal);
  }

  function updateSoundUI() {
    if (state.soundEnabled) {
      dom.soundIcon.innerHTML =
        '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>';
      dom.btnSound.style.opacity = '1';
    } else {
      dom.soundIcon.innerHTML =
        '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
      dom.btnSound.style.opacity = '0.5';
    }
  }

  function pickEmptyPlotAndPlant() {
    const center = screenToTile(window.innerWidth * 0.5, window.innerHeight * 0.5);
    let chosen = null;
    for (let radius = 0; radius <= 30 && !chosen; radius++) {
      for (let dr = -radius; dr <= radius && !chosen; dr++) {
        for (let dc = -radius; dc <= radius && !chosen; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== radius) continue;
          const r = center.row + dr;
          const c = center.col + dc;
          if (!state.treeMap.has(plotKey(r, c))) chosen = { r, c };
        }
      }
    }
    if (!chosen) return;
    focusOnPlot(chosen.r, chosen.c);
    setTimeout(() => openPlantModal(chosen.r, chosen.c, null, ''), 260);
  }

  function visitRandomTree() {
    if (state.trees.length === 0) {
      showToast('Orman henüz boş');
      return;
    }
    const tree = state.trees[Math.floor(Math.random() * state.trees.length)];
    focusOnPlot(tree.row, tree.col);
    SoundEngine.playTone('open');
    setTimeout(() => openDetailModal(tree), 340);
  }

  function checkDeepLink() {
    try {
      const params = new URLSearchParams(window.location.search);
      const treeId = params.get('tree');
      if (!treeId) return;
      const found = getTreeById(treeId);
      if (found) {
        setTimeout(() => {
          focusOnPlot(found.row, found.col);
          setTimeout(() => openDetailModal(found), 360);
        }, 180);
      }
    } catch {
      // ignore
    }
  }

  function bindEvents() {
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.close);
        if (target) closeModal(target);
      });
    });

    [dom.plantModal, dom.pinModal, dom.detailModal, dom.directoryModal, dom.qrModal, dom.mixerModal, dom.rssModal, dom.publishModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [dom.publishModal, dom.pinModal, dom.qrModal, dom.mixerModal, dom.rssModal, dom.plantModal, dom.detailModal, dom.directoryModal].forEach((m) => {
          if (!m.classList.contains('hidden')) closeModal(m);
        });
        dom.searchPanel.classList.add('hidden');
        dom.btnSearchToggle.classList.remove('active');
      }
    });

    dom.weatherBar.querySelectorAll('.weather-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundEngine.unlock();
        if (state.autoSync) setAutoSync(false, false);
        applyWeather(btn.dataset.weather, true, true);
      });
    });

    dom.btnAutoSync.addEventListener('click', () => {
      SoundEngine.unlock();
      setAutoSync(!state.autoSync, true);
    });

    dom.btnMixer.addEventListener('click', () => {
      SoundEngine.unlock();
      syncMixerUI();
      openModal(dom.mixerModal);
    });

    [
      ['rain', dom.mixRain, dom.mixRainVal],
      ['storm', dom.mixStorm, dom.mixStormVal],
      ['wind', dom.mixWind, dom.mixWindVal],
      ['fire', dom.mixFire, dom.mixFireVal],
      ['birds', dom.mixBirds, dom.mixBirdsVal],
      ['chimes', dom.mixChimes, dom.mixChimesVal]
    ].forEach(([key, input, label]) => {
      input.addEventListener('input', () => {
        const val = Number(input.value) || 0;
        state.mix[key] = val;
        label.textContent = String(val);
        if (!state.soundEnabled && val > 0) {
          state.soundEnabled = true;
          updateSoundUI();
          SoundEngine.setEnabled(true);
        } else {
          SoundEngine.unlock();
          SoundEngine.updateMix();
        }
        saveMix();
      });
    });

    dom.btnMixerReset.addEventListener('click', () => {
      state.mix = { ...(WEATHER_MIX_PRESETS[state.weather] || WEATHER_MIX_PRESETS.clear) };
      syncMixerUI();
      saveMix();
      SoundEngine.updateMix();
      showToast('Varsayılan sesler');
    });

    dom.categoryTabs.querySelectorAll('.cat-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.pickerCategory = tab.dataset.cat;
        SoundEngine.playTone('select');
        renderSpeciesPicker();
      });
    });

    dom.btnSearchToggle.addEventListener('click', () => {
      const isHidden = dom.searchPanel.classList.toggle('hidden');
      dom.btnSearchToggle.classList.toggle('active', !isHidden);
      if (!isHidden) dom.searchInput.focus();
    });

    dom.searchInput.addEventListener('input', renderSearchResults);
    dom.btnClearSearch.addEventListener('click', () => {
      dom.searchInput.value = '';
      renderSearchResults();
      dom.searchInput.focus();
    });

    dom.btnRandomTree.addEventListener('click', () => {
      SoundEngine.unlock();
      visitRandomTree();
    });

    dom.btnDirectory.addEventListener('click', () => {
      state.dirPage = 1;
      renderDirectory();
      openModal(dom.directoryModal);
    });
    dom.directorySearch.addEventListener('input', () => {
      state.dirPage = 1;
      renderDirectory();
    });
    dom.btnDirPrev.addEventListener('click', () => {
      state.dirPage--;
      renderDirectory();
    });
    dom.btnDirNext.addEventListener('click', () => {
      state.dirPage++;
      renderDirectory();
    });

    dom.btnRss.addEventListener('click', () => {
      state.rssPage = 1;
      renderRssModal();
      openModal(dom.rssModal);
      if (state.storageMode !== 'local') refreshSharedForest(false);
    });
    dom.btnRssPrev.addEventListener('click', () => {
      state.rssPage--;
      renderRssModal();
    });
    dom.btnRssNext.addEventListener('click', () => {
      state.rssPage++;
      renderRssModal();
    });
    dom.btnCopyRssUrl.addEventListener('click', async () => {
      const feedUrl = getRssFeedUrl();
      try {
        await navigator.clipboard.writeText(feedUrl);
        showToast('RSS adresi kopyalandı');
      } catch {
        showToast(feedUrl);
      }
    });
    dom.btnRefreshForest.addEventListener('click', () => {
      refreshSharedForest(true);
    });
    dom.btnPublishPending.addEventListener('click', () => {
      const tree = getTreeById(state.activeTreeId);
      if (!tree) return;
      closeModal(dom.detailModal);
      openPublishModal('plant', tree);
    });
    dom.linkGithubPublish.addEventListener('click', () => {
      closeModal(dom.publishModal);
      showToast("GitHub'da onayladıktan sonra kısa sürede yayına girer");
    });

    dom.btnTheme.addEventListener('click', () => {
      if (state.autoSync) setAutoSync(false, false);
      applyTheme(state.themeIndex + 1);
      const labels = { day: 'Gündüz', sunset: 'Gün Batımı', night: 'Gece' };
      showToast(labels[THEMES[state.themeIndex]]);
    });

    dom.btnSound.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      try {
        localStorage.setItem(SOUND_KEY, state.soundEnabled ? '1' : '0');
      } catch {
        // ignore
      }
      updateSoundUI();
      SoundEngine.setEnabled(state.soundEnabled);
      if (state.soundEnabled) SoundEngine.playTone('open');
      showToast(state.soundEnabled ? 'Ses açık' : 'Ses kapalı');
    });

    dom.btnZoomIn.addEventListener('click', () => zoomBy(1.2));
    dom.btnZoomOut.addEventListener('click', () => zoomBy(0.83));
    dom.btnZoomReset.addEventListener('click', () => resetCamera(true));
    dom.btnQuickPlant.addEventListener('click', () => {
      SoundEngine.unlock();
      pickEmptyPlotAndPlant();
    });

    dom.plantForm.addEventListener('submit', handlePlantSubmit);
    dom.pinForm.addEventListener('submit', handlePinSubmit);

    dom.btnCopyEmail.addEventListener('click', async () => {
      const tree = getTreeById(state.activeTreeId);
      if (!tree || !tree.email) return;
      try {
        await navigator.clipboard.writeText(tree.email);
        showToast('Kopyalandı');
      } catch {
        showToast(tree.email);
      }
    });

    dom.btnQrTree.addEventListener('click', () => {
      const tree = getTreeById(state.activeTreeId);
      if (!tree) return;
      openQrModal(tree);
    });

    dom.btnQrCopy.addEventListener('click', async () => {
      if (!state.activeQrUrl) return;
      try {
        await navigator.clipboard.writeText(state.activeQrUrl);
        showToast('Bağlantı kopyalandı');
      } catch {
        showToast(state.activeQrUrl);
      }
    });

    dom.btnQrDownload.addEventListener('click', () => {
      if (!state.activeQrSvg) return;
      const tree = getTreeById(state.activeTreeId);
      const slug =
        (tree ? tree.ownerName : 'orman')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'agac';
      const blob = new Blob([state.activeQrSvg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jungle-qr-${slug}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('QR indirildi');
    });

    dom.btnShareTree.addEventListener('click', async () => {
      const tree = getTreeById(state.activeTreeId);
      if (!tree) return;
      const shareHref = getTreeShareUrl(tree);
      if (navigator.share) {
        try {
          await navigator.share({ title: `${tree.ownerName} — Jungle`, url: shareHref });
          return;
        } catch {
          // fallback
        }
      }
      try {
        await navigator.clipboard.writeText(shareHref);
        showToast('Bağlantı kopyalandı');
      } catch {
        showToast(shareHref);
      }
    });

    dom.btnEditTree.addEventListener('click', () => {
      const tree = getTreeById(state.activeTreeId);
      if (!tree) return;
      if (!tree.hasPin) {
        showToast('Yalnızca PIN tanımlı ağaçlar düzenlenebilir');
        return;
      }
      openPinModal(tree, 'edit');
    });

    dom.btnDeleteTree.addEventListener('click', () => {
      const tree = getTreeById(state.activeTreeId);
      if (!tree) return;
      if (!tree.hasPin) {
        showToast('Yalnızca PIN tanımlı ağaçlar silinebilir');
        return;
      }
      openPinModal(tree, 'delete');
    });

    dom.btnExportJson.addEventListener('click', exportForestJson);
    dom.inputImportJson.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      importForestJson(file);
      e.target.value = '';
    });
  }

  // =========================================================
  // Bootstrap
  // =========================================================
  async function init() {
    resizeGridCanvas();

    let hasSavedMix = false;
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme && THEMES.includes(savedTheme)) {
        state.themeIndex = THEMES.indexOf(savedTheme);
      }
      const savedWeather = localStorage.getItem(WEATHER_KEY);
      if (savedWeather && WEATHERS.includes(savedWeather)) {
        state.weather = savedWeather;
      }
      const savedSound = localStorage.getItem(SOUND_KEY);
      if (savedSound === '0') state.soundEnabled = false;
      const savedMix = localStorage.getItem(MIXER_KEY);
      if (savedMix) {
        const parsed = JSON.parse(savedMix);
        if (parsed && typeof parsed === 'object') {
          state.mix = { ...WEATHER_MIX_PRESETS.clear, ...parsed };
          hasSavedMix = true;
        }
      }
      if (localStorage.getItem(AUTOSYNC_KEY) === '1') {
        state.autoSync = true;
      }
    } catch {
      // ignore
    }

    applyTheme(state.themeIndex);
    updateSoundUI();
    syncMixerUI();
    bindEvents();
    initViewportInteractions();

    await initStorage();
    resetCamera(false);
    renderForest(true);
    applyWeather(state.weather, false, !hasSavedMix);
    if (state.autoSync) setAutoSync(true, false);
    WeatherVFX.start();
    checkDeepLink();
  }

  init();
})();
