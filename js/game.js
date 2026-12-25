/* game.js — NEON ZERO core engine */
(function () {
  'use strict';
  const D = window.ZDATA, ICON = window.ZICON, SPR = window.SPR;
  const TAU = Math.PI * 2;
  const FONT = '-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Malgun Gothic",sans-serif';
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const hyp = Math.hypot;
  const HX = (c, a) => SPR.hexA(c, a);
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  const mmss = t => { t = Math.max(0, Math.floor(t)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  const pad2 = n => String(n).padStart(2, '0');
  const dist2 = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; return dx * dx + dy * dy; };
  function svg(id, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICON[id] || ICON.star) + '</svg>'; }
  function poly(g, pts, fill, stroke, lw) { g.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) g.lineTo(pts[i][0], pts[i][1]); else g.moveTo(pts[i][0], pts[i][1]); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); } }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function drawLine(g, x, y, ang, len, color, w) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = color; g.fillRect(0, -w / 2, len, w); g.restore(); }
  function glowDot(g, x, y, size, color, alpha) { const c = SPR.dot(color); g.globalAlpha = alpha; g.drawImage(c, x - size / 2, y - size / 2, size, size); g.globalAlpha = 1; }
  function glowDotA(g, x, y, size, color, alpha) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, x, y, size, color, alpha); g.restore(); }

  /* ================= SAVE ================= */
  const SKEY = { gold: 'zs_gold', cores: 'zs_cores', meta: 'zs_meta', hulls: 'zs_hulls', prog: 'zs_prog', codex: 'zs_codex', set: 'zs_set', stats: 'zs_stats', equip: 'zs_equip', ach: 'zs_ach', daily: 'zs_daily', shard: 'zs_shard', mastery: 'zs_mastery', drones: 'zs_drones' };
  const DEF_META = { atk: 0, hp: 0, spd: 0, xp: 0, magnet: 0, crit: 0, reroll: 0 };
  function defMastery() { const m = {}; for (const id of D.MASTERY_HULLS) m[id] = { exp: 0, lv: 1, awakened: false, on: true }; return m; }
  function defDrones() { return { owned: [], equipped: null, uid: 1 }; }
  const save = {
    gold: 0, cores: 0, shard: 0, meta: Object.assign({}, DEF_META),
    hulls: { unlocked: ['vanguard'], sel: 'vanguard' },
    prog: { maxStage: 1, cleared: {}, best: {}, endless: { bestWave: 0, bestTime: 0, bestKills: 0, kills: 0, clearedMax: 0 } },
    codex: { evos: {}, mons: {}, bosses: {}, mythic: false, hulls: {}, weapons: {}, passives: {}, equip: {}, drones: {}, relics: {}, hidden: {} },
    set: { sound: true, bgm: true },
    stats: { runs: 0, kills: 0, bossKills: 0, treasureKills: 0, goldTotal: 0, maxEvosRun: 0, noReviveS30: false, noReviveS100: false, noHitBoss10: false, epicsCrafted: 0, legendsCrafted: 0, maxWave: 0, bestStreak: 0, feverCount: 0, maxCombo: 0, justDodges: 0, goldDrones: 0, jackpots: 0 },
    equip: { equipped: { weapon: null, glove: null, plate: null, booster: null }, inv: [], uid: 1, pulls: { gold: 0, core: 0 }, pity: { gold: 0, core: 0 } },
    ach: { done: {}, claimed: {}, title: '' },
    daily: { last: '', streak: 0, claimedCount: 0 },
    mastery: defMastery(), drones: defDrones()
  };
  function jget(k) { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return undefined; } }
  let storageWarned = false;
  function persist(k) {
    try {
      const v = k === 'gold' ? save.gold : k === 'cores' ? save.cores : save[k];
      localStorage.setItem(SKEY[k], JSON.stringify(v));
    } catch (e) {
      // QuotaExceeded / privacy mode: keep playing from in-memory save, warn once
      if (!storageWarned) { storageWarned = true; setTimeout(function () { try { toast('저장 공간 부족 — 이번 세션은 메모리로만 유지됩니다'); } catch (e2) { } }, 0); }
    }
  }
  function persistAll() { for (const k in SKEY) persist(k); }
  function applyField(k, v) {
    try {
      if (k === 'gold') { if (typeof v === 'number' && isFinite(v) && v >= 0) save.gold = Math.floor(Math.min(v, 1e9)); return; }
      if (k === 'cores') { if (typeof v === 'number' && isFinite(v) && v >= 0) save.cores = Math.floor(Math.min(v, 1e7)); return; }
      if (k === 'meta') { if (v && typeof v === 'object') { for (const id in DEF_META) { const x = v[id]; if (typeof x === 'number' && isFinite(x) && x >= 0) save.meta[id] = Math.min(Math.floor(x), 20); } } return; }
      if (k === 'hulls') {
        if (v && typeof v === 'object') {
          if (Array.isArray(v.unlocked)) { const ok = v.unlocked.filter(id => D.HULL_MAP[id]); save.hulls.unlocked = Array.from(new Set(['vanguard'].concat(ok))); }
          if (D.HULL_MAP[v.sel] && save.hulls.unlocked.indexOf(v.sel) >= 0) save.hulls.sel = v.sel;
        }
        return;
      }
      if (k === 'prog') {
        if (v && typeof v === 'object') {
          if (typeof v.maxStage === 'number' && isFinite(v.maxStage)) save.prog.maxStage = clamp(Math.floor(v.maxStage), 1, 101);
          if (v.cleared && typeof v.cleared === 'object') { const c = {}; for (const n in v.cleared) { const nn = +n; if (nn >= 1 && nn <= 100 && v.cleared[n]) { const e = v.cleared[n]; c[nn] = { time: +(e.time || 0) || 0, kills: +(e.kills || 0) || 0, score: +(e.score || 0) || 0 }; } } save.prog.cleared = c; }
          if (v.best && typeof v.best === 'object') { const b = {}; for (const n in v.best) { const nn = +n; if (nn >= 1 && nn <= 101 && v.best[n]) { const e = v.best[n]; b[nn] = { score: +(e.score || 0) || 0, time: +(e.time || 0) || 0, kills: +(e.kills || 0) || 0 }; } } save.prog.best = b; }
          if (v.endless && typeof v.endless === 'object') { save.prog.endless = { bestWave: Math.max(0, Math.floor(v.endless.bestWave || 0)), bestTime: Math.max(0, Math.floor(v.endless.bestTime || 0)), bestKills: Math.max(0, Math.floor(v.endless.bestKills || 0)), kills: Math.max(0, Math.floor(v.endless.kills || 0)), clearedMax: clamp(Math.floor(v.endless.clearedMax || 0), 0, 100) }; }
        }
        return;
      }
      if (k === 'codex') {
        if (v && typeof v === 'object') {
          if (v.evos && typeof v.evos === 'object') { for (const id in D.EVO_MAP) if (v.evos[id]) save.codex.evos[id] = true; }
          if (v.mons && typeof v.mons === 'object') { for (const id in v.mons) { if (v.mons[id] && (D.ETYPES[id] || /^v\d$/.test(id))) save.codex.mons[id] = true; } }
          if (v.bosses && typeof v.bosses === 'object') { for (const id in v.bosses) { if (v.bosses[id] && typeof id === 'string' && id.length <= 40) save.codex.bosses[id] = true; } }
          if (v.mythic === true) save.codex.mythic = true;
          if (v.hulls && typeof v.hulls === 'object') { for (const id in v.hulls) if (v.hulls[id] && D.HULL_MAP[id]) save.codex.hulls[id] = true; }
          if (v.weapons && typeof v.weapons === 'object') { for (const id in v.weapons) if (v.weapons[id] && D.WEAPON_MAP[id]) save.codex.weapons[id] = true; }
          if (v.passives && typeof v.passives === 'object') { for (const id in v.passives) if (v.passives[id] && D.PASSIVE_MAP[id]) save.codex.passives[id] = true; }
          if (v.equip && typeof v.equip === 'object') { for (const id in v.equip) { if (!v.equip[id]) continue; const p = String(id).split('|'); if (p.length === 2 && D.EQUIP_SERIES_MAP[p[0]] && D.EQUIP_GRADE_IDX[p[1]] !== undefined) save.codex.equip[id] = true; } }
          if (v.drones && typeof v.drones === 'object') { for (const id in v.drones) { if (!v.drones[id]) continue; const p = String(id).split('|'); if (p.length === 2 && D.DRONE_TYPE_MAP[p[0]] && D.DRONE_GRADE_IDX[p[1]] !== undefined) save.codex.drones[id] = true; } }
          if (v.relics && typeof v.relics === 'object') { for (const id in v.relics) if (v.relics[id] && D.RELIC_MAP[id]) save.codex.relics[id] = true; }
          if (v.hidden && typeof v.hidden === 'object') { for (const id in v.hidden) if (v.hidden[id] && D.HIDDEN_MAP[id]) save.codex.hidden[id] = true; }
        }
        return;
      }
      if (k === 'mastery') {
        if (v && typeof v === 'object') {
          for (const id of D.MASTERY_HULLS) {
            const e = v[id]; if (!e || typeof e !== 'object') continue;
            const exp = (typeof e.exp === 'number' && isFinite(e.exp) && e.exp >= 0) ? Math.min(1e7, Math.floor(e.exp)) : 0;
            const lv = clamp((typeof e.lv === 'number' && isFinite(e.lv)) ? Math.floor(e.lv) : 1, 1, D.MASTERY_DEF.maxLv);
            const mlv = Math.max(lv, masteryLvFor(exp));
            save.mastery[id] = { exp: exp, lv: mlv, awakened: !!e.awakened || mlv >= D.MASTERY_DEF.awakenLv, on: e.on !== false };
          }
        }
        return;
      }
      if (k === 'drones') {
        if (v && typeof v === 'object') {
          const owned = [];
          if (Array.isArray(v.owned)) {
            for (const it of v.owned) {
              if (!it || !D.DRONE_TYPE_MAP[it.t] || D.DRONE_GRADE_IDX[it.g] === undefined) continue;
              const u = (typeof it.u === 'number' && isFinite(it.u) && it.u > 0) ? Math.floor(it.u) : (100000 + owned.length);
              if (owned.some(function (o) { return o.u === u; })) continue;
              owned.push({ u: u, t: it.t, g: it.g, lv: clamp(Math.floor(+(it.lv || 1) || 1), 1, D.DRONE_LEVEL_MAX) });
              if (owned.length >= 60) break;
            }
          }
          save.drones.owned = owned;
          save.drones.equipped = (v.equipped != null && owned.some(function (o) { return o.u === v.equipped; })) ? v.equipped : null;
          let maxU = owned.reduce(function (a, o) { return Math.max(a, o.u); }, 0);
          save.drones.uid = Math.max(maxU + 1, Math.floor(+(v.uid || 1) || 1), 1);
        }
        return;
      }
      if (k === 'set') { if (v && typeof v === 'object') { if (typeof v.sound === 'boolean') save.set.sound = v.sound; if (typeof v.bgm === 'boolean') save.set.bgm = v.bgm; } return; }
      if (k === 'shard') { if (typeof v === 'number' && isFinite(v) && v >= 0) save.shard = Math.min(99, Math.floor(v)); return; }
      if (k === 'stats') { if (v && typeof v === 'object') { for (const f of ['runs', 'kills', 'bossKills', 'treasureKills', 'goldTotal', 'maxEvosRun', 'epicsCrafted', 'legendsCrafted', 'maxWave', 'bestStreak', 'feverCount', 'maxCombo', 'justDodges', 'goldDrones', 'jackpots']) { if (typeof v[f] === 'number' && isFinite(v[f]) && v[f] >= 0) save.stats[f] = Math.floor(v[f]); } for (const f of ['noReviveS30', 'noReviveS100', 'noHitBoss10']) { if (typeof v[f] === 'boolean') save.stats[f] = v[f]; } } return; }
      if (k === 'equip') {
        if (v && typeof v === 'object') {
          if (v.equipped && typeof v.equipped === 'object') { for (const slot of ['weapon', 'glove', 'plate', 'booster']) { const it = v.equipped[slot]; save.equip.equipped[slot] = (it && D.EQUIP_SERIES_MAP[it.s] && D.EQUIP_GRADE_IDX[it.g] !== undefined) ? { u: +(it.u || 0) || 0, s: it.s, g: it.g } : null; } }
          if (Array.isArray(v.inv)) { save.equip.inv = v.inv.filter(function (it) { return it && D.EQUIP_SERIES_MAP[it.s] && D.EQUIP_GRADE_IDX[it.g] !== undefined; }).slice(0, 100).map(function (it, i) { return { u: +(it.u || (i + 1)), s: it.s, g: it.g }; }); }
          if (typeof v.uid === 'number' && v.uid > 0) save.equip.uid = Math.floor(v.uid);
          if (v.pulls && typeof v.pulls === 'object') save.equip.pulls = { gold: Math.max(0, Math.floor(v.pulls.gold || 0)), core: Math.max(0, Math.floor(v.pulls.core || 0)) };
          if (v.pity && typeof v.pity === 'object') save.equip.pity = { gold: Math.max(0, Math.floor(v.pity.gold || 0)), core: Math.max(0, Math.floor(v.pity.core || 0)) };
        }
        return;
      }
      if (k === 'ach') {
        if (v && typeof v === 'object') {
          if (v.done && typeof v.done === 'object') { for (const a of D.ACH) if (v.done[a.id]) save.ach.done[a.id] = true; }
          if (v.claimed && typeof v.claimed === 'object') { for (const a of D.ACH) if (v.claimed[a.id]) save.ach.claimed[a.id] = true; }
          if (typeof v.title === 'string' && (v.title === '' || D.ACH.some(function (a) { return a.id === v.title; }))) save.ach.title = v.title;
        }
        return;
      }
      if (k === 'daily') { if (v && typeof v === 'object') { if (typeof v.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.last)) save.daily.last = v.last; if (typeof v.streak === 'number' && isFinite(v.streak) && v.streak >= 0) save.daily.streak = Math.min(9999, Math.floor(v.streak)); if (typeof v.claimedCount === 'number' && v.claimedCount >= 0) save.daily.claimedCount = Math.floor(v.claimedCount); } return; }
    } catch (e) {}
  }
  function loadSave() {
    for (const k in SKEY) applyField(k, jget(SKEY[k]));
    // v1 -> v2 migration: fill new codex maps from existing data (no loss, no crash)
    try {
      if (!save.codex.hulls) save.codex.hulls = {};
      if (!save.codex.weapons) save.codex.weapons = {};
      if (!save.codex.passives) save.codex.passives = {};
      if (!save.codex.equip) save.codex.equip = {};
      if (!save.codex.drones) save.codex.drones = {};
      if (!save.codex.relics) save.codex.relics = {};
      if (!save.codex.hidden) save.codex.hidden = {};
      for (const id of save.hulls.unlocked) if (D.HULL_MAP[id]) save.codex.hulls[id] = true;
      save.codex.hulls.vanguard = true;
      const scanEq = function (it) { if (it && D.EQUIP_SERIES_MAP[it.s] && D.EQUIP_GRADE_IDX[it.g] !== undefined) save.codex.equip[it.s + '|' + it.g] = true; };
      save.equip.inv.forEach(scanEq);
      for (const slot in save.equip.equipped) scanEq(save.equip.equipped[slot]);
      if ((save.shard || 0) > 0) save.codex.hidden.genesis_shard = true;
    } catch (e) { }
  }
  function exportJson() { return JSON.stringify({ v: 4, gold: save.gold, cores: save.cores, shard: save.shard, meta: save.meta, hulls: save.hulls, prog: save.prog, codex: save.codex, set: save.set, stats: save.stats, equip: save.equip, ach: save.ach, daily: save.daily, mastery: save.mastery, drones: save.drones }); }
  function importJson(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { return false; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    if (!('gold' in o) && !('meta' in o) && !('prog' in o) && !('stats' in o)) return false;
    if (('gold' in o) && (typeof o.gold !== 'number' || !isFinite(o.gold) || o.gold < 0)) return false;
    if (('cores' in o) && (typeof o.cores !== 'number' || !isFinite(o.cores) || o.cores < 0)) return false;
    if (('meta' in o) && (!o.meta || typeof o.meta !== 'object')) return false;
    const backup = JSON.stringify({ gold: save.gold, cores: save.cores, shard: save.shard, meta: save.meta, hulls: save.hulls, prog: save.prog, codex: save.codex, set: save.set, stats: save.stats, equip: save.equip, ach: save.ach, daily: save.daily, mastery: save.mastery, drones: save.drones });
    try {
      save.gold = 0; save.cores = 0; save.shard = 0; save.meta = Object.assign({}, DEF_META);
      save.hulls = { unlocked: ['vanguard'], sel: 'vanguard' };
      save.prog = { maxStage: 1, cleared: {}, best: {}, endless: { bestWave: 0, bestTime: 0, bestKills: 0, kills: 0, clearedMax: 0 } };
      save.codex = { evos: {}, mons: {}, bosses: {}, mythic: false, hulls: {}, weapons: {}, passives: {}, equip: {}, drones: {}, relics: {}, hidden: {} };
      save.set = { sound: true, bgm: true };
      save.stats = { runs: 0, kills: 0, bossKills: 0, treasureKills: 0, goldTotal: 0, maxEvosRun: 0, noReviveS30: false, noReviveS100: false, noHitBoss10: false, epicsCrafted: 0, legendsCrafted: 0, maxWave: 0, bestStreak: 0, feverCount: 0, maxCombo: 0, justDodges: 0, goldDrones: 0, jackpots: 0 };
      save.equip = { equipped: { weapon: null, glove: null, plate: null, booster: null }, inv: [], uid: 1, pulls: { gold: 0, core: 0 }, pity: { gold: 0, core: 0 } };
      save.ach = { done: {}, claimed: {}, title: '' };
      save.daily = { last: '', streak: 0, claimedCount: 0 };
      save.mastery = defMastery(); save.drones = defDrones();
      for (const k of ['gold', 'cores', 'shard', 'meta', 'hulls', 'prog', 'codex', 'set', 'stats', 'equip', 'ach', 'daily', 'mastery', 'drones']) if (k in o) applyField(k, o[k]);
      if (save.hulls.unlocked.indexOf(save.hulls.sel) < 0) save.hulls.sel = 'vanguard';
      persistAll(); return true;
    } catch (e) {
      const bk = JSON.parse(backup); for (const k in bk) save[k] = bk[k]; persistAll(); return false;
    }
  }

  /* ================= CONSTANTS ================= */
  const CFG = { BOSS_AT: 105, BOSS_WARN: 5, ELITE_AT: 45, STAGE_LEN: 150 };
  const CELL = 64;
  const KEYOFF = 4096;

  /* ================= STATE ================= */
  let cv, ctx, W = 390, H = 844, dpr = 1, viewScale = 1, viewW = 390, viewH = 844;
  let mode = 'lobby', simulating = false, simMode = false, simFast = false;
  let time = 0, lastTs = 0;
  let stage = 1, SEC = D.SECTORS[0], variantIdx = 0, variant = D.VARIANTS[0];
  let selStage = 1;
  let stageTime = 0, runTime = 0, kills = 0, runGold = 0, runCores = 0, level = 1, xp = 0, xpNeed = 11, pendingLv = 0, rerollsLeft = 1;
  let stageCleared = false, clearTimer = 0, bossWarned = false, bossSpawned = false, elite1 = false, elite2 = false, eventT = 26, treasureT = 20, surgeT = 0, playerChill = 0;
  let spawnT = 0.5, eid = 0;
  let cam = { x: 0, y: 0 }, shake = 0, flashT = 0, flashMax = 0, flashCol = '#fff', hurtT = 0, hitStop = 0;
  let player = { x: 0, y: 0, hp: 100, maxHp: 100, inv: 0, face: 0, muzzle: 0 };
  let weapons = {}, passives = {}, st = {};
  let enemies = [], bullets = [], ebullets = [], pickups = [], parts = [], dmgts = [], pools = [], strikes = [], beams = [], arcs = [], rings = [], pulses = [];
  let hazardPools = [], holes = [], bossPulses = [], bosses = [];
  let grid = new Map();
  let simLog = { evos: [] }, simSeen = {};
  let curCards = [], bannerT = 0, toastT = 0, comboPopT = 0;
  let rouT = 0, rouPhase = 0, rouResult = null, rouLastCycle = -1;
  let keys = { left: false, right: false, up: false, down: false };
  let input = { active: false, id: null, ox: 0, oy: 0, kx: 0, ky: 0, mag: 0 };
  let bgGrad = null, vigGrad = null;
  let slotsDirty = true, lastHud = {};
  let fpsAcc = 0, fpsCnt = 0, fpsNow = 60;
  /* ---------- v2 state (7 added contents) ---------- */
  let runRelics = [], pendingRelic = false, relicOffers = [], relicT = 40;
  let rhbSpawned = false, rhbScheduled = false, rhbRoll = 1, rhbCount = 0;
  let capsuleT = 24;
  let riftPortal = null, riftPortalT = 50, inRift = false, riftT = 0, riftSnap = null, riftGuardWave = false, riftSpawnT = 0, riftPromptOn = false, riftClears = 0;
  let compDrone = null, droneBarrier = 0, drMsg = '';
  let v2Sim = false, v2Log = { rhb: 0, capsules: 0, capsuleKills: 0, rifts: 0, riftClears: 0, relics: 0 };
  /* ---------- v4.0: dopamine loop state ---------- */
  let combo = 0, comboT = 0, comboMax = 0;
  let fever = 0, feverT = 0, feverCount = 0, runFeverCount = 0;
  let dashCd = 0, dashT = 0, dashAng = 0, slowT = 0, justFlashT = 0, justDodgeCount = 0, dashCdMax = 1.9;
  let forceJackpot = 0;
  let arena = null;                 // boss arena { x, y, r, t }
  let goldDroneT = 22, goldDroneSpawned = 0;
  let chainBlasts = [];
  let rhythmShown = false;
  let lastBossFrac = 0, retryTimer = 0;
  let levelRaritySeen = {};
  let firstLvT = 0;
  function finiteNum(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function v2Active() { return !simulating || v2Sim; }

  function sectorIdxOf(s) { if (s <= 100) return Math.floor((s - 1) / 10); return (s - 101 + 9) % 10; }
  function sectorId() { return sectorIdxOf(stage) + 1; }
  function xpNeedFor(l) { return Math.floor(5 + l * 2 + Math.pow(l, 1.4)); }

  function stageParams(s) {
    s = s || stage; const k = s - 1;
    if (s <= 100) {
      // v4.0: 난이도 상향 + 티어 사다리 연동 — S11~30 완만한 체크포인트, S31~60 가파름, S61~100 엔드 콘텐츠
      const tierBoost = s <= 10 ? 1.0 : s <= 30 ? 1.12 : s <= 60 ? 1.0 : 1.28;
      return {
        hp: (1 + 0.0765 * k + 0.0004 * k * k) * tierBoost,
        dmg: (1 + 0.016 * k) * (s <= 10 ? 1.0 : s <= 30 ? 1.05 : s <= 60 ? 0.99 : 1.05),
        spd: Math.min(1.42, 1 + 0.003 * k),
        rate: 1 + Math.min(0.50, k * 0.0065),
        maxE: Math.min(340, 150 + k * 1.8)
      };
    }
    const e = s - 100; const p = stageParams(100);
    return {
      hp: p.hp * (1 + 0.12 * e + 0.004 * e * e),
      dmg: p.dmg * (1 + 0.015 * e),
      spd: Math.min(1.5, p.spd + 0.006 * e),
      rate: Math.min(1.9, p.rate + 0.02 * e),
      maxE: Math.min(320, 298 + 2 * e)
    };
  }
  function bossHpScale(s) {
    const k = s - 1;
    if (s <= 100) return 1 + 0.128 * k + 0.00038 * k * k;
    const e = s - 100;
    return (1 + 0.128 * 99 + 0.00038 * 99 * 99) * (1 + 0.1 * e + 0.006 * e * e);
  }

  /* ================= STATS ================= */
  function recompute() {
    const m = save.meta, hull = D.HULL_MAP[save.hulls.sel] || D.HULLS[0], hb = hull.bonus || {};
    const P = id => passives[id] || 0;
    const oldMax = player.maxHp || 0;
    st = {
      dmg: 1 + m.atk * 0.05 + P('powder') * 0.08,
      speed: 152 * (1 + m.spd * 0.03 + P('booster') * 0.07 + (hb.spd || 0)),
      xpMul: 1 + m.xp * 0.06,
      pickup: 84 * (1 + m.magnet * 0.10 + P('coil') * 0.22),
      range: 1 + P('warhead') * 0.10,
      dr: Math.min(0.55, P('armor') * 0.05),
      regen: P('medkit') * 0.35,
      maxHp: Math.floor((100 + m.hp * 10 + P('medkit') * 15) * (1 + (hb.hp || 0))),
      cdMul: 1 / ((1 + P('mag') * 0.07) * (1 + P('coolant') * 0.06) * (1 + (hb.rate || 0))),
      crit: 0.05 + m.crit * 0.02 + P('dice') * 0.05 + (hb.crit || 0),
      dur: 1 + P('battery') * 0.12,
      cryoDur: 1 + P('cryo_core') * 0.15,
      cryoDmg: 1 + P('cryo_core') * 0.10,
      grav: 1 + P('grav') * 0.12
    };
    player.maxHp = st.maxHp;
    if (oldMax) player.hp = Math.min(player.maxHp, player.hp + Math.max(0, player.maxHp - oldMax));
    else player.hp = player.maxHp;
  }

  /* ================= GRID ================= */
  function gkey(cx, cy) { return (cx + KEYOFF) * 8192 + (cy + KEYOFF); }
  function rebuildGrid() {
    grid.clear();
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]; if (e.dead) continue;
      const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
      let a = grid.get(k); if (!a) { a = []; grid.set(k, a); }
      a.push(e);
    }
  }
  function gridAround(x, y, r, fn) {
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
    const y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const a = grid.get(gkey(cx, cy)); if (!a) continue;
      for (let i = 0; i < a.length; i++) { const e = a[i]; if (!e.dead) fn(e); }
    }
  }
  function nearestEnemy(x, y, maxD, excl) {
    let best = null, bd = maxD * maxD;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]; if (e.dead) continue;
      if (excl && excl.has(e.id)) continue;
      const d = dist2(x, y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function clusterTargets(n, maxD) {
    const list = [];
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (!e.dead && dist2(player.x, player.y, e.x, e.y) < maxD * maxD) list.push(e); }
    if (!list.length) return [];
    const step = Math.max(1, Math.floor(list.length / 26));
    const samp = [];
    for (let i = 0; i < list.length && samp.length < 26; i += step) samp.push(list[i]);
    for (const e of samp) {
      let c = 0;
      for (const o of enemies) { if (o !== e && !o.dead && Math.abs(o.x - e.x) < 64 && Math.abs(o.y - e.y) < 64) c++; }
      e._sc = (c + 1) * (1.15 - hyp(e.x - player.x, e.y - player.y) / (maxD * 1.7));
    }
    samp.sort((a, b) => b._sc - a._sc);
    const out = [];
    for (const e of samp) { if (out.length >= n) break; if (out.some(o => dist2(o.x, o.y, e.x, e.y) < 70 * 70)) continue; out.push(e); }
    while (out.length < n) out.push(out.length ? out[randi(0, out.length - 1)] : list[randi(0, list.length - 1)]);
    return out;
  }
  function aimAngle() {
    const e = nearestEnemy(player.x, player.y, 560);
    if (e) player.face = Math.atan2(e.y - player.y, e.x - player.x);
    return player.face;
  }
  function frontOffset(ang, dist) { return { x: player.x + Math.cos(ang) * dist, y: player.y + Math.sin(ang) * dist }; }

  /* ================= COMBAT HELPERS ================= */
  function addDmg(x, y, val, crit, text) {
    // v3: throttle repeated IMMUNE/ERROR spam from S200 barrier hits (readability)
    if (text === 'ERROR' || text === 'IMMUNE') {
      for (let i = dmgts.length - 1; i >= 0; i--) { const t0 = dmgts[i]; if (t0.txt === text && (t0.max - t0.life) < 0.5) return; }
    }
    if (dmgts.length > 70) { if (!crit) return; dmgts.shift(); }
    dmgts.push({ x: x, y: y, vy: crit ? -62 : -46, vx: crit ? rand(-14, 14) : 0, life: crit ? 0.85 : 0.6, max: crit ? 0.85 : 0.6, txt: text || (crit ? 'CRIT! ' + val : String(val)), crit: !!crit });
  }
  function addRing(x, y, r0, r1, dur, color, w) { if (rings.length > 90) rings.shift(); rings.push({ x: x, y: y, r0: r0, r1: r1, t: dur, maxT: dur, color: color, w: w || 2.5 }); }
  function burst(x, y, color, n, spd) {
    const cap = 520;
    n = Math.min(n, cap - parts.length); if (n <= 0) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(spd * 0.35, spd);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.55), max: 0.55, size: rand(6, 12), color: color, drag: 0.02 });
    }
  }
  function burstLine(x, y, ang, color, n, spd) {
    n = Math.min(n, 520 - parts.length); if (n <= 0) return;
    for (let i = 0; i < n; i++) {
      const a = ang + rand(-0.5, 0.5), v = rand(spd * 0.4, spd);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.15, 0.35), max: 0.35, size: rand(5, 10), color: color, drag: 0.02 });
    }
  }
  function flashScreen(color, dur) { flashCol = color; flashT = dur; flashMax = dur; }
  function addFreeze(x, y, r, slow, dur) {
    if (bossPulses.length > 30) bossPulses.shift();
    bossPulses.push({ x: x, y: y, r: r, maxR: 1, vr: 0, t: dur, maxT: dur, color: '#a8ecff', w: 2.5 });
  }

  /* ================= v4.0: COMBO / OVERDRIVE (FEVER) / DASH-JUST DODGE ================= */
  function addFever(v) {
    if (feverT > 0 || v <= 0) return;
    fever = Math.min(100, fever + v * (st.feverGain || 1));
    if (fever >= 100) activateFever();
  }
  function activateFever() {
    feverT = 6.0; fever = 0; feverCount++; runFeverCount++;
    if (!simulating && !devRun) { save.stats.feverCount = (save.stats.feverCount || 0) + 1; persist('stats'); }
    if (!simulating) {
      Sfx.play('fever'); flashScreen('#ffd166', 0.25); shake = Math.max(shake, 9); hitStop = Math.max(hitStop, 0.03);
      addRing(player.x, player.y, 24, 360, 0.6, '#ffd166', 5); addRing(player.x, player.y, 12, 240, 0.45, '#ff4d7d', 3);
      burst(player.x, player.y, '#ffd166', 26, 360);
      addDmg(player.x, player.y - 34, 0, true, 'FEVER!');
      showBanner({ cls: 'evo od', title: svg('star') + ' OVERDRIVE!', sub: '6초 광폭 피버 — 연사 +35% · 처치 골드 2배', hint: '피버 발동 누적 ' + feverCount + '회', dur: 1.9 });
    }
  }
  function updateFever(dt) {
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) { combo = 0; } }
    if (feverT > 0) { feverT -= dt; if (feverT <= 0) feverT = 0; }
    if (slowT > 0) slowT = Math.max(0, slowT - dt);
    if (justFlashT > 0) justFlashT -= dt;
    if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
  }
  function registerKillCombo(e) {
    combo++; comboT = 2.6;
    if (combo > comboMax) comboMax = combo;
    if (combo === 20 || combo === 50 || combo === 100 || combo === 200 || combo === 300) {
      addFever(combo >= 100 ? 18 : 8);
      if (!simulating) {
        // v4.0.1: 월드 좌표 데미지 팝 대신 화면 고정 DOM 팝(#comboPop)으로 표시 —
        // OVERDRIVE 배너(#banner)와 수직 영역을 완전히 분리해 절대 겹치지 않게 한다.
        showComboPop('×' + combo + ' COMBO!');
        Sfx.play('crit'); shake = Math.max(shake, 3);
      }
    }
    if (!e.boss) addFever(e.elite ? 4 : (e.type === 'treasure' || e.goldDrone ? 5 : 0.55));
  }
  /* Is an attack about to connect? Used for JUST dodge detection. */
  function threatNearby() {
    const px = player.x, py = player.y;
    for (let i = 0; i < ebullets.length; i++) {
      const b = ebullets[i];
      const dx = px - b.x, dy = py - b.y, d2 = dx * dx + dy * dy;
      if (d2 < 46 * 46) return true;
      // look ahead 0.14s along velocity
      const ax = b.x + b.vx * 0.14, ay = b.y + b.vy * 0.14;
      if (dist2(px, py, ax, ay) < 38 * 38) return true;
    }
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]; if (e.dead || e.capsule) continue;
      const rr = (e.boss ? e.r * 0.85 : e.r * 0.82) + 30;
      if (dist2(px, py, e.x, e.y) < rr * rr) return true;
    }
    for (let i = 0; i < bossPulses.length; i++) {
      const p = bossPulses[i]; if (!p.dmg) continue;
      const d = hyp(px - p.x, py - p.y);
      if (Math.abs(d - p.r) < 34) return true;
    }
    for (let i = 0; i < strikes.length; i++) {
      const s = strikes[i]; if (s.kind === 'pod') continue;
      if (s.t < 0.22 && dist2(px, py, s.x, s.y) < (s.r + 20) * (s.r + 20)) return true;
    }
    for (let i = 0; i < hazardPools.length; i++) {
      const h = hazardPools[i]; if (h.dps > 0 && dist2(px, py, h.x, h.y) < (h.r + 12) * (h.r + 12)) return true;
    }
    return false;
  }
  function tryDash() {
    if (mode !== 'playing' || dashCd > 0) { if (mode === 'playing') Sfx.play('deny'); return false; }
    const hull = D.HULL_MAP[save.hulls.sel] || D.HULLS[0];
    let dx = (input.active && input.mag > 0.1) ? input.kx : 0, dy = (input.active && input.mag > 0.1) ? input.ky : 0;
    if (!dx && !dy) { if (keys.left) dx -= 1; if (keys.right) dx += 1; if (keys.up) dy -= 1; if (keys.down) dy += 1; }
    if (!dx && !dy) { dx = Math.cos(player.face || 0); dy = Math.sin(player.face || 0); }
    dashAng = Math.atan2(dy, dx);
    const just = threatNearby();
    dashT = 0.17; dashCdMax = 1.9 * Math.max(0.55, st.cdMul); dashCd = dashCdMax;
    player.inv = Math.max(player.inv, just ? 0.55 : 0.24);
    Sfx.play('dash');
    burst(player.x, player.y, hull.accent, 10, 240);
    addRing(player.x, player.y, 8, just ? 78 : 46, 0.28, just ? '#ffd166' : hull.accent, just ? 3.2 : 2);
    if (just) {
      justDodgeCount++; slowT = 0.42; justFlashT = 0.6;
      if (!devRun) { save.stats.justDodges = (save.stats.justDodges || 0) + 1; persist('stats'); }
      Sfx.play('just');
      addDmg(player.x, player.y - 34, 0, true, 'JUST!');
      flashScreen('#ffd166', 0.16); shake = Math.max(shake, 5); hitStop = Math.max(hitStop, 0.03);
      addRing(player.x, player.y, 16, 200, 0.5, '#ffd166', 4); addRing(player.x, player.y, 10, 140, 0.35, '#ffffff', 2.4);
      // 반격 네온 파동 — 주변 적에게 넉백 + 고정 피해 + 스턴
      const R = 190; const dmg = Math.round((26 + stage * 1.6) * (1 + Math.floor(stage / 25) * 0.35));
      gridAround(player.x, player.y, R + 50, function (e) {
        if (e.dead || e.capsule) return; const d = hyp(e.x - player.x, e.y - player.y) || 1;
        if (d < R + e.r) {
          if (e.boss || e.hidden) dealDamage(e, dmg * 0.5, { kx: (e.x - player.x) / d, ky: (e.y - player.y) / d, knock: 120, stun: 0.5 });
          else dealDamage(e, dmg, { kx: (e.x - player.x) / d, ky: (e.y - player.y) / d, knock: 320, stun: 1.0 });
        }
      });
      addFever(6);
      for (let i = ebullets.length - 1; i >= 0; i--) { if (dist2(ebullets[i].x, ebullets[i].y, player.x, player.y) < 150 * 150) ebullets.splice(i, 1); }
      player.inv = Math.max(player.inv, 0.6);
    }
    return just;
  }

  function dealDamage(e, base, opt) {
    if (e.dead) return 0;
    opt = opt || {};
    if (e.hidden) {
      if (weapons['divide']) {
        if (!e.mythicBroken) { e.mythicBroken = true; e.maxHp = 90000; e.hp = 90000; e.immune = false; e.invulnT = 99999; }
        else { /* vulnerable */ }
      } else {
        if (e.immune) { if (!opt.silent) addDmg(e.x + rand(-40, 40), e.y - e.r * 0.5, 0, false, 'IMMUNE'); return 0; }
        if (!opt.silent) addDmg(e.x + rand(-40, 40), e.y - e.r * 0.5, 0, false, 'ERROR');
        e.flash = 0.05;
        return 0;
      }
    }
    let dmg = base * (opt.raw ? 1 : st.dmg) * (opt.mul || 1);
    if (!opt.raw && e.boss && st.bossDmg) dmg *= st.bossDmg;
    let crit = false;
    if (!opt.noCrit) { const cc = st.crit + (opt.critBonus || 0) + (chronoFreeze > 0 ? 1 : 0); if (opt.forceCrit || Math.random() < cc) { crit = true; dmg *= (st.critDmg || 2); } }
    if (e.hidden && e.mythicBroken) dmg *= 4; // 디바이드 제로 관통 속성: 불사 장벽 붕괴 후 초신성 피해 ×4
    dmg = Math.max(1, Math.round(dmg));
    // shieldbot front shield absorbs
    if (e.shieldHp > 0) {
      const absorbed = Math.min(e.shieldHp, dmg * 0.72);
      e.shieldHp -= absorbed; dmg = Math.max(1, Math.round(dmg - absorbed));
      if (e.shieldHp <= 0) { e.shieldHp = 0; addRing(e.x, e.y, e.r * 1.6, 4, 0.3, '#5fe4ff', 3); burst(e.x, e.y, '#5fe4ff', 8, 160); }
    }
    // boss shield
    if (e.shieldHp > 0 && e.boss) {
      const absorbed = Math.min(e.shieldHp, dmg * 0.65);
      e.shieldHp -= absorbed; dmg = Math.max(1, Math.round(dmg - absorbed));
      if (e.shieldHp <= 0) { e.shieldHp = 0; addRing(e.x, e.y, e.r * 2, 10, 0.35, '#7dffb0', 3); }
    }
    e.hp -= dmg; e.flash = crit ? 0.14 : 0.09;
    if (!opt.silent) addDmg(e.x + rand(-6, 6), e.y - e.r * 0.7, dmg, crit);
    // v4.0 juice: 치명타 미세 히트스톱 + 적정 스크린 셰이크 (헤드리스 시뮬 제외)
    if (crit && !simulating && !opt.silent) { hitStop = Math.max(hitStop, 0.011); shake = Math.max(shake, 1.8); }
    if (opt.knock) {
      const km = (e.boss ? 0.1 : (e.elite ? 0.3 : 1) * (e.type === 'tank' ? 0.4 : 1) * (e.chill > 0 ? 1.2 : 1)) * (gravityT > 0 ? 1.7 : 1);
      e.kx += (opt.kx || 0) * opt.knock * km;
      e.ky += (opt.ky || 0) * opt.knock * km;
    }
    if (opt.stun) e.stun = Math.max(e.stun, e.boss ? Math.min(0.3, opt.stun * 0.2) : opt.stun);
    if (opt.chill) e.chill = Math.max(e.chill, (opt.chillDur || 1.5) * st.cryoDur);
    if (!opt.noSfx) Sfx.play('hit');
    if (e.hp <= 0) killEnemy(e, opt);
    return dmg;
  }

  function dropGem(x, y, val, spread) {
    if (pickups.length > 420) return;
    const v = val >= 6 ? 2 : val >= 2 ? 1 : 0;
    const cy = Math.random() < 0.45 ? 'c' : 'g';
    pickups.push({ kind: 'xp', x: x, y: y, vx: spread ? rand(-70, 70) : rand(-30, 30), vy: spread ? rand(-70, 70) : rand(-30, 30), val: val, tier: v, varKey: cy + v, pull: 0, seed: rand(0, 10), t: 0 });
  }
  function dropGems(x, y, n, spread) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), d = spread ? rand(10, 70) : rand(0, 12);
      dropGem(x + Math.cos(a) * d, y + Math.sin(a) * d, i < 2 ? 6 : randi(2, 3), true);
    }
  }
  function dropGold(x, y, amount, n) {
    n = n || 1; if (n <= 0) return;
    const each = Math.max(1, Math.floor(amount / n)); let rest = amount - each * n;
    for (let i = 0; i < n; i++) {
      if (pickups.length > 420) return;
      const v = each + (i === 0 ? rest : 0);
      const a = rand(0, TAU), d = i ? rand(8, 26) : 0;
      pickups.push({ kind: 'gold', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: rand(-80, 80), vy: rand(-80, 80), val: v, pull: 0, seed: rand(0, 10), t: 0 });
    }
  }
  function addPickup(type, x, y) {
    pickups.push({ kind: type, x: x, y: y, vx: 0, vy: 0, val: 0, pull: 0, seed: rand(0, 10), t: 0 });
  }

  function killEnemy(e, opt) {
    if (e.dead) return;
    if (e.hidden && !e.mythicBroken) { e.hp = 1; return; }
    e.dead = true;
    if (e.capsule) { onCapsuleDestroyed(e); return; }
    if (e.boss) { onBossKilled(e); return; }
    kills++;
    registerKillCombo(e);
    if (st.lifesteal && player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + st.lifesteal * (st.healMul || 1)); }
    if (typeof addUlt === 'function') addUlt(e.elite ? 12 : (e.type === 'treasure' ? 20 : (e.type === 'tank' ? 2.2 : 1.4)));
    const T = e.def || D.ETYPES[e.type];
    const col = T.col;
    burst(e.x, e.y, col, e.elite ? (simFast ? 16 : 18) : (simFast ? 2 : 8), e.elite ? 250 : 175);
    addRing(e.x, e.y, e.r * 0.4, e.r * 1.9, 0.22, col, e.elite ? 3 : 2);
    if (!simFast) {
      // v3 multi-stage kill explosion: white flash core -> color shockwave -> lingering ember ring
      if (rings.length < 66) {
        addRing(e.x, e.y, e.r * 0.25, e.r * 1.35, 0.13, '#ffffff', 2.2);
        addRing(e.x, e.y, e.r * 0.6, e.r * 2.3, 0.34, col, e.elite ? 3.4 : 2.4);
        addRing(e.x, e.y, e.r * 1.0, e.r * 2.75, 0.66, col, 1.3);
      } else if (rings.length < 84) addRing(e.x, e.y, e.r * 0.6, e.r * 2.2, 0.3, col, 2);
      if (parts.length < 505) parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.09, max: 0.09, size: e.r * 1.9, color: '#ffffff', drag: 0.9 });
      if (parts.length < 505) parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: e.r * 3.0, color: col, drag: 0.9 });
      if (e.elite) { flashScreen(col, 0.12); shake = Math.max(shake, 6); hitStop = Math.max(hitStop, 0.02); }
    }
    // ---- golden drone: time-attack jackpot ----
    if (e.goldDrone) {
      const gg = Math.round((38 + stage * 1.8) * goldMul());
      runGold += gg;
      dropGold(e.x, e.y, Math.max(8, Math.round(gg * 0.5)), 6); dropGems(e.x, e.y, 8, true); addPickup('box', e.x + 12, e.y - 10);
      if (!simulating && !devRun) { save.stats.goldDrones = (save.stats.goldDrones || 0) + 1; persist('stats'); }
      if (!simulating) {
        addDmg(e.x, e.y - 22, 0, true, 'JACKPOT!');
        showBanner({ cls: 'sm', title: svg('coin') + ' 황금 드론 격파!', sub: '골드 +' + gg + ' · 보석 · 보급 상자 드랍!', dur: 1.9 });
        flashScreen('#ffe9a8', 0.2); shake = Math.max(shake, 9);
      }
      addRing(e.x, e.y, 14, 170, 0.6, '#ffd166', 5); addRing(e.x, e.y, 8, 110, 0.4, '#ffffff', 3);
      Sfx.play('crit'); Sfx.play('box');
      return;
    }
    // ---- special death behaviors ----
    const V = e.var;
    if (e.type === 'crawler') { // small death blast
      const r = 42; addRing(e.x, e.y, 10, r, 0.25, '#ff9a3d', 2.5);
      if (dist2(e.x, e.y, player.x, player.y) < (r + 12) * (r + 12)) hitPlayer(e.dmg * 0.9);
      shake = Math.max(shake, 2.5);
    }
    if (e.type === 'spore' || (V && V.toxicOnDeath)) { hazardPools.push({ x: e.x, y: e.y, r: 46, t: 4, maxT: 4, dps: e.dmg * 0.55, tick: 0.2, kind: 'tox', seed: rand(0, 10) }); }
    if (e.type === 'splitcube' && !e.mini) {
      const n = randi(2, 3);
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU);
        const m = spawnEnemy('minicube', e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14, { variant: e.varIdx, hpMul: 1 });
        if (m) { m.mini = true; m.kx = Math.cos(a) * 140; m.ky = Math.sin(a) * 140; }
      }
    }
    if (e.type === 'treasure') { runTreasure++; dropGold(e.x, e.y, Math.round(14 + stage * 0.7), 4); addPickup('box', e.x + 10, e.y - 10); addRing(e.x, e.y, 12, 90, 0.5, '#ffd166', 3); Sfx.play('elite'); }
    if (V) {
      if (V.frostOnDeath) hazardPools.push({ x: e.x, y: e.y, r: 42, t: 3, maxT: 3, dps: 0, slow: 1, tick: 0.25, kind: 'frost', seed: rand(0, 10) });
      if (V.boltOnDeath && dist2(e.x, e.y, player.x, player.y) < 110 * 110) {
        const a = Math.atan2(player.y - e.y, player.x - e.x);
        arcs.push({ pts: [[e.x, e.y], [e.x + Math.cos(a) * 60 + rand(-16, 16), e.y + Math.sin(a) * 60 + rand(-16, 16)], [player.x, player.y]], t: 0.16, maxT: 0.16, color: '#ffe066', w: 2 });
        hitPlayer(e.dmg * 0.8);
      }
      if (V.orbsOnDeath) { const a0 = rand(0, TAU); for (let i = 0; i < V.orbsOnDeath; i++) fireOrb(e.x, e.y, a0 + i * TAU / V.orbsOnDeath, 150, e.dmg * 0.6, 6, { chill: !!V.chillShot }); }
      if (V.blastOnDeath) {
        const r = 52; addRing(e.x, e.y, 8, r, 0.25, '#ff7a3d', 2.5); burst(e.x, e.y, '#ff8a3d', 6, 180);
        if (dist2(e.x, e.y, player.x, player.y) < (r + 12) * (r + 12)) hitPlayer(e.dmg * 0.9);
      }
    }
    // ---- v4.0: domino chain explosion (폭발형/엘리트 처치 시 연쇄 폭발, 최대 2단계) ----
    { const clv = (opt && opt.chainLv) || 0;
      if (!e.boss && ((opt && opt.expl) || e.elite) && clv < 2 && chainBlasts.length < 36) {
        chainBlasts.push({ x: e.x, y: e.y, r: e.elite ? 92 : 66, dmg: Math.max(6, Math.round((e.maxHp || 10) * (e.elite ? 0.38 : 0.55))), t: 0.05 + (chainBlasts.length % 3) * 0.02, chainLv: clv + 1, color: e.elite ? '#ffd166' : col });
      } }
    // ---- drops ----
    if (e.elite) {
      rollEquipDrop('elite');
      addPickup('box', e.x, e.y);
      dropGold(e.x, e.y, Math.round(4 + stage * 0.45), 3);
      dropGems(e.x, e.y, 4, true);
      if (v2Active() && Math.random() < D.RELIC_TRIGGER.elite) queueRelicOffer();
    } else if (e.type !== 'minicube' && e.type !== 'treasure') {
      if (e.xp > 0) dropGem(e.x + rand(-6, 6), e.y + rand(-6, 6), e.xp, false);
      if (Math.random() < e.goldChance * (goldRushT > 0 ? 2 : 1)) dropGold(e.x, e.y, 1, 1);
    } else if (e.type === 'minicube') {
      if (Math.random() < 0.5) dropGem(e.x, e.y, 1, false);
    }
    Sfx.play('kill');
    if (e.elite) Sfx.play('elite');
  }

  /* ================= SPAWNING ================= */
  const GATE = { beetle: 0, runner: 12, crawler: 26, drone: 40, tank: 62, shieldbot: 28, bomber: 40, frostshard: 16, spore: 30, splitcube: 44, warper: 22, healer: 52, charger: 38, sniper: 50 };
  const BW = { beetle: 10, runner: 6, crawler: 5, drone: 4, tank: 2.4, shieldbot: 2.2, bomber: 2.2, spore: 1.8, frostshard: 2.0, splitcube: 2.2, warper: 2.0, healer: 0.9, charger: 2.0, sniper: 1.5 };

  function markMon(type, v) {
    if (simulating) { simSeen[type] = 1; simSeen['v' + v] = 1; return; }
    if (devRun) return;
    let ch = false;
    if (!save.codex.mons[type]) { save.codex.mons[type] = true; ch = true; }
    if (!save.codex.mons['v' + v]) { save.codex.mons['v' + v] = true; ch = true; }
    if (ch) persist('codex');
  }

  function spawnEnemy(type, x, y, opt) {
    if (enemies.length >= 440) return null;
    opt = opt || {};
    const T = D.ETYPES[type]; if (!T) return null;
    const sp = stageParams();
    const v = opt.variant !== undefined ? opt.variant : variantIdx;
    const V = D.VARIANTS[v] || D.VARIANTS[0];
    const sc = (T.scale || 1) * (opt.scale || 1);
    const e = {
      id: ++eid, type: type, def: T, ai: T.ai, sprKey: T.spr, x: x, y: y, kx: 0, ky: 0, ang: 0, flash: 0,
      atkCd: 0, fireCd: rand(0.8, 2.4), snipeCd: rand(1, 2.6), aimT: 0, aimAng: 0, chargeCd: rand(1, 2.6), warnT: 0, chargeT: 0, chargeAng: 0,
      blinkCd: rand(1.2, 2.8), healCd: rand(1, 2.2), fuseT: 0, burnT: 0, burnDps: 0, burnAcc: 0, chill: 0, stun: 0,
      dead: false, elite: false, boss: false, scale: sc, r: T.r * sc, seed: rand(0, 10), spinT: rand(0, 6), spawnT: 0.22,
      varIdx: v, var: V, life: 26, shieldHp: 0
    };
    const prog = clamp(stageTime / 80, 0, 1);
    const hpRamp = opt.noRamp ? 1 : (0.18 + 0.82 * prog);
    let hpMul = 1 * (opt.hpMul || 1) * (V.hp || 1) * hpRamp;
    e.maxHp = e.hp = Math.max(1, Math.round(T.hp * sp.hp * hpMul));
    e.speed = T.spd * sp.spd * (V.spd || 1) * (opt.spdMul || 1);
    e.dmg = T.dmg * sp.dmg * (opt.dmgMul || 1);
    e.xp = T.xp; e.goldChance = T.gold;
    if (opt.elite) { e.elite = true; e.maxHp = e.hp = Math.round(e.maxHp * 6); e.speed *= 0.85; e.scale *= 1.42; e.r *= 1.42; e.xp = Math.max(4, e.xp * 6); }
    if (T.ai === 'shield') e.shieldHp = e.maxHp * 0.65;
    e.ang = Math.atan2(player.y - y, player.x - x);
    enemies.push(e); markMon(type, v);
    return e;
  }
  function spawnOnRing(type, angOff, opt) {
    const a = angOff !== undefined ? angOff : rand(0, TAU);
    const R = Math.hypot(viewW, viewH) / 2 * 1.02 + rand(12, 70);
    return spawnEnemy(type, player.x + Math.cos(a) * R, player.y + Math.sin(a) * R, opt);
  }
  function pickType() {
    const t = stageTime; let tot = 0; const ws = [];
    for (const k of SEC.enemies) {
      if (t < (GATE[k] || 0)) continue;
      const w = (BW[k] || 2) * ((SEC.weights || {})[k] || 1);
      if (w > 0) { tot += w; ws.push([k, w]); }
    }
    if (!tot) return 'beetle';
    let r = Math.random() * tot;
    for (const p of ws) { r -= p[1]; if (r <= 0) return p[0]; }
    return ws[ws.length - 1][0];
  }
  function spawnGroup(n) {
    const c = rand(0, TAU);
    for (let i = 0; i < n; i++) {
      spawnOnRing(pickType(), c + rand(-0.32, 0.32));
    }
  }
  function spawnElite() {
    const list = SEC.enemies.filter(t => t !== 'treasure');
    const t = pick(list.length ? list : ['beetle']);
    const e = spawnOnRing(t, rand(0, TAU), { elite: true });
    if (e) { addRing(e.x, e.y, 30, 160, 0.6, '#ffd166', 3); }
    Sfx.play('elite'); shake = Math.max(shake, 4);
    return e;
  }

  /* ================= EVENTS ================= */
  function triggerEvent() {
    const sp = stageParams();
    if (enemies.length > sp.maxE - 16) return;
    let ev = SEC.event;
    if (ev === 'mixed') ev = pick(['surround', 'rush', 'column', 'crossfire', 'swarm', 'pods', 'surge']);
    const add = (t, a, o) => spawnOnRing(t, a, o);
    const has = t => SEC.enemies.indexOf(t) >= 0;
    switch (ev) {
      case 'surround': { const n = 12 + Math.min(10, Math.floor(stage * 0.1)); for (let i = 0; i < n; i++) add(pickType(), i * TAU / n + rand(-0.1, 0.1)); showBanner({ cls: 'sm', title: SEC.eventName, sub: '포위망이 좁혀온다', dur: 1.6 }); break; }
      case 'rush': { const a = rand(0, TAU); const t = has('runner') ? 'runner' : pickType(); const n = 12 + Math.min(8, Math.floor(stage * 0.08)); for (let i = 0; i < n; i++) add(t, a + rand(-0.25, 0.25)); showBanner({ cls: 'sm', title: SEC.eventName, sub: '빠른 개체가 몰려온다', dur: 1.6 }); break; }
      case 'column': { const a = rand(0, TAU); const tx = has('tank') ? 'tank' : 'beetle'; for (let i = 0; i < 2; i++) add(tx, a + i * 0.22); const b = has('beetle') ? 'beetle' : pickType(); for (let i = 0; i < 10; i++) add(b, a + (i - 5) * 0.07 + rand(-0.03, 0.03)); showBanner({ cls: 'sm', title: SEC.eventName, sub: '중장갑 행렬 진입', dur: 1.6 }); break; }
      case 'crossfire': { for (let i = 0; i < 4; i++) add(has('drone') ? 'drone' : 'runner', i * TAU / 4 + rand(-0.1, 0.1)); for (let i = 0; i < 8; i++) add('beetle', i * TAU / 8); showBanner({ cls: 'sm', title: SEC.eventName, sub: '사방에서 포화가 쏟아진다', dur: 1.6 }); break; }
      case 'swarm': { const t = has('crawler') ? 'crawler' : pickType(); const a = rand(0, TAU); const R = Math.hypot(viewW, viewH) / 2 + 50; for (let i = 0; i < 14; i++) spawnEnemy(t, player.x + Math.cos(a) * R + rand(-70, 70), player.y + Math.sin(a) * R + rand(-70, 70)); showBanner({ cls: 'sm', title: SEC.eventName, sub: '무리 지어 달려든다', dur: 1.6 }); break; }
      case 'chill': { playerChill = Math.max(playerChill, 3.2); flashScreen('#a8ecff', 0.22); showBanner({ cls: 'sm', title: '한파 경보', sub: '이동속도가 감소한다!', dur: 1.8 }); Sfx.play('warp'); for (let i = 0; i < 6; i++) add(has('frostshard') ? 'frostshard' : pickType(), rand(0, TAU)); break; }
      case 'surge': { surgeT = 4.5; showBanner({ cls: 'sm', title: '광폭화 파동', sub: '적 이동속도 증가!', dur: 1.8 }); addRing(player.x, player.y, 40, 400, 0.6, '#ff6a4a', 4); Sfx.play('elite'); break; }
      case 'ambush': { spawnElite(); spawnElite(); showBanner({ cls: 'sm', title: '정예 매복!', sub: '강화 개체 출현', dur: 1.8 }); break; }
      case 'pods': { for (let i = 0; i < 6; i++) { const a = rand(0, TAU), rr = rand(70, 220); strikes.push({ x: player.x + Math.cos(a) * rr, y: player.y + Math.sin(a) * rr, r: 34, t: 0.82, kind: 'pod', podType: has('crawler') ? 'crawler' : 'runner', podN: 3 }); } showBanner({ cls: 'sm', title: SEC.eventName, sub: '강하 포드 위치에서 적이 쏟아진다', dur: 1.6 }); break; }
    }
  }

  function updateSpawns(dt) {
    if (stageCleared || inRift) return;
    if (arena) return;   // v4.0: 보스 아레나에서는 잡몹 스폰 중단 — 1:1 집중 대결
    const sp = stageParams();
    // v4.0: 30~60초 밀당 웨이브 리듬(피크 → 트로프) + 초반 30초 훅
    const cyc = 44 + Math.min(10, stage * 0.08);
    const cph = stageTime % cyc;
    const peak = cph < cyc * 0.5;
    if (stageTime > 12 && !hiddenStage && !simulating && bosses.length === 0) {
      if (rhythmShown !== peak) {
        rhythmShown = peak;
        showBanner({ cls: 'sm', title: peak ? '적 파도가 밀려온다!' : '숨 고르기 — 보석을 회수하라', sub: peak ? '피크 웨이브' : '트로프 웨이브', dur: 1.25 });
      }
    }
    spawnT -= dt;
    if (spawnT <= 0) {
      const progress = Math.min(1, stageTime / 150);
      let interval = 0.95 / sp.rate / (0.9 + 0.78 * progress);
      if (stageTime < 10) interval *= 0.70;             // 초반 훅: 10~15초 안에 첫 레벨업
      else if (peak) interval *= 0.76;                   // 피크: 몰려옴
      else interval *= 1.30;                             // 트로프: 숨 고르기
      if (bosses.length) interval *= 1.55;
      interval = Math.max(0.2, interval);
      spawnT = interval * rand(0.85, 1.15);
      if (enemies.length < sp.maxE) {
        let gn = clamp(2 + Math.floor(progress * 3.2 + (stage - 1) * 0.006) + (progress > 0.08 ? randi(0, 1) : 0), 2, 10);
        if (stageTime < 10) gn = Math.min(10, gn + 1);
        else if (peak) gn = Math.min(11, gn + 2);
        else gn = Math.max(2, gn - 1);
        spawnGroup(gn);
      }
    }
    eventT -= dt; if (eventT <= 0 && !bossWarned) { eventT = 32 + rand(0, 6); triggerEvent(); }
    treasureT -= dt;
    if (treasureT <= 0) {
      treasureT = rand(24, 36);
      if (sectorId() >= 2 && enemies.length < sp.maxE - 20 && Math.random() < 0.65) {
        const a = rand(0, TAU); const R = Math.hypot(viewW, viewH) / 2 + 40;
        if (spawnEnemy('treasure', player.x + Math.cos(a) * R, player.y + Math.sin(a) * R, { hpMul: 1 + stage * 0.04 })) {
          showBanner({ cls: 'sm', title: '트레저 봇 출현!', sub: '잡으면 골드와 보급 상자!', dur: 1.8 }); Sfx.play('box');
        }
      }
    }
    // v4.0: 타임어택 황금 드론 — 5초 카운트다운 링 안에 격파하면 대박 보상
    goldDroneT -= dt;
    if (goldDroneT <= 0) {
      goldDroneT = rand(26, 40);
      if (stageTime > 8 && !hiddenStage && bosses.length === 0 && enemies.length < sp.maxE - 12) spawnGoldenDrone();
    }
  }
  function spawnGoldenDrone() {
    if (enemies.length >= 438) return null;
    const a = rand(0, TAU), R = Math.hypot(viewW, viewH) / 2 + 30;
    const gd = spawnEnemy('golden', player.x + Math.cos(a) * R, player.y + Math.sin(a) * R, { hpMul: 1 + stage * 0.05, noRamp: true });
    if (!gd) return null;
    gd.goldDrone = true; gd.capT = 5; gd.capMax = 5; gd.ai = 'golden'; gd.dmg = 0;
    gd.maxHp = gd.hp = Math.max(24, Math.round((30 + stage * 3.4) * (1 + Math.floor(stage / 25) * 0.22)));
    gd.speed = 96 + Math.min(70, stage * 0.5);
    goldDroneSpawned++;
    if (!simulating) { showBanner({ cls: 'sm', title: svg('coin') + ' 황금 드론 출현!', sub: '5초 카운트다운 — 격파하면 대박 보상!', dur: 1.8 }); Sfx.play('golden'); }
    return gd;
  }

  function bossTypeForStage(s) { s = s || stage; return s % 10 === 0 ? 'sector' : s % 5 === 0 ? 'mid' : 'mini'; }

  /* ================= BOSS DEFS ================= */
  const MIDBOSS = [
    { name: '가속 스트라이커', hint: '고속 돌진 3연타', acts: [{ id: 'dash', cd: 4.2, t: 2, n: 3 }, { id: 'fan', cd: 5, t: 3.5, n: 5 }] },
    { name: '큐브 마더', hint: '부하 큐브 소환', acts: [{ id: 'summon', cd: 6, t: 3, type: 'minicube', n: 5 }, { id: 'radial', cd: 5, t: 4, n: 12 }] },
    { name: '프로스트 워든', hint: '빙결 파동', acts: [{ id: 'nova', cd: 4.6, t: 2.5 }, { id: 'fan', cd: 5.2, t: 3.8, n: 5 }] },
    { name: '레이저 스나이퍼', hint: '레이저 조준 사격', acts: [{ id: 'sniper', cd: 4.2, t: 2, n: 2 }, { id: 'dash', cd: 6, t: 4 }] },
    { name: '링크 리퍼', hint: '체력 흡수 링크', acts: [{ id: 'drain', cd: 7.5, t: 3 }, { id: 'radial', cd: 4.8, t: 4, n: 12 }] },
    { name: '파편 살포자', hint: '원형 탄막 + 자폭 드론', acts: [{ id: 'spiral', cd: 5.2, t: 2.4, n: 14 }, { id: 'drones', cd: 7.5, t: 4, n: 3 }] },
    { name: '독무 여왕', hint: '독 장판 살포', acts: [{ id: 'pools', cd: 5.5, t: 2.5, kind: 'tox', n: 4 }, { id: 'summon', cd: 7.5, t: 4, type: 'spore', n: 3 }] },
    { name: '인페르노 드레드', hint: '화염 장판 + 돌진', acts: [{ id: 'pools', cd: 5.2, t: 2.2, kind: 'fire', n: 4 }, { id: 'dash', cd: 4.6, t: 3.6 }] },
    { name: '페이즈 블링커', hint: '텔레포트 기습 + 실드 재생', acts: [{ id: 'blink', cd: 4.4, t: 2 }, { id: 'shield', cd: 9, t: 5 }, { id: 'fan', cd: 4.8, t: 3 }] },
    { name: '오메가 가디언', hint: '방사 탄막 + 돌진 + 소환', acts: [{ id: 'radial', cd: 4, t: 2, n: 14 }, { id: 'dash', cd: 4.6, t: 3.4 }, { id: 'summon', cd: 8, t: 5, type: 'minicube', n: 4 }] }
  ];
  const SECTOR_ACTS = {
    A: { hint: '붉은 중전함 — 방사 탄막 · 3연 돌진', acts: [{ id: 'radial', cd: 4.0, t: 2.0, n: 14 }, { id: 'dash', cd: 5.2, t: 3.0, n: 3 }] },
    B: { hint: '쌍동선 항모 — 드론 소환 · 교차 확산탄', twin: true, acts: [{ id: 'summon', cd: 6.5, t: 4.5, type: 'drone', n: 4 }, { id: 'fan', cd: 2.8, t: 2, n: 5 }, { id: 'dash', cd: 6.8, t: 4.2 }] },
    C: { hint: '쌍발 테슬라 전함 — 십자 레이저 · 방사탄 · 돌진', acts: [{ id: 'cross', cd: 5.8, t: 2.6 }, { id: 'radial', cd: 4.8, t: 3.6, n: 12 }, { id: 'dash', cd: 5.2, t: 3.4 }] },
    D: { hint: '빙결 모선 — 둔화 파동 · 분열 구체 · 서리 소환', acts: [{ id: 'nova', cd: 4.0, t: 2.2 }, { id: 'radial', cd: 5.2, t: 3.6, n: 12, split: true }, { id: 'summon', cd: 8.0, t: 5, type: 'frostshard', n: 4 }] },
    E: { hint: '다단계 페이즈 — 탄막 · 레이저 · 소용돌이', acts: [{ id: 'radial', cd: 4, t: 2.2, n: 12, minPhase: 1 }, { id: 'dash', cd: 5, t: 3.2, minPhase: 1 }, { id: 'cross', cd: 7, t: 4.6, minPhase: 2 }, { id: 'summon', cd: 8, t: 5.4, type: 'adds', n: 5, minPhase: 2 }, { id: 'fan', cd: 3.2, t: 3.5, minPhase: 2, n: 5 }, { id: 'spiral', cd: 4.6, t: 5, n: 16, minPhase: 3 }, { id: 'blink', cd: 5.2, t: 6, minPhase: 3 }, { id: 'radial', cd: 3.4, t: 7, n: 16, minPhase: 3 }] },
    F: { hint: '중장갑 다포탑 — 융단 포격 · 방사탄', acts: [{ id: 'fan', cd: 2.3, t: 2, n: 8 }, { id: 'pools', cd: 5.4, t: 4, kind: 'fire', n: 5 }, { id: 'radial', cd: 4.8, t: 3.8, n: 16 }] },
    G: { hint: '은신 순간이동 기습 — 저격 빔', acts: [{ id: 'blink', cd: 4.0, t: 2.4 }, { id: 'fan', cd: 2.6, t: 2, n: 5 }, { id: 'sniper', cd: 5.0, t: 3.0 }] },
    K: { hint: '독성 장판 살포 모선 — 포자 소환', acts: [{ id: 'pools', cd: 4.4, t: 3.6, kind: 'tox', n: 5 }, { id: 'summon', cd: 7.0, t: 5, type: 'spore', n: 3 }, { id: 'radial', cd: 5.2, t: 4.0, n: 12 }] },
    I: { hint: '실드 재생 · 중력 흡인 — 방사탄', acts: [{ id: 'shield', cd: 9.0, t: 4 }, { id: 'drain', cd: 5.4, t: 3.6 }, { id: 'radial', cd: 4.4, t: 3.6, n: 12 }] },
    J: { hint: '초고속 저격 빔 — 십자 레이저', acts: [{ id: 'sniper', cd: 3.2, t: 2.2 }, { id: 'cross', cd: 6.0, t: 3.2 }, { id: 'dash', cd: 5.0, t: 3.4 }] }
  };
  const SECTOR_EXTRA = {};
  function bossDefFor(sIdx, bossType) {
    const sec = D.SECTORS[sIdx];
    if (bossType === 'mid') { const m = MIDBOSS[sIdx]; return { name: m.name, hint: m.hint, kind: sec.boss.kind, twin: false, acts: m.acts.map(a => Object.assign({}, a)) }; }
    if (bossType === 'mini') { return { name: sec.name + ' 지휘기', hint: '소형 지휘 개체 — 돌진 + 확산탄', kind: sec.boss.kind, twin: false, acts: [{ id: 'dash', cd: 5, t: 2.6 }, { id: 'fan', cd: 4.5, t: 3, n: 5 }] }; }
    const k = sec.boss.kind, b = SECTOR_ACTS[k] || SECTOR_ACTS.A;
    const acts = b.acts.map(a => Object.assign({}, a));
    return { name: sec.boss.name, hint: b.hint, kind: k, twin: !!b.twin, acts: acts };
  }

  function spawnBossNow(bossType) {
    const sIdx = sectorIdxOf(stage), def = bossDefFor(sIdx, bossType), sec = D.SECTORS[sIdx];
    const mult = bossType === 'mini' ? 0.5 : bossType === 'mid' ? 0.8 : 1.2;
    const scale = bossType === 'mini' ? 0.8 : bossType === 'mid' ? 1.0 : 1.6;
    const baseHp = 2300 * bossHpScale(stage) * mult * (st.bossHpMul || 1);
    const sp = stageParams();
    const R = Math.max(viewW, viewH) * 0.62 + 60;
    const ang0 = rand(0, TAU);
    const key = bossType + ':' + sIdx;
    const twin = def.twin;
    const right = { x: Math.cos(ang0 + Math.PI / 2), y: Math.sin(ang0 + Math.PI / 2) };

    function make(ox, oy, hpFrac) {
      const e = {
        id: ++eid, type: 'boss', def: D.ETYPES.tank, ai: 'boss', sprKey: 'boss', boss: true, bossType: bossType, kind: def.kind,
        bossName: def.name, hint: def.hint, sectorIdx: sIdx, bossBoxKey: key, twin: twin,
        x: player.x + Math.cos(ang0) * R + ox, y: player.y + Math.sin(ang0) * R + oy, kx: 0, ky: 0, ang: 0, flash: 0, seed: rand(0, 10),
        spinT: 0, animT: 0, dead: false, elite: false, scale: scale, r: 46 * scale, spawnT: 0.4,
        hp: Math.round(baseHp * hpFrac), maxHp: Math.round(baseHp * hpFrac),
        speed: 46 * sp.spd * (bossType === 'mini' ? 1.12 : 1), dmg: 13 * sp.dmg * (bossType === 'mini' ? 0.8 : bossType === 'mid' ? 0.9 : 1.0),
        xp: 0, goldChance: 0, phase: 'move', teleT: 0, castT: 0, castDur: 0.4, castAct: null, castAng: 0, teleAng: 0, dashT: 0, dashLeft: 0, dashSpeed: 520, dashDur: 0.42,
        acts: def.acts.map(a => Object.assign({}, a, { t: (a.t || 2) + rand(0, 1.4) })),
        shieldHp: 0, shieldT: 0, enraged: false, phaseLevel: 1, lasers: null, drain: null, spiral: null, atkCd: 0, tint: sec.boss.tint,
        fireCd: 0, burnT: 0, burnDps: 0, burnAcc: 0, chill: 0, stun: 0, varIdx: 0, var: null, var_: null
      };
      enemies.push(e); bosses.push(e); return e;
    }
    if (twin) {
      make(right.x * 70, right.y * 70, 0.56);
      make(-right.x * 70, -right.y * 70, 0.56);
    } else {
      make(0, 0, 1);
    }
    if (!simulating && !devRun) { if (!save.codex.bosses[key]) { save.codex.bosses[key] = true; persist('codex'); } }
    /* v4.0: 보스 아레나 — 잡몹 정리 + 붉은 네온 경계 링 안 1:1 집중 대결 */
    if (!simulating && !hiddenStage) {
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i]; if (en.boss || en.capsule || en.dead || en.type === 'golden') continue;
        burst(en.x, en.y, (en.def && en.def.col) || '#ffd166', 5, 180); en.dead = true; enemies.splice(i, 1);
      }
      ebullets.length = 0;
      arena = { x: player.x, y: player.y, r: 250, t: 0 };
      for (let i = 0; i < bosses.length; i++) {
        const b = bosses[i]; if (b.dead) continue;
        const bx = b.x - player.x, by = b.y - player.y, bd = Math.hypot(bx, by) || 1;
        const lim = 195; if (bd > lim) { const k = lim / bd; b.x = player.x + bx * k; b.y = player.y + by * k; }
        b.kx = 0; b.ky = 0;
      }
      showBanner({ cls: 'warn', title: '⚠ BOSS ARENA', sub: '보스 아레나 — 붉은 경계 안에서 1:1 집중 대결', dur: 1.7 });
      addRing(player.x, player.y, 40, 250, 0.7, '#ff5d6c', 5);
    }
    Sfx.play('boss'); Sfx.play('siren'); shake = Math.max(shake, 10); flashScreen(bossType === 'sector' ? '#ff5d6c' : bossType === 'mid' ? '#ffd166' : '#ff9a8a', 0.25);
    addRing(player.x, player.y, 60, 420, 0.6, '#ff5d6c', 4);
  }

  function showBossWarn(bt) {
    const sIdx = sectorIdxOf(stage), def = bossDefFor(sIdx, bt);
    const label = bt === 'sector' ? 'SECTOR BOSS' : bt === 'mid' ? 'ELITE BOSS' : '지휘 엘리트';
    showBanner({ cls: 'warn', title: label + ' · ' + def.name, sub: '특수 능력: ' + def.hint, dur: 4.2 });
    if (!simulating) { if (!save.codex.bosses[bt + ':' + sIdx]) { /* recorded at spawn */ } }
  }

  /* ================= BOSS BEHAVIOUR ================= */
  function fireOrb(x, y, ang, speed, dmg, r, opt) {
    if (ebullets.length > 260) return;
    opt = opt || {};
    ebullets.push({ x: x, y: y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, ang: ang, r: r || 7, dmg: dmg, life: opt.life || 5.5, kind: opt.kind || 'orb', chill: !!opt.chill, split: opt.split || 0, color: opt.color || null });
  }
  function bossOrbStats(e) { return { spd: 150 + Math.min(75, stage * 0.5), dmg: e.dmg * 0.42, split: false }; }

  function startBossCast(e, act) {
    const rage = e.phaseLevel === 3 ? 0.78 : e.phaseLevel === 2 ? 0.88 : 1;
    switch (act.id) {
      case 'dash':
        e.phase = 'tele'; e.teleT = 0.62 * rage; e.teleAng = Math.atan2(player.y - e.y, player.x - e.x);
        e.dashLeft = (act.n || 1) - 1; e.dashSpeed = 500 + Math.min(140, stage * 0.8); e.dashDur = 0.4; break;
      case 'radial': case 'spiral': case 'summon': case 'drones': case 'nova': case 'pools': case 'blink': case 'drain': case 'shield': case 'cross':
        e.phase = 'cast'; e.castT = 0.42; e.castDur = 0.42; e.castAct = act; if (act.id === 'cross') e.castAng = rand(0, TAU); break;
      case 'fan':
        e.phase = 'cast'; e.castT = 0.32; e.castDur = 0.32; e.castAct = act; break;
      case 'sniper':
        e.phase = 'cast'; e.castT = 0.85; e.castDur = 0.85; e.castAng = Math.atan2(player.y - e.y, player.x - e.x); e.castAct = act; break;
    }
  }
  function execBossAct(e, act) {
    const nBoost = Math.min(10, Math.floor(stage * 0.07));
    switch (act.id) {
      case 'radial': {
        const n = (act.n || 12) + nBoost; const b = bossOrbStats(e);
        const off = rand(0, TAU);
        for (let i = 0; i < n; i++) fireOrb(e.x + Math.cos(off + i * TAU / n) * e.r * 0.6, e.y + Math.sin(off + i * TAU / n) * e.r * 0.6, off + i * TAU / n, b.spd, b.dmg, 7, { split: act.split ? 1 : 0 });
        const a = Math.atan2(player.y - e.y, player.x - e.x);
        for (let k = -1; k <= 1; k++) fireOrb(e.x, e.y, a + k * 0.22, b.spd * 1.3, b.dmg, 6);
        addRing(e.x, e.y, e.r * 0.6, e.r * 1.9, 0.32, '#ff5d8a', 3); shake = Math.max(shake, 3); Sfx.play('bossShot');
        break;
      }
      case 'fan': {
        const n = (act.n || 5); const b = bossOrbStats(e);
        const a = Math.atan2(player.y - e.y, player.x - e.x);
        for (let k = 0; k < n; k++) fireOrb(e.x, e.y, a + (k - (n - 1) / 2) * 0.17, b.spd * 1.35, b.dmg, 6);
        Sfx.play('bossShot'); break;
      }
      case 'spiral': {
        const n = (act.n || 12) + Math.floor(nBoost * 0.5);
        e.spiral = { left: Math.ceil(n / 2), every: 0.1, t: 0, ang: rand(0, TAU), turn: 0.44, per: 2, spd: 140 + Math.min(60, stage * 0.45), dmg: e.dmg * 0.45, split: !!act.split };
        break;
      }
      case 'summon': {
        let type = act.type;
        if (type === 'adds') type = pick(SEC.enemies);
        const cnt = (act.n || 4) + (e.phaseLevel >= 2 ? 1 : 0);
        for (let i = 0; i < cnt; i++) {
          const a = rand(0, TAU), d = e.r + rand(20, 80);
          spawnEnemy(type, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, {});
        }
        addRing(e.x, e.y, e.r, e.r + 90, 0.45, '#ffd166', 2.5); Sfx.play('warp'); break;
      }
      case 'drones': {
        for (let i = 0; i < (act.n || 3); i++) { const a = i * TAU / (act.n || 3) + rand(-0.2, 0.2); spawnEnemy('bomber', e.x + Math.cos(a) * (e.r + 26), e.y + Math.sin(a) * (e.r + 26), {}); }
        Sfx.play('warp'); break;
      }
      case 'nova': {
        bossPulses.push({ x: e.x, y: e.y, r: 24, maxR: 240 + Math.min(110, stage * 0.45), vr: 280, t: 1.2, maxT: 1.2, color: '#a8ecff', w: 4, dmg: e.dmg * 0.6, hit: false, slow: 1.6 });
        addRing(e.x, e.y, e.r, e.r + 80, 0.35, '#a8ecff', 3); Sfx.play('warp'); break;
      }
      case 'sniper': {
        const a = e.castAng || Math.atan2(player.y - e.y, player.x - e.x);
        fireOrb(e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, a, 880, e.dmg * 1.15, 6, { kind: 'lance', life: 1.1 });
        beams.push({ x: e.x, y: e.y, ang: a, len: 640, w: 8, t: 0.16, maxT: 0.16, color: '#ff5a6a' });
        flashScreen('#ff5a6a', 0.08); shake = Math.max(shake, 3); Sfx.play('sniper'); break;
      }
      case 'cross': {
        e.phase = 'lasers'; e.lasers = { ang: e.castAng || rand(0, TAU), rot: (Math.random() < 0.5 ? 1 : -1) * rand(0.55, 0.9) * (e.phaseLevel >= 3 ? 1.3 : 1), teleT: 0.5, fireT: 2.5, n: 4, hitCd: 0, w: 20 };
        Sfx.play('siren'); break;
      }
      case 'pools': {
        const mk = act.kind || 'tox';
        for (let i = 0; i < (act.n || 4); i++) {
          const a = rand(0, TAU), d = i === 0 ? 0 : rand(50, 150);
          strikes.push({ x: player.x + Math.cos(a) * d, y: player.y + Math.sin(a) * d, r: 58, t: 0.72, kind: 'hazard', hkind: mk, dmg: e.dmg * 0.3 });
        }
        Sfx.play('lob'); break;
      }
      case 'blink': {
        const a = rand(0, TAU), d = rand(70, 115);
        addRing(e.x, e.y, 6, 70, 0.3, '#c08bff', 3); burst(e.x, e.y, '#c08bff', 10, 200);
        e.x = player.x + Math.cos(a) * d; e.y = player.y + Math.sin(a) * d;
        addRing(e.x, e.y, 70, 6, 0.3, '#c08bff', 3);
        const fa = Math.atan2(player.y - e.y, player.x - e.x); const b = bossOrbStats(e);
        for (let k = -1; k <= 1; k++) fireOrb(e.x, e.y, fa + k * 0.28, b.spd * 1.4, b.dmg, 6);
        Sfx.play('warp'); break;
      }
      case 'drain': { e.phase = 'drain'; e.drain = { t: 2.6, tick: 0 }; Sfx.play('tesla'); break; }
      case 'shield': {
        e.shieldHp = Math.min(e.maxHp * 0.3, e.shieldHp + e.maxHp * 0.22); e.shieldT = 9;
        addRing(e.x, e.y, e.r * 1.2, e.r + 26, 0.4, '#7dffb0', 3); Sfx.play('heal'); break;
      }
    }
  }
  function updateBossLasers(e, dt) {
    const L = e.lasers; if (!L) { e.phase = 'move'; return; }
    L.hitCd -= dt;
    if (L.teleT > 0) { L.teleT -= dt; if (L.teleT <= 0) Sfx.play('rail'); }
    else {
      L.fireT -= dt; L.ang += L.rot * dt;
      if (L.hitCd <= 0) {
        const dx = player.x - e.x, dy = player.y - e.y; let hit = false;
        for (let i = 0; i < L.n; i++) {
          const a = L.ang + i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
          const proj = dx * ca + dy * sa, perp = Math.abs(-dx * sa + dy * ca);
          if (proj > 0 && proj < 600 && perp < L.w + 10) { hit = true; break; }
        }
        if (hit) { hitPlayer(e.dmg * 0.62); L.hitCd = 0.45; }
      }
      if (L.fireT <= 0) { e.lasers = null; e.phase = 'move'; }
    }
  }
  function updateBossDrain(e, dt) {
    const dr = e.drain; if (!dr) { e.phase = 'move'; return; }
    dr.t -= dt; dr.tick -= dt;
    if (dr.tick <= 0) {
      dr.tick = 0.4;
      const dx = player.x - e.x, dy = player.y - e.y;
      if (Math.hypot(dx, dy) < 270) {
        hitPlayer(e.dmg * 0.34);
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.006);
        glowDotA; addRing(player.x, player.y, 26, 6, 0.3, '#a0ff78', 2);
      }
    }
    if (dr.t <= 0) { e.drain = null; e.phase = 'move'; }
  }
  function bossRageFx(e) {
    ringAdd(e.x, e.y, e.r * 0.8, e.r * 4.2, 0.8, '#ff5d3c', 6); ringAdd(e.x, e.y, e.r * 0.5, e.r * 3.0, 0.55, '#ffd166', 4);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10; engineFxBurst(e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, '#ff7a4a'); }
    if (simulating) return;
    addRing(e.x, e.y, e.r * 0.8, e.r * 4.2, 0.8, '#ff5d3c', 6); addRing(e.x, e.y, e.r * 0.5, e.r * 3.0, 0.55, '#ffd166', 4); burst(e.x, e.y, '#ff5d3c', 34, 420);
    flashScreen('#ff5d3c', 0.22); shake = Math.max(shake, 14); Sfx.play('siren');
    showBanner({ cls: 'warn', title: svg('skull') + ' 격노 — ' + e.bossName, sub: '체력 50% 이하 · 광폭화 아우라 폭발!', hint: '패턴 속도가 빨라집니다', dur: 1.7 });
  }
  function ringAdd(x, y, r0, r1, maxT, color, w) { rings.push({ x: x, y: y, r0: r0, r1: r1, t: 0, maxT: maxT, color: color, w: w }); }
  function engineFxBurst(x, y, color) { if (parts.length < 500) parts.push({ x: x, y: y, vx: rand(-120, 120), vy: rand(-120, 120), life: 0.5, max: 0.5, size: 16, color: color, drag: 0.06 }); }

  function updateBoss(e, dt) {
    e.animT += dt; e.spinT += dt * (e.phaseLevel >= 3 ? 1.7 : e.enraged ? 1.45 : 1.1);
    const frac = e.hp / e.maxHp;
    if (e.kind === 'E' && e.bossType === 'sector') e.phaseLevel = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    else e.phaseLevel = frac <= 0.5 ? 2 : 1;
    e.enraged = e.phaseLevel >= 2;
    if (e.enraged && !e.rageDone && !e.hidden) { e.rageDone = true; bossRageFx(e); }
    const rage = e.phaseLevel === 3 ? 0.62 : e.enraged ? 0.8 : 1;
    if (e.shieldT > 0) { e.shieldT -= dt; if (e.shieldT <= 0) e.shieldHp = 0; }
    if (e.atkCd > 0) e.atkCd -= dt;
    const dx = player.x - e.x, dy = player.y - e.y, d = hyp(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    // spiral burst
    if (e.spiral) {
      const S = e.spiral; S.t -= dt;
      while (S.t <= 0 && S.left > 0) {
        S.left--; S.t += S.every;
        for (let k = 0; k < S.per; k++) fireOrb(e.x + Math.cos(S.ang) * e.r * 0.5, e.y + Math.sin(S.ang) * e.r * 0.5, S.ang, S.spd, S.dmg, 6, { split: S.split ? 1 : 0 });
        S.ang += S.turn;
        if (S.left === 0) S.t = 0.1;
      }
      if (S.left <= 0 && S.t <= 0) e.spiral = null;
    }
    if (e.phase === 'tele') {
      e.teleT -= dt; e.ang = e.teleAng;
      if (e.teleT <= 0) { e.phase = 'dash'; e.dashT = e.dashDur; e.kx = Math.cos(e.teleAng) * e.dashSpeed; e.ky = Math.sin(e.teleAng) * e.dashSpeed; Sfx.play('dash'); }
    } else if (e.phase === 'dash') {
      e.dashT -= dt; e.ang = e.teleAng;
      if (e.dashT <= 0) {
        e.kx = 0; e.ky = 0;
        if (e.dashLeft > 0) { e.dashLeft--; e.phase = 'tele'; e.teleT = 0.3; e.teleAng = Math.atan2(player.y - e.y, player.x - e.x); }
        else { e.phase = 'move'; e.atkCd = Math.max(e.atkCd, 0.45); }
      }
    } else if (e.phase === 'cast') {
      e.castT -= dt; e.ang = ang;
      if (e.castT <= 0) { const a = e.castAct; e.castAct = null; e.phase = 'move'; if (a) execBossAct(e, a); }
    } else if (e.phase === 'lasers') { e.ang = ang; updateBossLasers(e, dt); }
    else if (e.phase === 'drain') { e.ang = ang; updateBossDrain(e, dt); }
    else {
      const spd = e.speed * (e.phaseLevel === 3 ? 1.22 : 1) * (surgeT > 0 ? 1.2 : 1) * (gravityT > 0 ? (gravityKind === 'heavy' ? 0.7 : 1.2) : 1) * (chronoFreeze > 0 ? 0.12 : 1) * (st.enemySpd || 1);
      if (d > 150) { e.x += dx / d * spd * dt; e.y += dy / d * spd * dt; }
      else if (d < 88 && e.kind !== 'D') { e.x -= dx / d * spd * 0.5 * dt; e.y -= dy / d * spd * 0.5 * dt; }
      e.ang = ang;
      for (let i = 0; i < e.acts.length; i++) {
        const a = e.acts[i]; if ((a.minPhase || 1) > e.phaseLevel) continue;
        a.t -= dt / rage;
        if (a.t <= 0) { a.t = a.cd * rage * rand(0.9, 1.1); startBossCast(e, a); break; }
      }
    }
    e.x += e.kx * dt; e.y += e.ky * dt;
    const kd = Math.pow(0.002, dt); e.kx *= kd; e.ky *= kd;
    if (d < e.r * 0.78 + 12 && e.atkCd <= 0) { e.atkCd = 0.66; hitPlayer(e.dmg * (e.phase === 'dash' ? 1.15 : 1)); }
  }

  /* ================= ENEMIES UPDATE ================= */
  function separate(e) {
    const cx = Math.floor(e.x / CELL), cy = Math.floor(e.y / CELL); let moved = 0;
    for (let j = -1; j <= 1 && moved < 4; j++) for (let i = -1; i <= 1 && moved < 4; i++) {
      const a = grid.get(gkey(cx + i, cy + j)); if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const o = a[k]; if (o === e || o.dead || o.boss) continue;
        const ddx = e.x - o.x, ddy = e.y - o.y; const rsum = e.r + o.r; const dd = ddx * ddx + ddy * ddy;
        if (dd > 0.01 && dd < rsum * rsum * 0.62) { const dl = Math.sqrt(dd); const push = (rsum * 0.82 - dl) * 0.06; e.x += ddx / dl * push; e.y += ddy / dl * push; moved++; if (moved >= 4) return; }
      }
    }
  }

  function updateEnemies(dt) {
    rebuildGrid();
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.dead) { if (e.boss) { const bi = bosses.indexOf(e); if (bi >= 0) bosses.splice(bi, 1); } enemies.splice(i, 1); continue; }
      if (e.spawnT > 0) e.spawnT -= dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.capsule) { e.capT -= dt; e.spinT += dt; if (e.capT <= 0) { e.dead = true; onCapsuleExpire(e); } continue; }
      if (e.atkCd > 0) e.atkCd -= dt;
      if (e.chill > 0) e.chill -= dt;
      if (e.stun > 0) e.stun -= dt;
      if (e.burnT > 0) {
        e.burnT -= dt; e.burnAcc += dt;
        if (e.burnAcc >= 0.25) { e.burnAcc -= 0.25; dealDamage(e, e.burnDps * 0.25, { noCrit: true, silent: true, noSfx: true }); if (e.dead) continue; }
      }
      if (e.boss) { if (e.hidden) updateHiddenBoss(e, dt); else updateBoss(e, dt); continue; }
      if (e.goldDrone) {
        e.capT -= dt; e.spinT += dt * 2.2; e.flash = Math.max(0, e.flash);
        if (e.capT <= 0) { e.dead = true; burst(e.x, e.y, '#ffd166', 10, 180); addRing(e.x, e.y, 30, 6, 0.3, '#ffd166', 2.5); if (!simulating) { Sfx.play('warp'); toast('황금 드론 도주 — 시간 초과'); } enemies.splice(i, 1); continue; }
        const gdx = player.x - e.x, gdy = player.y - e.y, gd = hyp(gdx, gdy) || 1; const ga = Math.atan2(gdy, gdx);
        let gsp = e.speed * (e.chill > 0 ? 0.5 : 1) * (chronoFreeze > 0 ? 0 : 1);
        const ggx = -gdx / gd, ggy = -gdy / gd;
        e.ang = ga;
        e.x += ggx * gsp * dt + e.kx * dt; e.y += ggy * gsp * dt + e.ky * dt;
        const gkd = Math.pow(0.0015, dt); e.kx *= gkd; e.ky *= gkd;
        if (gsp > 0 && parts.length < 500 && Math.random() < dt * 10) parts.push({ x: e.x, y: e.y, vx: rand(-16, 16), vy: rand(-16, 16), life: 0.3, max: 0.3, size: 8, color: '#ffd166', drag: 0.03 });
        continue;
      }
      if (e.var && e.var.regen && e.hp > 0 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.var.regen * dt);
      if (e.hp < e.maxHp * 0.5 && e.var && e.var.enrageLow && !e.ranLow) { e.ranLow = true; }
      const dx = player.x - e.x, dy = player.y - e.y; const d = hyp(dx, dy) || 1; const ang = Math.atan2(dy, dx);
      let sp = e.speed * (e.chill > 0 ? 0.58 : 1) * (e.stun > 0 ? 0.25 : 1) * (surgeT > 0 ? 1.22 : 1) * (gravityT > 0 ? (gravityKind === 'heavy' ? 0.62 : 1.25) : 1) * (chronoFreeze > 0 ? 0 : 1) * (st.enemySpd || 1);
      if (e.var && e.var.enrageLow && e.hp < e.maxHp * 0.5) sp *= 1.35;
      let mx = dx / d, my = dy / d; let faceAng = ang;
      const ai = e.ai;
      if (ai === 'ranged') {
        if (d < 150) sp *= 0.4;
        e.fireCd -= dt;
        if (e.fireCd <= 0 && d < 340) {
          e.fireCd = 2.5 * rand(0.85, 1.15);
          const nOrbs = (e.var && e.var.ranged2) ? 2 : 1;
          for (let k = 0; k < nOrbs; k++) fireOrb(e.x, e.y, ang + (nOrbs > 1 ? (k ? 0.14 : -0.14) : 0), 168, e.dmg * 1.15, 7, { chill: !!(e.var && e.var.chillShot) });
        }
      } else if (ai === 'bomber') {
        if (e.fuseT > 0) {
          e.fuseT -= dt; sp *= 0.15;
          if (e.fuseT <= 0) {
            const r = 58; addRing(e.x, e.y, 10, r, 0.3, '#ff7a3d', 3); burst(e.x, e.y, '#ff8a3d', simFast ? 3 : 10, 220);
            shake = Math.max(shake, 4); Sfx.play('explode'); kills++;
            if (dist2(e.x, e.y, player.x, player.y) < (r + 12) * (r + 12)) hitPlayer(e.dmg * 1.9);
            e.dead = true; enemies.splice(i, 1); continue;
          }
        } else if (d < 72) { e.fuseT = 0.78; }
      } else if (ai === 'warper') {
        e.blinkCd -= dt; sp *= 0.62;
        if (e.blinkCd <= 0 && d > 90) {
          e.blinkCd = 2.8; const a2 = rand(0, TAU), rr = rand(90, 150); const nx = player.x + Math.cos(a2) * rr, ny = player.y + Math.sin(a2) * rr;
          addRing(e.x, e.y, 4, 30, 0.3, '#ff5fd0', 2.5); addRing(nx, ny, 30, 6, 0.3, '#ff5fd0', 2.5);
          e.x = nx; e.y = ny; Sfx.play('warp');
        }
      } else if (ai === 'healer') {
        if (d < 150) { mx = -dx / d; my = -dy / d; }
        e.healCd -= dt;
        if (e.healCd <= 0) {
          e.healCd = 3.2; addRing(e.x, e.y, 8, 130, 0.45, '#5dff9a', 2.5);
          let healed = 0;
          for (let k = 0; k < enemies.length; k++) { const o = enemies[k]; if (o !== e && !o.dead && !o.boss && dist2(o.x, o.y, e.x, e.y) < 130 * 130 && o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.09); healed++; } }
          if (healed && dist2(e.x, e.y, player.x, player.y) < 420 * 420) Sfx.play('heal');
        }
      } else if (ai === 'charger') {
        e.chargeCd -= dt;
        if (e.chargeT > 0) {
          e.chargeT -= dt; mx = Math.cos(e.chargeAng); my = Math.sin(e.chargeAng); faceAng = e.chargeAng; sp = 455 * (e.chill > 0 ? 0.7 : 1);
          if (e.chargeT <= 0) e.chargeCd = 2.9;
        } else if (e.warnT > 0) {
          e.warnT -= dt; sp *= 0.08;
          if (e.warnT <= 0) { e.chargeT = 0.46; e.chargeAng = Math.atan2(player.y - e.y, player.x - e.x); Sfx.play('dash'); }
        } else if (e.chargeCd <= 0 && d < 300 && d > 30) { e.chargeCd = 3.3; e.warnT = 0.66; e.chargeAng = ang; sp *= 0.3; }
        else sp *= 0.78;
      } else if (ai === 'frost') {
        if (d < 160) sp *= 0.3;
        e.fireCd -= dt;
        if (e.fireCd <= 0 && d < 360) { e.fireCd = 2.6; fireOrb(e.x, e.y, ang, 128, e.dmg * 0.9, 6, { chill: true, kind: 'shard' }); }
      } else if (ai === 'sniper') {
        if (e.aimT > 0) {
          e.aimT -= dt; faceAng = e.aimAng; sp *= 0.05;
          if (e.aimT <= 0) { fireOrb(e.x + Math.cos(e.aimAng) * e.r, e.y + Math.sin(e.aimAng) * e.r, e.aimAng, 760, e.dmg * 1.8, 5, { kind: 'lance', life: 1.1 }); beams.push({ x: e.x, y: e.y, ang: e.aimAng, len: 640, w: 3, t: 0.12, maxT: 0.12, color: '#ff5a6a' }); Sfx.play('sniper'); }
        } else {
          if (d < 200) { mx = -dx / d; my = -dy / d; } else if (d < 330) sp *= 0.2;
          e.snipeCd -= dt;
          if (e.snipeCd <= 0 && d < 440) { e.snipeCd = 3.4; e.aimT = 0.9; e.aimAng = Math.atan2(dy, dx); }
        }
      } else if (ai === 'treasure') {
        mx = -dx / d; my = -dy / d; e.life -= dt;
        if (e.life <= 0) { e.dead = true; enemies.splice(i, 1); continue; }
      }
      // variant shared behaviours
      if (e.var) {
        if (e.var.blinkPeriodic) {
          e.blinkCd -= dt;
          if (e.blinkCd <= 0 && d > 110) { e.blinkCd = e.var.blinkPeriodic; const a2 = rand(0, TAU), rr = rand(70, 120); addRing(e.x, e.y, 4, 22, 0.25, e.var.color, 2); e.x = player.x + Math.cos(a2) * rr; e.y = player.y + Math.sin(a2) * rr; }
        }
        if (e.var.shootPeriodic && ai !== 'ranged' && ai !== 'frost' && ai !== 'sniper') {
          e.fireCd -= dt;
          if (e.fireCd <= 0 && d < 330) { e.fireCd = e.var.shootPeriodic; fireOrb(e.x, e.y, Math.atan2(player.y - e.y, player.x - e.x), 150, e.dmg * 0.9, 6, { chill: !!e.var.chillShot }); }
        }
      }
      if (e.type === 'crawler') { e.spinT += dt * 5; const wob = Math.sin(time * 6 + e.seed) * 0.55; const m2 = ang + wob; mx = Math.cos(m2); my = Math.sin(m2); }
      else if (e.type === 'runner') { e.spinT += dt; const wob = Math.sin(time * 9 + e.seed) * 0.35; const m2 = ang + wob; mx = Math.cos(m2); my = Math.sin(m2); }
      else if (e.type === 'warper' || e.type === 'drone' || e.type === 'healer' || e.type === 'frostshard') e.spinT += dt * (e.type === 'warper' ? 1.4 : 0.5);
      else if (e.type === 'splitcube') { e.spinT += dt * 1.5; const wob = Math.sin(time * 3 + e.seed) * 0.25; const m2 = ang + wob; mx = Math.cos(m2); my = Math.sin(m2); }
      e.ang = ai === 'charger' && e.chargeT > 0 ? e.chargeAng : faceAng;
      e.x += mx * sp * dt + e.kx * dt; e.y += my * sp * dt + e.ky * dt;
      const kd = Math.pow(0.0015, dt); e.kx *= kd; e.ky *= kd;
      if (e.spawnT <= 0) separate(e);
      if (d < e.r * 0.82 + 12 && e.atkCd <= 0) { e.atkCd = 0.78; if (ai !== 'bomber' || e.fuseT <= 0) hitPlayer(e.dmg); }
    }
  }

  /* ================= PLAYER ================= */
  function hitPlayer(dmg) {
    if (mode !== 'playing' && !simulating) return;
    if (player.inv > 0) return;
    const real = dmg * (1 - st.dr);
    player.hp -= real; player.inv = 0.5; hurtT = 0.35; shake = Math.max(shake, 5); Sfx.play('hurt');
    if (player.hp <= 0 && !simulating) { player.hp = 0; endRun('dead'); }
  }
  function hitPlayerForce(dmg, inv) {
    if (player.inv > 0 && inv > 0.15) return;
    const real = dmg * (1 - st.dr);
    player.hp -= real; hurtT = 0.3; Sfx.play('hurt');
    if (player.hp <= 0 && !simulating) { player.hp = 0; endRun('dead'); }
  }

  /* ================= PART 2: weapons, bullets, pickups, flow ================= */
  let hiddenStage = false, hiddenBossSpawned = false, glitchT = 0;
  let revivesLeft = 2, runBossKills = 0, runTreasure = 0, bossFightHit = false, fieldDropT = 14;
  const REVIVE_COST = [30, 70];
  let simPolicy = 'smart';
  let hiddenDefeated = false;
  const MYTHIC = { id: 'divide', name: '디바이드 제로', en: 'DIVIDE // ZERO', desc: '백금-시안-크림슨 초신성 광선으로 NULL // SINGULARITY의 불사 장벽을 찢는 유일한 무기.', cond: '싱귤래리티 + 제네시스 파편(??? S151+ 극희귀)' };
  function goldMul() { return (save.ach && save.ach.title === 'sys_transcend' ? 1.25 : 1) * (st.goldMul || 1) * (feverT > 0 ? 2 : 1); }
  function eligibleMythic() { return !weapons['divide'] && !!weapons['singularity'] && (save.shard || 0) > 0; }
  function rollShard(kind) {
    if (simulating || devRun) return;
    if (stage < 151) return;
    const ch = kind === 'sector' ? 0.02 : kind === 'mid' ? 0.015 : 0.012;
    if (Math.random() > ch) return;
    save.shard = Math.min(99, (save.shard || 0) + 1); persist('shard');
    recordHidden('genesis_shard');
    showBanner({ cls: 'mythic', title: svg('core') + ' ??? — 제네시스 파편', sub: '정체불명의 파편을 획득했다', hint: 'S151+ 극희귀 드랍 · ???', dur: 3.0 });
    Sfx.play('evolve'); flashScreen('#e8f6ff', 0.25); shake = Math.max(shake, 8);
    toast('제네시스 파편 획득! (보유 ' + save.shard + ')');
  }
  function craftMythic() {
    if (!eligibleMythic()) return false;
    save.shard -= 1; persist('shard');
    delete weapons['singularity']; weapons['divide'] = { id: 'divide', lv: 7, evolved: true, mythic: true, t: 0.1, st: {} };
    if (!save.codex.mythic && !devRun) { save.codex.mythic = true; persist('codex'); }
    recompute(); slotsDirty = true; if (!simulating) refreshSlots();
    simLog.evos.push('divide'); simSeen['mythic'] = 1;
    if (!simulating) {
      showBanner({ cls: 'mythic', title: svg('star') + ' [MYTHIC] 조합 완성!', sub: 'DIVIDE // ZERO — 디바이드 제로', hint: '불사 장벽을 찢는 유일한 관통 속성 · S200 미지의 개체에게 유효', dur: 3.4 });
      Sfx.play('evolve'); flashScreen('#e8f6ff', 0.4); shake = Math.max(shake, 10); hitStop = Math.max(hitStop, 0.06);
      addRing(player.x, player.y, 20, 320, 0.8, '#e8f6ff', 5); addRing(player.x, player.y, 10, 220, 0.6, '#ff3b5c', 3); burst(player.x, player.y, '#e8f6ff', 30, 380);
    }
    return true;
  }

  /* ---------- ultimates / weather / sets / dev ---------- */
  let veteranDraft = false;
  let ultCharge = 0, activeUlt = null, chronoFreeze = 0, gravityT = 0, gravityKind = 'heavy', goldRushT = 0, blackoutT = 0, weatherT = 28, lastWeather = '', devRun = false;
  const ULT_DEF = {
    vanguard: { name: '레이저 스윕', ico: 'railgun', sub: '360° 관통 회전 광선', kind: 'sweep' },
    stormwing: { name: '기가 썬더스톰', ico: 'tesla', sub: '화면 전체 연쇄 낙뢰 · 마비', kind: 'storm' },
    glacier: { name: '앱솔루트 제로', ico: 'cryo', sub: '광역 빙결 파동 · 2.4초 시간 정지', kind: 'freeze' },
    valkyrie: { name: '노바 배라지', ico: 'missile', sub: '전 방향 폭발 로켓 융단 폭격', kind: 'barrage' },
    tempest: { name: '레일 스톰', ico: 'railgun', sub: '360° 황금 관통 광선 스윕', kind: 'sweep' },
    inferno: { name: '메테오 배라지', ico: 'missile', sub: '전 방향 폭발 로켓 융단 폭격', kind: 'barrage' },
    phantom: { name: '크로노 프리즈', ico: 'cryo', sub: '적·탄막 3.5초 시간 정지 + 치명타 100%', kind: 'freeze' },
    eclipse: { name: '이클립스 스톰', ico: 'tesla', sub: '화면 전체 연쇄 낙뢰 · 마비', kind: 'storm' },
    overlord: { name: '오버로드 스윕', ico: 'railgun', sub: '360° 광폭 관통 광선 스윕', kind: 'sweep' },
    solaris: { name: '솔라 플레어', ico: 'railgun', sub: '360° 대형 관통 광선 스윕', kind: 'sweep' },
    seraphim: { name: '홀리 저지먼트', ico: 'missile', sub: '전 방향 폭발 로켓 + 1.8초 시간 정지', kind: 'seraph' },
    omega: { name: '오메가 노바', ico: 'star', sub: '전 화면 초신성 — 스윕 · 썬더 · 배라지', kind: 'omega' },
    admin: { name: '제로 디스토션', ico: 'star', sub: '전 화면 초신성 — 스윕 · 썬더 · 배라지 · 프리즈', kind: 'omega' }
  };
  function addUlt(v) { if (activeUlt) return; const mul = save.hulls.sel === 'admin' ? 2 : 1; ultCharge = Math.min(100, ultCharge + v * mul * (st.ultGain || 1)); }
  function setBonus() {
    const eq = save.equip.equipped; const slots = ['weapon', 'glove', 'plate', 'booster'];
    const items = slots.map(function (x) { return eq[x]; });
    const legend4 = items.every(function (it) { return it && it.g === 'legend'; });
    if (!legend4) { let ln = 0; items.forEach(function (it) { if (it && it.g === 'legend') ln++; }); return { legend4: false, legendSync: false, fam: null, dmg: 0, crit: 0, spd: 0, hpP: 0, legendN: ln }; }
    const fams = items.map(function (it) { return D.EQUIP_SERIES_MAP[it.s].fam || ''; });
    const fam = fams[0] || ''; const sync = !!fam && fams.every(function (f) { return f === fam; });
    return { legend4: true, legendSync: sync, fam: fam, legendN: 4, dmg: sync ? 0.10 : 0.05, crit: sync ? 0.05 : 0.02, spd: sync ? 0.05 : 0.0, hpP: sync ? 0.08 : 0.05 };
  }
  const FAM_NAME = { assault: '돌격형 assault', precision: '정밀형 precision', overdrive: '오버드라이브형 overdrive' };
  function tryUlt() {
    if (mode !== 'playing') return;
    if (activeUlt || ultCharge < 100) { Sfx.play('deny'); return; }
    const hull = save.hulls.sel; const def = ULT_DEF[hull] || ULT_DEF.vanguard; const ukind = def.kind || 'sweep';
    ultCharge = 0;
    const awU = awakenActive(D.HULL_MAP[hull]); const um = awU ? (awU.ultMul || 1.25) : 1; const up = awU ? (awU.ultPlus || 0) : 0;
    showBanner({ cls: 'sm', title: (awU ? 'ULT [각성] · ' : 'ULT · ') + def.name, sub: def.sub + (awU ? ' — 각성 강화' : ''), dur: 1.8 });
    Sfx.play('evolve'); flashScreen(ukind === 'freeze' ? '#c9b6ff' : ukind === 'omega' ? '#fff1f4' : '#dff6ff', 0.2);
    if (!simulating) { const uc = ukind === 'freeze' ? '#c9b6ff' : ukind === 'omega' ? '#ffd166' : '#bfe9ff'; addRing(player.x, player.y, 14, 230, 0.45, uc, 4); addRing(player.x, player.y, 10, 150, 0.3, '#ffffff', 2.4); burst(player.x, player.y, uc, 22, 300); shake = Math.max(shake, 8); hitStop = Math.max(hitStop, 0.03); }
    if (ukind === 'storm') { activeUlt = { kind: 'storm', t: 0.95 + up * 0.9, next: 0, every: 0.05, mul: um }; }
    else if (ukind === 'barrage') { activeUlt = { kind: 'barrage', t: 1.0, next: 0, every: 0.06, n: 16 + Math.round(up), mul: um }; }
    else if (ukind === 'freeze') { chronoFreeze = Math.max(chronoFreeze, 2.4 * (1 + up * 0.25)); addRing(player.x, player.y, 20, 420, 0.7, '#c9b6ff', 5); if (awU) { addRing(player.x, player.y, 30, 500, 0.9, '#ffd166', 4); } Sfx.play('warp'); }
    else if (ukind === 'seraph') { chronoFreeze = Math.max(chronoFreeze, 1.8 * (1 + up * 0.25)); activeUlt = { kind: 'barrage', t: 0.8, next: 0, every: 0.05, n: 14 + Math.round(up), mul: um * 1.15 }; addRing(player.x, player.y, 20, 420, 0.7, '#ffe9a8', 5); }
    else if (ukind === 'omega') {
      activeUlt = { kind: 'sweep', t: 0, step: 0, n: 16, ang: player.face, every: 0.045, width: 56, dmg: hull === 'admin' ? 190 : 170, len: 760, admin: hull === 'admin' };
      chronoFreeze = Math.max(chronoFreeze, 2.2);
      for (let i = 0; i < (hull === 'admin' ? 10 : 8); i++) strikes.push({ x: player.x + rand(-260, 260), y: player.y + rand(-300, 300), r: 92, t: 0.15 + i * 0.06, kind: 'valk', dmg: hull === 'admin' ? 120 : 105, knock: 280 });
      addRing(player.x, player.y, 20, 520, 0.8, '#ffd166', 6); shake = Math.max(shake, 12);
    } else { activeUlt = { kind: 'sweep', t: 0, step: 0, n: 12 + Math.round(up), ang: player.face, every: 0.055, width: 42 + (awU ? 8 : 0) + (hull === 'solaris' ? 10 : 0), dmg: (hull === 'omega' ? 170 : 150) * um, len: 660 }; }
  }
  function updateUlt(dt) {
    if (!activeUlt) return;
    const A = activeUlt;
    if (A.kind === 'sweep') {
      A.t -= dt;
      while (A.t <= 0 && A.step < A.n) {
        A.t += A.every; A.step++;
        const a = A.ang + A.step * TAU / A.n;
        lineHit(player.x, player.y, a, A.len, A.width, A.dmg, 120);
        beams.push({ x: player.x, y: player.y, ang: a, len: A.len, w: A.width, t: 0.3, maxT: 0.3, color: A.admin ? (A.step % 2 ? '#ff3b5c' : '#ffd166') : '#bfe9ff' });
        burstLine(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 24, a, '#eaf8ff', 3, 300);
        shake = Math.max(shake, A.admin ? 7 : 5); Sfx.play('rail');
        if (A.step >= A.n) { activeUlt = null; return; }
      }
    } else if (A.kind === 'storm') {
      A.t -= dt; A.next -= dt;
      while (A.next <= 0 && A.t > 0) {
        A.next += A.every;
        const e = enemies.length ? pick(enemies) : null;
        const tx = e ? e.x + rand(-30, 30) : player.x + rand(-220, 220), ty = e ? e.y + rand(-30, 30) : player.y + rand(-240, 240);
        strikes.push({ x: tx, y: ty, r: 80, t: 0.05, kind: 'ultbolt', dmg: 130 * (A.mul || 1), stun: 1.5, chain: 5, chainDmg: 45 * (A.mul || 1) });
      }
      if (A.t <= 0) activeUlt = null;
    } else if (A.kind === 'barrage') {
      A.t -= dt; A.next -= dt;
      while (A.next <= 0 && A.n > 0) {
        A.next += A.every; A.n--;
        const a = rand(0, TAU), d = rand(40, 280);
        strikes.push({ x: player.x + Math.cos(a) * d, y: player.y + Math.sin(a) * d, r: 88, t: 0.42, kind: 'valk', dmg: 95 * (A.mul || 1), knock: 260 });
      }
      if (A.n <= 0 && A.t <= -0.5) activeUlt = null;
    }
  }
  function updateWeather(dt) {
    if (stageCleared || hiddenStage || stage < 3 || inRift) return;
    weatherT -= dt; if (weatherT > 0) return;
    weatherT = rand(32, 50); if (Math.random() < 0.22) return;
    const opts = ['blackout', 'gravity', 'goldrush'].filter(function (o) { return o !== lastWeather; });
    const k = pick(opts); lastWeather = k;
    triggerWeather(k);
  }
  function triggerWeather(k) {
    if (k === 'blackout') { blackoutT = 10; showBanner({ cls: 'sm', title: '정전 — BLACKOUT', sub: '기체 주변 원형 라이트만 보인다', dur: 1.9 }); Sfx.play('warp'); }
    else if (k === 'gravity') {
      gravityKind = Math.random() < 0.5 ? 'heavy' : 'reverse'; gravityT = 10;
      showBanner({ cls: 'sm', title: gravityKind === 'heavy' ? '과중력 펄스' : '역중력 펄스', sub: gravityKind === 'heavy' ? '적 이동속도 감소 · 넉백 강화' : '적 이동속도 증가 · 넉백 강화', dur: 1.9 });
      addRing(player.x, player.y, 30, 380, 0.6, gravityKind === 'heavy' ? '#9a8cff' : '#5fd8ff', 4); Sfx.play('elite');
    } else { goldRushT = 12; showBanner({ cls: 'sm', title: '골드 러시!', sub: '12초간 골드 드랍 2배', dur: 1.9 }); Sfx.play('coin', { pitch: true }); }
  }

  /* ---------- recompute with equipment (overrides Part 1 simple version) ---------- */
  function equipBonus() {
    const b = { atkP: 0, crit: 0, cd: 0, hpP: 0, dr: 0, regen: 0, spdP: 0, pick: 0, range: 0, critDmg: 0, bossDmg: 0, lifesteal: 0, goldP: 0, xpP: 0, feverP: 0 };
    for (const slot in save.equip.equipped) {
      const it = save.equip.equipped[slot]; if (!it) continue;
      const s = D.EQUIP_SERIES_MAP[it.s]; if (!s) continue;
      const gi = D.EQUIP_GRADE_IDX[it.g] || 0; const v = s.vals[gi] || 0;
      b[s.stat] = (b[s.stat] || 0) + v;
    }
    return b;
  }
  function recompute() {
    const m = save.meta, hull = D.HULL_MAP[save.hulls.sel] || D.HULLS[0], hb = hull.bonus || {};
    const P = id => passives[id] || 0;
    const eq = equipBonus();
    const oldMax = player.maxHp || 0;
    st = {
      dmg: 1 + m.atk * 0.05 + P('powder') * 0.08 + eq.atkP / 100,
      speed: 152 * (1 + m.spd * 0.03 + P('booster') * 0.07 + (hb.spd || 0) + eq.spdP / 100),
      xpMul: (1 + m.xp * 0.06) * (1 + eq.xpP / 100),
      pickup: 96 * (1 + m.magnet * 0.10 + P('coil') * 0.22 + eq.pick / 100 + (hb.pickup || 0)),
      range: (1 + P('warhead') * 0.10) * (1 + eq.range / 100 + (hb.range || 0)),
      dr: Math.min(0.62, P('armor') * 0.05 + eq.dr / 100),
      regen: P('medkit') * 0.45 + eq.regen + (hb.regen || 0),
      maxHp: Math.floor((100 + m.hp * 12 + P('medkit') * 15) * (1 + (hb.hp || 0) + eq.hpP / 100)),
      cdMul: 1 / ((1 + P('mag') * 0.07) * (1 + P('coolant') * 0.06) * (1 + (hb.rate || 0)) * (1 + eq.cd / 100)),
      crit: 0.05 + m.crit * 0.02 + P('dice') * 0.05 + (hb.crit || 0) + eq.crit / 100,
      dur: 1 + P('battery') * 0.12,
      cryoDur: 1 + P('cryo_core') * 0.15,
      cryoDmg: 1 + P('cryo_core') * 0.10,
      grav: 1 + P('grav') * 0.12
    };
    /* ---- 스탯 연산 순서(합연산 → 곱연산) ----
       1) 합연산(가산): dmg = 1 + atk(5%/Lv) + powder(8%/Lv) + 장비 atkP% ; maxHp = (100 + hp(12/Lv) + medkit(15/Lv)) ; crit = 5% + crit(2%/Lv) + dice(5%/Lv) + 장비 crit%(+%p) ; dr = armor(5%/Lv)+장비 dr%(+%p, 상한 62%)
       2) 기체 고유(hb) / 영구 강화 / 세트 / 신화 칭호 배율을 순서대로 적용 (아래)
       3) 전설 4세트: dmg ×(1+0.05|0.10), crit +0.02|+0.05%p, speed ×(1+0|0.05), maxHp ×(1+0.05|0.08)
       4) ADMIN // ZERO: dmg ×1.4, cdMul ÷1.35, pickup ×1.6, range ×1.25, xpMul ×1.3, dr +20%p, regen +2
       5) 신화 칭호 '시스템 초월자'(유일한 스탯 옵션): dmg ×1.25, cdMul ÷1.15, crit +10%p, 골드 ×1.25 (goldMul())
       6) 최종 crit는 100%에서 상한(시간 정지 중에는 별도 +100%p), dr은 62%(ADMIN 70%) 상한 */
    if (hb.dmg) st.dmg *= (1 + hb.dmg);
    if (hb.dr) st.dr = Math.min(0.62, st.dr + hb.dr);
    if (hb.cd) st.cdMul /= (1 + hb.cd);
    if (hb.xp) st.xpMul *= (1 + hb.xp);
    const sb = setBonus();
    if (sb.legend4) { st.dmg *= (1 + sb.dmg); st.crit += sb.crit; st.speed *= (1 + sb.spd); st.maxHp = Math.floor(st.maxHp * (1 + sb.hpP)); }
    if (hull.admin) { st.dmg *= 1.4; st.cdMul /= 1.35; st.pickup *= 1.6; st.range *= 1.25; st.xpMul *= 1.3; st.dr = Math.min(0.7, st.dr + 0.2); st.regen += 2; }
    if (save.ach && save.ach.title === 'sys_transcend') { st.dmg *= 1.25; st.cdMul /= 1.15; st.crit += 0.10; }
    /* ---- v2 스탯 연산 순서 ----
       6) 기체 각성 패시브 배율 (각성 활성 시)
       7) 동반 드론(수집형): 획득 범위 배율
       8) 금단의 유물: 합연산 보정 후 각 항목 최종 클램프(하한/상한 안전) ---- */
    st.critDmg = 2 + (eq.critDmg || 0) / 100 + (hb.critDmg || 0); st.taken = 1;
    st.goldMul = (1 + (eq.goldP || 0) / 100) * (1 + (hb.gold || 0)); st.healMul = 1;
    st.ultGain = 1 + (hb.ultGain || 0); st.bossHpMul = 1; st.enemySpd = 1; st.awaken = false; st.dronePickup = 1;
    st.bossDmg = 1 + (eq.bossDmg || 0) / 100 + (hb.bossDmg || 0);
    st.lifesteal = (eq.lifesteal || 0) + (hb.lifesteal || 0);
    st.feverGain = 1 + (eq.feverP || 0) / 100 + (hb.feverP || 0);
    { const aw = (!hull.admin) ? awakenActive(hull) : null;
      if (aw) {
        if (aw.dmg) st.dmg *= (1 + aw.dmg);
        if (aw.hp) st.maxHp = Math.floor(st.maxHp * (1 + aw.hp));
        if (aw.dr) st.dr += aw.dr;
        if (aw.crit) st.crit += aw.crit;
        if (aw.spd) st.speed *= (1 + aw.spd);
        if (aw.rate) st.cdMul /= (1 + aw.rate);
        if (aw.cd) st.cdMul /= (1 + aw.cd);
        st.awaken = true;
      } }
    { const cdd = v2Active() ? equippedDroneDef() : null;
      if (cdd && cdd.t === 'collect') { const gi = D.DRONE_GRADE_IDX[cdd.g] || 0; const add = D.DRONE_TUNE.collect.pickup[gi] + (cdd.lv - 1) * 0.02; st.pickup *= (1 + add); st.dronePickup = 1 + add; } }
    { const rm = relicMods();
      if (rm.dmg) st.dmg *= (1 + rm.dmg);
      if (rm.maxHp) st.maxHp = Math.max(10, Math.floor(st.maxHp * (1 + rm.maxHp)));
      if (rm.crit) st.crit += rm.crit;
      if (rm.critDmg) st.critDmg += rm.critDmg;
      if (rm.taken) st.taken += rm.taken;
      if (rm.range) st.range *= (1 + rm.range);
      if (rm.speed) st.speed *= (1 + rm.speed);
      if (rm.cd) st.cdMul *= (1 + rm.cd);
      if (rm.pickup) st.pickup *= (1 + rm.pickup);
      if (rm.xp) st.xpMul *= (1 + rm.xp);
      if (rm.gold) st.goldMul = (st.goldMul || 1) * (1 + rm.gold);
      if (rm.heal) st.healMul = Math.max(0.1, (st.healMul || 1) * (1 + rm.heal));
      if (rm.ult) st.ultGain *= (1 + rm.ult);
      if (rm.bossHp) st.bossHpMul = 1 + rm.bossHp;
      if (rm.enemySpd) st.enemySpd = 1 + rm.enemySpd;
      if (rm.dr) st.dr += rm.dr;
      if (rm.rate) st.cdMul /= (1 + rm.rate);
    }
    /* ---- 최종 클램프 · Number.isFinite 방어 ---- */
    st.crit = clamp(finiteNum(st.crit, 0.05), 0, 1);
    st.dr = clamp(finiteNum(st.dr, 0), 0, hull.admin ? 0.7 : 0.62);
    st.dmg = clamp(finiteNum(st.dmg, 1), 0.1, 50);
    st.critDmg = clamp(finiteNum(st.critDmg, 2), 1.2, 6);
    st.bossDmg = clamp(finiteNum(st.bossDmg, 1), 1, 3);
    st.lifesteal = clamp(finiteNum(st.lifesteal, 0), 0, 40);
    st.feverGain = clamp(finiteNum(st.feverGain, 1), 0.2, 4);
    st.taken = clamp(finiteNum(st.taken, 1), 0.4, 2.5);
    st.range = clamp(finiteNum(st.range, 1), 0.3, 6);
    st.speed = clamp(finiteNum(st.speed, 152), 50, 620);
    st.cdMul = clamp(finiteNum(st.cdMul, 1), 0.18, 3);
    st.pickup = clamp(finiteNum(st.pickup, 96), 20, 2000);
    st.xpMul = clamp(finiteNum(st.xpMul, 1), 0.1, 12);
    st.goldMul = clamp(finiteNum(st.goldMul, 1), 0.1, 6);
    st.healMul = clamp(finiteNum(st.healMul, 1), 0.1, 3);
    st.ultGain = clamp(finiteNum(st.ultGain, 1), 0.2, 4);
    st.bossHpMul = clamp(finiteNum(st.bossHpMul, 1), 1, 3);
    st.enemySpd = clamp(finiteNum(st.enemySpd, 1), 1, 2);
    st.maxHp = Math.max(10, Math.min(1e6, Math.floor(finiteNum(st.maxHp, 100))));
    if (mode === 'playing' && !simulating) recordWeaponCodex();
    player.maxHp = st.maxHp;
    if (oldMax) player.hp = Math.min(player.maxHp, player.hp + Math.max(0, player.maxHp - oldMax));
    else player.hp = player.maxHp;
  }

  /* ---------- bullets ---------- */
  function addBullet(o) {
    if (bullets.length >= 470) return null;
    const b = Object.assign({ kind: 'plasma', r: 5, dmg: 10, life: 1.1, pierce: 0, hit: null, rehit: 0, spin: 0, ang: 0, homing: 0, target: null, expl: 0, explR: 0, explDmg: 0, critBonus: 0, knock: 90 }, o);
    if (o.vx !== undefined && o.vy !== undefined) b.ang = Math.atan2(o.vy, o.vx);
    bullets.push(b); return b;
  }
  function muzzle(a, size) {
    player.muzzle = 0.06;
    const mx = player.x + Math.cos(a) * 22, my = player.y + Math.sin(a) * 22;
    if (parts.length < 500) parts.push({ x: mx, y: my, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 0.1, max: 0.1, size: 14 * (size || 1), color: '#bfe9ff', drag: 0.02 });
  }
  function hitBulletEnemy(b, e) {
    if (e.dead) return false;
    if (b.rehit > 0) { if (!b.hit) b.hit = new Map(); const next = b.hit.get(e.id) || 0; if (time < next) return false; b.hit.set(e.id, time + b.rehit); }
    else if (b.hit && b.hit.has(e.id)) return false;
    const dirx = b.dirX !== undefined ? b.dirX : Math.cos(b.ang || 0), diry = b.dirY !== undefined ? b.dirY : Math.sin(b.ang || 0);
    dealDamage(e, b.dmg, { kx: dirx, ky: diry, knock: b.knock, critBonus: b.critBonus || 0 });
    if (b.burn && !e.dead && !e.hidden) { e.burnT = Math.max(e.burnT, b.burnT || 2); e.burnDps = Math.max(e.burnDps, b.burn * st.dmg); }
    if (b.expl) explode(e.x, e.y, b.explR, b.explDmg, { color: '#6fffe0', small: true, knock: 50, sfx: 'hit' });
    if (b.rehit > 0) return false;
    if (b.pierce > 0) { if (!b.hit) b.hit = new Map(); b.hit.set(e.id, 1); b.pierce--; return false; }
    return true;
  }
  function explode(x, y, r, dmg, opt) {
    opt = opt || {};
    addRing(x, y, r * 0.25, r, opt.big ? 0.4 : 0.28, opt.color || '#ffb347', opt.big ? 4 : 2.5);
    if (parts.length < 500) burst(x, y, opt.color || '#ffb347', opt.small ? 3 : 8, 200);
    gridAround(x, y, r + 50, function (e) {
      if (e.dead) return; const d = hyp(e.x - x, e.y - y) || 1;
      if (d < r + e.r * 0.6) dealDamage(e, dmg, { kx: (e.x - x) / d, ky: (e.y - y) / d, knock: opt.knock || 140, critBonus: opt.critBonus || 0, expl: true, chainLv: opt.chainLv || 0 });
    });
    if (opt.shake) shake = Math.max(shake, opt.shake);
    if (opt.sfx) Sfx.play(opt.sfx);
  }
  function nukeBlast(x, y, R, dmg) {
    explode(x, y, R, dmg, { color: '#ffd166', big: true, knock: 260, shake: 16, sfx: 'nuke' });
    explode(x, y, R * 1.75, dmg * 0.45, { color: '#ff7a8a', big: false, knock: 120 });
    addRing(x, y, R * 0.6, R * 2.3, 0.55, '#ffd166', 5);
    flashScreen('#fff1c9', 0.22); hitStop = Math.max(hitStop, 0.05);
  }
  function addPool(x, y, r, dur, dps, kind) {
    pools.push({ x: x, y: y, r: r, t: dur, maxT: dur, dps: dps, tick: 0.08, kind: kind, seed: rand(0, 10) });
    const cap = kind === 'inferno' ? 10 : 16;
    if (pools.length > cap) { const idx = pools.findIndex(p => p.kind === kind); if (idx >= 0) pools.splice(idx, 1); else pools.shift(); }
  }
  function landLob(b) {
    explode(b.tx, b.ty, 36, b.dmg * 0.75, { color: '#ff9a3d', knock: 80, sfx: 'hit', small: true });
    addPool(b.tx, b.ty, b.poolR, b.poolDur, b.poolDps, 'napalm');
    addRing(b.tx, b.ty, 8, b.poolR, 0.3, '#ff9a3d', 2.5); Sfx.play('explode');
  }
  function lineHit(x, y, a, len, width, dmg, knock) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const mx = x + ca * len / 2, my = y + sa * len / 2;
    gridAround(mx, my, len / 2 + width + 60, function (e) {
      if (e.dead) return; const dx = e.x - x, dy = e.y - y; const proj = dx * ca + dy * sa;
      if (proj < -10 || proj > len) return;
      const perp = Math.abs(-dx * sa + dy * ca);
      if (perp < width / 2 + e.r * 0.9) dealDamage(e, dmg, { kx: ca, ky: sa, knock: knock || 120 });
    });
  }
  function shatter(e) {
    if (e.dead) return;
    burst(e.x, e.y, '#c9f4ff', 8, 220); addRing(e.x, e.y, e.r * 0.5, e.r * 2.4, 0.25, '#c9f4ff', 2.5);
  }
  function hitPlayer(dmg) {
    if (mode !== 'playing') return;
    if (player.inv > 0) return;
    if (droneBarrier > 0) { droneBarrier--; player.inv = 0.35; addRing(player.x, player.y, 20, 92, 0.35, '#5fd8ff', 3.5); burst(player.x, player.y, '#5fd8ff', 10, 220); Sfx.play('heal'); return; }
    const real = dmg * (1 - st.dr) * (st.taken || 1);
    player.hp -= real; player.inv = 0.45; hurtT = 0.35; shake = Math.max(shake, 5); Sfx.play('hurt');
    combo = 0; comboT = 0;
    if (bosses.length) bossFightHit = true;
    if (simulating) { simLog.hits.push([Math.round(stageTime), Math.round(real), bosses.length ? 1 : 0]); if (simLog.hits.length > 200) simLog.hits.shift(); }
    if (player.hp <= 0) { player.hp = 0; if (simulating) return; onPlayerDown(); }
  }

  /* ---------- weapon updates ---------- */
  function orbitBlades(w, n, R, size, dmg, hitCd, knock, spinRate, dt) {
    if (!w.st.a) w.st.a = rand(0, TAU);
    w.st.a += dt * spinRate;
    if (!w.st.hit) w.st.hit = new Map();
    if (w.st.hit.size > 240) w.st.hit.clear();
    const blades = [];
    for (let i = 0; i < n; i++) {
      const a = w.st.a + i * TAU / n; const bx = player.x + Math.cos(a) * R, by = player.y + Math.sin(a) * R;
      blades.push({ x: bx, y: by, a: a, R: R, spin: w.st.a * 6 + i * 1.3 });
      gridAround(bx, by, size + 50, function (e) {
        if (e.dead) return; const rsum = size * 0.82 + e.r * 0.9; if (dist2(e.x, e.y, bx, by) > rsum * rsum) return;
        const next = w.st.hit.get(e.id) || 0; if (time < next) return; w.st.hit.set(e.id, time + hitCd);
        const dl = hyp(e.x - player.x, e.y - player.y) || 1;
        dealDamage(e, dmg, { kx: (e.x - player.x) / dl, ky: (e.y - player.y) / dl, knock: knock });
        Sfx.play('blade');
      });
    }
    w.st.blades = blades;
  }
  const WU = {
    plasma: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return;
      w.t = Math.max(0.12, 0.46 - 0.035 * (lv - 1)) * st.cdMul;
      const a = aimAngle(); const n = lv >= 4 ? 2 : 1; const dmg = 10 + 2.6 * (lv - 1);
      for (let i = 0; i < n; i++) {
        const ang = a + (n > 1 ? (i ? 0.055 : -0.055) : 0) + rand(-0.025, 0.025);
        addBullet({ x: player.x + Math.cos(ang) * 16, y: player.y + Math.sin(ang) * 16, vx: Math.cos(ang) * 600, vy: Math.sin(ang) * 600, dmg: dmg, r: 5, kind: 'plasma', life: 1.05, pierce: lv >= 5 ? 1 : 0, hit: lv >= 5 ? new Map() : null, knock: 80 });
      }
      muzzle(a); Sfx.play('shoot');
    },
    hyper: function (w, dt) {
      w.t -= dt; let g = 0;
      while (w.t <= 0 && g++ < 4) {
        w.t += 0.06 * st.cdMul;
        const a = aimAngle() + rand(-0.075, 0.075); const off = w.st.flip ? 5 : -5; w.st.flip = !w.st.flip;
        const px = player.x + Math.cos(a) * 18 - Math.sin(a) * off, py = player.y + Math.sin(a) * 18 + Math.cos(a) * off;
        addBullet({ x: px, y: py, vx: Math.cos(a) * 690, vy: Math.sin(a) * 690, dmg: 14, r: 4.5, kind: 'plasma', life: 0.95, pierce: 1, hit: new Map(), knock: 55 });
      }
      if (g > 0) { player.muzzle = 0.05; Sfx.play('shoot'); }
    },
    shotgun: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return;
      w.t = Math.max(0.5, 1.18 - 0.09 * (lv - 1)) * st.cdMul;
      const a = aimAngle(); const n = 5 + (lv - 1); const dmg = 8 + 2.5 * (lv - 1);
      for (let i = 0; i < n; i++) {
        const ang = a + (i - (n - 1) / 2) * (0.92 / (n - 1)) + rand(-0.03, 0.03);
        addBullet({ x: player.x + Math.cos(a) * 14, y: player.y + Math.sin(a) * 14, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, dmg: dmg, r: 4, kind: 'pellet', life: 0.34 * st.dur, knock: 70 });
      }
      muzzle(a, 1.4); shake = Math.max(shake, 1.4); Sfx.play('shotgun');
    },
    dragon: function (w, dt) {
      w.t -= dt; if (w.t > 0) return;
      w.t = 0.62 * st.cdMul;
      const a = aimAngle(); const n = 7;
      for (let i = 0; i < n; i++) {
        const ang = a + (i - (n - 1) / 2) * (1.0 / (n - 1));
        addBullet({ x: player.x + Math.cos(a) * 14, y: player.y + Math.sin(a) * 14, vx: Math.cos(ang) * 540, vy: Math.sin(ang) * 540, dmg: 19, r: 6, kind: 'dragon', life: 0.6 * st.dur, pierce: 3, hit: new Map(), burn: 6, burnT: 2.2, knock: 110 });
      }
      muzzle(a, 1.5); shake = Math.max(shake, 2); Sfx.play('shotgun');
    },
    blade: function (w, dt) {
      const lv = w.lv; const n = 1 + Math.floor((lv - 1) / 2);
      orbitBlades(w, n, (66 + 5 * lv) * Math.sqrt(st.range), 15 + lv * 1.1, 8 + 3.4 * (lv - 1), 0.42, 170, 2.3 + 0.12 * lv, dt);
    },
    blade_storm: function (w, dt) { orbitBlades(w, 4, 92 * Math.sqrt(st.range), 24, 28, 0.3, 240, 4.4, dt); },
    boomerang: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return;
      w.t = Math.max(0.55, 1.5 - 0.08 * (lv - 1)) * st.cdMul;
      const a = aimAngle(); const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0); const dmg = 13 + 4 * (lv - 1);
      for (let i = 0; i < n; i++) {
        const ang = a + (n > 1 ? (i - (n - 1) / 2) * 0.5 : 0); const sp = 440 + 14 * lv;
        addBullet({ x: player.x + Math.cos(ang) * 14, y: player.y + Math.sin(ang) * 14, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, dmg: dmg, r: 11, kind: 'boom', life: 5, maxDist: (190 + 18 * lv) * Math.sqrt(st.range), baseAng: ang, speed: sp, phase: 'out', dist: 0, rehit: 0.38, hit: new Map(), spin: 0, knock: 110 });
      }
      Sfx.play('lob');
    },
    cyclone: function (w, dt) {
      if (!w.st.a) w.st.a = 0; w.st.a += dt * 3.1;
      if (!w.st.hit) w.st.hit = new Map(); if (w.st.hit.size > 260) w.st.hit.clear();
      const R = 152 * Math.sqrt(st.range); const n = 3; const discs = [];
      for (let i = 0; i < n; i++) {
        const dir = i % 2 ? -1 : 1; const a = w.st.a * dir + i * TAU / n;
        const bx = player.x + Math.cos(a) * R, by = player.y + Math.sin(a) * R;
        discs.push({ x: bx, y: by, spin: w.st.a * dir * 6 + i, a: a });
        gridAround(bx, by, 26 + 50, function (e) {
          if (e.dead) return; const rsum = 22 + e.r * 0.9; if (dist2(e.x, e.y, bx, by) > rsum * rsum) return;
          const next = w.st.hit.get(e.id) || 0; if (time < next) return; w.st.hit.set(e.id, time + 0.35);
          const dl = hyp(e.x - player.x, e.y - player.y) || 1;
          dealDamage(e, 24, { kx: (e.x - player.x) / dl, ky: (e.y - player.y) / dl, knock: 200 }); Sfx.play('blade');
        });
      }
      w.st.discs = discs;
    },
    napalm: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return;
      w.t = Math.max(0.7, 2.35 - 0.16 * (lv - 1)) * st.cdMul;
      const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0); const ts = clusterTargets(n, 380); const dmg = 13 + 3.5 * (lv - 1);
      for (let i = 0; i < n; i++) {
        const e = ts[i]; const tx = e ? e.x + rand(-14, 14) : player.x + rand(-140, 140), ty = e ? e.y + rand(-14, 14) : player.y + rand(-160, 160);
        const dd = hyp(tx - player.x, ty - player.y);
        addBullet({ x: player.x, y: player.y, sx: player.x, sy: player.y, tx: tx, ty: ty, kind: 'lob', t: 0, dur: clamp(dd / 520, 0.32, 0.6), life: 2, r: 6, dmg: dmg, poolR: (46 + 4.5 * lv) * Math.sqrt(st.range), poolDur: (2.4 + 0.25 * lv) * st.dur, poolDps: (5 + 1.7 * lv) });
      }
      Sfx.play('lob');
    },
    inferno: function (w, dt) {
      w.t -= dt; if (w.t > 0) return; w.t = 0.34 * st.cdMul;
      let x, y; const e = clusterTargets(1, 260)[0];
      if (e && Math.random() < 0.72) { x = e.x + rand(-22, 22); y = e.y + rand(-22, 22); }
      else { const a = rand(0, TAU), d = rand(40, 110); x = player.x + Math.cos(a) * d; y = player.y + Math.sin(a) * d; }
      addPool(x, y, 58 * Math.sqrt(st.range), 3.0 * st.dur, 11, 'inferno');
    },
    tesla: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return;
      const first = nearestEnemy(player.x, player.y, 300); if (!first) { w.t = 0.05; return; }
      w.t = Math.max(0.35, 1.02 - 0.06 * (lv - 1)) * st.cdMul;
      const maxC = 3 + lv; let dmg = 12 + 4 * (lv - 1); const hit = new Set(); const pts = [[player.x, player.y]]; let cur = first;
      for (let i = 0; i < maxC && cur; i++) {
        hit.add(cur.id); pts.push([cur.x, cur.y]); dealDamage(cur, dmg, {}); dmg *= 0.92; cur = nearestEnemy(cur.x, cur.y, 140, hit);
      }
      arcs.push({ pts: pts, t: 0.14, maxT: 0.14, color: '#7fe4ff', w: 1 }); Sfx.play('tesla');
    },
    storm_coil: function (w, dt) {
      w.t -= dt; if (w.t > 0) return; w.t = 0.55 * st.cdMul;
      const list = [];
      for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (!e.dead && dist2(player.x, player.y, e.x, e.y) < 440 * 440) list.push(e); }
      for (let i = 0; i < 4 && list.length; i++) {
        const e = list.splice(randi(0, list.length - 1), 1)[0];
        strikes.push({ x: e.x, y: e.y, r: 62, t: 0.16, kind: 'bolt', dmg: 36, stun: 0.9, chain: 5, chainDmg: 20 });
      }
      const e0 = nearestEnemy(player.x, player.y, 320);
      if (e0) arcs.push({ pts: [[player.x, player.y], [e0.x, e0.y]], t: 0.16, maxT: 0.16, color: '#bfe9ff', w: 1.5 });
      Sfx.play('tesla2');
    },
    drone: function (w, dt) {
      const lv = w.lv; w.st.a = (w.st.a || 0) + dt * (2.5 + 0.12 * lv); const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0);
      if (!w.st.cd) w.st.cd = [];
      for (let i = 0; i < n; i++) {
        if (w.st.cd[i] === undefined) w.st.cd[i] = rand(0.1, 0.5);
        w.st.cd[i] -= dt; if (w.st.cd[i] > 0) continue;
        const e = nearestEnemy(player.x, player.y, 440);
        if (!e) { w.st.cd[i] = 0.12; continue; }
        w.st.cd[i] = (0.85 - 0.05 * lv) * st.cdMul;
        const a = w.st.a + i * TAU / n; const px = player.x + Math.cos(a) * 58, py = player.y + Math.sin(a) * 58;
        const ang = Math.atan2(e.y - py, e.x - px);
        addBullet({ x: px, y: py, vx: Math.cos(ang) * 400, vy: Math.sin(ang) * 400, speed: 400, homing: 5.2, target: e, dmg: 8 + 2.6 * (lv - 1), r: 5, kind: 'homing', life: 1.6, knock: 40, ang: ang });
      }
    },
    omega: function (w, dt) {
      w.st.a = (w.st.a || 0) + dt * 2.9; const n = 4; if (!w.st.cd) w.st.cd = [];
      for (let i = 0; i < n; i++) {
        if (w.st.cd[i] === undefined) w.st.cd[i] = rand(0.05, 0.4);
        w.st.cd[i] -= dt; if (w.st.cd[i] > 0) continue;
        const e = nearestEnemy(player.x, player.y, 460);
        if (!e) { w.st.cd[i] = 0.1; continue; }
        w.st.cd[i] = 0.5 * st.cdMul;
        const a = w.st.a + i * TAU / n; const px = player.x + Math.cos(a) * 66, py = player.y + Math.sin(a) * 66;
        const base = Math.atan2(e.y - py, e.x - px);
        for (let k = -1; k <= 1; k += 2) {
          const ang = base + k * 0.24;
          addBullet({ x: px, y: py, vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420, speed: 420, homing: 6, target: e, dmg: 15, r: 5, kind: 'homing', life: 1.8, expl: 1, explR: 30, explDmg: 9, critBonus: 0.3, knock: 50, ang: ang });
        }
      }
    },
    hammer: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return; w.t = Math.max(0.8, 2.5 - 0.15 * (lv - 1)) * st.cdMul;
      const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0); const ts = clusterTargets(n, 230);
      const R = (60 + 5 * lv) * Math.sqrt(st.range); const dmg = 24 + 8 * (lv - 1);
      for (let i = 0; i < n; i++) {
        const e = ts[i]; const tx = e ? e.x + rand(-10, 10) : player.x + rand(-120, 120), ty = e ? e.y + rand(-10, 10) : player.y + rand(-140, 140);
        strikes.push({ x: tx, y: ty, r: R, t: 0.55, kind: 'hammer', dmg: dmg, knock: 220 });
      }
    },
    titan: function (w, dt) {
      w.t -= dt; if (w.t > 0) return; w.t = 3.0 * st.cdMul;
      const ts = clusterTargets(2, 280); const R = 104 * Math.sqrt(st.range);
      for (let i = 0; i < ts.length; i++) {
        const e = ts[i]; const tx = e ? e.x : player.x + rand(-140, 140), ty = e ? e.y : player.y + rand(-140, 140);
        strikes.push({ x: tx, y: ty, r: R, t: 0.6 + 0.12 * i, kind: 'titan', dmg: 58, knock: 340 });
      }
      Sfx.play('lob');
    },
    railgun: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return; w.t = Math.max(0.7, 1.7 - 0.1 * (lv - 1)) * st.cdMul;
      const a = aimAngle(); const len = 620; const width = (12 + 2.4 * lv) * Math.sqrt(st.range); const dmg = 32 + 11 * (lv - 1);
      lineHit(player.x, player.y, a, len, width, dmg, 140);
      beams.push({ x: player.x, y: player.y, ang: a, len: len, w: width, t: 0.26, maxT: 0.26, color: '#ffd166' });
      burstLine(player.x + Math.cos(a) * 20, player.y + Math.sin(a) * 20, a, '#ffe27a', 6, 260);
      shake = Math.max(shake, 4); Sfx.play('rail');
    },
    orbital: function (w, dt) {
      w.t -= dt; if (w.t > 0) return; w.t = 2.0 * st.cdMul;
      if (w.st.a0 === undefined) w.st.a0 = rand(0, TAU); w.st.a0 += 0.5;
      const base = w.st.a0; const n = 6; const len = 420; const width = 26;
      for (let i = 0; i < n; i++) {
        const a = base + i * TAU / n;
        lineHit(player.x, player.y, a, len, width, 44, 120);
        beams.push({ x: player.x, y: player.y, ang: a, len: len, w: width, t: 0.3, maxT: 0.3, color: '#ffe27a' });
      }
      shake = Math.max(shake, 5); flashScreen('#ffe9a8', 0.1); Sfx.play('rail');
    },
    missile: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return; w.t = Math.max(0.6, 1.8 - 0.12 * (lv - 1)) * st.cdMul;
      const n = 1 + Math.floor((lv - 1) / 2); const ts = clusterTargets(n, 420); const dmg = 20 + 7 * (lv - 1); const R = (52 + 4 * lv) * Math.sqrt(st.range);
      for (let i = 0; i < n; i++) {
        const e = ts[i]; const tx = e ? e.x : player.x + rand(-160, 160), ty = e ? e.y : player.y + rand(-160, 160); const dd = hyp(tx - player.x, ty - player.y);
        addBullet({ x: player.x, y: player.y, sx: player.x, sy: player.y, tx: tx, ty: ty, kind: 'missile', t: 0, dur: clamp(dd / 520, 0.25, 0.85), arc: rand(30, 70), explR: R, explDmg: dmg, life: 2 });
      }
      Sfx.play('launch');
    },
    nuke: function (w, dt) {
      w.t -= dt; if (w.t > 0) return; w.t = 3.4 * st.cdMul;
      const ts = clusterTargets(2, 480);
      for (let i = 0; i < ts.length; i++) {
        const e = ts[i]; const tx = e ? e.x + rand(-20, 20) : player.x + rand(-160, 160), ty = e ? e.y + rand(-20, 20) : player.y + rand(-160, 160); const dd = hyp(tx - player.x, ty - player.y);
        addBullet({ x: player.x, y: player.y, sx: player.x, sy: player.y, tx: tx, ty: ty, kind: 'nukeM', t: 0, dur: clamp(0.55 + dd / 900, 0.7, 1.25), arc: 90, explR: 135 * Math.sqrt(st.range), explDmg: 95, life: 2 });
      }
      Sfx.play('launch');
    },
    cryo: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return; w.t = Math.max(0.8, 2.3 - 0.15 * (lv - 1)) * st.cdMul;
      const dmg = (14 + 5 * (lv - 1)) * st.cryoDmg; const R = (120 + 12 * lv) * Math.sqrt(st.range); const cdra = 1.5 + 0.2 * lv;
      pulses.push({ x: player.x, y: player.y, r: 14, maxR: R, t: 0.36, maxT: 0.36, color: '#a8ecff', w: 3 });
      gridAround(player.x, player.y, R + 50, function (e) { if (e.dead) return; if (dist2(e.x, e.y, player.x, player.y) < (R + e.r * 0.6) * (R + e.r * 0.6)) dealDamage(e, dmg, { chill: true, chillDur: cdra }); });
      if (lv >= 3) strikes.push({ x: player.x, y: player.y, r: R, t: 0.26, kind: 'cryo2', dmg: dmg, chillDur: cdra });
      Sfx.play('warp');
    },
    zero: function (w, dt) {
      w.t -= dt; if (w.t > 0) return; w.t = 1.15 * st.cdMul;
      const dmg = 42 * st.cryoDmg; const R = 175 * Math.sqrt(st.range);
      pulses.push({ x: player.x, y: player.y, r: 14, maxR: R, t: 0.45, maxT: 0.45, color: '#c9f4ff', w: 5 });
      gridAround(player.x, player.y, R + 60, function (e) {
        if (e.dead) return;
        if (dist2(e.x, e.y, player.x, player.y) < (R + e.r * 0.6) * (R + e.r * 0.6)) {
          const was = e.chill > 0;
          dealDamage(e, dmg * (was ? 1.5 : 1), { chill: true, chillDur: 2.4, stun: 0.35 });
          if (e.dead) { shatter(e); } else if (e.hp < e.maxHp * 0.16) { dealDamage(e, e.maxHp, { noCrit: true }); if (e.dead) shatter(e); }
        }
      });
      burst(player.x, player.y, '#c9f4ff', 16, 300); shake = Math.max(shake, 4); flashScreen('#c9f4ff', 0.1); Sfx.play('tesla2');
    },
    blackhole: function (w, dt) {
      const lv = w.lv; w.t -= dt; if (w.t > 0) return; w.t = Math.max(1.2, 4.2 - 0.25 * (lv - 1)) * st.cdMul;
      const e = clusterTargets(1, 340)[0]; const tx = e ? e.x : player.x + rand(-160, 160), ty = e ? e.y : player.y + rand(-160, 160);
      addHole(tx, ty, (70 + 6 * lv) * st.grav, 2.2 + 0.2 * lv, 7 + 2.5 * (lv - 1), 280, false);
      Sfx.play('lob');
    },
    singularity: function (w, dt) {
      w.t -= dt; if (w.t > 0) return; w.t = 5.2 * st.cdMul;
      const e = clusterTargets(1, 420)[0]; const tx = e ? e.x : player.x + rand(-120, 120), ty = e ? e.y : player.y + rand(-120, 120);
      addHole(tx, ty, 130 * st.grav, 3.0 * st.dur, 18, 480, true);
      Sfx.play('tesla2');
    },
    divide: function (w, dt) {
      w.t -= dt; w.st.rot = (w.st.rot || 0) + dt * 0.9; w.st.holeT = (w.st.holeT || 0) - dt; w.st.auraT = (w.st.auraT || 0) - dt;
      if (w.t <= 0) {
        w.t = 0.95 * st.cdMul;
        const base = w.st.rot, n = 6, len = 780, width = 46;
        for (let i = 0; i < n; i++) {
          const a = base + i * TAU / n;
          lineHit(player.x, player.y, a, len, width, 115, 100);
          beams.push({ x: player.x, y: player.y, ang: a, len: len, w: width, t: 0.30, maxT: 0.30, color: i % 2 ? '#ff3b5c' : '#bfe9ff' });
        }
        addRing(player.x, player.y, 30, 320, 0.45, '#e8f6ff', 5); flashScreen('#e8f6ff', 0.1); shake = Math.max(shake, 7); hitStop = Math.max(hitStop, 0.025); Sfx.play('rail');
      }
      if (w.st.holeT <= 0) { w.st.holeT = 1.5 * st.cdMul; const e = clusterTargets(1, 380)[0]; const tx = e ? e.x : player.x + rand(-140, 140), ty = e ? e.y : player.y + rand(-140, 140); addHole(tx, ty, 120 * st.grav, 2.4 * st.dur, 26, 520, true); }
      if (w.st.auraT <= 0) {
        w.st.auraT = 0.5 * st.cdMul; const R = 130 * Math.sqrt(st.range);
        pulses.push({ x: player.x, y: player.y, r: 20, maxR: R, t: 0.4, maxT: 0.4, color: '#e8f6ff', w: 4 });
        gridAround(player.x, player.y, R + 50, function (e) { if (e.dead) return; if (dist2(e.x, e.y, player.x, player.y) < (R + e.r * 0.6) * (R + e.r * 0.6)) dealDamage(e, 34, { chill: true, chillDur: 1.2 }); });
      }
    }
  };
  function addHole(x, y, r, dur, dmg, pull, strong) {
    holes.push({ x: x, y: y, r: r, t: dur, maxT: dur, dmg: dmg, tick: 0.05, pull: pull, strong: strong, seed: rand(0, 10) });
    if (holes.length > 3) holes.shift();
  }
  function updateWeapons(dt) { const fm = feverT > 0 ? 1.35 : 1; for (const id in weapons) { const fn = WU[id]; if (fn) fn(weapons[id], dt * fm); } }

  /* ---------- per-frame systems ---------- */
  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; let dead = false;
      if (b.kind === 'lob') {
        b.t += dt; const k = Math.min(1, b.t / b.dur);
        b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k - Math.sin(k * Math.PI) * 66;
        if (k >= 1) { dead = true; landLob(b); }
      } else if (b.kind === 'missile' || b.kind === 'nukeM') {
        b.t += dt; const k = Math.min(1, b.t / b.dur); const px = b.x, py = b.y;
        b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k - Math.sin(k * Math.PI) * (b.arc || 40);
        b.ang = Math.atan2(b.y - py, b.x - px);
        if (parts.length < 500 && Math.random() < 0.6) parts.push({ x: b.x, y: b.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.3, max: 0.3, size: 9, color: '#ffb347', drag: 0.02 });
        if (k >= 1) { dead = true; if (b.kind === 'missile') explode(b.tx, b.ty, b.explR, b.explDmg, { color: '#ffb347', shake: 4, knock: 160, sfx: 'explode' }); else nukeBlast(b.tx, b.ty, b.explR, b.explDmg); }
      } else if (b.kind === 'boom') {
        b.life -= dt; b.spin += dt * 15;
        if (b.phase === 'out') { b.dist += b.speed * dt; b.x += Math.cos(b.baseAng) * b.speed * dt; b.y += Math.sin(b.baseAng) * b.speed * dt; b.ang = b.baseAng; if (b.dist >= b.maxDist) b.phase = 'ret'; }
        else { const dx = player.x - b.x, dy = player.y - b.y; const d = hyp(dx, dy) || 1; const sp = b.speed * 1.1; b.x += dx / d * sp * dt; b.y += dy / d * sp * dt; b.ang = Math.atan2(dy, dx); if (d < 24) dead = true; }
        if (b.life <= 0) dead = true;
        if (!dead) {
          b.dirX = Math.cos(b.ang); b.dirY = Math.sin(b.ang);
          gridAround(b.x, b.y, b.r + 50, function (e) { if (e.dead || dead) return; const rsum = b.r + e.r * 0.9; if (dist2(b.x, b.y, e.x, e.y) <= rsum * rsum) { if (hitBulletEnemy(b, e)) dead = true; } });
        }
      } else {
        b.life -= dt;
        if (b.homing) {
          if (b.target && b.target.dead) b.target = nearestEnemy(b.x, b.y, 320);
          if (!b.target) b.target = nearestEnemy(b.x, b.y, 320);
          if (b.target && !b.target.dead) {
            const ta = Math.atan2(b.target.y - b.y, b.target.x - b.x); let da = ta - b.ang;
            while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
            const mx = b.homing * dt; b.ang += clamp(da, -mx, mx);
            b.vx = Math.cos(b.ang) * b.speed; b.vy = Math.sin(b.ang) * b.speed;
          }
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.dirX = Math.cos(b.ang); b.dirY = Math.sin(b.ang);
        if (b.life <= 0) dead = true;
        if (!dead) {
          gridAround(b.x, b.y, b.r + 50, function (e) { if (e.dead || dead) return; const rsum = b.r + e.r * 0.9; if (dist2(b.x, b.y, e.x, e.y) <= rsum * rsum) { if (hitBulletEnemy(b, e)) dead = true; } });
        }
      }
      if (dead) bullets.splice(i, 1);
    }
  }
  function updateEBullets(dt) {
    for (let i = ebullets.length - 1; i >= 0; i--) {
      const b = ebullets[i]; const ts2 = chronoFreeze > 0 ? 0 : 1;
      b.life -= dt * (chronoFreeze > 0 ? 0.12 : 1);
      b.x += b.vx * dt * ts2; b.y += b.vy * dt * ts2;
      let dead = b.life <= 0;
      if (!dead && b.dmg > 0 && dist2(b.x, b.y, player.x, player.y) < (b.r + 11) * (b.r + 11)) {
        dead = true; hitPlayer(b.dmg); if (b.chill) playerChill = Math.max(playerChill, 1.6);
      }
      if (dead && b.split > 0) { for (let k = 0; k < 4; k++) fireOrb(b.x, b.y, k * TAU / 4 + rand(-0.2, 0.2), 120, b.dmg * 0.7, 5, { life: 3 }); }
      if (dead) ebullets.splice(i, 1);
    }
  }
  function updateStrikes(dt) {
    for (let i = strikes.length - 1; i >= 0; i--) {
      const s = strikes[i]; s.t -= dt; if (s.t > 0) continue; strikes.splice(i, 1);
      switch (s.kind) {
        case 'hammer': explode(s.x, s.y, s.r, s.dmg, { color: '#ffb347', knock: s.knock, shake: 5, sfx: 'hammer' }); hitStop = Math.max(hitStop, 0.02); break;
        case 'titan': explode(s.x, s.y, s.r, s.dmg, { color: '#ffd166', big: true, knock: s.knock, shake: 11, sfx: 'hammer' }); addRing(s.x, s.y, s.r * 0.5, s.r * 1.5, 0.45, '#ffd166', 4); flashScreen('#ffe9b0', 0.12); hitStop = Math.max(hitStop, 0.035); break;
        case 'bolt': {
          const pts = []; let cx = s.x + rand(-20, 20);
          for (let k = 0; k <= 6; k++) { const kk = k / 6; pts.push([s.x + (cx - s.x) * (1 - kk) + rand(-22, 22), s.y - 420 * (1 - kk)]); }
          arcs.push({ pts: pts, t: 0.22, maxT: 0.22, color: '#bfe9ff', w: 2.4 });
          explode(s.x, s.y, s.r, s.dmg, { color: '#9fdcff', knock: 60, stun: s.stun });
          let hit = new Set(), cur = nearestEnemy(s.x, s.y, s.r + 70), c = 0;
          while (cur && c < s.chain) { hit.add(cur.id); arcs.push({ pts: [[s.x, s.y], [cur.x, cur.y]], t: 0.18, maxT: 0.18, color: '#9fdcff', w: 1.2 }); dealDamage(cur, s.chainDmg, { stun: 0.6 }); cur = nearestEnemy(cur.x, cur.y, 130, hit); c++; }
          shake = Math.max(shake, 4); Sfx.play('tesla'); break;
        }
        case 'ultbolt': {
          const pts = []; let cx = s.x + rand(-30, 30);
          for (let k = 0; k <= 7; k++) { const kk = k / 7; pts.push([s.x + (cx - s.x) * (1 - kk) + rand(-28, 28), s.y - 480 * (1 - kk)]); }
          arcs.push({ pts: pts, t: 0.24, maxT: 0.24, color: '#ffd166', w: 3.4 });
          explode(s.x, s.y, s.r, s.dmg, { color: '#ffe27a', knock: 80, stun: s.stun });
          let hitU = new Set(), curU = nearestEnemy(s.x, s.y, s.r + 80), cU = 0;
          while (curU && cU < s.chain) { hitU.add(curU.id); arcs.push({ pts: [[s.x, s.y], [curU.x, curU.y]], t: 0.18, maxT: 0.18, color: '#ffe27a', w: 1.6 }); dealDamage(curU, s.chainDmg, { stun: 1.0 }); curU = nearestEnemy(curU.x, curU.y, 140, hitU); cU++; }
          shake = Math.max(shake, 5); Sfx.play('tesla2'); break;
        }
        case 'valk': {
          explode(s.x, s.y, s.r, s.dmg, { color: '#ff9a3d', big: true, knock: s.knock, shake: 6, sfx: 'explode' });
          addRing(s.x, s.y, s.r * 0.4, s.r * 1.3, 0.35, '#ffd166', 3); flashScreen('#ffb86a', 0.05); break;
        }
        case 'cryo2': {
          pulses.push({ x: player.x, y: player.y, r: 14, maxR: s.r, t: 0.36, maxT: 0.36, color: '#a8ecff', w: 3 });
          gridAround(player.x, player.y, s.r + 50, function (e) { if (e.dead) return; if (dist2(e.x, e.y, player.x, player.y) < (s.r + e.r * 0.6) * (s.r + e.r * 0.6)) dealDamage(e, s.dmg, { chill: true, chillDur: s.chillDur }); });
          break;
        }
        case 'pod': { for (let k = 0; k < s.podN; k++) { const a = rand(0, TAU), d = rand(0, s.r * 0.7); spawnEnemy(s.podType, s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, {}); } addRing(s.x, s.y, 8, s.r, 0.3, '#ff9a8a', 2.5); break; }
        case 'hazard': { hazardPools.push({ x: s.x, y: s.y, r: 56, t: 4, maxT: 4, dps: s.dmg, tick: 0.2, kind: s.hkind, seed: rand(0, 10) }); addRing(s.x, s.y, 8, 56, 0.3, s.hkind === 'tox' ? '#8dff6a' : s.hkind === 'frost' ? '#a8ecff' : '#ff8a4a', 2.5); break; }
      }
    }
  }
  function updatePoolsAndHazards(dt) {
    for (let i = pools.length - 1; i >= 0; i--) {
      const p = pools[i]; p.t -= dt; p.tick -= dt;
      if (p.tick <= 0) {
        p.tick = 0.25;
        gridAround(p.x, p.y, p.r + 50, function (e) { if (e.dead) return; if (dist2(e.x, e.y, p.x, p.y) < (p.r + e.r * 0.5) * (p.r + e.r * 0.5)) dealDamage(e, p.dps * 0.25, { silent: Math.random() < 0.6 }); });
      }
      if (p.t <= 0) pools.splice(i, 1);
    }
    for (let i = hazardPools.length - 1; i >= 0; i--) {
      const h = hazardPools[i]; h.t -= dt; h.tick -= dt;
      const inside = dist2(h.x, h.y, player.x, player.y) < (h.r + 8) * (h.r + 8);
      if (inside && h.slow) playerChill = Math.max(playerChill, 0.4);
      if (h.tick <= 0) { h.tick = 0.3; if (inside && h.dps > 0) hitPlayer(h.dps * 0.3 * (h.kind === 'fire' ? 1.25 : 1)); }
      if (h.t <= 0) hazardPools.splice(i, 1);
    }
    for (let i = bossPulses.length - 1; i >= 0; i--) {
      const p = bossPulses[i]; p.t -= dt;
      if (p.vr) p.r = Math.min(p.maxR, p.r + p.vr * dt); else p.r += (p.maxR - p.r) * Math.min(1, dt * 8);
      if (p.dmg && !p.hit) { const d = hyp(player.x - p.x, player.y - p.y); if (d > p.r - 16 && d < p.r + 16 && p.r > 24) { p.hit = true; hitPlayer(p.dmg); if (p.slow) playerChill = Math.max(playerChill, p.slow); } }
      if (p.t <= 0 || p.r >= p.maxR) bossPulses.splice(i, 1);
    }
    for (let i = pulses.length - 1; i >= 0; i--) { const p = pulses[i]; p.t -= dt; p.r += (p.maxR - p.r) * Math.min(1, dt * 9); if (p.t <= 0) pulses.splice(i, 1); }
    for (let i = holes.length - 1; i >= 0; i--) {
      const h = holes[i]; h.t -= dt; h.tick -= dt;
      if (h.tick <= 0) { h.tick = 0.3; gridAround(h.x, h.y, h.r + 50, function (e) { if (e.dead) return; if (dist2(e.x, e.y, h.x, h.y) < (h.r + e.r * 0.5) * (h.r + e.r * 0.5)) dealDamage(e, h.dmg, { noCrit: !h.strong }); }); }
      gridAround(h.x, h.y, h.r * 1.8 + 50, function (e) {
        if (e.dead || e.boss) return; const dx = h.x - e.x, dy = h.y - e.y; const d = hyp(dx, dy) || 1; const dd = d * d; const reach = h.r * 1.8;
        if (dd < reach * reach) { const f = (h.strong ? 520 : 300) * (e.type === 'tank' ? 0.5 : 1) * (e.elite ? 0.5 : 1); e.x += dx / d * f * dt; e.y += dy / d * f * dt; }
      });
      if (h.t <= 0) {
        if (h.strong) { explode(h.x, h.y, h.r * 1.2, 78, { color: '#c08bff', shake: 10, knock: 260, sfx: 'explode' }); hitStop = Math.max(hitStop, 0.03); addRing(h.x, h.y, h.r * 0.5, h.r * 2.2, 0.5, '#c08bff', 4); }
        holes.splice(i, 1);
      }
    }
  }
  function updatePickups(dt) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i]; p.t += dt;
      const d2p = dist2(p.x, p.y, player.x, player.y);
      if (p.kind === 'box') {
        if (!stageCleared && d2p < 34 * 34) { pickups.splice(i, 1); openBox(p); if (!simulating && mode !== 'playing') return; }
        continue;
      }
      if (p.kind === 'sup') {
        if (p.t > 18) { pickups.splice(i, 1); continue; }
        if (d2p < 30 * 30) { collectSupply(p); pickups.splice(i, 1); }
        continue;
      }
      const pr = p.kind === 'gold' ? Math.max(62, st.pickup * 0.6) : st.pickup;
      if (d2p < pr * pr || p.pull > 0) {
        p.pull = Math.min(1, (p.pull || 0) + dt * 2.6);
        const d = Math.sqrt(d2p) || 1; const sp = (110 + p.pull * p.pull * 820) * (p.kind === 'gold' ? 1.12 : 1);
        p.x += (player.x - p.x) / d * sp * dt; p.y += (player.y - p.y) / d * sp * dt;
      } else { p.x += p.vx * dt; p.y += p.vy * dt; const kd = Math.pow(0.02, dt); p.vx *= kd; p.vy *= kd; }
      if (d2p < 22 * 22) { collectPickup(p); pickups.splice(i, 1); }
    }
  }
  function collectPickup(p) {
    if (p.kind === 'xp') {
      addXp(p.val); Sfx.play('gem');
      if (parts.length < 480 && Math.random() < 0.45) parts.push({ x: p.x, y: p.y, vx: 0, vy: -30, life: 0.25, max: 0.25, size: 10, color: '#4dffa0', drag: 0.02 });
    } else if (p.kind === 'gold') { runGold += p.val * goldMul(); Sfx.play('coin', { pitch: true }); }
  }
  function updateFX(dt) {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; const kd = Math.pow(p.drag || 0.05, dt); p.vx *= kd; p.vy *= kd; }
    for (let i = dmgts.length - 1; i >= 0; i--) { const t = dmgts[i]; t.life -= dt; if (t.life <= 0) { dmgts.splice(i, 1); continue; } t.y += t.vy * dt; t.x += (t.vx || 0) * dt; t.vy *= Math.pow(0.1, dt); }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t -= dt; if (r.t <= 0) rings.splice(i, 1); }
    for (let i = arcs.length - 1; i >= 0; i--) { const a = arcs[i]; a.t -= dt; if (a.t <= 0) arcs.splice(i, 1); }
    for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; b.t -= dt; if (b.t <= 0) beams.splice(i, 1); }
    // v4.0: domino chain explosions (폭발형/엘리트 처치 연쇄)
    for (let i = chainBlasts.length - 1; i >= 0; i--) {
      const c = chainBlasts[i]; c.t -= dt; if (c.t > 0) continue;
      chainBlasts.splice(i, 1);
      explode(c.x, c.y, c.r, c.dmg, { color: c.color, small: true, knock: 120, chainLv: c.chainLv, sfx: 'explode' });
    }
  }

  /* ---------- field supply drops (random in-game event) ---------- */
  const SUPPLY = {
    magnet: { name: '전 화면 자석', color: '#3fe4ff', glyph: 'magnet' },
    emp: { name: 'EMP 폭탄', color: '#ffd166', glyph: 'emp' },
    med: { name: '응급 킷', color: '#5dff9a', glyph: 'med' },
    cash: { name: '골드 캐시', color: '#ffd166', glyph: 'cash' }
  };
  function updateFieldDrops(dt) {
    if (stageCleared || hiddenStage || inRift) return;
    fieldDropT -= dt;
    if (fieldDropT > 0) return;
    fieldDropT = rand(24, 36);
    let has = false; for (let i = 0; i < pickups.length; i++) if (pickups[i].kind === 'sup') { has = true; break; }
    if (has || Math.random() > 0.62) return;
    const kind = pick(['magnet', 'emp', 'med', 'cash']);
    const a = rand(0, TAU), d = rand(90, 190);
    pickups.push({ kind: 'sup', sub: kind, x: player.x + Math.cos(a) * d, y: player.y + Math.sin(a) * d, vx: 0, vy: 0, val: 0, pull: 0, seed: rand(0, 10), t: 0 });
    addRing(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d, 6, 70, 0.5, SUPPLY[kind].color, 2.5);
    if (!simulating) { showBanner({ cls: 'sm', title: '필드 보급 투하!', sub: SUPPLY[kind].name + ' — 회수하라', dur: 1.6 }); Sfx.play('box'); }
  }
  function collectSupply(p) {
    if (p.sub === 'magnet') {
      for (const q of pickups) { if (q.kind === 'xp' || q.kind === 'gold') q.pull = 1; }
      addRing(player.x, player.y, 20, 320, 0.6, '#3fe4ff', 4); Sfx.play('tele'); Sfx.play('gem');
      if (!simulating) toast('전 화면 자석! XP·골드 흡수');
    } else if (p.sub === 'emp') {
      const R = 360; addRing(player.x, player.y, 30, R, 0.55, '#ffd166', 6); flashScreen('#fff1c9', 0.22); shake = Math.max(shake, 11); hitStop = Math.max(hitStop, 0.04);
      const kill = [];
      gridAround(player.x, player.y, R + 60, function (e) {
        if (e.dead) return; const d = hyp(e.x - player.x, e.y - player.y);
        if (d < R + e.r) { if (e.boss) { dealDamage(e, 700 * (stageParams().hp * 0.25 + 1), { stun: 1.6, silent: false }); } else kill.push(e); }
      });
      for (const e of kill) { dealDamage(e, 99999, { noCrit: true, silent: true }); }
      for (let i = ebullets.length - 1; i >= 0; i--) ebullets.splice(i, 1);
      Sfx.play('nuke');
      if (!simulating) toast('EMP 폭발! 화면 내 적 섬멸');
    } else if (p.sub === 'med') {
      player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3 * (st.healMul || 1)); addRing(player.x, player.y, 10, 90, 0.4, '#5dff9a', 3); Sfx.play('heal');
      if (!simulating) toast('응급 킷 — 체력 30% 회복');
    } else {
      const g = Math.round((18 + stage * 0.5) * goldMul()); runGold += g; Sfx.play('coin', { pitch: true });
      if (!simulating) toast('골드 캐시 +' + g);
    }
    slotsDirty = true; if (!simulating) refreshSlots();
  }

  /* ---------- level up / cards / evolution ---------- */
  function eligibleEvos() {
    const out = [];
    for (const ev of D.EVOS) { const w = weapons[ev.base]; if (w && !w.evolved && w.lv >= 5 && (passives[ev.need] || 0) >= 1 && !weapons[ev.id]) out.push(ev.id); }
    return out;
  }
  function addXp(v) {
    xp += v * st.xpMul; let ups = 0; const wasLv = level;
    while (xp >= xpNeed) { xp -= xpNeed; level++; xpNeed = xpNeedFor(level); ups++; }
    if (wasLv < 2 && level >= 2 && firstLvT <= 0) firstLvT = Math.round(stageTime * 10) / 10;
    if (ups > 0) {
      pendingLv += ups;
      if (simulating) { while (pendingLv > 0) { pendingLv--; autoPickLevel(); } return; }
      if (mode === 'playing' && !stageCleared) openLevelUp();
    }
  }
  function genCards() {
    const cards = []; const elig = eligibleEvos();
    if (eligibleMythic()) cards.push({ kind: 'mythic' });
    if (elig.length) cards.push({ kind: 'evo', id: elig[randi(0, elig.length - 1)] });
    const pool = [];
    const wN = Object.keys(weapons).length, pN = Object.keys(passives).length;
    for (const id in weapons) { const w = weapons[id]; if (!w.evolved && w.lv < 5) pool.push({ kind: 'wlv', id: id, w: 3.4 }); }
    if (wN < 6) for (const d of D.WEAPONS) { if (!weapons[d.id]) pool.push({ kind: 'wnew', id: d.id, w: wN < 3 ? 2.8 : 1.3 }); }
    for (const id in passives) { if (passives[id] < 5) pool.push({ kind: 'plv', id: id, w: 1.7 }); }
    if (pN < 6) for (const d of D.PASSIVES) { if (passives[d.id] === undefined) pool.push({ kind: 'pnew', id: d.id, w: pN < 2 ? 2.0 : 1.3 }); }
    while (cards.length < 3 && pool.length) {
      let tot = 0; for (const p of pool) tot += p.w;
      let r = Math.random() * tot, idx = 0; for (; idx < pool.length; idx++) { r -= pool[idx].w; if (r <= 0) break; }
      idx = Math.min(idx, pool.length - 1); cards.push(pool.splice(idx, 1)[0]);
    }
    while (cards.length < 3) cards.push({ kind: cards.length % 2 ? 'gold' : 'heal' });
    return cards.map(decorateCard);
  }
  function decorateCard(c) {
    let rarity = 'common', badge = '';
    if (c.kind === 'mythic') { rarity = 'epic'; badge = 'MYTHIC 조합 가능!'; }
    else if (c.kind === 'evo') { rarity = 'epic'; badge = '진화 가능!'; }
    else if (c.kind === 'wnew' || c.kind === 'pnew') rarity = 'rare';
    else if (c.kind === 'wlv') {
      const w = weapons[c.id]; const nl = Math.min(5, (w ? w.lv : 1) + 1);
      const ev = D.EVOS.find(function (e) { return e.base === c.id; });
      if (ev && nl >= 5) {
        if ((passives[ev.need] || 0) >= 1) { rarity = 'epic'; badge = '진화 가능!'; }
        else { rarity = 'rare'; badge = 'EVO 조건: ' + D.PASSIVE_MAP[ev.need].name + ' Lv.1'; }
      } else if (ev && nl === 4) { rarity = 'rare'; badge = '진화 직전'; }
      else rarity = (w && w.lv >= 3) ? 'rare' : 'common';
    } else if (c.kind === 'plv') {
      const ev = D.EVOS.find(function (e) { return e.need === c.id; });
      const w = ev ? weapons[ev.base] : null;
      if (ev && w && !w.evolved && w.lv >= 5) { rarity = 'epic'; badge = '조합 가능!'; }
      else if (ev && w && !w.evolved && w.lv >= 4) { rarity = 'rare'; badge = '진화 임박'; }
      else rarity = ((passives[c.id] || 0) >= 3) ? 'rare' : 'common';
    }
    c.rarity = rarity; c.badge = badge;
    return c;
  }
  function cardInfo(c) {
    if (c.kind === 'mythic') return { title: 'DIVIDE // ZERO', tag: 'MYTHIC 조합', sub: '싱귤래리티 + 제네시스 파편', desc: MYTHIC.desc, icon: 'blackhole', color: '#e8f6ff', evo: true, mythic: true };
    if (c.kind === 'evo') { const ev = D.EVO_MAP[c.id]; const base = D.WEAPON_MAP[ev.base], need = D.PASSIVE_MAP[ev.need]; return { title: ev.name, tag: '특수무기 조합', sub: base.name + ' Lv.5 + ' + need.name, desc: ev.desc, icon: base.id, color: '#ffd166', evo: true }; }
    if (c.kind === 'wnew') { const w = D.WEAPON_MAP[c.id]; return { title: w.name, tag: '신규 무기', sub: 'Lv.1', desc: w.desc, icon: w.id, color: w.color }; }
    if (c.kind === 'wlv') { const w = D.WEAPON_MAP[c.id], inst = weapons[c.id]; const nl = Math.min(5, inst.lv + 1); return { title: w.name + ' Lv.' + nl, tag: '무기 강화', sub: inst.lv + ' → ' + nl, desc: w.desc + ' ' + w.detail(nl), icon: w.id, color: w.color }; }
    if (c.kind === 'pnew') { const p = D.PASSIVE_MAP[c.id]; return { title: p.name, tag: '신규 패시브', sub: 'Lv.1', desc: p.desc, icon: p.id, color: '#8fe6ff' }; }
    if (c.kind === 'plv') { const p = D.PASSIVE_MAP[c.id]; const nl = Math.min(5, (passives[c.id] || 0) + 1); return { title: p.name + ' Lv.' + nl, tag: '패시브 강화', sub: (passives[c.id] || 0) + ' → ' + nl, desc: p.desc, icon: p.id, color: '#8fe6ff' }; }
    if (c.kind === 'heal') return { title: '나노 수복', tag: '회복', sub: '최대 체력 40% 회복', desc: '전투 중 체력이 부족할 때 유용합니다.', icon: 'medkit', color: '#5dff9a' };
    return { title: '보급 골드', tag: '골드', sub: '+25 골드', desc: '런 골드를 즉시 획득합니다.', icon: 'coin', color: '#ffd166' };
  }
  const RARITY_LABEL = { common: 'NORMAL', rare: 'RARE', epic: 'EPIC' };
  function applyCard(c) {
    if (c.kind === 'mythic') craftMythic();
    else if (c.kind === 'evo') evolve(c.id);
    else if (c.kind === 'wnew') { weapons[c.id] = { id: c.id, lv: 1, evolved: false, t: 0.15, st: {} }; recompute(); }
    else if (c.kind === 'wlv') { if (weapons[c.id]) weapons[c.id].lv = Math.min(5, weapons[c.id].lv + 1); recompute(); }
    else if (c.kind === 'pnew') { passives[c.id] = 1; recompute(); }
    else if (c.kind === 'plv') { passives[c.id] = Math.min(5, (passives[c.id] || 0) + 1); recompute(); }
    else if (c.kind === 'heal') { player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.4 * (st.healMul || 1)); Sfx.play('heal'); }
    else if (c.kind === 'gold') { runGold += 25; Sfx.play('coin'); }
    slotsDirty = true; if (!simulating) refreshSlots();
  }
  function evolve(evoId) {
    const ev = D.EVO_MAP[evoId]; if (!ev) return false;
    if (!weapons[ev.base]) return false;
    delete weapons[ev.base]; weapons[evoId] = { id: evoId, lv: 6, evolved: true, t: 0.12, st: {} };
    recompute(); slotsDirty = true; if (!simulating) refreshSlots();
    let first = false;
    if (!save.codex.evos[evoId] && !simSeen['evo:' + evoId]) { first = !devRun; if (simulating) simSeen['evo:' + evoId] = 1; else if (!devRun) { save.codex.evos[evoId] = true; persist('codex'); } if (!devRun && !veteranDraft) runCores += 1; }
    simLog.evos.push(evoId);
    if (!simulating) {
      showBanner({ cls: 'evo', title: svg('star') + ' 조합 완성!', sub: ev.name, hint: ev.desc + (first ? '  ·  신규 도감 등록  +1 코어' : ''), dur: 2.7 });
      Sfx.play('evolve'); flashScreen('#ffd166', 0.28); shake = Math.max(shake, 6); hitStop = Math.max(hitStop, 0.035);
      addRing(player.x, player.y, 20, 240, 0.6, '#ffd166', 4); burst(player.x, player.y, '#ffd166', 26, 340);
    }
    return true;
  }
  function openLevelUp() {
    if (mode !== 'playing') return;
    mode = 'levelup'; curCards = genCards(); renderLevelCards(); $('levelup').classList.remove('hidden'); Sfx.play('levelup');
  }
  function pickCardIndex(i) {
    const c = curCards[i]; if (!c) return;
    applyCard(c); pendingLv--;
    Sfx.play('click');
    if (pendingLv > 0) { curCards = genCards(); renderLevelCards(); }
    else { $('levelup').classList.add('hidden'); mode = 'playing'; }
  }
  function rerollCards() {
    if (rerollsLeft <= 0) { Sfx.play('deny'); return; }
    rerollsLeft--; curCards = genCards(); renderLevelCards(); Sfx.play('click');
  }
  function autoPickLevel() {
    const cards = genCards(); let idx = 0;
    if (simPolicy === 'random') idx = randi(0, cards.length - 1);
    else if (simPolicy === 'naive') { const ok = []; cards.forEach((c, i) => { if (c.kind !== 'evo' && c.kind !== 'mythic') ok.push(i); }); idx = ok.length ? pick(ok) : 0; }
    else {
      let best = -1;
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i]; let sc = 0;
        if (c.kind === 'mythic') sc = 1200;
        else if (c.kind === 'evo') sc = 1000;
        else if (c.kind === 'wlv') {
          const inst = weapons[c.id]; const evo = D.EVOS.find(function (e) { return e.base === c.id; }); const need = evo ? (passives[evo.need] || 0) : 0;
          sc = 130 + inst.lv * 12 + (inst.lv >= 4 ? (need ? 420 : 280) : (need ? 170 : 0));
        } else if (c.kind === 'plv') {
          const evo = D.EVOS.find(function (e) { return e.need === c.id; }); let useful = false;
          if (evo) { const w = weapons[evo.base]; if (w && !w.evolved && w.lv >= 3 && (passives[c.id] || 0) < 1) useful = true; }
          sc = 60 + (passives[c.id] || 0) * 6 + (useful ? 300 : 0);
        } else if (c.kind === 'wnew') sc = Object.keys(weapons).length < 3 ? 150 : 50;
        else if (c.kind === 'pnew') {
          const evo = D.EVOS.find(function (e) { return e.need === c.id; }); let useful = false;
          if (evo) { const w = weapons[evo.base]; if (w && !w.evolved && w.lv >= 4) useful = true; }
          sc = 50 + (useful ? 320 : (Object.keys(passives).length < 3 ? 70 : 0));
        } else if (c.kind === 'heal') sc = player.hp < player.maxHp * 0.55 ? 140 : 8;
        else sc = 10;
        if (sc > best) { best = sc; idx = i; }
      }
    }
    applyCard(cards[idx]);
  }

  /* ---------- supply box (v4.0: slot-machine jackpot 1 / 3 / 5) ---------- */
  function rollJackpotHits() { if (forceJackpot) { const f = forceJackpot; forceJackpot = 0; return f; } const r = Math.random(); return r < 0.72 ? 1 : r < 0.965 ? 3 : 5; }
  function openBox(box) {
    if (mode !== 'playing' && !simulating) return;
    const hits = simulating ? 1 : rollJackpotHits();
    const results = [];
    for (let k = 0; k < hits; k++) {
      const elig = eligibleEvos(); let result;
      if (eligibleMythic()) result = { kind: 'mythic' };
      else if (elig.length && k === 0) { const evoId = pick(elig); result = { kind: 'evo', evoId: evoId }; }
      else {
        result = { kind: 'reward', gold: Math.round(20 + k * 10), heal: 0.3 };
        const wids = Object.keys(weapons).filter(id => !weapons[id].evolved && weapons[id].lv < 5);
        if (wids.length) { wids.sort((a, b) => weapons[b].lv - weapons[a].lv); result.upWeapon = wids[0]; }
        else { const pids = Object.keys(passives).filter(id => passives[id] < 5); if (pids.length) result.upPassive = pick(pids); }
      }
      results.push(result);
      applyBoxResult(result);
    }
    if (v2Active() && Math.random() < D.DRONE_DROP.box.chance) grantDroneDrop('box');
    if (simulating) return;
    if (hits > 1 && !devRun) { save.stats.jackpots = (save.stats.jackpots || 0) + 1; persist('stats'); }
    showRoulette(results, hits);
  }
  function applyBoxResult(r) {
    if (r.kind === 'mythic') { craftMythic(); return; }
    if (r.kind === 'evo') { evolve(r.evoId); return; }
    player.hp = Math.min(player.maxHp, player.hp + player.maxHp * (r.heal || 0.3) * (st.healMul || 1));
    runGold += r.gold || 20;
    if (r.upWeapon && weapons[r.upWeapon]) { weapons[r.upWeapon].lv = Math.min(5, weapons[r.upWeapon].lv + 1); }
    if (r.upPassive && passives[r.upPassive] !== undefined) { passives[r.upPassive] = Math.min(5, passives[r.upPassive] + 1); }
    recompute(); slotsDirty = true; if (!simulating) refreshSlots();
  }
  function showRoulette(results, hits) {
    hits = hits || 1;
    mode = 'roulette'; rouResult = { results: results, hits: hits }; rouT = 0; rouPhase = 0; rouLastCycle = -1;
    const o = $('roulette'); o.classList.remove('hidden', 'reveal', 'jackpot');
    $('rlName').textContent = '...'; $('rlName').className = 'rl-name';
    $('rlSub').textContent = '보급 상자 개방 중'; $('rlIcon').innerHTML = svg('lock');
    $('rlOk').classList.add('hidden');
    const sk = $('rlSkip'); if (sk) sk.classList.remove('hidden');
    const beams = $('rlBeams'); if (beams) beams.className = 'rl-beams';
    const jk = $('rlJack'); if (jk) { jk.classList.remove('on'); jk.innerHTML = ''; }
    Sfx.play('box');
  }
  function finishRoulette() {
    if (rouPhase === 1) return;
    rouPhase = 1; rouT = 0;
    const R = rouResult || { results: [{ kind: 'reward', gold: 20, heal: 0.3 }], hits: 1 };
    const results = R.results || [R]; const hits = R.hits || 1; const r = results[0] || { kind: 'reward', gold: 20, heal: 0.3 };
    const o = $('roulette'); o.classList.add('reveal'); o.classList.toggle('jackpot', hits > 1);
    const sk = $('rlSkip'); if (sk) sk.classList.add('hidden');
    const beams = $('rlBeams'); if (beams) beams.className = 'rl-beams' + (hits > 1 ? ' on' : '');
    if (hits > 1) {
      const totalGold = results.reduce(function (s, x) { return s + (x.gold || 0); }, 0);
      const hasMythic = results.some(function (x) { return x.kind === 'mythic'; });
      $('rlIcon').innerHTML = svg(hasMythic ? 'blackhole' : 'coin', 'evo-ico');
      $('rlName').textContent = '★ JACKPOT ×' + hits + ' ★';
      $('rlName').className = 'rl-name ' + (hasMythic ? 'mythic' : 'gold');
      const parts = results.map(function (x) {
        if (x.kind === 'mythic') return 'DIVIDE // ZERO';
        if (x.kind === 'evo') { const ev = D.EVO_MAP[x.evoId]; return ev ? ev.name + ' 조합!' : '특수무기 조합!'; }
        let p = '+' + (x.gold || 0) + 'G';
        if (x.upWeapon && D.WEAPON_MAP[x.upWeapon]) p += ' ' + D.WEAPON_MAP[x.upWeapon].name + ' Lv.' + (weapons[x.upWeapon] ? weapons[x.upWeapon].lv : 0);
        else if (x.upPassive && D.PASSIVE_MAP[x.upPassive]) p += ' ' + D.PASSIVE_MAP[x.upPassive].name + ' Lv.' + passives[x.upPassive];
        return p;
      });
      $('rlSub').textContent = parts.join(' · ');
      $('rlJack').innerHTML = '<b id="rlCount">+0</b> <span>G</span>' + (totalGold ? '' : '') + '<small>당첨 ×' + hits + ' • 골드 카운터</small>';
      $('rlJack').classList.add('on');
      Sfx.play('jackpot', { hits: hits }); flashScreen('#ffd166', 0.2); shake = Math.max(shake, 8);
    } else {
      const jk = $('rlJack'); if (jk) { jk.classList.remove('on'); jk.innerHTML = ''; }
      if (r.kind === 'mythic') {
        $('rlIcon').innerHTML = svg('blackhole', 'evo-ico'); $('rlName').textContent = 'DIVIDE // ZERO'; $('rlName').className = 'rl-name mythic';
        $('rlSub').textContent = '[MYTHIC] 디바이드 제로 — ' + MYTHIC.desc;
      } else if (r.kind === 'evo') {
        const ev = D.EVO_MAP[r.evoId]; const base = D.WEAPON_MAP[ev.base];
        $('rlIcon').innerHTML = svg(base.id, 'evo-ico'); $('rlName').textContent = ev.name; $('rlName').className = 'rl-name gold';
        $('rlSub').textContent = '특수무기 조합 완성! ' + ev.desc;
      } else {
        $('rlIcon').innerHTML = svg(r.upWeapon || r.upPassive || 'medkit', 'evo-ico');
        $('rlName').textContent = '보급 획득'; $('rlName').className = 'rl-name';
        let s = '골드 +' + (r.gold || 20) + ' · 체력 ' + Math.round((r.heal || 0.3) * 100) + '% 회복';
        if (r.upWeapon && D.WEAPON_MAP[r.upWeapon]) s += ' · ' + D.WEAPON_MAP[r.upWeapon].name + ' Lv.' + weapons[r.upWeapon].lv;
        if (r.upPassive && D.PASSIVE_MAP[r.upPassive]) s += ' · ' + D.PASSIVE_MAP[r.upPassive].name + ' Lv.' + passives[r.upPassive];
        $('rlSub').textContent = s;
      }
      Sfx.play('box');
      flashScreen('#ffd166', 0.15);
    }
    $('rlOk').classList.remove('hidden');
  }
  function closeRoulette() {
    const o = $('roulette'); o.classList.add('hidden'); o.classList.remove('reveal', 'jackpot');
    if (mode === 'roulette') mode = 'playing';
    if (pendingLv > 0) openLevelUp();
  }

  /* ---------- revive ---------- */
  function onPlayerDown() {
    if (inRift) {
      if (revivesLeft <= 0) { exitRiftToSnap(false); player.hp = 0; endRun('dead'); return; }
      mode = 'revive'; refreshReviveOverlay(); $('reviveO').classList.remove('hidden'); Sfx.play('over'); return;
    }
    if (hiddenStage || revivesLeft <= 0) { endRun('dead'); return; }
    mode = 'revive'; refreshReviveOverlay(); $('reviveO').classList.remove('hidden'); Sfx.play('over');
  }
  function reviveCost() { return REVIVE_COST[2 - revivesLeft] || REVIVE_COST[1]; }
  function refreshReviveOverlay() {
    const cost = reviveCost(); const can = save.cores >= cost;
    $('revSub').textContent = '코어로 기체를 재기동합니다 · 최대 체력 50% 회복 · 2초 무적 · 충격파';
    $('revCost').textContent = cost;
    $('revHave').textContent = '보유 코어 ' + fmt(save.cores) + '  ·  남은 부활 ' + revivesLeft + '/2';
    const b = $('revBtn'); b.classList.toggle('disabled', !can);
    $('revBtnTxt').textContent = can ? ('코어 ' + cost + '로 부활 (반피 회복)') : ('코어 부족 (' + fmt(save.cores) + ' / ' + cost + ')');
    $('revPips').innerHTML = pipHtml(revivesLeft);
  }
  function pipHtml(left) {
    let h = '';
    for (let i = 0; i < 2; i++) h += '<span class="pip' + (i < left ? ' on' : '') + '">' + svg('core') + '</span>';
    return h;
  }
  function refreshRevivePips() { const el = $('lifePips'); if (el) el.innerHTML = pipHtml(revivesLeft); }
  function doRevive() {
    if (mode !== 'revive') return;
    const cost = reviveCost(); if (save.cores < cost) { Sfx.play('deny'); return; }
    mode = 'playing';
    save.cores -= cost; persist('cores'); revivesLeft--;
    $('reviveO').classList.add('hidden');
    player.hp = player.maxHp * 0.5; player.inv = 2.0; playerChill = 0;
    const R = 250;
    addRing(player.x, player.y, 20, R, 0.5, '#5fd8ff', 5); addRing(player.x, player.y, 10, R * 0.7, 0.4, '#ffd166', 3); burst(player.x, player.y, '#5fd8ff', 26, 360);
    gridAround(player.x, player.y, R + 50, function (e) {
      if (e.dead) return; const d = hyp(e.x - player.x, e.y - player.y) || 1;
      if (d < R + e.r) { const km = e.boss ? 0.18 : 1; e.kx += (e.x - player.x) / d * 430 * km; e.ky += (e.y - player.y) / d * 430 * km; if (!e.boss && !e.hidden) dealDamage(e, 40, { noCrit: true, silent: true }); }
    });
    for (let i = ebullets.length - 1; i >= 0; i--) { if (dist2(ebullets[i].x, ebullets[i].y, player.x, player.y) < 260 * 260) ebullets.splice(i, 1); }
    shake = Math.max(shake, 10); flashScreen('#bfe9ff', 0.25); hitStop = Math.max(hitStop, 0.05);
    refreshRevivePips(); Sfx.play('evolve');
  }
  function giveUpRevive() { if (mode !== 'revive') return; $('reviveO').classList.add('hidden'); if (inRift) { exitRiftToSnap(false); player.hp = 0; } endRun('dead'); }

  /* ---------- hidden boss (S200 easter egg) ---------- */
  function spawnHiddenBoss() {
    hiddenBossSpawned = true; bossWarned = true; bossSpawned = true;
    const e = {
      id: ++eid, type: 'boss', def: D.ETYPES.tank, ai: 'boss', sprKey: 'boss', boss: true, bossType: 'hidden', kind: 'H',
      bossName: 'NULL // SINGULARITY', hint: '격파 불가 — ERROR', sectorIdx: 9, bossBoxKey: 'hidden:200', twin: false, hidden: true,
      x: player.x + rand(-30, 30), y: player.y - 300, kx: 0, ky: 0, ang: 0, flash: 0, seed: 5, spinT: 0, animT: 0, dead: false, elite: false,
      scale: 2.6, r: 46 * 2.6, spawnT: 0.6, hp: 9e15, maxHp: 9e15, speed: 26, dmg: 40, xp: 0, goldChance: 0,
      phase: 'move', teleT: 0, castT: 0, castAct: null, teleAng: 0, dashT: 0, dashLeft: 0, acts: [], shieldHp: 0, shieldT: 0,
      enraged: false, phaseLevel: 3, lasers: null, drain: null, spiral: null, atkCd: 0, tint: '#7c3cff', invulnT: 2, immune: false, barrageT: 0.6, shrinkR: 340, fireCd: 0, burnT: 0, burnDps: 0, burnAcc: 0, chill: 0, stun: 0, varIdx: 0, var: null
    };
    enemies.push(e); bosses.push(e);
    if (!simulating && !devRun && !save.codex.bosses['hidden:200']) { save.codex.bosses['hidden:200'] = true; persist('codex'); }
    glitchT = 0.95; flashScreen('#2a0638', 0.5);
    showBanner({ cls: 'error', title: svg('skull') + ' ERROR: SECTOR 200', sub: '미지의 개체 감지 — NULL // SINGULARITY', hint: '이 개체는 처치할 수 없습니다. 여기까지 온 것 자체가 기적입니다.', dur: 4.6 });
    Sfx.play('siren'); Sfx.play('boss'); shake = Math.max(shake, 14);
  }
  function updateHiddenBoss(e, dt) {
    e.animT += dt; e.spinT += dt * 1.5;
    if (!e.mythicBroken) {
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02 * dt);
      e.invulnT -= dt;
      if (e.invulnT <= 0) { e.immune = !e.immune; e.invulnT = e.immune ? 2.4 : 4.2; }
    } else { e.immune = false; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.012 * dt); }
    const dx = player.x - e.x, dy = player.y - e.y, d = hyp(dx, dy) || 1;
    if (d > 250) { e.x += dx / d * e.speed * dt; e.y += dy / d * e.speed * dt; }
    e.ang = Math.atan2(dy, dx);
    e.barrageT -= dt;
    if (e.barrageT <= 0) {
      e.barrageT = Math.max(0.3, 0.6 - Math.min(0.3, stageTime * 0.002)) * (e.mythicBroken ? 1.9 : 1);
      e.shrinkR = Math.max(70, e.shrinkR - 6); if (e.shrinkR <= 74) e.shrinkR = 340;
      const n = 10 + Math.floor((340 - e.shrinkR) / 12); const off = rand(0, TAU);
      for (let i = 0; i < n; i++) {
        const a = off + i * TAU / n; const bx = player.x + Math.cos(a) * e.shrinkR, by = player.y + Math.sin(a) * e.shrinkR;
        const aim = Math.atan2(player.y - by, player.x - bx);
        fireOrb(bx, by, aim, 170 + Math.min(80, stageTime * 0.3), e.mythicBroken ? 20 : 30, 6, { life: 4.5, color: '#c08bff' });
      }
    }
    e.fireCd -= dt;
    if (e.fireCd <= 0) { e.fireCd = e.mythicBroken ? 0.32 : 0.16; const a = e.spinT * 2.1; for (let k = 0; k < 3; k++) { const aa = a + k * TAU / 3; fireOrb(e.x + Math.cos(aa) * e.r * 0.5, e.y + Math.sin(aa) * e.r * 0.5, aa, 190, e.mythicBroken ? 22 : 34, 7, { life: 5 }); } }
    if (d < e.r * 0.6 + 12 && e.atkCd <= 0) { e.atkCd = 0.7; hitPlayer(e.mythicBroken ? 36 : 60); }
  }

  /* ---------- schedule / boss kill / run flow ---------- */
  function updateSchedule() {
    if (inRift) return;
    if (hiddenStage) { if (!hiddenBossSpawned && stageTime >= 0.7) spawnHiddenBoss(); return; }
    if (stageCleared) return;
    if (!elite1 && stageTime >= CFG.ELITE_AT) { elite1 = true; spawnElite(); if (!simulating) showBanner({ cls: 'sm', title: '정예 개체 접근', sub: variantIdx > 0 ? variant.tag + ' 정예' : '강화 개체', dur: 1.8 }); }
    if (!elite2 && stage % 5 === 0 && stageTime >= 82) { elite2 = true; spawnElite(); }
    if (!bossWarned && stageTime >= CFG.BOSS_AT - CFG.BOSS_WARN) { bossWarned = true; showBossWarn(bossTypeForStage()); Sfx.play('siren'); }
    if (!bossSpawned && stageTime >= CFG.BOSS_AT) { bossSpawned = true; bossFightHit = false; spawnBossNow(bossTypeForStage()); }
  }
  function rollEquipDrop(kind) {
    if (simulating || devRun) return;
    rollShard(kind);
    let chance = 0, w = [0, 0, 0, 0];
    if (kind === 'elite') { chance = 0.10; w = [86, 14, 0, 0]; }
    else if (kind === 'mini') { chance = 0.40; w = [75, 25, 0, 0]; }
    else if (kind === 'mid') { chance = 0.70; w = [55, 40, 5, 0]; }
    else if (kind === 'sector') { chance = 1.0; w = [35, 45, 18, 2]; }
    if (Math.random() > chance) return;
    const gr = rollGrade(w);
    grantEquip(null, gr);
  }
  function onHiddenDefeated(e) {
    hiddenDefeated = true;
    const firstDefeat = !save.codex.bosses['hidden:200:defeated'];
    if (firstDefeat && !devRun) { runGold += 400; runCores += 12; save.codex.bosses['hidden:200:defeated'] = true; persist('codex'); }
    stageCleared = true; clearTimer = 1.6;
    addRing(e.x, e.y, 40, 520, 0.9, '#e8f6ff', 6); addRing(e.x, e.y, 20, 420, 0.8, '#ff3b5c', 4); addRing(e.x, e.y, 60, 620, 1.2, '#c08bff', 2.4);
    if (simFast) burst(e.x, e.y, '#e8f6ff', 34, 420); else { burst(e.x, e.y, '#e8f6ff', 34, 420); burst(e.x, e.y, '#ff3b5c', 14, 340); }
    flashScreen('#e8f6ff', 0.35); shake = Math.max(shake, 16); if (!simulating) hitStop = Math.max(hitStop, 0.07); glitchT = 0.6; Sfx.play('evolve'); Sfx.play('nuke');
    showBanner({ cls: 'mythic', title: svg('star') + ' [MYTHIC HIDDEN] 시스템 초월', sub: 'NULL // SINGULARITY 격파!', hint: devRun ? '[DEV] 관리자 기체 — 기록 · 업적 · 칭호 비적용' : "업적 '시스템 초월자' 해금 — 디바이드 제로가 불사 장벽을 찢었다", dur: 4.0 });
  }
  function onBossKilled(e) {
    kills++;
    if (e.hidden) { if (!e.mythicBroken) { e.hp = 1; return; } onHiddenDefeated(e); return; }
    if (e.rhidden) { onRandomHiddenKilled(e); return; }
    const bt = e.bossType;
    runBossKills++;
    combo++; comboT = 2.6; if (combo > comboMax) comboMax = combo;
    addFever(bt === 'sector' ? 18 : bt === 'mid' ? 14 : 10);
    if (st.lifesteal && player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + st.lifesteal * 2 * (st.healMul || 1)); }
    addUlt(bt === 'sector' ? 30 : bt === 'mid' ? 25 : 18);
    const g = bt === 'mini' ? Math.round(10 + stage * 0.8) : bt === 'mid' ? Math.round(12 + stage * 0.9) : Math.round(22 + stage * 1.2);
    const c = bt === 'mini' ? 1 : bt === 'mid' ? 2 : 3;
    runGold += g; runCores += c;
    rollEquipDrop(bt);
    if (v2Active()) { const rt = D.RELIC_TRIGGER[bt] || 0; if (rt && Math.random() < rt) queueRelicOffer(); }
    addPickup('box', e.x, e.y);
    if (bt !== 'mini') addPickup('box', e.x + rand(-46, 46), e.y + rand(-40, 40));
    dropGems(e.x, e.y, bt === 'mini' ? 5 : 10, true);
    addRing(e.x, e.y, e.r * 0.2, e.r * 2.2, 0.16, '#ffffff', 4); addRing(e.x, e.y, 30, e.r * 3.4, 0.6, '#ffd166', 4); addRing(e.x, e.y, e.r * 1.4, e.r * 4.6, 0.9, '#ffd166', 2.2); addRing(e.x, e.y, 20, e.r * 2.6, 0.8, '#ff7a8a', 2);
    if (simFast) { addRing(e.x, e.y, 30, e.r * 3.2, 0.6, '#ffd166', 4); burst(e.x, e.y, '#ffd166', 24, 340); }
    else { burst(e.x, e.y, '#ffd166', bt === 'sector' ? 36 : 26, 380); burst(e.x, e.y, '#ffffff', 10, 280); parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: e.r * 4.4, color: '#ffffff', drag: 0.9 }); }
    flashScreen(bt === 'sector' ? '#ffe9a8' : '#ffd166', bt === 'sector' ? 0.3 : 0.22); shake = Math.max(shake, bt === 'sector' ? 15 : 11); if (!simulating) hitStop = Math.max(hitStop, bt === 'sector' ? 0.05 : 0.03); Sfx.play('explode');
    const alive = bosses.filter(b => b !== e && !b.dead);
    if (alive.length > 0) return;
    if (bt === 'sector' && stage >= 10 && !bossFightHit && !simulating) { save.stats.noHitBoss10 = true; persist('stats'); }
    bosses.length = 0;
    arena = null;
    if (stage <= 100) {
      stageCleared = true; clearTimer = 1.3;
      if (!simulating) { showBanner({ cls: 'stage', title: '보스 격파!', sub: (bt === 'sector' ? 'SECTOR BOSS' : bt === 'mid' ? 'ELITE BOSS' : '지휘 엘리트') + ' 처치 완료', dur: 2.0 }); Sfx.play('clear'); }
    } else {
      if (!devRun) { const wv = stage - 100; if (wv > (save.prog.endless.clearedMax || 0)) { save.prog.endless.clearedMax = Math.min(100, wv); persist('prog'); } }
      runGold += Math.round(20 + stage * 2.2); runCores += 1;
      stage++;
      const sIdx = sectorIdxOf(stage); SEC = D.SECTORS[sIdx]; variantIdx = sIdx; variant = D.VARIANTS[sIdx];
      stageTime = 0; bossWarned = false; bossSpawned = false; elite1 = false; elite2 = false; eventT = 24; stageCleared = false; spawnT = 0.8;
      hiddenStage = (stage === 200); hiddenBossSpawned = false;
      if (!simulating) { showBanner({ cls: 'stage', title: 'WAVE ' + (stage - 100) + ' 돌파!', sub: 'S' + stage + ' · ' + SEC.name + ' — ' + (variantIdx > 0 ? variant.tag : '기본형'), dur: 2.2 }); Sfx.play('clear'); flashScreen('#5fd8ff', 0.18); }
    }
  }

  function endRun(result) {
    if (simulating) { mode = result === 'clear' ? 'clear' : 'gameover'; return; }
    if (mode === 'gameover' || mode === 'clear' || mode === 'lobby') return;
    pendingRelic = false; if (inRift) { inRift = false; riftSnap = null; const rb = $('riftBar'); if (rb) rb.classList.add('hidden'); }
    { const ro = $('relicO'); if (ro) ro.classList.add('hidden'); const rp = $('riftPrompt'); if (rp) rp.classList.add('hidden'); riftPromptOn = false; }
    mode = result === 'quit' ? 'lobby' : (result === 'clear' ? 'clear' : 'gameover');
    if (Sfx.bgmMode) Sfx.bgmMode('lobby');
    ['levelup', 'pauseO', 'roulette', 'reviveO'].forEach(id => $(id).classList.add('hidden'));
    const earnedG0 = Math.floor(runGold), earnedC0 = Math.floor(runCores);
    let earnedG = earnedG0, earnedC = earnedC0, extraGold = 0, extraCores = 0, firstClear = false, unlockedStage = 0;
    const score = Math.round(kills * 10 + runTime * 6 + level * 60 + stage * 40);
    const st2 = save.stats; const devRunNow = devRun;
    if (!devRunNow) {
      st2.runs += 1; st2.kills += kills; st2.bossKills += runBossKills; st2.treasureKills += runTreasure;
      if (simLog.evos.length > st2.maxEvosRun) st2.maxEvosRun = simLog.evos.length;
    }
    if (stage <= 100 && !devRunNow) {
      const bs = save.prog.best[stage] || { score: 0, time: 0, kills: 0 };
      if (kills > bs.kills) bs.kills = kills;
      if (Math.round(stageTime) > bs.time) bs.time = Math.round(stageTime);
      if (score > bs.score) bs.score = score;
      save.prog.best[stage] = bs;
      if (result === 'clear') {
        firstClear = !save.prog.cleared[stage];
        extraGold = Math.round(18 + stage * 2.2);
        if (firstClear) {
          extraCores = stage % 10 === 0 ? 5 : stage % 5 === 0 ? 2 : 1;
          save.prog.cleared[stage] = { time: Math.round(stageTime), kills: kills, score: score };
          if (stage + 1 > save.prog.maxStage) { save.prog.maxStage = Math.min(101, stage + 1); unlockedStage = save.prog.maxStage; }
        }
        if (revivesLeft === 2) { if (stage >= 30) st2.noReviveS30 = true; if (stage >= 100) st2.noReviveS100 = true; }
      }
    } else if (!devRunNow) {
      const wave = stage - 100; const en = save.prog.endless;
      if (wave > en.bestWave || (wave === en.bestWave && kills > en.bestKills)) { en.bestWave = Math.max(en.bestWave, wave); en.bestKills = Math.max(en.bestKills, kills); }
      en.bestTime = Math.max(en.bestTime, Math.round(runTime));
      st2.maxWave = Math.max(st2.maxWave || 0, wave);
    }
    if (devRunNow) { earnedG = 0; earnedC = 0; extraGold = 0; extraCores = 0; firstClear = false; unlockedStage = 0; }
    runRelics = []; pendingRelic = false; relicOffers = []; arena = null; chainBlasts.length = 0;
    earnedG += extraGold; earnedC += extraCores;
    if (!devRunNow) { save.gold += earnedG; save.cores += earnedC; st2.goldTotal += earnedG; persist('gold'); persist('cores'); }
    if (!devRunNow && !simulating) {
      if (comboMax > (save.stats.maxCombo || 0)) save.stats.maxCombo = comboMax;
    }
    persist('prog'); persist('codex'); persist('stats');
    if (!devRunNow) checkAch();
    const masteryRes = addMastery(save.hulls.sel, masteryGainFor(result === 'clear' || hiddenDefeated ? 'clear' : result));
    if (hiddenDefeated) {
      showResult({ result: 'mythic', stage: stage, time: Math.round(runTime), stageTime: stageTime, kills: kills, level: level, gold: earnedG, cores: earnedC, firstClear: false, unlockedStage: 0, evos: simLog.evos.slice(), score: score, hidden: false, revivesLeft: revivesLeft, dev: devRunNow, mastery: masteryRes });
      return;
    }
    if (result === 'quit') {
      hideAllOverlays(); showLobby(); toast(devRunNow ? '[DEV] 샌드박스 모드 — 재화/장비/업적/기록 미반영' : ('정산 완료 · 골드 +' + fmt(earnedG) + ' · 코어 +' + fmt(earnedC))); return;
    }
    showResult({ result: result, stage: stage, time: Math.round(runTime), stageTime: stageTime, kills: kills, level: level, gold: earnedG, cores: earnedC, firstClear: firstClear, unlockedStage: unlockedStage, evos: simLog.evos.slice(), score: score, hidden: hiddenStage, revivesLeft: revivesLeft, dev: devRunNow, mastery: masteryRes });
  }

  function startRun(st) {
    stage = st; const sIdx = sectorIdxOf(stage); SEC = D.SECTORS[sIdx]; variantIdx = sIdx; variant = D.VARIANTS[sIdx];
    enemies.length = 0; bullets.length = 0; ebullets.length = 0; pickups.length = 0; parts.length = 0; dmgts.length = 0; pools.length = 0; strikes.length = 0; beams.length = 0; arcs.length = 0; rings.length = 0; pulses.length = 0; hazardPools.length = 0; holes.length = 0; bossPulses.length = 0; bosses.length = 0; grid.clear();
    weapons = {}; passives = {};
    const hull = D.HULL_MAP[save.hulls.sel] || D.HULLS[0];
    if (D.EVO_MAP[hull.start]) weapons[hull.start] = { id: hull.start, lv: 6, evolved: true, t: 0.1, st: {} };
    else weapons[hull.start] = { id: hull.start, lv: 1 + Math.min(4, Math.floor(stage / 25)), evolved: false, t: 0.25, st: {} };
    devRun = !!hull.admin;
    stageTime = 0; runTime = 0; kills = 0; runGold = 0; runCores = 0; level = 1; xp = 0; xpNeed = xpNeedFor(1); pendingLv = 0; rerollsLeft = 1 + save.meta.reroll; revivesLeft = 2;
    runBossKills = 0; runTreasure = 0; bossFightHit = false; fieldDropT = rand(12, 20); hiddenDefeated = false;
    ultCharge = 0; activeUlt = null; chronoFreeze = 0; gravityT = 0; goldRushT = 0; blackoutT = 0; weatherT = rand(24, 36); lastWeather = '';
    combo = 0; comboT = 0; comboMax = 0; fever = 0; feverT = 0; runFeverCount = 0; dashCd = 0; dashT = 0; slowT = 0; justFlashT = 0; justDodgeCount = 0; hideComboPop();
    arena = null; goldDroneT = rand(16, 24); goldDroneSpawned = 0; chainBlasts.length = 0; rhythmShown = false; lastBossFrac = 0; retryTimer = 0; firstLvT = 0;
    if (!simulating && Sfx.bgmMode) Sfx.bgmMode('combat');
    stageCleared = false; clearTimer = 0; bossWarned = false; bossSpawned = false; elite1 = false; elite2 = false; eventT = 26; treasureT = 20; surgeT = 0; playerChill = 0; spawnT = 0.5;
    runRelics = []; pendingRelic = false; relicOffers = [];
    rhbSpawned = false; rhbScheduled = false; rhbCount = 0;
    inRift = false; riftT = 0; riftSnap = null; riftGuardWave = false; hideRiftPrompt();
    if (simulating && !v2Sim) { rhbRoll = 1; relicT = 1e9; capsuleT = 1e9; riftPortal = null; riftPortalT = 1e9; }
    else { relicT = rand(D.RELIC_TRIGGER.timerEvery[0], D.RELIC_TRIGGER.timerEvery[1]); rhbRoll = Math.random(); capsuleT = rand(D.CAPSULE_EVERY[0] * 0.7, D.CAPSULE_EVERY[1] * 0.75); riftPortal = null; riftPortalT = rand(D.RIFT.every[0], D.RIFT.every[1]); }
    { const rb0 = $('riftBar'); if (rb0) rb0.classList.add('hidden'); const ro0 = $('relicO'); if (ro0) ro0.classList.add('hidden'); }
    initCompanion(); droneBarrier = 0;
    if (simulating) v2Log = { rhb: 0, capsules: 0, capsuleKills: 0, rifts: 0, riftClears: 0, relics: 0 };
    cam.x = 0; cam.y = 0; shake = 0; flashT = 0; hurtT = 0; hitStop = 0; glitchT = 0;
    player.x = 0; player.y = 0; player.maxHp = 0; player.hp = 1; player.inv = 0; player.face = 0; player.muzzle = 0;
    recompute(); player.hp = player.maxHp;
    if (stage > 1) {
      const bonusLv = Math.min(18, Math.floor(stage / 6));
      veteranDraft = true;
      for (let i = 0; i < bonusLv; i++) autoPickLevel();
      veteranDraft = false;
      level += bonusLv; xpNeed = xpNeedFor(level); xp = 0;
    }
    if (stage > 100) {
      // 무한 모드 직접 입장(웨이브 재도전/재파밍): 웨이브에 맞춘 베테랑 편성
      const wv = stage - 100;
      const extraLv = Math.min(12, Math.floor(wv * 0.18));
      veteranDraft = true;
      for (let i = 0; i < extraLv; i++) autoPickLevel();
      veteranDraft = false;
      level += extraLv; xpNeed = xpNeedFor(level); xp = 0;
      const evoN = Math.min(4, Math.floor(wv / 20));
      for (let k = 0; k < evoN; k++) {
        const ev = pick(D.EVOS.filter(function (e) { return !weapons[e.id]; }));
        if (ev) { delete weapons[ev.base]; weapons[ev.id] = { id: ev.id, lv: 6, evolved: true, t: 0.1, st: {} }; }
      }
      recompute(); player.hp = player.maxHp;
    }
    simLog = { evos: [], hits: [] }; simSeen = {};
    hiddenStage = (stage === 200); hiddenBossSpawned = false;
    mode = 'playing';
    if (!simulating) {
      $('lobby').classList.add('hidden'); ['levelup', 'pauseO', 'roulette', 'result', 'reviveO', 'relicO'].forEach(id => $(id).classList.add('hidden'));
      $('hud').classList.remove('hidden');
      slotsDirty = true; refreshSlots(); refreshRevivePips(); lastHud = {};
      const vTxt = stage === 200 ? 'ERROR' : (variantIdx === 0 ? '기본형' : variant.tag + ' 출현!');
      showBanner({ cls: 'stage', title: 'S' + pad2(stage) + ' · ' + SEC.name, sub: vTxt + '  |  보스: ' + (stage === 200 ? '???' : bossDefFor(sIdx, bossTypeForStage()).name), dur: 2.2 });
      Sfx.unlock(); Sfx.play('click');
    }
    recordWeaponCodex();
  }

  function continueEndless() {
    $('result').classList.add('hidden');
    stage = 101; const sIdx = sectorIdxOf(stage); SEC = D.SECTORS[sIdx]; variantIdx = sIdx; variant = D.VARIANTS[sIdx];
    stageTime = 0; bossWarned = false; bossSpawned = false; elite1 = false; elite2 = false; eventT = 24; stageCleared = false; spawnT = 0.8; hiddenStage = false; hiddenBossSpawned = false; hiddenDefeated = false;
    bosses.length = 0; enemies.length = 0; ebullets.length = 0; strikes.length = 0; beams.length = 0; arcs.length = 0; rings.length = 0; hazardPools.length = 0; pools.length = 0; holes.length = 0; bossPulses.length = 0; pulses.length = 0; grid.clear();
    runGold = 0; runCores = 0; runBossKills = 0; runTreasure = 0; revivesLeft = 2; ultCharge = 0; activeUlt = null; chronoFreeze = 0; gravityT = 0; goldRushT = 0; blackoutT = 0; weatherT = rand(24, 36);
    pendingRelic = false; rhbSpawned = false; rhbScheduled = false; rhbRoll = Math.random(); capsuleT = rand(D.CAPSULE_EVERY[0] * 0.7, D.CAPSULE_EVERY[1] * 0.75); riftPortal = null; inRift = false; riftT = 0; riftSnap = null; riftGuardWave = false; hideRiftPrompt(); initCompanion(); droneBarrier = 0;
    player.hp = Math.min(player.maxHp, Math.max(player.hp, player.maxHp * 0.6)); player.inv = 2;
    mode = 'playing'; $('result').classList.add('hidden'); $('hud').classList.remove('hidden'); slotsDirty = true; refreshSlots(); refreshRevivePips(); lastHud = {};
    showBanner({ cls: 'stage', title: '무한 모드 돌입!', sub: 'S101+ · ' + SEC.name + ' — 난이도가 계속 상승합니다', dur: 2.8 }); Sfx.play('clear');
  }

  /* ---------- pause ---------- */
  function pauseGame() {
    if (mode !== 'playing') return;
    mode = 'paused'; $('pauseO').classList.remove('hidden'); Sfx.play('click');
  }
  function resumeGame() { if (mode !== 'paused') return; $('pauseO').classList.add('hidden'); mode = 'playing'; Sfx.play('click'); }
  function quitRun() { $('pauseO').classList.add('hidden'); endRun('quit'); }

  /* ---------- main update ---------- */
  function update(dt) {
    time += dt;
    if (hurtT > 0) hurtT -= dt; if (playerChill > 0) playerChill -= dt; if (surgeT > 0) surgeT -= dt; if (glitchT > 0) glitchT -= dt;
    updateFever(dt);
    if (!simulating && Sfx.bgmInfo) { const wantBgm = feverT > 0 ? 'overdrive' : (bosses.length ? 'boss' : 'combat'); if (Sfx.bgmInfo().mode !== wantBgm) Sfx.bgmMode(wantBgm); }
    stageTime += dt; runTime += dt;
    const hull = D.HULL_MAP[save.hulls.sel] || D.HULLS[0];
    let mx = 0, my = 0;
    if (input.active && input.mag > 0.12) { mx = input.kx / 46; my = input.ky / 46; }
    else { if (keys.left) mx -= 1; if (keys.right) mx += 1; if (keys.up) my -= 1; if (keys.down) my += 1; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } }
    const spd = st.speed * (playerChill > 0 ? 0.68 : 1);
    player.x += mx * spd * dt; player.y += my * spd * dt;
    player.mx = mx; player.my = my;
    // v4.0: dash burst (짧은 무적 대시) + 잔상 트레일
    if (dashT > 0) {
      dashT -= dt;
      player.x += Math.cos(dashAng) * 720 * dt; player.y += Math.sin(dashAng) * 720 * dt;
      if (!simulating && parts.length < 500) parts.push({ x: player.x + rand(-6, 6), y: player.y + rand(-6, 6), vx: -Math.cos(dashAng) * 60, vy: -Math.sin(dashAng) * 60, life: 0.28, max: 0.28, size: rand(8, 14), color: hull.accent, drag: 0.03 });
    }
    // v4.0: boss arena — 붉은 네온 경계 링 안에서만 1:1 집중 대결
    if (arena) {
      const adx = player.x - arena.x, ady = player.y - arena.y, ad = Math.hypot(adx, ady);
      if (ad > arena.r - 12) { const k = (arena.r - 12) / ad; player.x = arena.x + adx * k; player.y = arena.y + ady * k; }
    }
    if ((mx || my) && Math.random() < dt * 16 && parts.length < 500) parts.push({ x: player.x - mx * 12 + rand(-4, 4), y: player.y - my * 12 + rand(-4, 4), vx: -mx * 46 + rand(-16, 16), vy: -my * 46 + rand(-16, 16), life: 0.32, max: 0.32, size: rand(5, 9), color: hull.accent, drag: 0.02 });
    if (!simulating && awakenActive(hull) && parts.length < 500 && Math.random() < dt * 22) { const a = rand(0, TAU); parts.push({ x: player.x + Math.cos(a) * 20, y: player.y + Math.sin(a) * 20, vx: -Math.cos(a) * 26, vy: -Math.sin(a) * 26 - 10, life: 0.45, max: 0.45, size: rand(5, 9), color: Math.random() < 0.5 ? '#ffd166' : hull.accent, drag: 0.04 }); }
    if (st.regen > 0 && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + st.regen * (st.healMul || 1) * dt);
    if (player.inv > 0) player.inv -= dt; if (player.muzzle > 0) player.muzzle -= dt;
    cam.x += (player.x - cam.x) * Math.min(1, dt * 9); cam.y += (player.y - cam.y) * Math.min(1, dt * 9);
    if (chronoFreeze > 0) chronoFreeze -= dt;
    if (gravityT > 0) gravityT -= dt;
    if (goldRushT > 0) goldRushT -= dt;
    if (blackoutT > 0) blackoutT -= dt;
    updateUlt(dt);
    updateWeather(dt);
    updateV2(dt);
    if (!isFinite(player.x) || !isFinite(player.y)) { player.x = 0; player.y = 0; }
    if (!isFinite(player.hp)) player.hp = 1; if (player.hp > player.maxHp) player.hp = player.maxHp;
    if (!isFinite(ultCharge)) ultCharge = 0; if (!isFinite(runGold)) runGold = Math.floor(runGold) || 0; if (!isFinite(runCores)) runCores = Math.floor(runCores) || 0;
    if (parts.length > 540) parts.splice(0, parts.length - 540);
    if (dmgts.length > 90) dmgts.splice(0, dmgts.length - 90);
    updateSpawns(dt);
    updateFieldDrops(dt);
    updateEnemies(dt);
    updateWeapons(dt);
    updateBullets(dt);
    updateEBullets(dt);
    updateStrikes(dt);
    updatePoolsAndHazards(dt);
    updatePickups(dt);
    updateFX(dt);
    updateSchedule();
    if (bosses.length && bosses[0] && !bosses[0].hidden) lastBossFrac = clamp(bosses[0].hp / bosses[0].maxHp, 0, 1);
    // v4.0: 보스 아레나 밖으로 나가지 못하도록 보스 위치 고정
    if (arena) { for (let i = 0; i < bosses.length; i++) { const b = bosses[i]; if (b.dead) continue; const bx = b.x - arena.x, by = b.y - arena.y, bd = Math.hypot(bx, by); const lim = arena.r - b.r * 0.15; if (bd > lim) { const k = lim / bd; b.x = arena.x + bx * k; b.y = arena.y + by * k; } } }
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    if (flashT > 0) flashT -= dt;
    if (stageCleared) { clearTimer -= dt; if (clearTimer <= 0) endRun('clear'); }
  }

  /* ---------- headless simulation (balance) ---------- */
  function autoMove() {
    let fx = 0, fy = 0;
    const lowHp = player.hp < player.maxHp * 0.45; const repW = lowHp ? 1.35 : 1; const attW = lowHp ? 0.45 : 1;
    let nearD = 1e9, nx = 0, ny = 0;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]; if (e.dead) continue;
      const dx = player.x - e.x, dy = player.y - e.y; const d = Math.hypot(dx, dy) || 1;
      if (d < nearD) { nearD = d; nx = e.x; ny = e.y; }
      const rr0 = e.boss ? 185 : 178;
      if (d < rr0) { const w = (rr0 - d) / rr0 * repW * (e.boss ? 1.3 : 1); fx += dx / d * w * 2.0; fy += dy / d * w * 2.0; }
      if (e.fuseT > 0 && d < 120) { fx += dx / d * 2.6; fy += dy / d * 2.6; }
    }
    // ebullets: trajectory aware dodge
    for (let i = 0; i < ebullets.length; i++) {
      const b = ebullets[i];
      for (let k = 0; k < 2; k++) {
        const px = b.x + b.vx * 0.22 * k, py = b.y + b.vy * 0.22 * k;
        const dx = player.x - px, dy = player.y - py; const d2 = dx * dx + dy * dy;
        if (d2 < 62 * 62) { const d = Math.sqrt(d2) || 1; const w = (62 - d) / 62 * (k ? 2.2 : 2.8); fx += dx / d * w; fy += dy / d * w; }
      }
    }
    for (let i = 0; i < hazardPools.length; i++) { const h = hazardPools[i]; const dx = player.x - h.x, dy = player.y - h.y; const d2 = dx * dx + dy * dy; if (d2 < (h.r + 30) * (h.r + 30)) { const d = Math.sqrt(d2) || 1; fx += dx / d * 2.4; fy += dy / d * 2.4; } }
    for (let i = 0; i < pools.length; i++) { const h = pools[i]; if (h.kind !== 'inferno') continue; const dx = player.x - h.x, dy = player.y - h.y; const d2 = dx * dx + dy * dy; if (d2 < (h.r * 0.8) * (h.r * 0.8)) { const d = Math.sqrt(d2) || 1; fx += dx / d * 1.4; fy += dy / d * 1.4; } }
    for (let i = 0; i < strikes.length; i++) { const st2 = strikes[i]; if (st2.kind === 'pod') continue; const dx = player.x - st2.x, dy = player.y - st2.y; const d2 = dx * dx + dy * dy; if (d2 < (st2.r + 14) * (st2.r + 14)) { const d = Math.sqrt(d2) || 1; fx += dx / d * 3.0; fy += dy / d * 3.0; } }
    for (let i = 0; i < bosses.length; i++) {
      const b = bosses[i]; if (b.dead) continue;
      const dx = player.x - b.x, dy = player.y - b.y; const dd = Math.hypot(dx, dy) || 1;
      if (b.phase === 'tele' || b.phase === 'dash') { const ca = Math.cos(b.teleAng), sa = Math.sin(b.teleAng); const proj = dx * ca + dy * sa; const perp = -dx * sa + dy * ca; if (proj > -60 && proj < 460 && Math.abs(perp) < 84) { const sgn = perp >= 0 ? 1 : -1; fx += -sa * sgn * 3.0; fy += ca * sgn * 3.0; } }
      if (b.phase === 'lasers' && b.lasers) { for (let k = 0; k < b.lasers.n; k++) { const a2 = b.lasers.ang + k * Math.PI / 2; const ca = Math.cos(a2), sa = Math.sin(a2); const proj = dx * ca + dy * sa; const perp = -dx * sa + dy * ca; if (proj > 0 && proj < 560 && Math.abs(perp) < 76) { const sgn = perp >= 0 ? 1 : -1; fx += -sa * sgn * 3.0; fy += ca * sgn * 3.0; } } }
      if (b.phase === 'cast' && b.castAct) {
        const id = b.castAct.id;
        if (id === 'cross' || id === 'sniper') {
          const a0 = b.castAng || 0; const n = id === 'cross' ? 4 : 1;
          for (let k = 0; k < n; k++) { const a2 = a0 + k * Math.PI / 2; const ca = Math.cos(a2), sa = Math.sin(a2); const proj = dx * ca + dy * sa; const perp = -dx * sa + dy * ca; if (proj > -20 && proj < 620 && Math.abs(perp) < 70) { const sgn = perp >= 0 ? 1 : -1; fx += -sa * sgn * 3.2; fy += ca * sgn * 3.2; } }
        } else if (id === 'nova' || id === 'blink' || id === 'drain' || id === 'pools') {
          if (dd < b.r + 190) { fx += dx / dd * 2.8; fy += dy / dd * 2.8; }
        }
      }
    }
    let best = null, bd = 260 * 260;
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i]; if (p.kind !== 'xp' && p.kind !== 'box' && p.kind !== 'sup' && p.kind !== 'gold') continue;
      const d2 = dist2(player.x, player.y, p.x, p.y); const wgt = (p.kind === 'box' || p.kind === 'sup') ? 0.7 : 1; const dd = d2 / (wgt * wgt);
      if (dd < bd) { bd = dd; best = p; }
    }
    if (best) { const d = Math.hypot(best.x - player.x, best.y - player.y) || 1; fx += (best.x - player.x) / d * 1.15 * attW; fy += (best.y - player.y) / d * 1.15 * attW; }
    if (nearD > 190 && nearD < 1e8) { const d = Math.hypot(nx - player.x, ny - player.y) || 1; fx += (nx - player.x) / d * 0.85; fy += (ny - player.y) / d * 0.85; }
    else if (nearD < 200) { const d = Math.hypot(nx - player.x, ny - player.y) || 1; fx += -(ny - player.y) / d * 0.55; fy += (nx - player.x) / d * 0.55; }
    const rr = Math.hypot(player.x, player.y); if (rr > 420) { fx += -player.x / rr * 1.2; fy += -player.y / rr * 1.2; }
    const l = Math.hypot(fx, fy);
    if (l > 0.05) { input.active = true; input.kx = 46 * (fx / l) * Math.min(1, l); input.ky = 46 * (fy / l) * Math.min(1, l); input.mag = Math.min(1, l); }
    else { input.active = false; input.mag = 0; input.kx = 0; input.ky = 0; }
  }
  function simulate(stageN, opts) {
    opts = opts || {};
    const oldMeta = Object.assign({}, save.meta), oldHull = save.hulls.sel, oldUnlocked = save.hulls.unlocked.slice(), oldSound = save.set.sound, oldEquip = JSON.parse(JSON.stringify(save.equip.equipped));
    const oldMastery = save.mastery, oldDrones = JSON.parse(JSON.stringify(save.drones));
    const oldTime = time;
    simulating = true; simFast = true; time = 0; eid = 0; input.active = false; input.id = null; input.kx = 0; input.ky = 0; input.mag = 0; Sfx.setEnabled(false);
    v2Sim = !!(opts.v2 || opts.drone || opts.relics || opts.awaken || opts.forceHidden || opts.forceRift);
    save.mastery = defMastery();
    if (opts.awaken && D.AWAKEN[opts.awaken]) save.mastery[opts.awaken] = { exp: 2600, lv: 5, awakened: true, on: true };
    save.drones = defDrones();
    if (opts.drone) { save.drones.owned = [{ u: 1, t: opts.drone.type || 'attack', g: opts.drone.grade || 'common', lv: opts.drone.lv || 1 }]; save.drones.equipped = 1; }
    if (opts.meta) { for (const k in DEF_META) save.meta[k] = opts.meta[k] || 0; }
    if (opts.hull) { if (save.hulls.unlocked.indexOf(opts.hull) < 0) save.hulls.unlocked.push(opts.hull); save.hulls.sel = opts.hull; }
    if (opts.gear) { for (const slot in opts.gear) save.equip.equipped[slot] = Object.assign({ u: 0 }, opts.gear[slot]); }
    simPolicy = opts.policy || 'smart';
    /* deterministic RNG per (stage, hull, options) — installed BEFORE startRun so veteran draft & all sim steps are reproducible */
    const origRandom = Math.random;
    (function () { let h = (Math.imul(stageN | 0, 2654435761) ^ 0x9e3779b9) >>> 0; const key = (opts.hull || save.hulls.sel || 'vanguard') + '|' + (opts.policy || 'smart') + '|' + (opts.preset ? opts.preset.join(',') : '') + '|' + (opts.drone ? (opts.drone.type + opts.drone.grade + opts.drone.lv) : '') + '|' + (opts.relics ? opts.relics.join(',') : '') + '|' + (opts.awaken || '') + '|' + (opts.startLevel || 0) + '|' + (opts.seed || 0); for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 2246822507) >>> 0; let s = (h || 1) >>> 0; Math.random = function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
    startRun(stageN);
    if (opts.startLevel) { level = opts.startLevel; xpNeed = xpNeedFor(level); }
    if (opts.preset) {
      for (const pstr of opts.preset) {
        const a = pstr.split(':');
        if (a[0] === 'evo') { const ev = D.EVO_MAP[a[1]]; if (ev) { delete weapons[ev.base]; weapons[a[1]] = { id: a[1], lv: 6, evolved: true, t: 0.1, st: {} }; } }
        else if (a[0] === 'w') { if (D.WEAPON_MAP[a[1]]) weapons[a[1]] = { id: a[1], lv: +a[2] || 1, evolved: false, t: 0.1, st: {} }; }
        else if (a[0] === 'p') { if (D.PASSIVE_MAP[a[1]]) passives[a[1]] = +a[2] || 1; }
        else if (a[0] === 'divide') { weapons['divide'] = { id: 'divide', lv: 7, evolved: true, mythic: true, t: 0.1, st: {} }; }
      }
      recompute(); player.hp = player.maxHp;
    }
    if (opts.relics && opts.relics.length) { for (const rid of opts.relics) if (D.RELIC_MAP[rid] && runRelics.indexOf(rid) < 0) runRelics.push(rid); recompute(); player.hp = player.maxHp; }
    if (opts.forceHidden) spawnRandomHidden(opts.forceHidden);
    const maxT = opts.maxTime || (stageN > 100 ? 1800 : 420);
    const dt = 1 / 60; let steps = 0; let result = 'timeout'; const t0 = performance.now(); let maxEnemies = 0;
    let reachedStage = stageN; let reachedWave = 0;
    while (steps < maxT * 60) {
      steps++;
      autoMove();
      update(dt);
      if (enemies.length > maxEnemies) maxEnemies = enemies.length;
      if (stage > reachedStage) { reachedStage = stage; reachedWave = stage - 100; if (opts.stopStage && stage >= opts.stopStage) { result = 'alive'; break; } }
      if (mode === 'clear') { result = 'clear'; break; }
      if (mode === 'gameover') { result = 'dead'; break; }
      if (player.hp <= 0) { result = 'dead'; break; }
    }
    Math.random = origRandom;
    if (result === 'clear' && stageN <= 100) { runGold += Math.round(18 + stageN * 2.2); runCores += (stageN % 10 === 0 ? 5 : stageN % 5 === 0 ? 2 : 1); }
    const out = { stage: stageN, result: result, endStage: stage, time: Math.round(stageTime), totalTime: Math.round(runTime), kills: kills, level: level, gold: Math.floor(runGold), cores: Math.floor(runCores), evos: simLog.evos.slice(), hp: Math.round(player.hp), maxHp: player.maxHp, weapons: Object.keys(weapons).map(id => id + ':' + weapons[id].lv), passives: Object.keys(passives).map(id => id + ':' + passives[id]), ms: Math.round(performance.now() - t0), maxEnemies: maxEnemies, hidden: hiddenStage, wave: reachedWave, hits: simLog.hits.slice(-8), relics: runRelics.slice(), v2: Object.assign({}, v2Log), firstLv: firstLvT, feverCount: runFeverCount, comboMax: comboMax };
    save.meta = oldMeta; save.hulls.sel = oldHull; save.hulls.unlocked = oldUnlocked; save.set.sound = oldSound; save.equip.equipped = oldEquip;
    save.mastery = oldMastery; save.drones = oldDrones;
    simulating = false; simFast = false; simPolicy = 'smart'; v2Sim = false; time = oldTime; Sfx.setEnabled(oldSound);
    pendingRelic = false; inRift = false; riftSnap = null; riftPortal = null; compDrone = null; droneBarrier = 0;
    return out;
  }

  /* ================= v2 SYSTEMS: 7 added contents ================= */
  /* ---------- shared helpers ---------- */
  function recordHidden(id) { if (simulating || devRun) return; if (D.HIDDEN_MAP[id] && !save.codex.hidden[id]) { save.codex.hidden[id] = true; persist('codex'); } }
  function recordRelic(id) { if (simulating || devRun) return; if (D.RELIC_MAP[id] && !save.codex.relics[id]) { save.codex.relics[id] = true; persist('codex'); } }
  function recordWeaponCodex() {
    if (simulating || devRun) return;
    let ch = false;
    for (const id in weapons) { const wid = D.EVO_MAP[id] ? D.EVO_MAP[id].base : id; if (D.WEAPON_MAP[wid] && !save.codex.weapons[wid]) { save.codex.weapons[wid] = true; ch = true; } }
    for (const id in passives) { if (D.PASSIVE_MAP[id] && !save.codex.passives[id]) { save.codex.passives[id] = true; ch = true; } }
    if (ch) persist('codex');
  }

  /* ---------- ③ forbidden relics ---------- */
  function relicMods() {
    const r = {}; for (const k of D.RELIC_FIELDS) r[k] = 0;
    for (const id of runRelics) { const R = D.RELIC_MAP[id]; if (!R) continue; for (const k in R.mods) r[k] = (r[k] || 0) + R.mods[k]; }
    return r;
  }
  function queueRelicOffer() {
    if (!v2Active()) return;
    if (runRelics.length >= D.RELICS.length) return;
    if (simulating) { if (v2Sim && runRelics.length < 4) { const pool = D.RELICS.filter(function (r) { return runRelics.indexOf(r.id) < 0; }); if (pool.length) { takeRelic(pick(pool).id); v2Log.relics++; } } return; }
    pendingRelic = true;
  }
  function offerRelic(forceId) {
    const pool = D.RELICS.filter(function (r) { return runRelics.indexOf(r.id) < 0 && (!forceId || r.id === forceId); });
    if (!pool.length) { pendingRelic = false; return false; }
    relicOffers = [];
    if (forceId) relicOffers.push(forceId);
    else { const n = Math.min(D.RELIC_MAX_OFFER, pool.length); const c = pool.slice(); for (let i = 0; i < n; i++) { const k = randi(0, c.length - 1); relicOffers.push(c[k].id); c.splice(k, 1); } }
    pendingRelic = false;
    mode = 'relic';
    renderRelicOffer();
    $('relicO').classList.remove('hidden');
    Sfx.play('relic');
    return true;
  }
  function renderRelicOffer() {
    let h = '';
    relicOffers.forEach(function (id) {
      const r = D.RELIC_MAP[id]; if (!r) return;
      h += '<button class="relic-card" data-relic="' + id + '" style="--c:' + r.color + '"><div class="card-ico">' + svg(r.icon) + '</div><div class="card-body"><div class="card-top"><span class="card-name">' + r.name + '</span><span class="card-tag">금단의 유물</span></div><div class="rc-buff">▲ ' + r.buff + '</div><div class="rc-risk">▼ ' + r.risk + '</div><div class="rc-desc">' + r.desc + '</div></div></button>';
    });
    $('relicCards').innerHTML = h;
  }
  function closeRelicOverlay() { $('relicO').classList.add('hidden'); relicOffers = []; if (mode === 'relic') mode = 'playing'; }
  function takeRelic(id) {
    const r = D.RELIC_MAP[id]; if (!r || runRelics.indexOf(id) >= 0) return false;
    runRelics.push(id);
    recordRelic(id);
    recompute();
    slotsDirty = true; if (!simulating) refreshSlots();
    closeRelicOverlay();
    if (!simulating) {
      showBanner({ cls: 'relic', title: svg('relic') + ' 금단의 유물 — ' + r.name, sub: '▲ ' + r.buff + '   ▼ ' + r.risk, dur: 2.4 });
      toast('금단의 유물 획득: ' + r.name); flashScreen(r.color, 0.25); shake = Math.max(shake, 5);
    }
    return true;
  }
  function declineRelic() {
    closeRelicOverlay();
    if (!simulating) { Sfx.play('click'); toast('금단의 유물을 거절했다'); }
  }

  /* ---------- ① random hidden boss ---------- */
  function spawnRandomHidden(forceId) {
    if (rhbSpawned) return null;
    const def = forceId ? D.RHIDDEN_MAP[forceId] : pick(D.RHIDDEN);
    if (!def) return null;
    rhbSpawned = true; rhbScheduled = true; rhbCount++; if (simulating) v2Log.rhb++;
    const sp = stageParams();
    const baseHp = 2300 * bossHpScale(Math.min(stage, 100)) * 1.02 * (st.bossHpMul || 1);
    const R = Math.max(viewW, viewH) * 0.62 + 60;
    const ang0 = rand(0, TAU);
    const e = {
      id: ++eid, type: 'boss', def: D.ETYPES.tank, ai: 'boss', sprKey: 'boss', boss: true, bossType: 'rhidden', kind: def.kind, rhidden: true, rhbId: def.id,
      bossName: def.name, hint: def.hint, sectorIdx: sectorIdxOf(stage), bossBoxKey: 'rhidden:' + def.id, twin: false,
      x: player.x + Math.cos(ang0) * R, y: player.y + Math.sin(ang0) * R, kx: 0, ky: 0, ang: 0, flash: 0, seed: rand(0, 10),
      spinT: 0, animT: 0, dead: false, elite: false, scale: 1.5, r: 46 * 1.5, spawnT: 0.45,
      hp: Math.round(baseHp), maxHp: Math.round(baseHp), speed: 52 * sp.spd, dmg: 14 * sp.dmg, xp: 0, goldChance: 0,
      phase: 'move', teleT: 0, castT: 0, castDur: 0.4, castAct: null, castAng: 0, teleAng: 0, dashT: 0, dashLeft: 0, dashSpeed: 520, dashDur: 0.42,
      acts: def.acts.map(function (a) { return Object.assign({}, a, { t: (a.t || 2) + rand(0, 1.4) }); }),
      shieldHp: 0, shieldT: 0, enraged: false, phaseLevel: 1, lasers: null, drain: null, spiral: null, atkCd: 0, tint: def.tint,
      fireCd: 0, burnT: 0, burnDps: 0, burnAcc: 0, chill: 0, stun: 0, varIdx: 0, var: null, var_: null
    };
    enemies.push(e); bosses.push(e);
    if (!simulating && !devRun) { if (!save.codex.bosses['rhidden:' + def.id]) { save.codex.bosses['rhidden:' + def.id] = true; persist('codex'); } }
    glitchT = Math.max(glitchT, 0.35); flashScreen(def.color, 0.35); shake = Math.max(shake, 14);
    addRing(player.x, player.y, 60, 460, 0.7, def.color, 5); addRing(e.x, e.y, 30, 220, 0.6, '#ffffff', 3);
    if (!simulating) {
      showBanner({ cls: 'rhboss', title: svg('skull') + ' 차원 난입 — ' + def.name, sub: '랜덤 히든 보스 · ' + def.en, hint: def.hint + ' — 격파 시 희귀+ 장비 확정!', dur: 3.8 });
      Sfx.play('void'); Sfx.play('siren');
    }
    return e;
  }
  function onRandomHiddenKilled(e) {
    const def = D.RHIDDEN_MAP[e.rhbId] || D.RHIDDEN[0];
    runBossKills++;
    addUlt(25);
    const g = Math.round(28 + stage * 1.4), c = 4;
    runGold += g; runCores += c;
    addRing(e.x, e.y, 30, e.r * 3.4, 0.7, def.color, 5); addRing(e.x, e.y, e.r * 0.3, e.r * 2.4, 0.18, '#ffffff', 4); addRing(e.x, e.y, e.r * 1.5, e.r * 4.8, 0.95, def.color, 2.2);
    if (simFast) burst(e.x, e.y, def.color, 30, 380); else { burst(e.x, e.y, def.color, 30, 380); burst(e.x, e.y, '#ffffff', 10, 300); }
    flashScreen(def.color, 0.28); shake = Math.max(shake, 14); if (!simulating) hitStop = Math.max(hitStop, 0.05); Sfx.play('explode');
    dropGems(e.x, e.y, 10, true);
    if (devRun) {
      if (!simulating) showBanner({ cls: 'sm', title: '[DEV] ' + def.name + ' 격파', sub: '샌드박스 — 보상 · 도감 · 장비 비적용', dur: 1.8 });
      const ad = bosses.filter(function (b) { return b !== e && !b.dead; }); if (ad.length === 0) bosses.length = 0;
      return;
    }
    const first = !save.codex.bosses['rhidden:' + def.id + ':defeated'];
    if (!simulating) {
      if (first) { save.codex.bosses['rhidden:' + def.id + ':defeated'] = true; persist('codex'); }
      recordHidden(def.trace);
      const gr = rollGrade([0, 55, 33, 12]); grantEquip(null, gr);
      if (Math.random() < D.DRONE_DROP.rhboss.chance) grantDroneDrop('rhboss');
      if (Math.random() < 0.35 && runRelics.length < D.RELICS.length) pendingRelic = true;
      showBanner({ cls: 'rhboss', title: svg('star') + ' 히든 보스 격파!', sub: def.name + ' — 희귀+ 장비 확정 · 코어 +' + c + ' · 골드 +' + g, hint: first ? '통합 도감에 기록되었다' : '다시 쓰러뜨렸다', dur: 2.6 });
      Sfx.play('evolve');
    }
    const alive = bosses.filter(function (b) { return b !== e && !b.dead; });
    if (alive.length === 0) bosses.length = 0;
  }

  /* ---------- ④ secret supply capsule ---------- */
  function spawnCapsule(rarity, fx, fy) {
    if (enemies.length >= 430) return null;
    if (!D.CAPSULE_MAP[rarity]) rarity = rollGrade(D.CAPSULE_WEIGHTS);
    const R = D.CAPSULE_MAP[rarity];
    let x = fx, y = fy;
    if (x === undefined) {
      let best = null, bestScore = -1e18;
      for (let i = 0; i < 12; i++) {
        const a = rand(0, TAU), d = rand(135, 215);
        const nx = player.x + Math.cos(a) * d, ny = player.y + Math.sin(a) * d;
        let minD = 420;
        for (let k = 0; k < enemies.length; k++) { const en = enemies[k]; if (en.dead || en.capsule) continue; const dd = hyp(en.x - nx, en.y - ny); if (dd < minD) minD = dd; }
        const sc = minD - hyp(nx, ny) * 0.08 + rand(0, 26);
        if (sc > bestScore) { bestScore = sc; best = { x: nx, y: ny }; }
      }
      x = best.x; y = best.y;
    }
    const hp = Math.max(12, Math.round((16 + stage * 2.4) * R.hpMul));
    const e = {
      id: ++eid, type: 'capsule', capsule: true, rarity: rarity, def: { col: R.color }, ai: 'static', sprKey: 'capsule',
      x: x, y: y, kx: 0, ky: 0, ang: 0, flash: 0, atkCd: 999, fireCd: 999, dead: false, elite: false, boss: false, scale: 1, r: 21 + (D.CAPSULE_IDX[rarity] || 0) * 2.5,
      seed: rand(0, 10), spinT: rand(0, 6), spawnT: 0.3, varIdx: 0, var: null, hp: hp, maxHp: hp, capT: R.time, capMax: R.time, speed: 0, dmg: 0, xp: 0, goldChance: 0, shieldHp: 0
    };
    enemies.push(e);
    if (simulating) v2Log.capsules++;
    addRing(x, y, 10, 90, 0.5, R.color, 3); burst(x, y, R.color, 14, 240);
    if (!simulating) {
      showBanner({ cls: 'sm', title: '비밀 보급 캡슐 낙하!', sub: R.name + ' — ' + R.time + '초 안에 파괴하라', dur: 1.9 });
      Sfx.play('capsule');
    }
    return e;
  }
  function onCapsuleDestroyed(e) {
    const idx = D.CAPSULE_IDX[e.rarity] || 0, R = D.CAPSULE_RARITIES[idx];
    burst(e.x, e.y, R.color, 22, 320); addRing(e.x, e.y, 14, 120 + idx * 30, 0.5, R.color, 4); flashScreen(R.color, 0.15); shake = Math.max(shake, 8); Sfx.play('capsule'); Sfx.play('explode');
    if (simulating) { v2Log.capsuleKills++; runGold += Math.round(R.gold + stage * R.goldPerStage); runCores += R.cores; return; }
    if (devRun) { showBanner({ cls: 'sm', title: '[DEV] ' + R.name + ' 파괴', sub: '샌드박스 — 보상 · 도감 비적용', dur: 1.6 }); return; }
    recordHidden('supply_capsule');
    const g = Math.round(R.gold + stage * R.goldPerStage); runGold += g; runCores += R.cores;
    let msg = '골드 +' + g + (R.cores ? ' · 코어 +' + R.cores : '');
    if (R.equipChance && Math.random() < R.equipChance) { const gr = rollGrade(R.equipW); const it = grantEquip(null, gr); if (it) msg += ' · ' + D.EQUIP_GRADE_MAP[gr].name + ' ' + D.EQUIP_SERIES_MAP[it.s].name; }
    if (Math.random() < R.droneChance) { const dd = grantDroneDrop('capsule', R.droneMin); if (dd) msg += ' · 드론 ' + droneDisplayName(dd); }
    if (Math.random() < R.relicChance && runRelics.length < D.RELICS.length) pendingRelic = true;
    showBanner({ cls: 'sm', title: R.name + ' 파괴!', sub: msg, dur: 2.0 });
    toast('보급 캡슐: ' + msg);
  }
  function onCapsuleExpire(e) {
    const R = D.CAPSULE_MAP[e.rarity] || D.CAPSULE_RARITIES[0];
    burst(e.x, e.y, R.color, 12, 180); addRing(e.x, e.y, 40, 6, 0.35, R.color, 2.5);
    if (!simulating) { Sfx.play('warp'); toast(R.name + ' 소멸 — 시간 초과'); }
  }

  /* ---------- ② companion combat drone ---------- */
  function droneDisplayName(d) { const T = D.DRONE_TYPE_MAP[d.t], G = D.DRONE_GRADE_MAP[d.g]; return (G ? G.name : '') + ' ' + (T ? T.name : d.t) + (d.lv > 1 ? ' Lv.' + d.lv : ''); }
  function equippedDroneDef() { const dr = save.drones; if (!dr || dr.equipped == null) return null; for (const o of dr.owned) if (o.u === dr.equipped) return o; return null; }
  function initCompanion() {
    droneBarrier = 0;
    const d = equippedDroneDef();
    if (!d || (simulating && !v2Sim)) { compDrone = null; return; }
    compDrone = { uid: d.u, type: d.t, grade: d.g, lv: d.lv, x: player.x - 26, y: player.y + 24, ang: 0, t: 0, fireT: 0.5, pulseT: 1.5, healT: 1.2, goldT: 2.5, fired: 0, pulses: 0, healed: 0, collected: 0 };
  }
  function updateCompanion(dt) {
    const c = compDrone; if (!c) return;
    const mu = D.DRONE_GRADE_MAP[c.grade].mul, gi = D.DRONE_GRADE_IDX[c.grade] || 0;
    c.t += dt;
    const ta = player.face + Math.PI + 0.62;
    const tx = player.x + Math.cos(ta) * 42, ty = player.y + Math.sin(ta) * 42;
    const k = 1 - Math.pow(0.0006, dt);
    c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.ang = Math.atan2(player.y - c.y, player.x - c.x);
    if (c.type === 'attack') {
      c.fireT -= dt;
      if (c.fireT <= 0) {
        const e = nearestEnemy(c.x, c.y, 430);
        if (!e) { c.fireT = 0.18; return; }
        const T = D.DRONE_TUNE.attack;
        c.fireT = T.interval[gi] / (1 + (c.lv - 1) * 0.04);
        const dmg = (T.dmg + T.dmgLv * (c.lv - 1)) * mu;
        const a = Math.atan2(e.y - c.y, e.x - c.x);
        addBullet({ x: c.x, y: c.y, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, speed: 460, homing: 6.5, target: e, dmg: dmg, r: 4.5, kind: 'homing', life: 1.5, knock: 35, ang: a });
        c.fired++;
        if (!simulating) Sfx.play('shoot');
      }
    } else if (c.type === 'defense') {
      c.pulseT -= dt;
      if (c.pulseT <= 0) {
        const T = D.DRONE_TUNE.defense; c.pulseT = T.interval[gi] / (1 + (c.lv - 1) * 0.03);
        const R = T.radius[gi] + (c.lv - 1) * 4;
        addRing(player.x, player.y, 16, R, 0.45, '#5fd8ff', 3.5); pulses.push({ x: player.x, y: player.y, r: 16, maxR: R, t: 0.4, maxT: 0.4, color: '#5fd8ff', w: 3 });
        for (let i = ebullets.length - 1; i >= 0; i--) { const b = ebullets[i]; if (dist2(b.x, b.y, player.x, player.y) < (R + 8) * (R + 8)) ebullets.splice(i, 1); }
        droneBarrier = Math.min(2, droneBarrier + T.barrier);
        c.pulses++;
        if (!simulating) Sfx.play('warp');
      }
    } else if (c.type === 'heal') {
      c.healT -= dt;
      if (c.healT <= 0) {
        const T = D.DRONE_TUNE.heal; c.healT = T.interval[gi] / (1 + (c.lv - 1) * 0.03);
        const amt = (player.maxHp * T.pct + T.flat * c.lv) * mu * (st.healMul || 1);
        if (player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + amt); addRing(player.x, player.y, 12, 64, 0.4, '#5dff9a', 2.5); c.healed++; if (!simulating) Sfx.play('heal'); }
      }
    } else if (c.type === 'collect') {
      c.goldT -= dt;
      if (c.goldT <= 0) {
        const T = D.DRONE_TUNE.collect; c.goldT = T.interval / (1 + (c.lv - 1) * 0.03);
        const g = T.gold[gi] + Math.floor((c.lv - 1) / 2);
        runGold += g; c.collected += g;
      }
    }
  }
  function grantDroneDrop(source, minGrade) {
    if (devRun || simulating) return null;
    const cfg = D.DRONE_DROP[source] || D.DRONE_DROP.capsule;
    const w = cfg.w.slice(); const mg = minGrade || 0;
    for (let i = 0; i < mg && i < w.length; i++) w[i] = 0;
    if (!w.some(function (x) { return x > 0; })) w[w.length - 1] = 1;
    const grade = rollGrade(w);
    const type = pick(D.DRONE_TYPES).id; const gi = D.DRONE_GRADE_IDX[grade];
    let d = save.drones.owned.find(function (x) { return x.t === type && x.g === grade; });
    let dup = false;
    if (d) { dup = true; if (d.lv < D.DRONE_LEVEL_MAX) d.lv++; }
    else { d = { u: save.drones.uid++, t: type, g: grade, lv: 1 }; save.drones.owned.push(d); if (save.drones.owned.length > 60) save.drones.owned.length = 60; }
    if (save.drones.equipped == null) save.drones.equipped = d.u;
    save.codex.drones[type + '|' + grade] = true;
    persist('drones'); persist('codex');
    toast((dup ? '드론 중복 조각 → ' : '드론 획득: ') + droneDisplayName(d));
    Sfx.play(gi >= 2 ? 'evolve' : 'box');
    return d;
  }
  function equipDrone(u) {
    const d = save.drones.owned.find(function (x) { return x.u === u; }); if (!d) return;
    save.drones.equipped = (save.drones.equipped === u) ? null : u;
    persist('drones'); Sfx.play('click'); drMsg = save.drones.equipped ? ('장착: ' + droneDisplayName(d)) : '드론 해제'; toast(save.drones.equipped ? '드론 장착: ' + droneDisplayName(d) : '드론 해제');
    renderDroneSheet(); refreshLobby();
  }
  function levelDrone(u) {
    const d = save.drones.owned.find(function (x) { return x.u === u; }); if (!d) return false;
    if (d.lv >= D.DRONE_LEVEL_MAX) { Sfx.play('deny'); drMsg = '이미 최대 레벨입니다'; renderDroneSheet(); return false; }
    const cost = D.droneUpCost(d.lv, D.DRONE_GRADE_IDX[d.g]);
    if (save.gold < cost) { Sfx.play('deny'); drMsg = '골드가 부족합니다 (' + fmt(cost) + ' G 필요)'; renderDroneSheet(); return false; }
    save.gold -= cost; d.lv++; persist('gold'); persist('drones'); Sfx.play('buy');
    drMsg = droneDisplayName(d) + ' 강화! (-' + fmt(cost) + ' G)'; renderDroneSheet(); refreshLobby(); return true;
  }
  function renderDroneSheet() {
    const ge = $('drGold'); if (ge) ge.textContent = fmt(save.gold);
    const eqEl = $('drEquipped'); if (eqEl) {
      const d = equippedDroneDef();
      if (d) { const T = D.DRONE_TYPE_MAP[d.t], G = D.DRONE_GRADE_MAP[d.g]; eqEl.innerHTML = '<div class="drone-card eq" style="--dc:' + G.color + '"><div class="drone-ico" style="color:' + T.color + '">' + svg(T.icon) + '</div><div class="drone-mid"><div class="drone-name">' + droneDisplayName(d) + ' <span class="drone-lv">동반 중</span></div><div class="drone-desc">' + T.desc + '</div></div></div>'; }
      else eqEl.innerHTML = '<div class="drone-eqbox">동반 중인 드론이 없습니다 — 보유 드론을 탭해 장착하세요 (한 번에 1기)</div>';
    }
    const list = $('drList'); if (!list) return;
    const owned = save.drones.owned.slice().sort(function (a, b) { return (D.DRONE_GRADE_IDX[b.g] - D.DRONE_GRADE_IDX[a.g]) || (b.lv - a.lv); });
    if (!owned.length) { list.innerHTML = '<div class="eq-empty">보유 드론이 없습니다.<br>랜덤 히든 보스 · 비밀 보급 캡슐 · 차원 균열 · 보스 상자에서 획득하세요.</div>'; }
    else {
      let h = '';
      for (const d of owned) {
        const T = D.DRONE_TYPE_MAP[d.t], G = D.DRONE_GRADE_MAP[d.g]; const gi = D.DRONE_GRADE_IDX[d.g];
        const eq = save.drones.equipped === d.u; const cost = D.droneUpCost(d.lv, gi); const can = d.lv < D.DRONE_LEVEL_MAX && save.gold >= cost;
        h += '<div class="drone-card ' + (eq ? 'eq' : '') + '" style="--dc:' + G.color + '"><div class="drone-ico" style="color:' + T.color + '">' + svg(T.icon) + '</div><div class="drone-mid"><div class="drone-name">' + G.name + ' ' + T.name + ' <span class="drone-lv">' + T.role + ' · Lv.' + d.lv + '/' + D.DRONE_LEVEL_MAX + '</span></div><div class="drone-desc">' + T.desc + '</div></div><div class="drone-act"><button class="' + (eq ? 'on' : '') + '" data-deq="' + d.u + '">' + (eq ? '장착중' : '장착') + '</button>' + (d.lv < D.DRONE_LEVEL_MAX ? '<button class="up" data-dup="' + d.u + '" ' + (can ? '' : 'disabled') + '>' + fmt(cost) + ' G 강화</button>' : '<button disabled>MAX</button>') + '</div></div>';
      }
      list.innerHTML = h;
    }
    const msg = $('drMsg'); if (msg) msg.textContent = drMsg || '';
  }

  /* ---------- ⑤ hull mastery & awakening ---------- */
  function masteryLvFor(exp) { const th = D.MASTERY_DEF.exp; let lv = 1; for (let i = 0; i < th.length; i++) if (exp >= th[i]) lv = i + 1; return Math.min(D.MASTERY_DEF.maxLv, lv); }
  function masteryPct(m) { if (!m) return 0; const lv = masteryLvFor(m.exp); if (lv >= D.MASTERY_DEF.maxLv) return 100; const a = D.MASTERY_DEF.exp[lv - 1], b = D.MASTERY_DEF.exp[lv]; return clamp(Math.round((m.exp - a) / Math.max(1, b - a) * 100), 0, 100); }
  function awakenActive(hull) { if (!hull || hull.admin) return null; const m = save.mastery && save.mastery[hull.id]; if (!m || !m.awakened || m.on === false) return null; return D.AWAKEN[hull.id] || null; }
  function masteryGainFor(result) { if (devRun || simulating) return 0; return Math.max(0, Math.floor(kills * 1 + ((result === 'clear' || hiddenDefeated || result === 'mythic') ? 150 : 0) + runTime * 0.5)); }
  function addMastery(hullId, exp) {
    if (simulating || devRun) return { gain: 0, lv: 1, lvUp: false, awakenedNow: false };
    if (!hullId || hullId === 'admin' || !D.AWAKEN[hullId]) return { gain: 0, lv: 1, lvUp: false, awakenedNow: false };
    const m = save.mastery[hullId] || (save.mastery[hullId] = { exp: 0, lv: 1, awakened: false, on: true });
    const before = m.lv, wasAw = m.awakened;
    m.exp = Math.min(1e7, Math.max(0, (m.exp || 0) + Math.max(0, exp | 0)));
    m.lv = masteryLvFor(m.exp);
    let awakenedNow = false;
    if (m.lv >= D.MASTERY_DEF.awakenLv && !m.awakened) { m.awakened = true; m.on = true; awakenedNow = true; recordHidden('awaken_core'); }
    persist('mastery');
    return { gain: Math.max(0, exp | 0), lv: m.lv, lvUp: m.lv > before, awakenedNow: awakenedNow, wasAwakened: wasAw };
  }
  function toggleAwaken(hullId) {
    const m = save.mastery[hullId]; if (!m || !m.awakened) { Sfx.play('deny'); return; }
    m.on = !m.on; persist('mastery'); recompute(); refreshLobby(); Sfx.play('click');
    toast(D.HULL_MAP[hullId].name + ' 각성 ' + (m.on ? 'ON' : 'OFF'));
  }
  function masteryInfo(hullId) {
    const m = save.mastery[hullId] || { exp: 0, lv: 1, awakened: false, on: true };
    const lv = masteryLvFor(m.exp); const next = lv >= D.MASTERY_DEF.maxLv ? null : D.MASTERY_DEF.exp[lv];
    return { exp: m.exp, lv: lv, next: next, pct: masteryPct(m), awakened: !!m.awakened, on: m.on !== false, active: !!awakenActive(D.HULL_MAP[hullId]) };
  }

  /* ---------- ⑥ dimensional rift ---------- */
  function hideRiftPrompt() { riftPromptOn = false; const el = $('riftPrompt'); if (el) el.classList.add('hidden'); }
  function showRiftPrompt() { if (riftPromptOn) return; riftPromptOn = true; const el = $('riftPrompt'); if (el) el.classList.remove('hidden'); Sfx.play('click'); }
  function dismissRiftPortal() { if (!riftPortal) return; addRing(riftPortal.x, riftPortal.y, 40, 6, 0.35, '#b06bff', 2.5); riftPortal = null; hideRiftPrompt(); Sfx.play('click'); toast('차원 균열 무시'); }
  function spawnRiftPortal() {
    if (riftPortal || inRift || hiddenStage || stage >= 200 || bosses.length || stageCleared) return null;
    let best = null, bestScore = -1e18;
    for (let i = 0; i < 10; i++) {
      const a = rand(0, TAU), d = rand(120, 200);
      const nx = player.x + Math.cos(a) * d, ny = player.y + Math.sin(a) * d;
      let minD = 380;
      for (let k = 0; k < enemies.length; k++) { const en = enemies[k]; if (en.dead || en.capsule) continue; const dd = hyp(en.x - nx, en.y - ny); if (dd < minD) minD = dd; }
      const sc = minD - hyp(nx, ny) * 0.06;
      if (sc > bestScore) { bestScore = sc; best = { x: nx, y: ny }; }
    }
    riftPortal = { x: best.x, y: best.y, t: D.RIFT.life, maxT: D.RIFT.life, seed: rand(0, 10) };
    if (!simulating) {
      showBanner({ cls: 'rift', title: svg('rift') + ' 차원 균열 포털 감지', sub: '포털에 접근해 진입 여부를 선택하라', hint: '진입 시 고난도 웨이브 — 클리어하면 희귀 보상과 무손실 복귀', dur: 2.4 });
      Sfx.play('rift');
    }
    return riftPortal;
  }
  function cloneSt(s) {
    const o = {}; if (!s) return o;
    for (const k in s) {
      const v = s[k];
      if (v instanceof Map) o[k] = new Map(v);
      else if (Array.isArray(v)) o[k] = v.slice();
      else if (v && typeof v === 'object') { try { o[k] = JSON.parse(JSON.stringify(v)); } catch (e) { o[k] = v; } }
      else o[k] = v;
    }
    return o;
  }
  function snapshotRunState() {
    const ws = {};
    for (const id in weapons) { const w = weapons[id]; ws[id] = { id: w.id, lv: w.lv, evolved: !!w.evolved, mythic: !!w.mythic, t: w.t, st: cloneSt(w.st) }; }
    return {
      hp: player.hp, maxHp: player.maxHp,
      weapons: ws, passives: Object.assign({}, passives),
      level: level, xp: xp, xpNeed: xpNeed, pendingLv: pendingLv, rerollsLeft: rerollsLeft,
      stage: stage, stageTime: stageTime,
      bosses: bosses.slice(), pickups: pickups.slice(), bossWarned: bossWarned, bossSpawned: bossSpawned, elite1: elite1, elite2: elite2,
      eventT: eventT, spawnT: spawnT, treasureT: treasureT, fieldDropT: fieldDropT, weatherT: weatherT,
      stageCleared: stageCleared, clearTimer: clearTimer, playerChill: playerChill, surgeT: surgeT,
      gravityT: gravityT, gravityKind: gravityKind, goldRushT: goldRushT, blackoutT: blackoutT, chronoFreeze: chronoFreeze,
      capsuleT: capsuleT, relicT: relicT,
      hiddenDefeated: hiddenDefeated, rhbSpawned: rhbSpawned, rhbScheduled: rhbScheduled
    };
  }
  function spawnRiftGuards(n) {
    const list = SEC.enemies.filter(function (t) { return t !== 'treasure'; });
    for (let i = 0; i < n; i++) {
      const t = pick(list.length ? list : ['tank']);
      const a = rand(0, TAU), R = Math.hypot(viewW, viewH) / 2 * 0.9 + rand(20, 60);
      const e = spawnEnemy(t, player.x + Math.cos(a) * R, player.y + Math.sin(a) * R, { elite: true, hpMul: 1.15 });
      if (e) { e.riftGuard = true; e.r = Math.max(e.r, 22); addRing(e.x, e.y, 20, 120, 0.5, '#c08bff', 3); }
    }
  }
  function enterRift(portal) {
    portal = portal || riftPortal;
    if (inRift || hiddenStage || mode !== 'playing' || (simulating && !v2Sim)) return false;
    if (!portal) return false;
    riftSnap = snapshotRunState();
    inRift = true; riftT = D.RIFT.duration; riftSpawnT = 0.35; riftGuardWave = false;
    hideRiftPrompt(); riftPortal = null;
    enemies.length = 0; ebullets.length = 0; bullets.length = 0; strikes.length = 0; beams.length = 0; arcs.length = 0; pools.length = 0; hazardPools.length = 0; holes.length = 0; bossPulses.length = 0; pulses.length = 0; pickups.length = 0; bosses.length = 0; grid.clear();
    stageCleared = false; clearTimer = 0; bossWarned = true; bossSpawned = true; elite1 = true; elite2 = true;
    spawnRiftGuards(D.RIFT.guards);
    if (simulating) v2Log.rifts++;
    if (!simulating) {
      showBanner({ cls: 'rift', title: svg('rift') + ' 차원 균열 진입', sub: D.RIFT.duration + '초 집중 웨이브 · 수호 엘리트 격파', hint: '완료하면 기존 전투 상태로 무손실 복귀 · 무적 2초', dur: 2.6 });
      Sfx.play('rift'); flashScreen('#b06bff', 0.3); shake = Math.max(shake, 10);
      addRing(player.x, player.y, 20, 420, 0.7, '#b06bff', 5); addRing(player.x, player.y, 10, 260, 0.5, '#5fd8ff', 3);
      const rb = $('riftBar'); if (rb) rb.classList.remove('hidden');
    }
    return true;
  }
  function pickRiftType() { const list = SEC.enemies.filter(function (t) { return t !== 'treasure'; }); return pick(list.length ? list : ['beetle']); }
  function updateRift(dt) {
    riftT -= dt; riftSpawnT -= dt;
    if (riftT > 0) {
      if (riftSpawnT <= 0) {
        riftSpawnT = Math.max(0.32, 0.55 - Math.min(0.2, stage * 0.002));
        if (enemies.length < 170) { const gn = randi(3, 5); for (let i = 0; i < gn; i++) spawnOnRing(pickRiftType(), rand(0, TAU), { hpMul: 1.15 }); }
      }
      if (riftT <= D.RIFT.extraGuardAt && !riftGuardWave) { riftGuardWave = true; spawnRiftGuards(1); }
    } else {
      let aliveG = 0; for (let i = 0; i < enemies.length; i++) if (enemies[i].riftGuard && !enemies[i].dead) aliveG++;
      if (aliveG === 0) clearRift();
    }
    if (!simulating) {
      const rt = $('riftTime'); if (rt) rt.textContent = mmss(Math.max(0, riftT));
      const rg = $('riftGuards'); if (rg) { let ag = 0; for (let i = 0; i < enemies.length; i++) if (enemies[i].riftGuard && !enemies[i].dead) ag++; rg.textContent = '수호 엘리트 ' + ag; }
    }
  }
  function clearRift() {
    if (!inRift) return;
    inRift = false;
    flashScreen('#e6d0ff', 0.3); shake = Math.max(shake, 12);
    addRing(player.x, player.y, 20, 460, 0.8, '#b06bff', 5); burst(player.x, player.y, '#c08bff', 30, 360);
    if (!devRun) {
      const g = Math.round(D.RIFT.rewardGold + stage * D.RIFT.rewardGoldPerStage), c = D.RIFT.rewardCores;
      runGold += g; runCores += c;
      if (simulating) { v2Log.riftClears++; }
      else {
        recordHidden('rift_shard');
        if (Math.random() < D.RIFT.equipChance) { const gr = rollGrade(D.RIFT.equipW); grantEquip(null, gr); }
        if (Math.random() < D.RIFT.droneChance) grantDroneDrop('rift');
        riftClears++;
        showBanner({ cls: 'rift', title: svg('star') + ' 차원 균열 돌파!', sub: '희귀 보상 획득 — 기존 전투로 무손실 복귀', hint: '무적 2초 부여 · 유물 선택 기회', dur: 2.4 });
        Sfx.play('evolve');
      }
    } else if (!simulating) {
      showBanner({ cls: 'rift', title: '[DEV] 차원 균열 돌파', sub: '샌드박스 — 보상 · 도감 비적용', dur: 1.8 });
    }
    exitRiftToSnap(true);
    if (!devRun && !simulating && runRelics.length < D.RELICS.length) pendingRelic = true;
  }
  function exitRiftToSnap(victory) {
    const s = riftSnap; riftSnap = null;
    inRift = false; riftT = 0;
    const rb = $('riftBar'); if (rb) rb.classList.add('hidden');
    enemies.length = 0; ebullets.length = 0; bullets.length = 0; strikes.length = 0; beams.length = 0; arcs.length = 0; pools.length = 0; hazardPools.length = 0; holes.length = 0; bossPulses.length = 0; pulses.length = 0; pickups.length = 0; bosses.length = 0; grid.clear();
    if (!s) return;
    weapons = s.weapons; passives = s.passives;
    level = s.level; xp = s.xp; xpNeed = s.xpNeed; pendingLv = s.pendingLv; rerollsLeft = s.rerollsLeft;
    stage = s.stage; stageTime = s.stageTime;
    bosses.length = 0; for (const b of s.bosses) { if (b) { b.dead = false; enemies.push(b); bosses.push(b); } }
    if (s.pickups && s.pickups.length) for (const p of s.pickups) if (pickups.length < 420) pickups.push(p);
    bossWarned = s.bossWarned; bossSpawned = s.bossSpawned; elite1 = s.elite1; elite2 = s.elite2;
    eventT = s.eventT; spawnT = s.spawnT; treasureT = s.treasureT; fieldDropT = s.fieldDropT; weatherT = s.weatherT;
    stageCleared = s.stageCleared; clearTimer = s.clearTimer; playerChill = s.playerChill; surgeT = s.surgeT;
    gravityT = s.gravityT; gravityKind = s.gravityKind; goldRushT = s.goldRushT; blackoutT = s.blackoutT; chronoFreeze = s.chronoFreeze;
    capsuleT = s.capsuleT; relicT = s.relicT;
    hiddenDefeated = s.hiddenDefeated; rhbSpawned = s.rhbSpawned; rhbScheduled = s.rhbScheduled;
    recompute();
    const hpRatio0 = s.maxHp > 0 ? clamp(s.hp / s.maxHp, 0.01, 1) : 1;
    player.hp = clamp(player.maxHp * hpRatio0, 1, player.maxHp); player.inv = victory ? 2.0 : 0.5;
    slotsDirty = true; if (!simulating) { refreshSlots(); refreshRevivePips(); lastHud = {}; }
  }

  /* ---------- v2 frame update ---------- */
  function updateV2(dt) {
    if (mode !== 'playing' && !simulating) return;
    if (pendingRelic && !inRift) {
      if (simulating) pendingRelic = false;
      else if (!stageCleared && mode === 'playing') { offerRelic(); return; }
    }
    updateCompanion(dt);
    if (inRift) { updateRift(dt); return; }
    if (!v2Active()) return;
    if (!rhbScheduled && !rhbSpawned && stageTime >= 50 && !hiddenStage && stage !== 200 && bosses.length === 0 && !stageCleared) {
      const rate = D.RHIDDEN_RATE;
      if (rhbRoll < rate) { rhbScheduled = true; spawnRandomHidden(); }
    }
    if (!stageCleared && !hiddenStage && stage !== 200) {
      capsuleT -= dt;
      if (capsuleT <= 0) {
        capsuleT = rand(D.CAPSULE_EVERY[0], D.CAPSULE_EVERY[1]);
        if (Math.random() < D.CAPSULE_CHANCE) { let has = false; for (let i = 0; i < enemies.length; i++) if (enemies[i].capsule) { has = true; break; } if (!has) spawnCapsule(rollGrade(D.CAPSULE_WEIGHTS)); }
      }
      relicT -= dt;
      if (relicT <= 0 && runRelics.length < D.RELICS.length) {
        relicT = rand(D.RELIC_TRIGGER.timerEvery[0], D.RELIC_TRIGGER.timerEvery[1]);
        if (Math.random() < D.RELIC_TRIGGER.timerChance) queueRelicOffer();
      }
      if (!riftPortal && stage >= 2 && bosses.length === 0) {
        riftPortalT -= dt;
        if (riftPortalT <= 0) {
          riftPortalT = rand(D.RIFT.every[0], D.RIFT.every[1]);
          if (Math.random() < D.RIFT.chance) { spawnRiftPortal(); if (v2Sim && riftPortal) enterRift(riftPortal); }
        }
      }
    }
    if (riftPortal && !inRift) {
      riftPortal.t -= dt;
      if (riftPortal.t <= 0) { addRing(riftPortal.x, riftPortal.y, 40, 6, 0.4, '#b06bff', 2.5); riftPortal = null; hideRiftPrompt(); if (!simulating) toast('차원 균열 포털이 닫혔다'); }
      else if (!simulating) {
        const d = hyp(player.x - riftPortal.x, player.y - riftPortal.y);
        if (d < D.RIFT.promptDist) { if (!riftPromptOn) showRiftPrompt(); }
        else if (d > D.RIFT.promptDist + 36 && riftPromptOn) hideRiftPrompt();
      }
    }
  }

    /* ================= PART 3: render, UI, systems, loop ================= */

  /* ---------- rendering: background ---------- */
  function drawChrome(g) {
    g.strokeStyle = 'rgba(120,200,255,0.20)'; g.lineWidth = 1.5;
    function corner(x, y, sx, sy) {
      g.beginPath(); g.moveTo(x + sx * 38, y); g.lineTo(x + sx * 14, y); g.lineTo(x, y + sy * 14); g.lineTo(x, y + sy * 38); g.stroke();
    }
    corner(10, 10, 1, 1); corner(W - 10, 10, -1, 1); corner(10, H - 10, 1, -1); corner(W - 10, H - 10, -1, -1);
    g.strokeStyle = 'rgba(120,200,255,0.09)';
    corner(16, 16, 1, 1); corner(W - 16, 16, -1, 1); corner(16, H - 16, 1, -1); corner(W - 16, H - 16, -1, -1);
  }
  let bgLayer = null, bgGlow = null, bgLayerKey = '', gridPat = null, decorPat = null, dustSeeds = null, renderRes = 1;
  function ensureBgCache() {
    const z = viewScale; const key = W + 'x' + H + '|' + SEC.id + '|' + z.toFixed(3) + '|' + renderRes.toFixed(2);
    if (bgLayer && bgLayerKey === key) return;
    bgLayerKey = key; bgLayer = document.createElement('canvas'); bgLayer.width = Math.max(2, Math.round(W)); bgLayer.height = Math.max(2, Math.round(H));
    const c = bgLayer.getContext('2d'); const bgr = c.createLinearGradient(0, 0, 0, H); bgr.addColorStop(0, '#0a1728'); bgr.addColorStop(0.55, '#07111e'); bgr.addColorStop(1, '#040a14');
    c.fillStyle = bgr; c.fillRect(0, 0, W, H);
    // v3: sector ambient glow kept on its own transparent layer so it can sit *over* the deck tile (additive)
    bgGlow = document.createElement('canvas'); bgGlow.width = bgLayer.width; bgGlow.height = bgLayer.height;
    const gc = bgGlow.getContext('2d'); const cr = SEC.center; const rg = gc.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.66);
    rg.addColorStop(0, 'rgba(' + cr[0] + ',' + cr[1] + ',' + cr[2] + ',0.42)'); rg.addColorStop(0.5, 'rgba(' + cr[0] + ',' + cr[1] + ',' + cr[2] + ',0.16)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    gc.fillStyle = rg; gc.fillRect(0, 0, W, H);
    // vector grid fallback (used only while the deck art is not ready)
    const gr = SEC.grid; const step = 39 * z; const tw = Math.max(8, Math.round(step * 4));
    const sx = tw / (step * 4);
    const tile = document.createElement('canvas'); tile.width = tw; tile.height = tw;
    const tc = tile.getContext('2d');
    tc.strokeStyle = 'rgba(' + gr[0] + ',' + gr[1] + ',' + gr[2] + ',0.09)'; tc.lineWidth = 1;
    tc.beginPath(); for (let k = 0; k < 4; k++) { const c2 = Math.round(k * step * sx) + 0.5; tc.moveTo(c2, 0); tc.lineTo(c2, tw); tc.moveTo(0, c2); tc.lineTo(tw, c2); } tc.stroke();
    tc.strokeStyle = 'rgba(' + gr[0] + ',' + gr[1] + ',' + gr[2] + ',0.17)'; tc.lineWidth = 1.2;
    tc.beginPath(); tc.moveTo(0.5, 0); tc.lineTo(0.5, tw); tc.moveTo(0, 0.5); tc.lineTo(tw, 0.5); tc.stroke();
    gridPat = tile;
    const dw = Math.max(16, Math.round(468 * z));
    const dec = document.createElement('canvas'); dec.width = dw; dec.height = dw;
    const dc = dec.getContext('2d');
    dc.strokeStyle = 'rgba(' + gr[0] + ',' + gr[1] + ',' + gr[2] + ',0.10)'; dc.lineWidth = 1;
    dc.beginPath(); dc.moveTo(dw / 2 - 7 * z, dw / 2); dc.lineTo(dw / 2 + 7 * z, dw / 2); dc.moveTo(dw / 2, dw / 2 - 7 * z); dc.lineTo(dw / 2, dw / 2 + 7 * z); dc.stroke();
    dc.beginPath(); dc.arc(dw / 2, dw / 2, 26 * z, 0, Math.PI * 2); dc.stroke();
    dc.strokeStyle = 'rgba(' + gr[0] + ',' + gr[1] + ',' + gr[2] + ',0.07)';
    dc.beginPath(); dc.arc(dw / 2, dw / 2, 52 * z, 0, Math.PI * 2); dc.stroke();
    decorPat = dec;
  }
  let deckPat = null, deckPatKey = '';
  function drawBackground(g) {
    ensureBgCache();
    const z = viewScale;
    const mod = (a, m) => ((a % m) + m) % m;
    const tile = window.ART ? window.ART.img('tile_deck') : null;
    if (tile) {
      // v3: pre-scaled, slightly darkened deck tile used as a repeating pattern (single fill = screen only, no tile overdraw)
      const ts = 300 * z;
      const pkey = ts.toFixed(2) + '|' + dpr.toFixed(3);
      if (deckPatKey !== pkey) {
        const s = Math.max(8, Math.round(ts * dpr));
        const tc = document.createElement('canvas'); tc.width = s; tc.height = s;
        const tg = tc.getContext('2d'); tg.imageSmoothingEnabled = true; tg.drawImage(tile, 0, 0, s, s);
        tg.fillStyle = 'rgba(3,8,16,0.30)'; tg.fillRect(0, 0, s, s);
        let p = null;
        try { p = g.createPattern(tc, 'repeat'); if (p && p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix([1 / dpr, 0, 0, 1 / dpr, 0, 0])); } catch (e) { p = null; }
        deckPat = p || tc; deckPatKey = pkey;
      }
      const ox = mod(W / 2 - cam.x * z, ts), oy = mod(H / 2 - cam.y * z, ts);
      g.save(); g.translate(ox, oy);
      if (deckPat && deckPat.tagName !== 'CANVAS') { g.fillStyle = deckPat; g.fillRect(-ox, -oy, W, H); }
      else { for (let x = ox - ts; x < W; x += ts) for (let y = oy - ts; y < H; y += ts) g.drawImage(deckPat, x, y, ts, ts); }
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(bgGlow, 0, 0, W, H); g.restore();
    } else {
      g.drawImage(bgLayer, 0, 0, W, H);
      const step = 39 * z, ms = step * 4;
      const ox = mod(W / 2 - cam.x * z, step), oy = mod(H / 2 - cam.y * z, step);
      g.save(); g.translate(ox, oy);
      g.fillStyle = g.createPattern(gridPat, 'repeat'); g.fillRect(-ox, -oy, W, H);
      g.restore();
      const mox = mod(W / 2 - cam.x * z, ms), moy = mod(H / 2 - cam.y * z, ms);
      g.save(); g.translate(mox, moy);
      g.fillStyle = g.createPattern(decorPat, 'repeat'); g.fillRect(-mox, -moy, W, H);
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(bgGlow, 0, 0, W, H); g.restore();
      g.fillStyle = 'rgba(' + SEC.grid[0] + ',' + SEC.grid[1] + ',' + SEC.grid[2] + ',0.32)';
      for (let i = 0; i < 14; i++) { const px = mod(i * 137.5 + time * 8 * (1 + (i % 3)), W), py = mod(i * 211.3 - time * 5 * (1 + (i % 2)), H); g.fillRect(px, py, 1.6, 1.6); }
    }
    // v3: two-layer parallax space dust / neon embers (pre-baked glow dots — additive; thinner when a big horde is on screen)
    if (!dustSeeds) {
      dustSeeds = []; let s = 20261225;
      const rnd = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 44; i++) dustSeeds.push({ x: rnd(), y: rnd(), far: i < 30, vx: (rnd() - 0.5) * 9, vy: -3 - rnd() * 7, sz: i < 30 ? 1.4 + rnd() * 2 : 7 + rnd() * 11, c: i % 9 === 0 ? '#ffd166' : i % 5 === 0 ? '#b07bff' : i % 4 === 0 ? '#7dffb0' : '#5fd8ff', ph: rnd() * 6.28 });
    }
    const crowded = mode === 'playing' && enemies.length > 140;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < dustSeeds.length; i++) {
      const p = dustSeeds[i]; if (crowded && !p.far) continue;
      const par = p.far ? 0.18 : 0.5;
      const px = mod(p.x * (W + 60) + p.vx * time - cam.x * z * par * 1.6, W + 60) - 30;
      const py = mod(p.y * (H + 60) + p.vy * time - cam.y * z * par * 1.6, H + 60) - 30;
      if (p.far) { g.globalAlpha = 0.22 + 0.26 * (0.5 + 0.5 * Math.sin(time * 1.7 + p.ph)); g.fillStyle = p.c; g.fillRect(px, py, p.sz, p.sz); }
      else { g.globalAlpha = 0.16 + 0.10 * Math.sin(time * 1.3 + p.ph); g.drawImage(SPR.dot(p.c), px - p.sz, py - p.sz, p.sz * 2, p.sz * 2); }
    }
    g.restore();
    drawChrome(g);
  }
  function drawScreenFX(g) {
    if (!vigGrad) { vigGrad = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.72); vigGrad.addColorStop(0, 'rgba(0,0,0,0)'); vigGrad.addColorStop(1, 'rgba(0,4,10,0.72)'); }
    g.fillStyle = vigGrad; g.fillRect(0, 0, W, H);
    if (mode === 'playing' && player.hp > 0 && player.hp < player.maxHp * 0.3) { g.fillStyle = 'rgba(255,30,60,' + (0.10 + 0.08 * Math.sin(time * 7)) + ')'; g.fillRect(0, 0, W, H); }
    // v4.0: OVERDRIVE 피버 — 화면 엣지 네온 글로우 / 보스 아레나 — 붉은 네온 엣지
    if (mode === 'playing' && feverT > 0) {
      const fv = Math.min(1, feverT / 0.5) * (0.55 + 0.25 * Math.sin(time * 12));
      const fg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.30, W / 2, H / 2, Math.max(W, H) * 0.70);
      fg.addColorStop(0, 'rgba(255,209,102,0)'); fg.addColorStop(0.62, 'rgba(255,120,60,' + (0.06 * fv) + ')'); fg.addColorStop(1, 'rgba(255,60,120,' + (0.42 * fv) + ')');
      g.fillStyle = fg; g.fillRect(0, 0, W, H);
    }
    if (mode === 'playing' && arena) {
      const ag = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
      ag.addColorStop(0, 'rgba(255,40,70,0)'); ag.addColorStop(0.7, 'rgba(255,40,70,0.05)'); ag.addColorStop(1, 'rgba(255,40,70,0.30)');
      g.fillStyle = ag; g.fillRect(0, 0, W, H);
    }
    if (mode === 'playing' && hurtT > 0) { g.fillStyle = 'rgba(255,40,70,' + Math.min(0.30, hurtT * 0.8) + ')'; g.fillRect(0, 0, W, H); }
    if (playerChill > 0) { g.fillStyle = 'rgba(140,220,255,0.10)'; g.fillRect(0, 0, W, H); }
    if (glitchT > 0) {
      for (let i = 0; i < 7; i++) {
        const y = rand(0, H), h = rand(2, 26); g.fillStyle = i % 2 ? 'rgba(192,139,255,0.22)' : 'rgba(255,60,90,0.18)'; g.fillRect(0, y, W, h);
      }
      g.fillStyle = 'rgba(40,6,56,' + Math.min(0.5, glitchT * 0.5) + ')'; g.fillRect(0, 0, W, H);
    }
    if (blackoutT > 0) { const px = W / 2 + (player.x - cam.x) * viewScale, py = H / 2 + (player.y - cam.y) * viewScale; const rg2 = g.createRadialGradient(px, py, 52, px, py, 215); rg2.addColorStop(0, 'rgba(2,5,12,0)'); rg2.addColorStop(0.5, 'rgba(2,5,12,0.5)'); rg2.addColorStop(1, 'rgba(2,5,12,0.93)'); g.fillStyle = rg2; g.fillRect(0, 0, W, H); }
    if (goldRushT > 0) { g.fillStyle = 'rgba(255,200,70,0.07)'; g.fillRect(0, 0, W, H); }
    if (gravityT > 0) { g.fillStyle = gravityKind === 'heavy' ? 'rgba(120,90,255,0.07)' : 'rgba(80,200,255,0.06)'; g.fillRect(0, 0, W, H); }
    if (chronoFreeze > 0) { g.fillStyle = 'rgba(150,120,255,0.13)'; g.fillRect(0, 0, W, H); }
    if (inRift) { g.fillStyle = 'rgba(96,40,176,0.14)'; g.fillRect(0, 0, W, H); const rg3 = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.68); rg3.addColorStop(0, 'rgba(176,107,255,0)'); rg3.addColorStop(1, 'rgba(120,50,220,0.34)'); g.fillStyle = rg3; g.fillRect(0, 0, W, H); }
    /* ===== v3.1 signature ultimate / status overlays ===== */
    const isAdminHull = save.hulls.sel === 'admin';
    // absolute zero (cryo EVO) — frost fractal flash spreading across the screen
    if (mode !== 'lobby' && time - VFX.zeroT < 0.55) {
      const fk = 1 - (time - VFX.zeroT) / 0.55;
      g.save(); g.globalAlpha = fk * 0.42; g.drawImage(vfxFrostScreen(), 0, 0, W, H); g.restore();
      g.fillStyle = 'rgba(120,220,255,' + (0.045 * fk) + ')'; g.fillRect(0, 0, W, H);
    }
    // stormwing ult — storm cloud bank + lightning flicker + driving rain
    if (mode !== 'lobby' && activeUlt && activeUlt.kind === 'storm') {
      const rem = activeUlt.t;
      const envA = Math.min(1, rem / 0.2 + 0.2) * (rem < 0.15 ? Math.max(0, rem / 0.15) : 1);
      g.save();
      const cg = VFX.c.gradStorm || (VFX.c.gradStorm = (function () { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const q = c.getContext('2d'); const gr = q.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(4,8,22,0.86)'); gr.addColorStop(0.55, 'rgba(8,16,40,0.46)'); gr.addColorStop(1, 'rgba(12,22,50,0)'); q.fillStyle = gr; q.fillRect(0, 0, 4, 64); return c; })());
      g.globalAlpha = envA; g.drawImage(cg, 0, 0, W, H * 0.46);
      const cl = vfxStormCloud(); const cw2 = W * 1.3, ch2 = cw2 * 190 / 440;
      g.drawImage(cl, (W - cw2) / 2 + Math.sin(time * 0.7) * 10, ch2 * 0.06, cw2, ch2);
      // lightning-lit patches inside the cloud belly
      glowDot(g, W * 0.3 + Math.sin(time * 5.3) * 24, ch2 * 0.78, 150, '#7fe4ff', 0.30 * envA);
      glowDot(g, W * 0.72 + Math.sin(time * 4.1 + 1) * 24, ch2 * 0.84, 170, '#ffd166', 0.28 * envA);
      const fl = vhash(Math.floor(time * 22) * 1.7);
      if (fl > 0.72) { g.fillStyle = 'rgba(170,225,255,' + (0.10 + 0.15 * (fl - 0.72) / 0.28) + ')'; g.fillRect(0, 0, W, H); }
      g.strokeStyle = 'rgba(160,225,255,0.34)'; g.lineWidth = 1.4; g.beginPath();
      for (let i = 0; i < 26; i++) {
        const rx = vh(i * 3.3, 0, W), ry = ((vh(i * 5.7, 0, 1) * H) + time * (520 + (i % 5) * 60)) % H;
        g.moveTo(rx, ry); g.lineTo(rx - 6, ry + 22);
      }
      g.stroke();
      g.restore();
    }
    // phantom ult (chrono freeze) — translucent clock dial + cyan time-stop tint + frozen shard sparkles
    if (mode !== 'lobby' && chronoFreeze > 0 && !isAdminHull) {
      const env = Math.min(1, chronoFreeze / 0.35) * Math.min(1, 0.45 + (time - VFX.chronoAt) * 4);
      const px = W / 2 + (player.x - cam.x) * viewScale, py = H / 2 + (player.y - cam.y) * viewScale;
      g.save();
      g.fillStyle = 'rgba(70,220,255,' + (0.075 * env) + ')'; g.fillRect(0, 0, W, H);
      const rg = g.createRadialGradient(px, py, 30, px, py, Math.max(W, H) * 0.72);
      rg.addColorStop(0, 'rgba(150,240,255,0.10)'); rg.addColorStop(0.55, 'rgba(100,200,255,0.05)'); rg.addColorStop(1, 'rgba(20,40,110,0.20)');
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
      const dial = vfxDial(); const ds = Math.min(W, H) * 0.94 * viewScale;
      g.save(); g.translate(px, py); g.rotate(time * 0.12);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.62 * env; g.drawImage(dial, -ds / 2, -ds / 2, ds, ds);
      g.rotate(-time * 0.42); g.globalAlpha = 0.3 * env; g.drawImage(dial, -ds * 0.31, -ds * 0.31, ds * 0.62, ds * 0.62);
      g.restore();
      g.save(); g.translate(px, py); g.rotate(time * 0.5); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(220,250,255,' + (0.8 * env) + ')'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -ds * 0.40); g.stroke();
      g.strokeStyle = 'rgba(190,160,255,' + (0.75 * env) + ')'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(ds * 0.16, ds * 0.07); g.stroke();
      glowDot(g, 0, 0, 26, '#cfefff', 0.9 * env);
      g.restore();
      for (let i = 0; i < 16; i++) {
        const sx = vh(i * 7.3, 0, W), sy = vh(i * 3.9, 0, H);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.6 + i * 1.7));
        g.save(); g.translate(sx, sy); g.rotate(i * 0.7 + time * 0.3); g.globalCompositeOperation = 'lighter';
        g.fillStyle = 'rgba(220,250,255,' + (0.75 * env * tw) + ')';
        g.beginPath(); g.moveTo(0, -6); g.lineTo(2, -1); g.lineTo(6, 0); g.lineTo(2, 1); g.lineTo(0, 6); g.lineTo(-2, 1); g.lineTo(-6, 0); g.lineTo(-2, -1); g.closePath(); g.fill();
        g.restore();
      }
      g.restore();
    }
    // ADMIN // ZERO ult — glitch matrix cracks + collapse shockwave
    if (mode !== 'lobby' && chronoFreeze > 0 && isAdminHull) {
      const env = Math.min(1, chronoFreeze / 0.3);
      const px = W / 2 + (player.x - cam.x) * viewScale, py = H / 2 + (player.y - cam.y) * viewScale;
      g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,209,102,' + (0.05 * env) + ')'; g.fillRect(0, 0, W, H);
      const tb = Math.floor(time * 18);
      for (let i = 0; i < 7; i++) {
        const gy = vhash(tb * 2.3 + i * 7.7) * H; const gh = 2 + vhash(tb * 1.1 + i * 3.3) * 12;
        g.fillStyle = i % 3 === 0 ? 'rgba(127,232,255,' + 0.16 * env + ')' : i % 3 === 1 ? 'rgba(255,209,102,' + 0.16 * env + ')' : 'rgba(255,95,208,' + 0.15 * env + ')';
        g.fillRect(vhash(tb + i * 5.1) * W * 0.3 - W * 0.1, gy, W * (0.3 + vhash(i * 3.9 + tb) * 0.9), gh);
      }
      g.strokeStyle = 'rgba(127,232,255,' + (0.16 * env) + ')'; g.lineWidth = 1;
      g.beginPath(); for (let x = 0; x < W; x += 26) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += 26) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
      g.strokeStyle = 'rgba(255,240,200,' + (0.75 * env) + ')'; g.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = i * TAU / 9 + vhash(i * 3.7 + tb) * 0.5;
        g.beginPath(); g.moveTo(px + Math.cos(a) * 26, py + Math.sin(a) * 26);
        for (let s2 = 1; s2 <= 5; s2++) { const d = 26 + s2 * (40 + vhash(i * 5.9 + s2 * 3.1) * 34); const aa = a + (vhash(i * 7.3 + s2 * 2.7 + tb) - 0.5) * 0.5; g.lineTo(px + Math.cos(aa) * d, py + Math.sin(aa) * d); }
        g.stroke();
      }
      const tEl = 2.2 - chronoFreeze; const ph = clamp(tEl / 0.8, 0, 1);
      if (ph < 1) { g.strokeStyle = 'rgba(255,226,140,' + (0.8 * (1 - ph)) + ')'; g.lineWidth = 5 * (1 - ph) + 1; g.beginPath(); g.arc(px, py, 30 + ph * Math.max(W, H) * 0.75, 0, TAU); g.stroke(); }
      g.restore();
    }
    if (flashT > 0) { g.globalAlpha = Math.min(1, flashT / (flashMax || 0.25)); g.fillStyle = flashCol; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }

  /* ---------- ground fx ---------- */
  function drawGround(g) {
    vfxTick();
    // player pools (napalm / inferno) — v3.1 lava cracks, rising flame tongues, smoke, magma swirl
    for (const p of pools) vfxDrawPool(g, p);
    for (const h of hazardPools) {
      const fade = Math.min(1, h.t / 0.5); const c1 = h.kind === 'tox' ? '#57ff4a' : h.kind === 'fire' ? '#ff5a2a' : '#8fe6ff'; const c2 = h.kind === 'tox' ? '#d4ff9a' : h.kind === 'fire' ? '#ffd166' : '#e6faff';
      g.save(); g.globalCompositeOperation = 'lighter';
      glowDot(g, h.x, h.y, h.r * 2.3, c1, 0.36 * fade); glowDot(g, h.x, h.y, h.r * 1.1, c2, 0.32 * fade);
      g.strokeStyle = HX(c1, 0.6 * fade); g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r * 0.94, 0, TAU); g.stroke();
      g.restore();
    }
    // pulses (cryo / absolute zero / divide aura) — hex frost rings + snowflake + ice spikes
    vfxDrawPulses(g);
    for (const p of bossPulses) { const k = 1 - p.t / p.maxT; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = HX(p.color, Math.max(0.15, 1 - k * 0.5)); g.lineWidth = p.w; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.stroke(); glowDot(g, p.x, p.y, p.r * 1.4, p.color, 0.08); g.restore(); }
    // strike telegraphs — reticles, incoming missiles, charging orbs
    for (const s of strikes) vfxDrawStrikeTele(g, s);
    // black holes — accretion disks on the floor (event horizon core is drawn over enemies in drawWeaponFX)
    for (const h of holes) vfxHoleDisk(g, h);
  }
    function drawSupply(g, p) {
    const S = SUPPLY[p.sub]; const s = 28 + Math.sin(time * 6 + p.seed) * 2; const k = p.t > 15 ? (Math.sin(time * 20) > 0 ? 0.35 : 1) : 1;
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, p.x, p.y, 110, S.color, 0.55 * k); g.restore();
    g.save(); g.translate(p.x, p.y); g.rotate(time * 0.8);
    const pts = SPR.hexPts(s); g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath();
    g.fillStyle = 'rgba(8,18,32,0.92)'; g.fill(); g.strokeStyle = S.color; g.lineWidth = 2.6; g.stroke();
    g.restore();
    g.save(); g.translate(p.x, p.y); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 3; g.lineCap = 'round';
    if (S.glyph === 'med') { rr(g, -3, -9, 6, 18, 2); g.fill(); rr(g, -9, -3, 18, 6, 2); g.fill(); }
    else if (S.glyph === 'emp') { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); g.lineTo(Math.cos(a) * 9 * (i % 2 ? 0.7 : 1), Math.sin(a) * 9 * (i % 2 ? 0.7 : 1)); } g.stroke(); g.beginPath(); g.arc(0, 0, 3.2, 0, TAU); g.fill(); }
    else if (S.glyph === 'magnet') { g.beginPath(); g.arc(0, 1, 6.5, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(-6.5, 1); g.lineTo(-6.5, 6); g.moveTo(6.5, 1); g.lineTo(6.5, 6); g.stroke(); }
    else { g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); }
    g.restore();
  }
  function drawPickups(g) {
    for (const p of pickups) {
      if (p.kind === 'xp') {
        const spr = SPR.gems[p.varKey]; const s = SPR.gemSize[p.varKey] * (0.8 + 0.08 * Math.sin(time * 4 + p.seed));
        const bob = Math.sin(time * 3.4 + p.seed) * 1.8;
        g.drawImage(spr, p.x - s / 2, p.y - s / 2 + bob, s, s);
      } else if (p.kind === 'gold') {
        const s = 26 * (0.9 + 0.1 * Math.sin(time * 5 + p.seed)); const bob = Math.sin(time * 4 + p.seed) * 1.6;
        g.drawImage(SPR.bullets.coin, p.x - s / 2, p.y - s / 2 + bob, s, s);
      } else if (p.kind === 'box') {
        const s = 52; const bob = Math.sin(time * 4 + p.seed) * 2;
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, p.x, p.y, 110, '#ffd166', 0.32 + 0.12 * Math.sin(time * 5)); g.restore();
        g.save(); g.translate(p.x, p.y + bob); g.rotate(Math.sin(time * 2) * 0.08); g.drawImage(SPR.bullets.box, -s / 2, -s / 2, s, s); g.restore();
        g.strokeStyle = 'rgba(255,209,102,' + (0.5 + 0.3 * Math.sin(time * 6)) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 34 + Math.sin(time * 6) * 3, 0, TAU); g.stroke();
      } else if (p.kind === 'sup') drawSupply(g, p);
    }
  }

  /* ---------- enemies ---------- */
  let shadowSpr = null;
  function ensureShadow() {
    if (shadowSpr) return shadowSpr;
    shadowSpr = document.createElement('canvas'); shadowSpr.width = 64; shadowSpr.height = 32;
    const c = shadowSpr.getContext('2d'); const rg = c.createRadialGradient(32, 16, 1, 32, 16, 30); rg.addColorStop(0, 'rgba(0,0,0,0.55)'); rg.addColorStop(0.6, 'rgba(0,0,0,0.38)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg; c.beginPath(); c.ellipse(32, 16, 30, 14, 0, 0, Math.PI * 2); c.fill(); return shadowSpr;
  }
  function drawBar(x, y, w, frac, color) {
    const g = ctx; g.fillStyle = 'rgba(5,12,22,0.85)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
    g.fillStyle = color; g.fillRect(x - w / 2, y, w * clamp(frac, 0, 1), 4);
  }
  function drawBossExtras(g, e) {
    const R = e.r * 1.26 + 8;
    g.save(); g.translate(e.x, e.y);
    if (e.hidden) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { const rr2 = R + 14 + i * 22 + Math.sin(time * 2 + i) * 5; const dir = i % 2 ? -1 : 1; g.strokeStyle = i % 2 ? 'rgba(192,139,255,0.55)' : 'rgba(255,60,90,0.5)'; g.lineWidth = 2.4; for (let k = 0; k < 3; k++) { const a = time * dir * (0.5 + i * 0.12) + k * TAU / 3; g.beginPath(); g.arc(0, 0, rr2, a, a + 1.1); g.stroke(); } }
      g.restore();
      glowDot(g, 0, 0, R * 2.4, '#7c3cff', 0.35 + 0.1 * Math.sin(time * 5));
      g.fillStyle = e.immune ? '#ffffff' : '#c08bff'; g.globalAlpha = 0.16; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.globalAlpha = 1;
      g.restore(); return;
    }
    if (e.bossType === 'mid' || e.bossType === 'mini') {
      g.strokeStyle = e.enraged ? 'rgba(255,120,100,0.6)' : 'rgba(255,170,190,0.5)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R + 4, 0, TAU); g.stroke();
    } else {
      g.strokeStyle = e.phaseLevel >= 3 ? 'rgba(255,80,100,0.9)' : e.enraged ? 'rgba(255,110,80,0.85)' : 'rgba(255,170,190,0.55)';
      g.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) { const a = e.spinT * 1.3 + i * TAU / 3; g.beginPath(); g.arc(0, 0, R + 4, a, a + 1.25); g.stroke(); }
      const n = e.sectorIdx + 1; g.fillStyle = D.SECTORS[e.sectorIdx].accent;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.17; const px = Math.cos(a) * (R + 15), py = Math.sin(a) * (R + 15); g.save(); g.translate(px, py); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(0, -4); g.lineTo(4.2, 2.8); g.lineTo(-4.2, 2.8); g.closePath(); g.fill(); g.restore(); }
    }
    if (e.shieldHp > 0) { g.strokeStyle = 'rgba(120,255,190,0.85)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R + 9, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(120,255,190,0.22)'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, R + 9, 0, TAU); g.stroke(); }
    g.restore();
    if (e.phase === 'tele') {
      const a = e.teleAng; const L = 340 + e.r;
      g.save(); g.translate(e.x, e.y); g.rotate(a);
      g.fillStyle = 'rgba(255,60,90,' + (0.20 + 0.12 * Math.sin(time * 30)) + ')'; g.fillRect(0, -30, L, 60);
      g.strokeStyle = 'rgba(255,130,150,0.6)'; g.lineWidth = 2; g.strokeRect(0, -30, L, 60);
      g.restore();
    }
    if (e.phase === 'cast' && e.castAct) {
      const act = e.castAct;
      if (act.id === 'sniper') { drawLine(g, e.x, e.y, e.castAng, 640, 'rgba(255,60,80,' + (0.28 + 0.25 * Math.sin(time * 40)) + ')', 1.8); drawLine(g, e.x, e.y, e.castAng, 640, 'rgba(255,60,80,0.12)', 7); }
      if (act.id === 'cross') { for (let i = 0; i < 4; i++) drawLine(g, e.x, e.y, e.castAng + i * Math.PI / 2, 560, 'rgba(255,230,80,0.35)', 2); }
      if (act.id === 'drain' || act.id === 'blink' || act.id === 'pools' || act.id === 'nova') glowDotA(g, e.x, e.y, e.r * 3.4, '#ffd166', 0.35);
      const k = 1 - clamp(e.castT / (e.castDur || 0.42), 0, 1);
      g.strokeStyle = 'rgba(255,160,180,0.7)'; g.lineWidth = 2.2; g.beginPath(); g.arc(e.x, e.y, e.r + 16, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.stroke();
    }
    if (e.phase === 'lasers' && e.lasers) {
      const L = e.lasers;
      for (let i = 0; i < L.n; i++) {
        const a = L.ang + i * Math.PI / 2;
        if (L.teleT > 0) { drawLine(g, e.x, e.y, a, 560, 'rgba(255,230,80,' + (0.3 + 0.2 * Math.sin(time * 30)) + ')', 2.2); continue; }
        g.save(); g.globalCompositeOperation = 'lighter';
        drawLine(g, e.x, e.y, a, 560, 'rgba(255,200,60,0.22)', 34);
        drawLine(g, e.x, e.y, a, 560, 'rgba(255,236,140,0.7)', 12);
        drawLine(g, e.x, e.y, a, 560, 'rgba(255,255,240,0.95)', 4.5);
        g.restore();
      }
    }
    if (e.phase === 'drain' && e.drain) {
      const dx = player.x - e.x, dy = player.y - e.y; const a = Math.atan2(dy, dx); const len = hyp(dx, dy);
      drawLine(g, e.x, e.y, a, len, 'rgba(160,255,120,' + (0.4 + 0.25 * Math.sin(time * 20)) + ')', 5);
      drawLine(g, e.x, e.y, a, len, 'rgba(230,255,190,0.85)', 1.6);
    }
  }
  /* ---------- boss capital-ship silhouettes (top-down, facing +x) ---------- */
  function drawBossShip(g, e) {
    const sc = Math.max(0.72, e.r / 46);
    const fl = e.flash > 0; const fk = 0.72 + 0.28 * Math.sin(time * 26 + e.seed);
    g.save(); g.translate(e.x, e.y);
    const pop = e.spawnT > 0 ? Math.max(0.25, 1 - e.spawnT / 0.4) : 1;
    if (e.bossType === 'sector' && !e.hidden) {
      const RA = e.r * 1.42; const ac = (D.SECTORS[e.sectorIdx] || D.SECTORS[0]).accent || '#ff8a9a';
      g.save(); g.rotate(time * 0.7); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = HX(ac, 0.82); g.lineWidth = 3.4;
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3; g.beginPath(); g.arc(0, 0, RA, a, a + 1.35); g.stroke(); }
      g.restore();
      g.save(); g.rotate(-time * 0.95); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = e.enraged ? 'rgba(255,96,64,0.9)' : 'rgba(255,209,102,0.62)'; g.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4; g.beginPath(); g.arc(0, 0, RA * 1.14, a, a + 0.9); g.stroke(); }
      g.restore();
      if (e.enraged) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, e.r * 3.0, '#ff5d3c', 0.2 + 0.1 * Math.sin(time * 10)); g.restore(); }
    }
    const rotBase = (e.hidden ? Math.sin(time * 0.5) * 0.05 : e.ang) + (e.hidden ? 0 : Math.sin(time * 2 + e.seed) * 0.03);
    let ba = e._bart; if (ba === undefined) { ba = window.ART ? window.ART.bossFor(e) : null; if (ba) e._bart = ba; }
    if (ba) {
      // v3: remastered raster capital ship (art faces UP → +PI/2 aligns the nose with e.ang, which points at the player)
      if (e.hidden) {
        g.save(); g.rotate(time * 0.8); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(200,120,255,0.72)'; g.lineWidth = 3.2;
        for (let i = 0; i < 3; i++) { const a0 = i * TAU / 3; g.beginPath(); g.arc(0, 0, e.r * 1.44, a0, a0 + 1.15); g.stroke(); }
        g.rotate(-time * 1.4); g.strokeStyle = 'rgba(255,60,92,0.7)'; g.lineWidth = 2.2;
        for (let i = 0; i < 2; i++) { const a0 = i * Math.PI + 0.4; g.beginPath(); g.arc(0, 0, e.r * 1.6, a0, a0 + 1.5); g.stroke(); }
        g.restore();
      }
      g.save(); g.rotate(rotBase + Math.PI / 2);
      const bs = e.r * 2.52 * pop;
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, e.r * 3.1, ba.glow, 0.3 + 0.06 * Math.sin(time * 4 + e.seed)); g.restore();
      g.drawImage(ba.c, -bs / 2, -bs / 2, bs, bs);
      if (fl) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = e.hidden ? 0.07 : 0.22; g.drawImage(ba.w, -bs / 2, -bs / 2, bs, bs); g.restore(); }
      g.restore();
    } else {
      g.rotate(rotBase);
      g.scale(sc * pop, sc * pop);
      const type = e.hidden ? 'H' : (e.kind || 'A');
      if (type === 'H') drawHiddenShip(g, e, fk);
      else if (type === 'X') drawAbyssPhantom(g, e, fk);
      else if (type === 'Y') drawChronoArbiter(g, e, fk);
      else if (type === 'A') drawDreadnought(g, e, fk);
      else if (type === 'B') drawCarrier(g, e, fk);
      else if (type === 'C') drawBattlecruiser(g, e, fk);
      else if (type === 'D') drawCryoFrigate(g, e, fk);
      else if (type === 'E') drawFlagship(g, e, fk);
      else if (type === 'F') drawFortress(g, e, fk);
      else if (type === 'G') drawStealthCruiser(g, e, fk);
      else if (type === 'K') drawToxicArk(g, e, fk);
      else if (type === 'I') drawGravAegis(g, e, fk);
      else if (type === 'J') drawSolarBallista(g, e, fk);
      else drawDreadnought(g, e, fk);
      if (fl) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,0.42)'; g.beginPath(); g.ellipse(0, 0, 40, 24, 0, 0, TAU); g.fill(); g.restore(); }
    }
    g.restore();
  }
  function drawDreadnought(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-20, 0, 20]) glowDot(g, -58 - fk * 6, sy, 26 * fk, '#ff5a4a', 0.82);
    g.restore();
    const gr = g.createLinearGradient(-50, 0, 40, 0); gr.addColorStop(0, '#3a0a12'); gr.addColorStop(0.55, '#9c1c2c'); gr.addColorStop(1, '#ff5a4a');
    poly(g, [[64, 0], [22, -14], [-14, -40], [-46, -44], [-58, -26], [-40, -8], [-50, 0], [-40, 8], [-58, 26], [-46, 44], [-14, 40], [22, 14]], gr, '#1c0408', 2.6);
    g.strokeStyle = 'rgba(255,120,110,0.4)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(40, 0); g.lineTo(-34, 0); g.stroke();
    poly(g, [[20, -12], [-10, -34], [-40, -38], [-30, -16]], 'rgba(40,6,10,0.45)', 'rgba(0,0,0,0.35)', 1.2);
    poly(g, [[20, 12], [-10, 34], [-40, 38], [-30, 16]], 'rgba(40,6,10,0.45)', 'rgba(0,0,0,0.35)', 1.2);
    for (const sy of [-24, -10, 10, 24]) {
      const short = sy === -24 || sy === 24; const bx = sy < 0 ? -6 : -4, len = short ? 50 : 68;
      g.fillStyle = '#2a1c20'; rr(g, bx, sy - 4.5, len, 9, 3); g.fill(); g.strokeStyle = '#ff8a7a'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = '#ffb0a0'; g.fillRect(bx + len - 10, sy - 2, 8, 4);
      if (fk > 0.6) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, bx + len + 2, sy, 16, '#ff7a5a', 0.6); g.restore(); }
    }
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, -4, 0, 44, '#ff3b3b', 0.7); g.restore();
    const hp = SPR.hexPts(15); g.beginPath(); g.moveTo(hp[0][0] - 4, hp[0][1]); for (let i = 1; i < hp.length; i++) g.lineTo(hp[i][0] - 4, hp[i][1]); g.closePath();
    g.fillStyle = '#ff5a4a'; g.fill(); g.strokeStyle = '#ffd0c0'; g.lineWidth = 2.2; g.stroke();
    poly(g, [[8, -7], [26, 0], [8, 7], [-6, 0]], '#ffe0d0', '#7a1420', 1.6);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(10, 0, 5, 2, 0, 0, TAU); g.fill();
    poly(g, [[-10, -40], [-30, -54], [-40, -44], [-20, -36]], '#7a1420', '#ff8a7a', 1.4);
    poly(g, [[-10, 40], [-30, 54], [-40, 44], [-20, 36]], '#7a1420', '#ff8a7a', 1.4);
  }
  function drawFortress(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-30, -12, 12, 30]) glowDot(g, -56 - fk * 5, sy, 22 * fk, '#ff9a3d', 0.82);
    g.restore();
    const wg = g.createLinearGradient(-50, -44, 30, 44); wg.addColorStop(0, '#2a2420'); wg.addColorStop(0.5, '#5a4a3c'); wg.addColorStop(1, '#c98a4a');
    poly(g, [[62, -16], [66, 0], [62, 16], [40, 28], [10, 44], [-40, 46], [-54, 30], [-54, -30], [-40, -46], [10, -44], [40, -28]], wg, '#160e08', 2.8);
    g.strokeStyle = 'rgba(255,154,61,0.85)'; g.lineWidth = 2.4;
    for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(-42, sy * 38); g.lineTo(-42, sy * 18); g.moveTo(-32, sy * 42); g.lineTo(-32, sy * 22); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.3;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-34 + k * 18, -42); g.lineTo(-34 + k * 18, 42); g.stroke(); }
    for (const sy of [-24, 24]) for (const cx of [-20, 4, 28]) {
      g.fillStyle = '#3a2e24'; g.beginPath(); g.arc(cx, sy, 6.5, 0, TAU); g.fill(); g.strokeStyle = '#ffb86a'; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = '#ffb86a'; g.fillRect(cx, sy - 2, 16, 4);
      g.fillStyle = '#2a1c10'; g.beginPath(); g.arc(cx, sy, 3, 0, TAU); g.fill();
    }
    for (const sy of [-9, 9]) { g.fillStyle = '#d8cfc4'; rr(g, 30, sy - 4, 36, 8, 2.5); g.fill(); g.strokeStyle = '#3a2a1c'; g.lineWidth = 1.4; g.stroke(); g.fillStyle = '#ff9a3d'; g.fillRect(60, sy - 2.4, 6, 4.8); }
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, -8, 0, 46, '#ff9a3d', 0.7 + 0.15 * Math.sin(time * 5)); g.restore();
    g.beginPath(); g.arc(-8, 0, 12, 0, TAU); g.fillStyle = '#ffd0a0'; g.fill(); g.strokeStyle = '#5a2a08'; g.lineWidth = 2.4; g.stroke();
    g.beginPath(); g.arc(-8, 0, 6, 0, TAU); g.fillStyle = '#ff9a3d'; g.fill();
    poly(g, [[6, -8], [24, 0], [6, 8], [-8, 0]], '#fff0dc', '#7a3a10', 1.6);
  }
  function drawStealthCruiser(g, e, fk) {
    const sh = 0.72 + 0.28 * Math.max(0, Math.sin(time * 2.2 + e.seed));
    g.save(); g.globalAlpha = 0.55 + 0.45 * sh;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-10, 10]) glowDot(g, -50 - fk * 5, sy, 18 * fk, '#7cffb8', 0.7 * sh);
    g.restore();
    const wg = g.createLinearGradient(-40, -40, 30, 0); wg.addColorStop(0, '#12082a'); wg.addColorStop(0.55, '#3a1c78'); wg.addColorStop(1, '#8a6cff');
    poly(g, [[18, -8], [-10, -34], [-44, -42], [-32, -18], [-20, -6]], wg, '#5dffb0', 1.8);
    poly(g, [[18, 8], [-10, 34], [-44, 42], [-32, 18], [-20, 6]], wg, '#5dffb0', 1.8);
    const hg = g.createLinearGradient(0, -10, 0, 10); hg.addColorStop(0, '#c9b0ff'); hg.addColorStop(0.5, '#5a3fc0'); hg.addColorStop(1, '#1c0c40');
    poly(g, [[70, 0], [34, -8], [-4, -12], [-38, -8], [-56, -3], [-56, 3], [-38, 8], [-4, 12], [34, 8]], hg, '#0c0420', 2.4);
    g.strokeStyle = 'rgba(93,255,176,0.85)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(64, 0); g.lineTo(20, 0); g.stroke();
    for (const sy of [-1, 1]) poly(g, [[8, sy * 20], [-14, sy * 38], [-24, sy * 36], [-8, sy * 18]], '#3a1c78', '#5dffb0', 1.4);
    g.beginPath(); g.ellipse(14, 0, 7, 2.6, 0, 0, TAU); g.fillStyle = '#5dffb0'; g.fill(); g.strokeStyle = '#08402c'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = 'rgba(240,255,250,0.85)'; g.beginPath(); g.ellipse(15.5, -0.5, 2.4, 0.9, 0, 0, TAU); g.fill();
    g.restore();
  }
  function drawToxicArk(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-14, 0, 14]) glowDot(g, -54 - fk * 5, sy, 20 * fk, '#5dff6a', 0.8);
    g.restore();
    const wg = g.createLinearGradient(-40, -44, 30, 0); wg.addColorStop(0, '#0c2410'); wg.addColorStop(0.55, '#1e5c24'); wg.addColorStop(1, '#7dff6a');
    poly(g, [[20, -10], [-6, -40], [-40, -48], [-46, -30], [-26, -10]], wg, '#0a2a12', 2.2);
    poly(g, [[20, 10], [-6, 40], [-40, 48], [-46, 30], [-26, 10]], wg, '#0a2a12', 2.2);
    const hg = g.createLinearGradient(0, -14, 0, 14); hg.addColorStop(0, '#c9ffb8'); hg.addColorStop(0.45, '#3f8c3c'); hg.addColorStop(1, '#0c2410');
    g.beginPath(); g.moveTo(64, 0); g.bezierCurveTo(46, -12, 10, -18, -30, -15); g.bezierCurveTo(-52, -12, -58, -6, -58, 0); g.bezierCurveTo(-58, 6, -52, 12, -30, 15); g.bezierCurveTo(10, 18, 46, 12, 64, 0); g.closePath();
    g.fillStyle = hg; g.fill(); g.strokeStyle = '#08200c'; g.lineWidth = 2.4; g.stroke();
    for (const cx of [-34, -16, 2, 20]) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, cx, 0, 16, '#8dff6a', 0.7 + 0.25 * Math.sin(time * 6 + cx)); g.restore(); g.beginPath(); g.arc(cx, 0, 5.5, 0, TAU); g.fillStyle = '#9dff7a'; g.fill(); g.strokeStyle = '#0c4a16'; g.lineWidth = 1.4; g.stroke(); }
    for (const sy of [-1, 1]) for (const cx of [-8, 14]) { g.fillStyle = 'rgba(140,255,110,0.8)'; g.beginPath(); g.ellipse(cx, sy * 24, 8, 3, sy * 0.3, 0, TAU); g.fill(); }
    g.beginPath(); g.arc(46, 0, 8, -1.2, 1.2); g.strokeStyle = '#d4ffb0'; g.lineWidth = 2.6; g.stroke();
  }
  function drawGravAegis(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-26, 26]) glowDot(g, -50 - fk * 5, sy, 20 * fk, '#b06bff', 0.82);
    g.restore();
    const wg = g.createLinearGradient(-40, -46, 30, 0); wg.addColorStop(0, '#1a0c34'); wg.addColorStop(0.55, '#4a2090'); wg.addColorStop(1, '#d9c2ff');
    poly(g, [[16, -10], [-8, -42], [-42, -48], [-50, -28], [-26, -10]], wg, '#ffd166', 1.8);
    poly(g, [[16, 10], [-8, 42], [-42, 48], [-50, 28], [-26, 10]], wg, '#ffd166', 1.8);
    for (const sy of [-1, 1]) poly(g, [[46, sy * 6], [76, sy * 14], [66, sy * 20], [36, sy * 12]], '#5a3fa0', '#ffd166', 1.6);
    const hg = g.createLinearGradient(0, -16, 0, 16); hg.addColorStop(0, '#fff2c9'); hg.addColorStop(0.45, '#8a6cc8'); hg.addColorStop(1, '#1a0c34');
    poly(g, [[58, 0], [34, -13], [4, -17], [-34, -13], [-56, -6], [-56, 6], [-34, 13], [4, 17], [34, 13]], hg, '#12062a', 2.6);
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, 52, '#b06bff', 0.6 + 0.15 * Math.sin(time * 5)); g.restore();
    g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fillStyle = 'rgba(240,230,255,0.92)'; g.fill(); g.strokeStyle = '#c08bff'; g.lineWidth = 2.6; g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,209,102,0.9)'; g.lineWidth = 2;
    for (let k = 0; k < 2; k++) { const a0 = time * 1.6 + k * Math.PI; g.beginPath(); g.arc(0, 0, 23, a0, a0 + 2.0); g.stroke(); }
    g.restore();
    g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fillStyle = '#6b3dd6'; g.fill();
    for (const sy of [-1, 1]) { g.fillStyle = '#ffd166'; rr(g, -22, sy * 20 - 3, 14, 6, 2); g.fill(); g.strokeStyle = '#3a1a08'; g.lineWidth = 1.2; g.stroke(); }
  }
  function drawSolarBallista(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-8, 8]) glowDot(g, -56 - fk * 5, sy, 20 * fk, '#ffd166', 0.85);
    g.restore();
    for (const sy of [-1, 1]) {
      const wg = g.createLinearGradient(-40, sy * 30, 10, sy * 8); wg.addColorStop(0, '#7a5a10'); wg.addColorStop(0.5, '#d9a92a'); wg.addColorStop(1, '#fff3c9');
      poly(g, [[14, sy * 8], [-16, sy * 40], [-48, sy * 46], [-52, sy * 30], [-22, sy * 8]], wg, '#3a2a08', 2);
      g.strokeStyle = 'rgba(58,42,8,0.65)'; g.lineWidth = 1.2;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(14 - k * 12, sy * (8 + k * 6)); g.lineTo(-18 - k * 8, sy * (36 + k * 2)); g.stroke(); }
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 30, sy * 8, 18, '#ffe9a8', 0.7); g.restore();
    }
    const hg = g.createLinearGradient(0, -9, 0, 9); hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.5, '#ffe9a8'); hg.addColorStop(1, '#a8782a');
    poly(g, [[86, 0], [50, -4], [10, -9], [-36, -8], [-58, -4], [-58, 4], [-36, 8], [10, 9], [50, 4]], hg, '#3a2a08', 2.2);
    g.strokeStyle = '#fff6d6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(80, 0); g.lineTo(12, 0); g.stroke();
    g.beginPath(); g.arc(8, 0, 8, 0, TAU); g.fillStyle = '#ffd166'; g.fill(); g.strokeStyle = '#3a2a08'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.arc(8, 0, 3.4, 0, TAU); g.fillStyle = '#ffffff'; g.fill();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 84, 0, 18 + 6 * Math.sin(time * 9), '#fff3c9', 0.8); g.restore();
  }
  function drawCarrier(g, e, fk) {
    const other = e.twin ? bosses.find(function (b) { return b !== e && b.boss && b.bossType === e.bossType; }) : null;
    const one = function (y0) {
      g.save(); g.globalCompositeOperation = 'lighter';
      glowDot(g, -48 - fk * 5, y0 - 6, 20 * fk, '#7fd8ff', 0.82); glowDot(g, -48 - fk * 5, y0 + 6, 20 * fk, '#7fd8ff', 0.82); g.restore();
      const hg = g.createLinearGradient(-50, y0 - 9, 56, y0 + 9); hg.addColorStop(0, '#1c2a3c'); hg.addColorStop(0.6, '#3c5876'); hg.addColorStop(1, '#bcdcf8');
      poly(g, [[58, y0], [40, y0 - 8], [-36, y0 - 10], [-52, y0 - 6], [-52, y0 + 6], [-36, y0 + 10], [40, y0 + 8]], hg, '#0c1826', 2.2);
      g.fillStyle = '#101c2c'; rr(g, -30, y0 - 5, 46, 10, 2); g.fill();
      g.strokeStyle = 'rgba(140,220,255,0.75)'; g.lineWidth = 1.1; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(-26, y0); g.lineTo(12, y0); g.stroke(); g.setLineDash([]);
      for (let k = 0; k < 3; k++) { g.fillStyle = '#8fe6ff'; g.fillRect(-24 + k * 12, y0 - 4, 4, 2.4); g.fillRect(-24 + k * 12, y0 + 1.6, 4, 2.4); }
      g.fillStyle = '#9fc4e8'; g.beginPath(); g.arc(28, y0, 3.2, 0, TAU); g.fill();
      g.fillStyle = '#0c1826'; g.fillRect(30, y0 - 1, 13, 2);
    };
    if (e.twin) {
      one(0);
      g.fillStyle = 'rgba(159,196,232,0.85)'; rr(g, -28, -5, 14, 10, 3); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(140,225,255,' + (0.5 + 0.3 * Math.sin(time * 8 + e.seed)) + ')'; g.lineWidth = 2.2; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(-34, 0); g.lineTo(-120, 0); g.stroke(); g.setLineDash([]); g.restore();
      if (other) { const a = Math.atan2(other.y - e.y, other.x - e.x) - e.ang; const sgn = Math.sin(a) >= 0 ? 1 : -1; g.save(); g.rotate(0); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(140,225,255,0.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(-38, 0); g.lineTo(-38 + sgn * 0, 0); g.stroke(); g.restore(); }
    } else {
      one(-24); one(24);
      g.fillStyle = '#2a3b52'; g.strokeStyle = '#9fc4e8'; g.lineWidth = 1.8;
      rr(g, -30, -22, 16, 44, 4); g.fill(); g.stroke(); rr(g, 6, -20, 14, 40, 4); g.fill(); g.stroke();
    }
    const cy = e.twin ? 0 : 0;
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, e.twin ? 14 : -8, cy, 40, '#7fd8ff', 0.62 + 0.16 * Math.sin(time * 5)); g.restore();
    if (e.twin) { poly(g, [[26, 0], [10, -8], [-6, 0], [10, 8]], '#dff4ff', '#2a7fd8', 2); poly(g, [[20, 0], [10, -4], [2, 0], [10, 4]], '#5fd8ff', '#ffffff', 1.2); }
    else { poly(g, [[12, 0], [-8, -11], [-26, 0], [-8, 11]], '#dff4ff', '#2a7fd8', 2); poly(g, [[4, 0], [-8, -5], [-18, 0], [-8, 5]], '#5fd8ff', '#ffffff', 1.2); }
  }
  function drawBattlecruiser(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-22, -8, 8, 22]) glowDot(g, -52 - fk * 5, sy, 22 * fk, '#4a9cff', 0.82);
    g.restore();
    const hg = g.createLinearGradient(-50, -30, 56, 30); hg.addColorStop(0, '#0c1c40'); hg.addColorStop(0.55, '#1f4a9c'); hg.addColorStop(1, '#9fd8ff');
    poly(g, [[54, -10], [58, 0], [54, 10], [22, 26], [-20, 32], [-52, 26], [-52, 12], [-38, 0], [-52, -12], [-52, -26], [-20, -32], [22, -26]], hg, '#06122c', 2.6);
    g.strokeStyle = 'rgba(140,220,255,0.4)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(48, 0); g.lineTo(-44, 0); g.stroke();
    for (const sy of [-11, 11]) {
      g.fillStyle = '#cfe6ff'; rr(g, -6, sy - 4, 62, 8, 2); g.fill(); g.strokeStyle = '#1f4a9c'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = '#0c1c40'; rr(g, 44, sy - 2.5, 16, 5, 1.5); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(150,230,255,' + (0.6 + 0.4 * Math.sin(time * 18 + sy)) + ')'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(4, sy); g.lineTo(60, sy); g.stroke(); g.restore();
    }
    for (const sy of [-27, 27]) for (const cx of [-24, -2]) {
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, cx, sy, 20, '#7fe4ff', 0.85); g.restore();
      g.strokeStyle = '#dff6ff'; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, sy, 4.2, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(190,240,255,0.9)'; g.lineWidth = 1.1; g.beginPath();
      for (let k = 0; k < 3; k++) { const a = time * 9 + k * 2.1 + cx; g.moveTo(cx, sy); g.lineTo(cx + Math.cos(a) * 10, sy + Math.sin(a) * 10); }
      g.stroke();
    }
    g.beginPath(); g.arc(-10, 0, 13, 0, TAU); g.fillStyle = '#5fd8ff'; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.arc(-10, 0, 6, 0, TAU); g.fillStyle = '#0c1c40'; g.fill();
    g.strokeStyle = 'rgba(140,230,255,' + (0.55 + 0.35 * Math.sin(time * 8)) + ')'; g.lineWidth = 1.6; g.beginPath(); g.arc(-10, 0, 18, time * 2, time * 2 + 1.6); g.stroke(); g.beginPath(); g.arc(-10, 0, 18, time * 2 + Math.PI, time * 2 + Math.PI + 1.6); g.stroke();
  }
  function drawCryoFrigate(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    glowDot(g, -50 - fk * 5, -8, 20 * fk, '#7fe0ff', 0.82); glowDot(g, -50 - fk * 5, 8, 20 * fk, '#bff4ff', 0.82);
    g.restore();
    const wg = g.createLinearGradient(-20, -44, 10, -10); wg.addColorStop(0, '#c9f2ff'); wg.addColorStop(0.55, '#6fc4f0'); wg.addColorStop(1, '#255a8c');
    poly(g, [[14, -6], [-12, -40], [-44, -48], [-52, -30], [-28, -6]], wg, '#0d3452', 2.2);
    poly(g, [[14, 6], [-12, 40], [-44, 48], [-52, 30], [-28, 6]], wg, '#0d3452', 2.2);
    for (const sy of [-1, 1]) {
      poly(g, [[-18, sy * 22], [-30, sy * 40], [-40, sy * 42], [-26, sy * 20]], '#dff6ff', '#4aa8d8', 1.2);
      poly(g, [[-32, sy * 26], [-42, sy * 34], [-46, sy * 28], [-36, sy * 20]], '#bfe9ff', '#4aa8d8', 1.2);
    }
    const fg = g.createLinearGradient(0, -12, 0, 12); fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.5, '#c4ecff'); fg.addColorStop(1, '#5f9cc8');
    poly(g, [[66, 0], [34, -9], [-10, -12], [-40, -8], [-52, -4], [-52, 4], [-40, 8], [-10, 12], [34, 9]], fg, '#0d3452', 2.4);
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 6, 0, 46, '#8fe6ff', 0.7 + 0.15 * Math.sin(time * 5)); g.restore();
    poly(g, [[24, 0], [6, -10], [-8, 0], [6, 10]], '#eafaff', '#2a8fc8', 2);
    poly(g, [[18, 0], [6, -5], [-2, 0], [6, 5]], '#5fd8ff', '#ffffff', 1.2);
    for (const sy of [-18, 18]) {
      poly(g, [[34, sy], [12, sy - 4], [8, sy], [12, sy + 4]], '#dff6ff', '#2a8fc8', 1.4);
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 36, sy, 14, '#a8ecff', 0.6 + 0.3 * Math.sin(time * 10 + sy)); g.restore();
    }
    for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(220,246,255,0.85)'; g.beginPath(); g.moveTo(-8 - k * 9, -5); g.lineTo(-14 - k * 9, 0); g.lineTo(-8 - k * 9, 5); g.closePath(); g.fill(); }
  }
  function drawFlagship(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-26, -14, -4, 4, 14, 26]) glowDot(g, -62 - fk * 6, sy, 22 * fk, '#b06bff', 0.85);
    g.restore();
    const wg = g.createLinearGradient(-60, -60, 20, 0); wg.addColorStop(0, '#1a0c34'); wg.addColorStop(0.55, '#4a2090'); wg.addColorStop(1, '#c08bff');
    poly(g, [[20, -14], [-10, -56], [-52, -64], [-66, -44], [-52, -18], [-24, -10]], wg, '#0c0420', 2.4);
    poly(g, [[20, 14], [-10, 56], [-52, 64], [-66, 44], [-52, 18], [-24, 10]], wg, '#0c0420', 2.4);
    const ig = g.createLinearGradient(0, -30, 40, 0); ig.addColorStop(0, '#2a1456'); ig.addColorStop(1, '#8a5cf0');
    poly(g, [[34, -10], [8, -34], [-22, -38], [-34, -20], [-10, -10]], ig, '#0c0420', 2);
    poly(g, [[34, 10], [8, 34], [-22, 38], [-34, 20], [-10, 10]], ig, '#0c0420', 2);
    for (const sy of [-46, 46]) {
      rr(g, -40, sy - 6, 28, 12, 4); g.fillStyle = '#ffd166'; g.fill(); g.strokeStyle = '#3a1a08'; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = '#3a1a08'; g.fillRect(-12, sy - 1.6, 14, 3.2);
      g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(-22, sy, 3.4, 0, TAU); g.fill();
    }
    const hg = g.createLinearGradient(0, -16, 0, 16); hg.addColorStop(0, '#f0e6ff'); hg.addColorStop(0.45, '#9a7be8'); hg.addColorStop(1, '#2a1456');
    poly(g, [[68, 0], [40, -10], [6, -16], [-36, -16], [-62, -10], [-62, 10], [-36, 16], [6, 16], [40, 10]], hg, '#0c0420', 2.6);
    g.strokeStyle = 'rgba(200,160,255,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(56, 0); g.lineTo(-56, 0); g.moveTo(10, -15); g.lineTo(10, 15); g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 6, 0, 52, '#ff5d8a', 0.7 + 0.15 * Math.sin(time * 5)); g.restore();
    g.beginPath(); g.arc(6, 0, 15, 0, TAU); g.fillStyle = '#ffd0e0'; g.fill(); g.strokeStyle = '#b02a5c'; g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.arc(6, 0, 8, 0, TAU); g.fillStyle = '#ff5d8a'; g.fill();
    g.strokeStyle = 'rgba(255,209,102,' + (0.7 + 0.3 * Math.sin(time * 6)) + ')'; g.lineWidth = 2.2; g.beginPath(); g.arc(6, 0, 20, time * 2.4, time * 2.4 + 2.2); g.stroke(); g.beginPath(); g.arc(6, 0, 20, time * 2.4 + Math.PI, time * 2.4 + Math.PI + 2.2); g.stroke();
    poly(g, [[40, -7], [58, 0], [40, 7], [28, 0]], '#fff6e0', '#6a3ab0', 1.6);
    for (const sy of [-26, 26]) { g.fillStyle = '#c08bff'; g.beginPath(); g.arc(26, sy, 4.2, 0, TAU); g.fill(); g.fillStyle = '#2a1456'; g.fillRect(26, sy - 1.4, 14, 2.8); }
  }
  function drawHiddenShip(g, e, fk) {
    const tw = Math.sin(time * 13) * 2.2;
    const wg = g.createLinearGradient(-90, -80, 30, 0); wg.addColorStop(0, '#08030f'); wg.addColorStop(0.6, '#1c0b38'); wg.addColorStop(1, '#351058');
    poly(g, [[44, -16], [0, -72], [-64, -86], [-92, -58], [-70, -24], [-30, -12]], wg, '#c08bff', 2.4);
    poly(g, [[44, 16], [0, 72], [-64, 86], [-92, 58], [-70, 24], [-30, 12]], wg, '#c08bff', 2.4);
    const ig = g.createLinearGradient(0, -40, 40, 0); ig.addColorStop(0, '#12061f'); ig.addColorStop(1, '#4a1a78');
    poly(g, [[52, -12], [16, -44], [-26, -48], [-44, -24], [-12, -12]], ig, '#ff3b5c', 1.8);
    poly(g, [[52, 12], [16, 44], [-26, 48], [-44, 24], [-12, 12]], ig, '#ff3b5c', 1.8);
    for (const sy of [-1, 1]) {
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, -26, sy * 56, 74, '#7c3cff', 0.35); g.restore();
      g.save(); g.translate(-26, sy * 56); g.rotate(time * sy * 1.6);
      g.strokeStyle = 'rgba(192,139,255,0.9)'; g.lineWidth = 4.4;
      for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3; g.beginPath(); g.arc(0, 0, 27, a0, a0 + 1.35); g.stroke(); }
      g.strokeStyle = 'rgba(255,59,92,0.85)'; g.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3 + 0.9; g.beginPath(); g.arc(0, 0, 34, a0, a0 + 0.9); g.stroke(); }
      g.restore();
    }
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-50, -30, -10, 10, 30, 50]) glowDot(g, -84 - fk * 5, sy, 22 * fk, sy % 20 === 0 ? '#ff3b5c' : '#7c3cff', 0.8);
    g.restore();
    const hg = g.createLinearGradient(0, -18, 0, 18); hg.addColorStop(0, '#3a1460'); hg.addColorStop(0.5, '#12061f'); hg.addColorStop(1, '#06020c');
    poly(g, [[82, 0], [50, -12], [8, -18], [-44, -18], [-78, -10], [-78, 10], [-44, 18], [8, 18], [50, 12]], hg, '#c08bff', 2.6);
    g.save(); g.globalCompositeOperation = 'lighter';
    glowDot(g, 10, 0, 70, '#7c3cff', 0.7 + 0.15 * Math.sin(time * 5)); glowDot(g, 10, 0, 40, '#ff3b5c', 0.4 * (0.5 + 0.5 * Math.sin(time * 9)));
    for (let k = 0; k < 4; k++) { const a = time * 0.6 + k * TAU / 4 + tw * 0.02; g.strokeStyle = k % 2 ? 'rgba(255,59,92,0.35)' : 'rgba(192,139,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(10 + Math.cos(a) * 24, Math.sin(a) * 24); g.lineTo(10 + Math.cos(a) * 70, Math.sin(a) * 70); g.stroke(); }
    g.restore();
    g.save(); g.translate(10, 0); g.rotate(-time * 1.0); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,59,92,0.7)'; g.lineWidth = 3;
    for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3; g.beginPath(); g.arc(0, 0, 46, a0, a0 + 1.2); g.stroke(); }
    g.strokeStyle = 'rgba(230,208,255,0.75)'; g.lineWidth = 1.8; for (let k = 0; k < 2; k++) { const a0 = k * Math.PI + 0.6; g.beginPath(); g.arc(0, 0, 54, a0, a0 + 1.9); g.stroke(); }
    g.restore();
    g.beginPath(); g.arc(10, 0, 20, 0, TAU); g.fillStyle = '#030108'; g.fill();
    g.strokeStyle = '#e6d0ff'; g.lineWidth = 2.6; g.beginPath(); g.arc(10, 0, 20, time * 3, time * 3 + 2.0); g.stroke();
    g.strokeStyle = '#ff3b5c'; g.beginPath(); g.arc(10, 0, 22.5, -time * 3, -time * 3 + 1.6); g.stroke();
    g.fillStyle = 'rgba(255,59,92,0.5)'; g.fillRect(-30 + tw * 3, -6, 26, 3);
    g.fillStyle = 'rgba(192,139,255,0.5)'; g.fillRect(18 - tw * 2, 8, 22, 2.4);
  }
  function drawAbyssPhantom(g, e, fk) {
    const tw = Math.sin(time * 11 + e.seed) * 1.8;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-30, -14, 14, 30]) glowDot(g, -54 - fk * 5, sy, 22 * fk, '#8a5cff', 0.85);
    g.restore();
    const wg = g.createLinearGradient(-70, -50, 40, 0); wg.addColorStop(0, '#0c0420'); wg.addColorStop(0.55, '#2a1060'); wg.addColorStop(1, '#9a7bff');
    poly(g, [[26, -12], [-6, -46], [-52, -64], [-80, -46], [-66, -20], [-26, -10]], wg, '#c08bff', 2.2);
    poly(g, [[26, 12], [-6, 46], [-52, 64], [-80, 46], [-66, 20], [-26, 10]], wg, '#c08bff', 2.2);
    for (const sy of [-1, 1]) {
      g.save(); g.translate(-40, sy * 34); g.rotate(time * sy * 1.8);
      g.strokeStyle = 'rgba(192,139,255,0.95)'; g.lineWidth = 3.2; for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3; g.beginPath(); g.arc(0, 0, 20, a0, a0 + 1.35); g.stroke(); }
      g.strokeStyle = 'rgba(95,216,255,0.8)'; g.lineWidth = 2; for (let k = 0; k < 2; k++) { const a0 = k * Math.PI + 0.8; g.beginPath(); g.arc(0, 0, 27, a0, a0 + 1.5); g.stroke(); }
      g.restore();
    }
    const hg = g.createLinearGradient(0, -16, 0, 16); hg.addColorStop(0, '#b9a0ff'); hg.addColorStop(0.5, '#4a1c9c'); hg.addColorStop(1, '#12062e');
    g.beginPath(); g.moveTo(70, 0); g.bezierCurveTo(48, -14, 8, -20, -36, -17); g.bezierCurveTo(-60, -13, -70, -6, -70, 0); g.bezierCurveTo(-70, 6, -60, 13, -36, 17); g.bezierCurveTo(8, 20, 48, 14, 70, 0); g.closePath();
    g.fillStyle = hg; g.fill(); g.strokeStyle = '#0a0420'; g.lineWidth = 2.4; g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 6, 0, 58, '#8a5cff', 0.75 + 0.15 * Math.sin(time * 5)); glowDot(g, 6, 0, 30, '#5fd8ff', 0.5 * (0.5 + 0.5 * Math.sin(time * 8))); g.restore();
    g.save(); g.translate(6, 0); g.rotate(-time * 1.2); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(95,216,255,0.75)'; g.lineWidth = 2.4;
    for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3; g.beginPath(); g.arc(0, 0, 30, a0, a0 + 1.2); g.stroke(); } g.restore();
    g.beginPath(); g.arc(6, 0, 13, 0, TAU); g.fillStyle = '#08020f'; g.fill(); g.strokeStyle = '#e6d0ff'; g.lineWidth = 2.2; g.beginPath(); g.arc(6, 0, 13, time * 3, time * 3 + 2.0); g.stroke();
    g.fillStyle = 'rgba(192,139,255,0.6)'; g.fillRect(-34 + tw * 3, -6, 22, 3); g.fillStyle = 'rgba(95,216,255,0.55)'; g.fillRect(20 - tw * 2, 7, 20, 2.4);
    poly(g, [[34, -8], [54, 0], [34, 8], [22, 0]], '#e6d9ff', '#6a3ab0', 1.6);
  }
  function drawChronoArbiter(g, e, fk) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sy of [-24, -8, 8, 24]) glowDot(g, -52 - fk * 5, sy, 20 * fk, '#5fd8ff', 0.85);
    g.restore();
    g.save(); g.rotate(time * 0.6); g.strokeStyle = 'rgba(95,216,255,0.8)'; g.lineWidth = 3;
    for (let k = 0; k < 4; k++) { const a0 = k * TAU / 4; g.beginPath(); g.arc(0, 0, 62, a0, a0 + 1.15); g.stroke(); }
    g.strokeStyle = 'rgba(255,209,102,0.8)'; g.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.beginPath(); g.moveTo(Math.cos(a) * 66, Math.sin(a) * 66); g.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); g.stroke(); }
    g.restore();
    const wg = g.createLinearGradient(-60, -46, 40, 0); wg.addColorStop(0, '#04203a'); wg.addColorStop(0.55, '#155a8c'); wg.addColorStop(1, '#9fe8ff');
    poly(g, [[22, -12], [-8, -44], [-48, -54], [-62, -34], [-42, -12], [-16, -8]], wg, '#ffd166', 1.8);
    poly(g, [[22, 12], [-8, 44], [-48, 54], [-62, 34], [-42, 12], [-16, 8]], wg, '#ffd166', 1.8);
    for (const sy of [-1, 1]) poly(g, [[44, sy * 8], [78, sy * 16], [66, sy * 22], [32, sy * 14]], '#1c6a9c', '#ffd166', 1.6);
    const hg = g.createLinearGradient(0, -15, 0, 15); hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.5, '#5fd8ff'); hg.addColorStop(1, '#0c3a5c');
    poly(g, [[62, 0], [34, -12], [2, -16], [-36, -13], [-58, -6], [-58, 6], [-36, 13], [2, 16], [34, 12]], hg, '#04223a', 2.4);
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 2, 0, 56, '#5fd8ff', 0.7 + 0.15 * Math.sin(time * 6)); g.restore();
    g.beginPath(); g.arc(2, 0, 15, 0, TAU); g.fillStyle = '#fff8dc'; g.fill(); g.strokeStyle = '#ffd166'; g.lineWidth = 2.8; g.stroke();
    g.strokeStyle = '#0c3a5c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(2, 0); g.lineTo(2, -9); g.stroke(); g.beginPath(); g.moveTo(2, 0); g.lineTo(9, 3); g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(95,216,255,0.85)'; g.lineWidth = 2; g.beginPath(); g.arc(2, 0, 22, time * 2.2, time * 2.2 + 1.9); g.stroke(); g.restore();
    g.fillStyle = '#ffd166'; rr(g, -24, -22, 14, 6, 2); g.fill(); rr(g, -24, 16, 14, 6, 2); g.fill();
  }
  /* ---------- v2 renders: capsule / companion / portal / indicators ---------- */
  function drawCapsule(g, e) {
    const R = D.CAPSULE_MAP[e.rarity] || D.CAPSULE_RARITIES[0]; const idx = D.CAPSULE_IDX[e.rarity] || 0;
    const puls = 0.75 + 0.25 * Math.sin(time * 7 + e.seed);
    g.save(); g.globalCompositeOperation = 'lighter';
    const bh = 170 + idx * 30; const grd = g.createLinearGradient(0, e.y - bh, 0, e.y + 10);
    grd.addColorStop(0, HX(R.color, 0)); grd.addColorStop(0.55, HX(R.color, 0.22 + idx * 0.05)); grd.addColorStop(1, HX(R.color, 0.65));
    g.fillStyle = grd; g.fillRect(e.x - (9 + idx * 4), e.y - bh, (18 + idx * 8), bh + 10);
    glowDot(g, e.x, e.y, 96 + idx * 26, R.color, 0.42 * puls);
    g.restore();
    // v3: rotating halo arcs around the capsule
    g.save(); g.translate(e.x, e.y); g.rotate(time * 1.2); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = HX(R.color, 0.6); g.lineWidth = 2.4;
    for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3; g.beginPath(); g.arc(0, 0, 36 + idx * 6, a0, a0 + 1.05); g.stroke(); }
    g.restore();
    g.save(); g.translate(e.x, e.y); g.rotate(Math.sin(time * 1.4 + e.seed) * 0.08);
    const s = 22 + idx * 3;
    g.save(); g.rotate(time * 0.8); const hp = SPR.hexPts(s * 1.15); g.beginPath(); hp.forEach(function (p, i) { return i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fillStyle = 'rgba(8,18,32,0.92)'; g.fill(); g.strokeStyle = R.color; g.lineWidth = 2.6 + idx * 0.4; g.stroke(); g.restore();
    g.save(); g.strokeStyle = HX(R.color, 0.75); g.lineWidth = 1.8;
    for (let k = 0; k < 2 + idx; k++) { const a = time * (0.9 + idx * 0.2) + k * TAU / (2 + idx); g.beginPath(); g.arc(0, 0, s * (1.45 + idx * 0.06), a, a + 0.9); g.stroke(); }
    g.restore();
    if (idx >= 2) { g.save(); g.rotate(-time * 1.1); for (let k = 0; k < 4; k++) { const a = k * TAU / 4; g.save(); g.rotate(a); poly(g, [[s * 1.7, 0], [s * 1.95, -3.4], [s * 1.75, -5], [s * 1.5, -2.4]], HX(R.color, 0.85), R.color, 1); g.restore(); } g.restore(); }
    if (idx >= 3) { g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 6; k++) { const a = time * 2 + k * TAU / 6; glowDot(g, Math.cos(a) * s * 1.9, Math.sin(a) * s * 1.9, 12, '#fff3c9', 0.8); } g.restore(); }
    g.fillStyle = R.color; g.beginPath(); g.arc(0, 0, s * 0.34, 0, TAU); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, s * 0.34, time * 2, time * 2 + 1.6); g.stroke();
    g.restore();
    const frac = clamp(e.hp / e.maxHp, 0, 1); drawBar(e.x, e.y - e.r - 18, 44 + idx * 8, frac, R.color);
    const k = clamp(e.capT / e.capMax, 0, 1);
    g.save(); g.strokeStyle = 'rgba(5,12,22,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(e.x, e.y, e.r + 9, 0, TAU); g.stroke();
    g.strokeStyle = k < 0.3 ? '#ff5d6c' : R.color; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y, e.r + 9, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.stroke(); g.restore();
    if (idx >= 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (let k2 = 0; k2 < 3 + idx; k2++) { const a = e.seed + k2 * 1.9 + time * (0.8 + idx * 0.2), d = e.r + 14 + Math.sin(time * 4 + k2) * 8; glowDot(g, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 10 + idx * 2, R.color, 0.6); } g.restore(); }
  }
  function drawCompanion(g) {
    const c = compDrone; if (!c) return;
    const T = D.DRONE_TYPE_MAP[c.type], G = D.DRONE_GRADE_MAP[c.grade]; if (!T || !G) return;
    const gi = D.DRONE_GRADE_IDX[c.grade] || 0;
    g.save(); g.translate(c.x, c.y);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0, 14, 12, 4.5, 0, 0, TAU); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, 54 + gi * 10, G.color, 0.32 + 0.06 * Math.sin(time * 5)); g.restore();
    g.rotate(c.ang);
    // v3: companion thruster glow
    g.save(); g.globalCompositeOperation = 'lighter';
    glowDot(g, -(11 + gi * 1.5), 0, 26, G.color, 0.85); glowDot(g, -(17 + gi * 2), 0, 12, '#ffffff', 0.85);
    g.restore();
    g.save(); g.strokeStyle = HX(G.color, 0.85); g.lineWidth = 1.8;
    for (let k = 0; k < 1 + gi; k++) { const rr0 = 15 + k * 4; g.beginPath(); g.arc(0, 0, rr0, time * (2.2 + k), time * (2.2 + k) + 1.5); g.stroke(); g.beginPath(); g.arc(0, 0, rr0, time * (2.2 + k) + Math.PI, time * (2.2 + k) + Math.PI + 1.5); g.stroke(); }
    g.restore();
    const wg = g.createLinearGradient(0, -12, 0, 12); wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, G.color);
    poly(g, [[2, -3], [-7, -11 - gi * 1.5], [-11, -9 - gi], [-4, -2]], wg, T.color, 1.4);
    poly(g, [[2, 3], [-7, 11 + gi * 1.5], [-11, 9 + gi], [-4, 2]], wg, T.color, 1.4);
    if (gi >= 2) { poly(g, [[0, -2], [-10, -15 - gi], [-13, -13 - gi], [-5, -2]], HX(T.color, 0.85), T.color, 1.2); poly(g, [[0, 2], [-10, 15 + gi], [-13, 13 + gi], [-5, 2]], HX(T.color, 0.85), T.color, 1.2); }
    if (gi >= 3) { poly(g, [[-2, 0], [-14, -4], [-16, 0], [-14, 4]], '#ffe9a8', '#ffd166', 1.2); }
    const bg = g.createLinearGradient(-9, -6, 9, 6); bg.addColorStop(0, '#eef6ff'); bg.addColorStop(0.5, G.color); bg.addColorStop(1, '#12203a');
    poly(g, [[10, 0], [4, -5], [-7, -4.5], [-10, -2], [-10, 2], [-7, 4.5], [4, 5]], bg, '#0b1a2e', 1.6);
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, 14, T.color, 0.8); g.restore();
    g.fillStyle = '#0b1a2e'; g.beginPath(); g.arc(3, 0, 2.4, 0, TAU); g.fill();
    g.restore();
    g.save(); g.translate(c.x + 15, c.y - 15); g.fillStyle = 'rgba(6,14,26,0.85)'; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.strokeStyle = G.color; g.lineWidth = 1.4; g.stroke(); g.restore();
    g.save(); g.translate(c.x + 15, c.y - 15); g.fillStyle = T.color; g.strokeStyle = T.color; g.lineCap = 'round';
    if (c.type === 'attack') { g.beginPath(); g.moveTo(0, -4.4); g.lineTo(4.4, 2.8); g.lineTo(-4.4, 2.8); g.closePath(); g.fill(); }
    else if (c.type === 'defense') { g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, -4.6); g.lineTo(3.8, -3); g.lineTo(3.8, 0.4); g.lineTo(0, 4.6); g.lineTo(-3.8, 0.4); g.lineTo(-3.8, -3); g.closePath(); g.stroke(); }
    else if (c.type === 'heal') { g.lineWidth = 2; g.beginPath(); g.moveTo(0, -4.2); g.lineTo(0, 4.2); g.moveTo(-4.2, 0); g.lineTo(4.2, 0); g.stroke(); }
    else { g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(3.4, -2.6); g.stroke(); }
    g.restore();
    if (droneBarrier > 0) { g.save(); g.strokeStyle = 'rgba(95,216,255,0.55)'; g.lineWidth = 2; g.beginPath(); g.arc(player.x, player.y, 26, time * 2, time * 2 + 2.2); g.stroke(); g.beginPath(); g.arc(player.x, player.y, 26, time * 2 + Math.PI, time * 2 + Math.PI + 2.2); g.stroke(); g.restore(); }
  }
  function drawRiftPortal(g) {
    const rp = riftPortal; if (!rp) return;
    const k = clamp(rp.t / rp.maxT, 0, 1); const fade = rp.t < 3 ? (Math.sin(time * 18) > 0 ? 0.4 : 1) : 1;
    g.save(); g.translate(rp.x, rp.y);
    g.save(); g.globalCompositeOperation = 'lighter';
    glowDot(g, 0, 0, 150, '#b06bff', 0.4 * fade); glowDot(g, 0, 0, 60, '#5fd8ff', 0.4 * fade);
    for (let i = 0; i < 3; i++) { const rr0 = 26 + i * 11 + Math.sin(time * 2.5 + i) * 3; g.strokeStyle = i % 2 ? 'rgba(95,216,255,' + (0.8 * fade) + ')' : 'rgba(192,139,255,' + (0.85 * fade) + ')'; g.lineWidth = 3 - i * 0.5; g.save(); g.rotate(time * (i % 2 ? -1.1 : 0.9) + i); for (let q = 0; q < 3; q++) { const a0 = q * TAU / 3; g.beginPath(); g.arc(0, 0, rr0, a0, a0 + 1.35); g.stroke(); } g.restore(); }
    const gr = g.createRadialGradient(0, 0, 2, 0, 0, 24); gr.addColorStop(0, 'rgba(255,255,255,' + (0.95 * fade) + ')'); gr.addColorStop(0.4, 'rgba(176,107,255,' + (0.85 * fade) + ')'); gr.addColorStop(1, 'rgba(20,6,44,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill();
    const bg = g.createLinearGradient(0, -140, 0, 24); bg.addColorStop(0, 'rgba(176,107,255,0)'); bg.addColorStop(1, 'rgba(176,107,255,0.5)');
    g.fillStyle = bg; g.fillRect(-10, -140, 20, 164);
    g.restore();
    g.strokeStyle = 'rgba(5,12,22,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke();
    g.strokeStyle = '#c08bff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 52, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.stroke();
    g.restore();
    // v3: orbiting neon embers around the rift
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let q = 0; q < 6; q++) { const a = time * 1.6 + q * TAU / 6, d = 36 + Math.sin(time * 3 + q) * 5; glowDot(g, rp.x + Math.cos(a) * d, rp.y + Math.sin(a) * d, 12, q % 2 ? '#5fd8ff' : '#c08bff', 0.8 * fade); }
    g.restore();
  }
  function drawIndicators(g) {
    if (mode !== 'playing') return;
    const targets = [];
    if (riftPortal) targets.push({ x: riftPortal.x, y: riftPortal.y, color: '#c08bff', label: '균열' });
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.capsule && !e.dead) { const R = D.CAPSULE_MAP[e.rarity] || D.CAPSULE_RARITIES[0]; targets.push({ x: e.x, y: e.y, color: R.color, label: '캡슐' }); } }
    for (const t of targets) {
      const sx = W / 2 + (t.x - cam.x) * viewScale, sy = H / 2 + (t.y - cam.y) * viewScale;
      const m = 44; const inView = sx > m && sx < W - m && sy > 120 && sy < H - 160;
      if (inView) continue;
      const ax = clamp(sx, m, W - m), ay = clamp(sy, 128, H - 168);
      const dx = sx - ax, dy = sy - ay; const ang = Math.atan2(dy, dx);
      g.save(); g.translate(ax, ay);
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, 46, t.color, 0.45 + 0.2 * Math.sin(time * 6)); g.restore();
      g.rotate(ang);
      g.fillStyle = t.color; g.beginPath(); g.moveTo(18, 0); g.lineTo(4, -9); g.lineTo(7, 0); g.lineTo(4, 9); g.closePath(); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; g.stroke();
      g.restore();
      g.save(); g.font = '800 10px ' + FONT; g.textAlign = 'center'; g.fillStyle = t.color; g.strokeStyle = 'rgba(4,10,18,0.9)'; g.lineWidth = 3; const lx = clamp(ax, m + 16, W - m - 16), ly = ay + 20; g.strokeText(t.label, lx, ly); g.fillText(t.label, lx, ly); g.restore();
    }
  }
  function drawEnemies(g) {
    const camL = cam.x - viewW / 2 - 70, camR = cam.x + viewW / 2 + 70, camT = cam.y - viewH / 2 - 70, camB = cam.y + viewH / 2 + 70;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]; if (e.dead) continue;
      if (e.x < camL || e.x > camR || e.y < camT || e.y > camB) continue;
      if (e.capsule) { drawCapsule(g, e); continue; }
      if (e.boss) {
        g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.ellipse(e.x, e.y + e.r * 0.95, e.r * 1.15, e.r * 0.5, 0, 0, TAU); g.fill();
        drawBossShip(g, e);
      } else {
        let spr;
        if (e.varIdx > 0 && e.var) spr = SPR.tinted(e.sprKey, e.var.color, e.var.coreAura ? 0.34 : 0.2);
        else spr = SPR.enemies[e.sprKey];
        if (!spr) spr = SPR.enemies.beetle;
        const size = spr.size * e.scale;
        let ea = e._art; if (ea === undefined) { ea = window.ART ? window.ART.enemyFor(e.sprKey, e.varIdx, e.var) : null; if (ea) e._art = ea; }
        if (enemies.length < 170) { const sh = ensureShadow(); g.drawImage(sh, e.x - e.r * 1.15, e.y + e.r * 0.85 - e.r * 0.5, e.r * 2.3, e.r * 1.0); }
        g.save(); g.translate(e.x, e.y);
        const frame = (Math.floor(time * 9 + e.seed) % 2);
        let rot = e.ang;
        if (e.type === 'warper' || e.type === 'drone' || e.type === 'healer' || e.type === 'frostshard') rot = e.ang * 0.25 + Math.sin(time * 2 + e.seed) * 0.2;
        else if (e.type === 'crawler' || e.type === 'splitcube' || e.type === 'runner') rot = e.ang + e.spinT * 0.4;
        else if (e.type === 'spore' || e.type === 'treasure') rot = Math.sin(time * 3 + e.seed) * 0.15;
        g.rotate(rot + (ea ? Math.PI / 2 : 0));
        const sq = 1 + Math.sin(time * 11 + e.seed) * 0.04; const sc = e.spawnT > 0 ? Math.max(0.2, 1 - e.spawnT / 0.22) : 1;
        g.scale(sq * sc, (2 - sq) * sc);
        if (e.var && e.var.alpha) g.globalAlpha = e.var.alpha;
        if (ea) {
          const asz = size * 1.06 * ea.s;
          g.drawImage(ea.c, -asz / 2, -asz / 2, asz, asz);
          if (e.flash > 0) { const ga = g.globalAlpha; g.globalAlpha = ga * 0.62; g.globalCompositeOperation = 'lighter'; g.drawImage(ea.w, -asz / 2, -asz / 2, asz, asz); g.globalCompositeOperation = 'source-over'; g.globalAlpha = ga; }
        } else {
          g.drawImage(spr.n[frame], -size / 2, -size / 2, size, size);
          if (e.flash > 0) { g.globalAlpha = 0.85; g.drawImage(spr.f[frame], -size / 2, -size / 2, size, size); }
        }
        g.globalAlpha = 1; g.restore();
      }
      // variant aura
      if (!e.boss && e.varIdx > 0 && e.var) {
        g.strokeStyle = HX(e.var.color, 0.72); g.lineWidth = 1.6; g.beginPath(); g.arc(e.x, e.y, e.r + 5, 0, TAU); g.stroke();
        if (e.var.coreAura) { g.strokeStyle = 'rgba(255,90,74,0.55)'; g.beginPath(); g.arc(e.x, e.y, e.r + 9.5, 0, TAU); g.stroke(); }
      }
      if (e.elite) {
        const rr2 = e.r + 8 + Math.sin(time * 6 + e.seed) * 2;
        g.strokeStyle = 'rgba(255,209,102,0.9)'; g.lineWidth = 2.4; g.beginPath(); g.arc(e.x, e.y, rr2, 0, TAU); g.stroke();
        g.strokeStyle = 'rgba(255,209,102,0.25)'; g.lineWidth = 6; g.beginPath(); g.arc(e.x, e.y, rr2, 0, TAU); g.stroke();
        drawBar(e.x, e.y - e.r - 18, 36, e.hp / e.maxHp, '#ffd166');
      }
      if (e.shieldHp > 0 && e.type === 'shieldbot') {
        g.save(); g.translate(e.x, e.y); g.rotate(e.ang);
        g.strokeStyle = 'rgba(120,235,255,' + (0.45 + 0.35 * (e.shieldHp / (e.maxHp * 0.65))) + ')'; g.lineWidth = 2.6; g.beginPath(); g.arc(4, 0, e.r + 12, -1.0, 1.0); g.stroke();
        g.restore();
      }
      if (e.boss) drawBossExtras(g, e);
      if (e.goldDrone) {
        const kk = clamp(e.capT / e.capMax, 0, 1);
        g.save();
        g.strokeStyle = 'rgba(5,12,22,0.8)'; g.lineWidth = 4.5; g.beginPath(); g.arc(e.x, e.y, e.r + 12, 0, TAU); g.stroke();
        g.strokeStyle = kk < 0.35 ? '#ff5d6c' : '#ffd166'; g.lineWidth = 3.4; g.beginPath(); g.arc(e.x, e.y, e.r + 12, -Math.PI / 2, -Math.PI / 2 + kk * TAU); g.stroke();
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, e.x, e.y, e.r * 3.2, '#ffd166', 0.35 + 0.15 * Math.sin(time * 9)); g.restore();
        g.restore();
      }
      if (e.chill > 0) glowDotA(g, e.x, e.y + e.r * 0.4, e.r * 2.4, '#8fe6ff', 0.28);
      if (e.burnT > 0) glowDotA(g, e.x + Math.sin(time * 20 + e.seed) * 4, e.y - e.r * 0.6, 18, '#ff9a3d', 0.75);
      if (e.stun > 0) { for (let k = 0; k < 3; k++) { const a = time * 10 + k * 2.1; glowDotA(g, e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r * 0.5, 12, '#ffe066', 0.8); } }
      if (e.aimT > 0) { drawLine(g, e.x, e.y, e.aimAng, 640, 'rgba(255,70,90,' + (0.22 + 0.18 * Math.sin(time * 30)) + ')', 1.6); drawLine(g, e.x, e.y, e.aimAng, 640, 'rgba(255,120,140,0.10)', 6); }
      if (e.warnT > 0) { drawLine(g, e.x, e.y, e.chargeAng, 300, 'rgba(255,70,50,' + (0.25 + 0.2 * Math.sin(time * 30)) + ')', 6); drawLine(g, e.x, e.y, e.chargeAng, 300, 'rgba(255,170,140,0.5)', 1.6); }
      if (e.fuseT > 0) { const k = 1 - e.fuseT / 0.78; g.strokeStyle = 'rgba(255,70,50,0.9)'; g.lineWidth = 2.6; g.beginPath(); g.arc(e.x, e.y, 58 * k, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,60,40,0.12)'; g.beginPath(); g.arc(e.x, e.y, 58, 0, TAU); g.fill(); }
    }
  }

  /* ---------- player ---------- */
  function drawPlayer(g) {
    const p = player; const hull = D.HULL_MAP[save.hulls.sel] || D.HULLS[0];
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(p.x, p.y + 15, 17, 6.5, 0, 0, TAU); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, p.x, p.y, 120, hull.accent, 0.3); g.restore();
    g.strokeStyle = HX(hull.accent, 0.34); g.lineWidth = 1.6; g.beginPath(); g.arc(p.x, p.y, 31 + Math.sin(time * 4) * 1.4, 0, TAU); g.stroke();
    { const sbA = setBonus();
      if (sbA.legend4) {
        g.save(); g.translate(p.x, p.y); g.rotate(time * 1.4);
        g.strokeStyle = 'rgba(255,209,102,0.9)'; g.lineWidth = 2.6;
        for (let i = 0; i < 3; i++) { const a0 = i * TAU / 3; g.beginPath(); g.arc(0, 0, 27, a0, a0 + 1.5); g.stroke(); }
        if (sbA.legendSync) { g.strokeStyle = 'rgba(192,139,255,0.85)'; g.lineWidth = 2; g.rotate(-time * 2.6); for (let i = 0; i < 2; i++) { const a0 = i * Math.PI; g.beginPath(); g.arc(0, 0, 32, a0, a0 + 1.7); g.stroke(); } }
        g.restore();
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, p.x, p.y, 126, sbA.legendSync ? '#ffd166' : '#ffb347', 0.14); g.restore();
      } }
    if (awakenActive(hull)) {
      g.save(); g.translate(p.x, p.y);
      g.save(); g.rotate(time * 2.1); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = HX(hull.accent, 0.95); g.lineWidth = 3; for (let i = 0; i < 3; i++) { const a0 = i * TAU / 3; g.beginPath(); g.arc(0, 0, 39, a0, a0 + 1.35); g.stroke(); }
      g.rotate(-time * 3.4); g.strokeStyle = 'rgba(255,209,102,0.9)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const a0 = i * TAU / 4; g.beginPath(); g.arc(0, 0, 46, a0, a0 + 0.8); g.stroke(); }
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, 150, hull.accent, 0.2 + 0.06 * Math.sin(time * 5)); glowDot(g, 0, 0, 90, '#ffd166', 0.14); g.restore();
      g.restore();
    }
    g.save(); g.translate(p.x, p.y);
    if (p.inv > 0 && Math.floor(time * 24) % 2 === 0) g.globalAlpha = 0.5;
    g.translate(0, Math.sin(time * 7) * 0.7);
    const sq = 1 + Math.sin(time * 8) * 0.035; g.scale(sq, 2 - sq);
    const flick = 0.75 + 0.25 * Math.sin(time * 34);
    const hullImg = window.ART ? window.ART.img('hull_' + hull.id) : null;
    if (hullImg) {
      // v3: remastered raster hull (art faces UP → rotate face + PI/2), afterburner flames + banking on strafe
      const PS = 62;
      const strafe = (player.mx || 0) * (-Math.sin(p.face)) + (player.my || 0) * Math.cos(p.face);
      g.save(); g.rotate(p.face + Math.PI / 2); g.rotate(strafe * 0.17);
      g.save(); g.globalCompositeOperation = 'lighter';
      const flameC = hull.accent;
      g.globalAlpha = 0.34; g.drawImage(SPR.dot(flameC), -PS * 0.24, PS * 0.16, PS * 0.48, PS * 0.86);
      for (const sx of [-1, 1]) {
        const fk2 = 0.72 + 0.28 * Math.sin(time * 38 + sx * 1.7);
        g.save(); g.translate(sx * PS * 0.105, PS * 0.36 + 5 * fk2); g.scale(0.6, 1.3);
        g.globalAlpha = 0.85; g.drawImage(SPR.dot(flameC), -PS * 0.3, -PS * 0.3, PS * 0.6, PS * 0.6);
        g.globalAlpha = 0.9; g.drawImage(SPR.dot('#ffffff'), -PS * 0.13, -PS * 0.13, PS * 0.26, PS * 0.26);
        g.restore();
      }
      g.restore();
      g.drawImage(hullImg, -PS / 2, -PS / 2, PS, PS);
      g.restore();
    } else if (hull.id === 'vanguard') {
      // 뱅가드 — 화이트-시안 스탠다드 전진익 전투기
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-5, 5]) { glowDot(g, -27 - flick * 4, sy, 26 * flick, '#5fd8ff', 0.9); glowDot(g, -36 - flick * 6, sy, 13 * flick, '#dff8ff', 0.85); }
      g.restore();
      // wings (white-silver with cyan edge)
      const wgr = g.createLinearGradient(-14, -20, 8, 0); wgr.addColorStop(0, '#ffffff'); wgr.addColorStop(0.55, '#cfe9f7'); wgr.addColorStop(1, '#5f9fc4');
      poly(g, [[6, -3], [-4, -19], [-16, -18], [-11, -3]], wgr, '#0b3a56', 1.8);
      poly(g, [[6, 3], [-4, 19], [-16, 18], [-11, 3]], wgr, '#0b3a56', 1.8);
      // wingtip light bars + missile tips
      g.fillStyle = '#bff4ff'; rr(g, -19, -20.5, 3.2, 7, 1.2); g.fill(); rr(g, -19, 13.5, 3.2, 7, 1.2); g.fill();
      g.fillStyle = '#e8f6ff'; g.strokeStyle = '#2a7fb5'; g.lineWidth = 1; rr(g, -6, -18.5, 2.6, 7, 1); g.fill(); g.stroke(); rr(g, -6, 11.5, 2.6, 7, 1); g.fill(); g.stroke();
      // tail fins
      poly(g, [[-13, -4], [-22, -9], [-23, -5], [-16, -3]], '#2a5f80', '#9fe8ff', 1.3);
      poly(g, [[-13, 4], [-22, 9], [-23, 5], [-16, 3]], '#2a5f80', '#9fe8ff', 1.3);
      // fuselage
      const fgr = g.createLinearGradient(0, -6, 0, 6); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#e2f5ff'); fgr.addColorStop(1, '#7ab6d8');
      poly(g, [[24, 0], [10, -5.5], [-12, -4.8], [-19, -3], [-19, 3], [-12, 4.8], [10, 5.5]], fgr, '#0b3a56', 2);
      // cyan accent lines
      g.strokeStyle = '#2aa8e0'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(20, 0); g.lineTo(6, 0); g.moveTo(0, -3.6); g.lineTo(-14, -3.2); g.moveTo(0, 3.6); g.lineTo(-14, 3.2); g.stroke();
      // canopy
      g.beginPath(); g.ellipse(7, 0, 6, 2.5, 0, 0, TAU); g.fillStyle = '#5fd8ff'; g.fill(); g.strokeStyle = '#0b4a66'; g.lineWidth = 1.3; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(8.4, -0.5, 2.2, 0.9, 0, 0, TAU); g.fill();
      g.restore();
    } else if (hull.id === 'stormwing') {
      // 스톰윙 — 일렉트릭 블루 델타윙 요격기
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      glowDot(g, -20 - flick * 4, -5, 24 * flick, '#4a9cff', 0.85); glowDot(g, -20 - flick * 4, 5, 24 * flick, '#4a9cff', 0.85);
      glowDot(g, -30 - flick * 6, 0, 15 * flick, '#dff0ff', 0.85);
      g.restore();
      // delta wings
      const dgr = g.createLinearGradient(-16, -16, 20, 0); dgr.addColorStop(0, '#0a1e5c'); dgr.addColorStop(0.5, '#2260e0'); dgr.addColorStop(1, '#9fe0ff');
      poly(g, [[25, 0], [5, -6], [-17, -17], [-14, -5], [-11, 0], [-14, 5], [-17, 17], [5, 6]], dgr, '#081a4a', 2);
      g.strokeStyle = 'rgba(160,228,255,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(22, 0); g.lineTo(5, -5.6); g.lineTo(-16, -16); g.stroke(); g.beginPath(); g.moveTo(22, 0); g.lineTo(5, 5.6); g.lineTo(-16, 16); g.stroke();
      // lightning arcs across wings
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(190,240,255,' + (0.65 + 0.35 * Math.sin(time * 30)) + ')'; g.lineWidth = 1.3;
      for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(2, sy * 7); const ph = (time * 14) % 6; for (let k = 1; k <= 5; k++) { g.lineTo(2 - k * 3.6 + (k % 2 ? 1.8 : -1.8), sy * (7 + k * 2.2) + Math.sin(time * 26 + k * 2 + sy + ph) * 1.6); } g.stroke(); }
      g.restore();
      // canards
      poly(g, [[13, -4], [5, -10], [2, -8], [9, -3]], '#173a8c', '#7fb4ff', 1.3);
      poly(g, [[13, 4], [5, 10], [2, 8], [9, 3]], '#173a8c', '#7fb4ff', 1.3);
      // fuselage
      poly(g, [[24, 0], [10, -4.5], [-10, -5.5], [-17, -3], [-17, 3], [-10, 5.5], [10, 4.5]], '#cfe4ff', '#0d2450', 1.8);
      g.beginPath(); g.ellipse(7, 0, 5.8, 2.2, 0, 0, TAU); g.fillStyle = '#5fd8ff'; g.fill(); g.strokeStyle = '#0d2450'; g.lineWidth = 1.2; g.stroke();
      // wingtip tesla coils (coil stack + orb)
      for (const sy of [-1, 1]) {
        const cx0 = -16, cy0 = sy * 15;
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, cx0, cy0 - sy * 3, 22, '#7fe4ff', 0.85 + 0.15 * Math.sin(time * 40 + sy)); g.restore();
        g.strokeStyle = '#bfe9ff'; g.lineWidth = 1.3;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(cx0, cy0 - sy * (1 + k * 2.2), 3.4 - k * 0.5, 1.2, 0, 0, TAU); g.stroke(); }
        g.fillStyle = '#eafaff'; g.beginPath(); g.arc(cx0, cy0 - sy * 8.2, 3.4, 0, TAU); g.fill(); g.strokeStyle = '#2a7fd8'; g.lineWidth = 1.2; g.stroke();
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(190,240,255,0.9)'; g.lineWidth = 1.1; g.beginPath();
        for (let k = 0; k < 3; k++) { const a = time * 11 + k * 2.1 + sy; g.moveTo(cx0, cy0 - sy * 8.2); g.lineTo(cx0 + Math.cos(a) * 7.5, cy0 - sy * 8.2 + Math.sin(a) * 7.5); }
        g.stroke(); g.restore();
      }
      g.restore();
    } else if (hull.id === 'valkyrie') {
      // 발키리 — 코랄 오렌지 · 다크그레이 중장갑 폭격기/건쉽
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-10, 10]) { glowDot(g, -27 - flick * 4, sy, 22 * flick, '#ff9a3d', 0.88); glowDot(g, -35 - flick * 5, sy, 11 * flick, '#ffe0a8', 0.85); }
      for (const sy of [-21, 21]) glowDot(g, -19 - flick * 2, sy, 12 * flick, '#ff8a3a', 0.7);
      g.restore();
      // broad wings (coral panels over dark frame)
      const wgr = g.createLinearGradient(0, -25, 0, 25); wgr.addColorStop(0, '#ff8a5c'); wgr.addColorStop(0.5, '#d9552a'); wgr.addColorStop(1, '#7a2a10');
      poly(g, [[13, -5], [4, -23], [-13, -25], [-21, -13], [-21, 13], [-13, 25], [4, 23], [13, 5]], wgr, '#1a1412', 2.2);
      // dark leading edge strips
      g.fillStyle = '#3a3f47'; poly(g, [[4, -23], [-13, -25], [-19, -17], [-4, -19]], '#3a3f47', '#121418', 1.4); poly(g, [[4, 23], [-13, 25], [-19, 17], [-4, 19]], '#3a3f47', '#121418', 1.4);
      // weapon pods (twin-barrel cannons on wings)
      for (const sy of [-1, 1]) {
        const py0 = sy * 13;
        g.fillStyle = '#4a4f58'; rr(g, -10, py0 - 4.5, 17, 9, 2.5); g.fill(); g.strokeStyle = '#14161a'; g.lineWidth = 1.6; g.stroke();
        g.fillStyle = '#aeb4bc'; rr(g, 4, py0 - 3.2, 24, 2.6, 1); g.fill(); rr(g, 4, py0 + 0.6, 24, 2.6, 1); g.fill();
        g.fillStyle = '#ff9a3d'; g.fillRect(26, py0 - 3.2, 2.6, 2.6); g.fillRect(26, py0 + 0.6, 2.6, 2.6);
        g.fillStyle = '#14161a'; g.beginPath(); g.arc(-4, py0, 2, 0, TAU); g.fill();
      }
      // fuselage (armored, orange over dark)
      const fgr = g.createLinearGradient(0, -8, 0, 8); fgr.addColorStop(0, '#ff9a6a'); fgr.addColorStop(0.5, '#d9552a'); fgr.addColorStop(1, '#5a2412');
      poly(g, [[24, 0], [15, -6.5], [-13, -8], [-22, -5], [-22, 5], [-13, 8], [15, 6.5]], fgr, '#121418', 2.2);
      g.fillStyle = '#3a3f47'; poly(g, [[24, 0], [15, -6.5], [8, -6], [16, 0], [8, 6], [15, 6.5]], '#3a3f47', '#121418', 1.6);
      g.strokeStyle = 'rgba(255,224,180,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(2, -5.5); g.lineTo(-16, -6); g.moveTo(2, 5.5); g.lineTo(-16, 6); g.stroke();
      // canopy
      g.beginPath(); g.ellipse(6, 0, 6, 2.8, 0, 0, TAU); g.fillStyle = '#ffb347'; g.fill(); g.strokeStyle = '#4a2008'; g.lineWidth = 1.3; g.stroke();
      g.fillStyle = 'rgba(255,246,225,0.85)'; g.beginPath(); g.ellipse(7.4, -0.5, 2.2, 1, 0, 0, TAU); g.fill();
      g.restore();
    } else if (hull.id === 'phantom') {
      // 팬텀 — 에메랄드-바이올렛 후퇴익 스텔스 + 부메랑 블레이드 윙
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-3, 3]) { glowDot(g, -24 - flick * 4, sy, 19 * flick, '#5dffb0', 0.85); glowDot(g, -31 - flick * 5, sy, 10 * flick, '#d9ffe9', 0.8); }
      g.restore();
      // swept-back stealth wings (violet with emerald edge)
      const wgr = g.createLinearGradient(6, -4, -22, -18); wgr.addColorStop(0, '#6a35d0'); wgr.addColorStop(0.6, '#2a145e'); wgr.addColorStop(1, '#140a30');
      poly(g, [[6, -3.5], [-8, -13], [-24, -17], [-15, -5]], wgr, '#5dffb0', 1.6);
      poly(g, [[6, 3.5], [-8, 13], [-24, 17], [-15, 5]], wgr, '#5dffb0', 1.6);
      // boomerang blades on wingtips
      for (const sy of [-1, 1]) {
        const tilt = Math.sin(time * 5 + sy) * 0.14;
        g.save(); g.translate(-16, sy * 13); g.rotate(sy * 0.55 + tilt);
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, 28, '#5dffb0', 0.55); g.restore();
        const bgr = g.createLinearGradient(-11, -7, 11, 7); bgr.addColorStop(0, '#7dffc0'); bgr.addColorStop(0.5, '#4dffa0'); bgr.addColorStop(1, '#1e8a62');
        poly(g, [[12, -5], [-2, -9], [-11, -6], [-4, -2], [-6, 0], [-4, 2], [-11, 6], [-2, 9], [12, 5]], bgr, '#0a3c2c', 1.3);
        g.restore();
      }
      // missiles on wings
      g.fillStyle = '#d9fff0'; g.strokeStyle = '#1e8a62'; g.lineWidth = 1; rr(g, -4, -14, 7, 2.4, 1); g.fill(); g.stroke(); rr(g, -4, 11.6, 7, 2.4, 1); g.fill(); g.stroke();
      // fuselage (stealth diamond)
      const fgr = g.createLinearGradient(0, -6, 0, 6); fgr.addColorStop(0, '#d9c9ff'); fgr.addColorStop(0.5, '#6b3dd6'); fgr.addColorStop(1, '#24104c');
      poly(g, [[26, 0], [7, -5], [-14, -4], [-22, -1.6], [-22, 1.6], [-14, 4], [7, 5]], fgr, '#140a30', 2);
      // emerald inner glow strips
      g.strokeStyle = 'rgba(93,255,176,0.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, -3.6); g.lineTo(-14, -3); g.moveTo(4, 3.6); g.lineTo(-14, 3); g.stroke();
      g.beginPath(); g.ellipse(8, 0, 6, 2.3, 0, 0, TAU); g.fillStyle = '#5dffb0'; g.fill(); g.strokeStyle = '#0a3c2c'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = 'rgba(240,255,250,0.9)'; g.beginPath(); g.ellipse(9.4, -0.5, 2.2, 0.9, 0, 0, TAU); g.fill();
      g.restore();
    } else if (hull.id === 'glacier') {
      // 글레이셔 — 프로스트 크리스탈 요격기
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-4, 4]) { glowDot(g, -24 - flick * 4, sy, 20 * flick, '#a8ecff', 0.9); glowDot(g, -32 - flick * 5, sy, 10 * flick, '#ffffff', 0.85); }
      g.restore();
      for (const sy of [-1, 1]) {
        const wgr = g.createLinearGradient(6, sy * 4, -20, sy * 20); wgr.addColorStop(0, '#eafcff'); wgr.addColorStop(0.55, '#7fd8f2'); wgr.addColorStop(1, '#1e6a92');
        poly(g, [[4, sy * 3], [-6, sy * 12], [-20, sy * 21], [-18, sy * 13], [-12, sy * 5]], wgr, '#0b3a56', 1.8);
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(200,248,255,0.85)'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(0, sy * 5); g.lineTo(-17, sy * 18); g.stroke();
        for (let k = 0; k < 3; k++) { const a = time * 2.2 + k * 2.1 + sy; g.beginPath(); g.arc(-12, sy * 13, 4 + k * 1.5, a, a + 0.9); g.stroke(); }
        g.restore();
      }
      const fgr = g.createLinearGradient(0, -6, 0, 6); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#d9f8ff'); fgr.addColorStop(1, '#4fa8cc');
      poly(g, [[25, 0], [9, -5.5], [-13, -5], [-21, -2], [-21, 2], [-13, 5], [9, 5.5]], fgr, '#0b3a56', 2);
      poly(g, [[10, 0], [0, -3.2], [-4, 0], [0, 3.2]], '#a8ecff', '#0b3a56', 1.2);
      // frost halo
      g.save(); g.globalCompositeOperation = 'lighter'; g.rotate(time * 0.9); g.strokeStyle = 'rgba(180,245,255,0.75)'; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke(); g.setLineDash([]);
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.beginPath(); g.moveTo(Math.cos(a) * 27, Math.sin(a) * 27); g.lineTo(Math.cos(a) * 34, Math.sin(a) * 34); g.stroke(); }
      g.restore();
      g.beginPath(); g.ellipse(7, 0, 5.8, 2.2, 0, 0, TAU); g.fillStyle = '#eafcff'; g.fill(); g.strokeStyle = '#1e6a92'; g.lineWidth = 1.2; g.stroke();
      g.restore();
    } else if (hull.id === 'tempest') {
      // 템페스트 — 트윈 레일 캐논 골든 저격기
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      glowDot(g, -22 - flick * 4, 0, 24 * flick, '#ffd166', 0.88); glowDot(g, -31 - flick * 5, 0, 12 * flick, '#fff6d6', 0.85);
      g.restore();
      const wgr = g.createLinearGradient(2, -4, -22, -18); wgr.addColorStop(0, '#fff3c9'); wgr.addColorStop(0.5, '#e2a82e'); wgr.addColorStop(1, '#6a4a10');
      poly(g, [[4, -4], [-8, -13], [-24, -17], [-15, -6]], wgr, '#3a2a08', 1.8);
      poly(g, [[4, 4], [-8, 13], [-24, 17], [-15, 6]], wgr, '#3a2a08', 1.8);
      // twin rail barrels
      for (const sy of [-6.5, 6.5]) {
        g.fillStyle = '#3a2a08'; rr(g, 4, sy - 2.6, 32, 5.2, 1.6); g.fill();
        g.fillStyle = '#ffe9a8'; rr(g, 6, sy - 1.5, 29, 3, 1.2); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,225,130,' + (0.55 + 0.35 * Math.sin(time * 22 + sy)) + ')'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(32, sy); g.lineTo(48, sy); g.stroke(); g.restore();
        g.fillStyle = '#fff3c9'; g.fillRect(33, sy - 1.6, 3, 3.2);
      }
      const fgr = g.createLinearGradient(0, -6, 0, 6); fgr.addColorStop(0, '#fffbe8'); fgr.addColorStop(0.5, '#ffd166'); fgr.addColorStop(1, '#9a6a12');
      poly(g, [[26, 0], [10, -5], [-14, -4.6], [-21, -1.8], [-21, 1.8], [-14, 4.6], [10, 5]], fgr, '#3a2a08', 2);
      g.fillStyle = '#ffe27a'; g.beginPath(); g.ellipse(8, 0, 6, 2.2, 0, 0, TAU); g.fill(); g.strokeStyle = '#6a4a10'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(18, -2.6); g.lineTo(-12, -2.8); g.moveTo(18, 2.6); g.lineTo(-12, 2.8); g.stroke();
      g.restore();
    } else if (hull.id === 'inferno') {
      // 인페르노 — 화염 폭격기
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-10, 10]) { glowDot(g, -27 - flick * 4, sy, 22 * flick, '#ff7a3d', 0.9); glowDot(g, -35 - flick * 5, sy, 11 * flick, '#ffe0a8', 0.85); }
      g.restore();
      const wgr = g.createLinearGradient(0, -24, 0, 24); wgr.addColorStop(0, '#ffb066'); wgr.addColorStop(0.5, '#d94a1a'); wgr.addColorStop(1, '#5a1a08');
      poly(g, [[12, -5], [3, -22], [-13, -24], [-20, -12], [-20, 12], [-13, 24], [3, 22], [12, 5]], wgr, '#1a0e08', 2.2);
      // rocket pods
      for (const sy of [-1, 1]) {
        const py0 = sy * 13;
        g.fillStyle = '#3a1c10'; rr(g, -9, py0 - 4.6, 16, 9.2, 2.6); g.fill(); g.strokeStyle = '#120806'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = '#ffb347'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, py0 - 2.8 + k * 2.8, 1.3, 0, TAU); g.fill(); }
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 8 + flick * 2, py0, 10, '#ffd166', 0.6); g.restore();
      }
      const fgr = g.createLinearGradient(0, -7, 0, 7); fgr.addColorStop(0, '#ffd0a0'); fgr.addColorStop(0.5, '#e0561a'); fgr.addColorStop(1, '#5a1a08');
      poly(g, [[24, 0], [14, -6.2], [-12, -7.4], [-21, -4.6], [-21, 4.6], [-12, 7.4], [14, 6.2]], fgr, '#1a0e08', 2.2);
      g.beginPath(); g.ellipse(6, 0, 5.8, 2.6, 0, 0, TAU); g.fillStyle = '#ffb347'; g.fill(); g.strokeStyle = '#4a2008'; g.lineWidth = 1.3; g.stroke();
      g.restore();
    } else if (hull.id === 'eclipse') {
      // 이클립스 — 이클립스 링 오비탈 기체
      g.save();
      g.save(); g.rotate(time * 0.8); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(179,136,255,0.85)'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 34, 0.2, 2.5); g.stroke(); g.beginPath(); g.arc(0, 0, 34, 3.3, 5.6); g.stroke();
      g.fillStyle = 'rgba(220,200,255,0.85)'; g.beginPath(); g.arc(34, 0, 2.6, 0, TAU); g.fill(); g.beginPath(); g.arc(-34, 0, 2.6, 0, TAU); g.fill();
      g.restore();
      g.restore();
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      glowDot(g, -22 - flick * 4, -4, 20 * flick, '#b388ff', 0.9); glowDot(g, -22 - flick * 4, 4, 20 * flick, '#b388ff', 0.9); glowDot(g, -30 - flick * 5, 0, 11 * flick, '#efe6ff', 0.85);
      g.restore();
      // crescent wings
      for (const sy of [-1, 1]) {
        const wgr = g.createLinearGradient(4, sy * 3, -20, sy * 18); wgr.addColorStop(0, '#efe8ff'); wgr.addColorStop(0.5, '#7b52e0'); wgr.addColorStop(1, '#24124c');
        poly(g, [[5, sy * 3], [-5, sy * 10], [-21, sy * 17], [-12, sy * 9], [-4, sy * 4]], wgr, '#150a30', 1.7);
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(200,170,255,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.arc(-10, sy * 10, 6, sy > 0 ? 0.2 : 3.3, sy > 0 ? 2.6 : 5.7); g.stroke(); g.restore();
      }
      const fgr = g.createLinearGradient(0, -5, 0, 5); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#b388ff'); fgr.addColorStop(1, '#3a1c70');
      poly(g, [[25, 0], [9, -4.6], [-13, -4.4], [-20, -1.6], [-20, 1.6], [-13, 4.4], [9, 4.6]], fgr, '#150a30', 1.9);
      g.fillStyle = '#efe8ff'; g.beginPath(); g.ellipse(8, 0, 5.4, 2.1, 0, 0, TAU); g.fill(); g.strokeStyle = '#2a1456'; g.lineWidth = 1.2; g.stroke();
      g.restore();
    } else if (hull.id === 'overlord') {
      // 오버로드 — 크림슨 전진익 스트라이커
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-6, 6]) { glowDot(g, -26 - flick * 4, sy, 22 * flick, '#ff4d7d', 0.9); glowDot(g, -34 - flick * 5, sy, 11 * flick, '#ffe0e8', 0.85); }
      g.restore();
      // forward-swept blades
      for (const sy of [-1, 1]) {
        const wgr = g.createLinearGradient(8, sy * 4, -10, sy * 22); wgr.addColorStop(0, '#ffe3e8'); wgr.addColorStop(0.5, '#c9204c'); wgr.addColorStop(1, '#4a0a1e');
        poly(g, [[14, sy * 4], [8, sy * 12], [-12, sy * 23], [-6, sy * 12], [0, sy * 5]], wgr, '#24060e', 1.9);
        g.strokeStyle = 'rgba(255,150,180,0.75)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(10, sy * 7); g.lineTo(-8, sy * 19); g.stroke();
      }
      // twin blades / spikes
      poly(g, [[18, -2], [-8, -16], [-16, -18], [-10, -8], [0, -2]], '#8a1f3d', '#ff8aac', 1.4);
      poly(g, [[18, 2], [-8, 16], [-16, 18], [-10, 8], [0, 2]], '#8a1f3d', '#ff8aac', 1.4);
      const fgr = g.createLinearGradient(0, -6, 0, 6); fgr.addColorStop(0, '#ffe3e8'); fgr.addColorStop(0.5, '#d02050'); fgr.addColorStop(1, '#4a0a1e');
      poly(g, [[27, 0], [11, -5.4], [-13, -5], [-21, -2], [-21, 2], [-13, 5], [11, 5.4]], fgr, '#24060e', 2);
      g.beginPath(); g.ellipse(8, 0, 6, 2.4, 0, 0, TAU); g.fillStyle = '#ffd166'; g.fill(); g.strokeStyle = '#4a0a1e'; g.lineWidth = 1.2; g.stroke();
      // 3 red vent strips glow
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,77,125,' + (0.6 + 0.35 * Math.sin(time * 18)) + ')'; g.lineWidth = 1.4;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-2 - k * 4, -3.2); g.lineTo(-2 - k * 4, 3.2); g.stroke(); }
      g.restore();
      g.restore();
    } else if (hull.id === 'solaris') {
      // 솔라리스 — 항성 코어 기체
      g.save(); g.rotate(p.face);
      // sun rays
      g.save(); g.globalCompositeOperation = 'lighter'; g.rotate(time * 0.6);
      for (let k = 0; k < 10; k++) { const a = k * TAU / 10; const ln = 16 + (k % 2 ? 5 : 9) + Math.sin(time * 5 + k) * 2; g.strokeStyle = 'rgba(255,190,80,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); g.lineTo(Math.cos(a) * (22 + ln), Math.sin(a) * (22 + ln)); g.stroke(); }
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, -19 - flick * 3, 0, 28 * flick, '#ffb347', 0.9); glowDot(g, 0, 0, 30, '#fff3c9', 0.25); g.restore();
      const wgr = g.createLinearGradient(0, -20, 0, 20); wgr.addColorStop(0, '#fff7d6'); wgr.addColorStop(0.5, '#ffb347'); wgr.addColorStop(1, '#b05a00');
      poly(g, [[6, -4], [-4, -18], [-18, -20], [-13, -6]], wgr, '#4a2800', 1.8);
      poly(g, [[6, 4], [-4, 18], [-18, 20], [-13, 6]], wgr, '#4a2800', 1.8);
      const fgr = g.createLinearGradient(0, -7, 0, 7); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#ffd166'); fgr.addColorStop(1, '#b05a00');
      poly(g, [[25, 0], [12, -6.4], [-10, -7], [-19, -4], [-19, 4], [-10, 7], [12, 6.4]], fgr, '#4a2800', 2.1);
      g.beginPath(); g.arc(2, 0, 5.6, 0, TAU); g.fillStyle = '#fff6d6'; g.fill(); g.strokeStyle = '#b05a00'; g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.arc(2, 0, 3, 0, TAU); g.fillStyle = '#ff8a3a'; g.fill();
      g.restore();
    } else if (hull.id === 'seraphim') {
      // 세라핌 — 백금 날개 + 골든 헤일로
      g.save();
      g.save(); g.rotate(time * 0.7); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,233,168,0.95)'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 41, 0, TAU); g.stroke(); g.restore();
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-5, 5]) { glowDot(g, -24 - flick * 4, sy, 22 * flick, '#ffe9a8', 0.9); glowDot(g, -33 - flick * 5, sy, 11 * flick, '#ffffff', 0.9); }
      g.restore();
      // layered feather wings
      for (const sy of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const len = 20 - k * 4, ang = 0.42 + k * 0.22;
          g.save(); g.rotate(sy * ang); g.translate(0, sy * (4 + k * 1.5));
          const wgr = g.createLinearGradient(0, 0, -len, 0); wgr.addColorStop(0, '#ffffff'); wgr.addColorStop(0.55, '#ffe9a8'); wgr.addColorStop(1, '#c99a30');
          poly(g, [[2, 0], [-len * 0.5, -3.4], [-len, -1.4], [-len * 0.6, 1.2], [-len * 0.15, 2.6]], wgr, '#6a4a10', 1.3);
          g.restore();
        }
      }
      const fgr = g.createLinearGradient(0, -6, 0, 6); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#fff6d6'); fgr.addColorStop(1, '#b8923a');
      poly(g, [[25, 0], [10, -5.2], [-12, -4.8], [-20, -2], [-20, 2], [-12, 4.8], [10, 5.2]], fgr, '#4a3608', 1.9);
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.ellipse(8, 0, 5.8, 2.3, 0, 0, TAU); g.fill(); g.strokeStyle = '#6a4a10'; g.lineWidth = 1.2; g.stroke();
      g.restore();
      g.restore();
    } else if (hull.id === 'omega') {
      // 오메가 — 미틱 플래그십 (바이올렛-핑크 트윈 프롱 + 리액터 코어)
      g.save();
      g.save(); g.rotate(-time * 0.9); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.save(); g.rotate(a); poly(g, [[46, 0], [54, -4.6], [48, -6.4], [42, -3.6]], 'rgba(244,114,182,0.82)', 'rgba(255,200,230,0.9)', 1); g.restore(); }
      g.restore();
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-8, 8]) { glowDot(g, -27 - flick * 4, sy, 24 * flick, '#f472b6', 0.9); glowDot(g, -35 - flick * 6, sy, 12 * flick, '#ffffff', 0.9); }
      for (const sy of [-3, 3]) { glowDot(g, -26 - flick * 4, sy, 18 * flick, '#c084fc', 0.85); glowDot(g, -32 - flick * 5, sy, 9 * flick, '#ffffff', 0.85); }
      g.restore();
      // large swept wings
      const wgr = g.createLinearGradient(2, -5, -26, -22); wgr.addColorStop(0, '#ffffff'); wgr.addColorStop(0.45, '#c084fc'); wgr.addColorStop(1, '#4c1d95');
      poly(g, [[4, -4], [-9, -14], [-27, -23], [-18, -8], [-8, -4]], wgr, '#f472b6', 1.8);
      poly(g, [[4, 4], [-9, 14], [-27, 23], [-18, 8], [-8, 4]], wgr, '#f472b6', 1.8);
      // twin forward prongs
      for (const sy of [-1, 1]) {
        g.fillStyle = '#f9a8d4'; poly(g, [[20, sy * 2.5], [34, sy * 10], [37, sy * 8.6], [26, sy * 2]], '#f472b6', '#ffffff', 1.2);
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 37, sy * 9, 12, '#ffffff', 0.8 + 0.2 * Math.sin(time * 16 + sy)); g.restore();
      }
      const fgr = g.createLinearGradient(0, -7, 0, 7); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#c084fc'); fgr.addColorStop(1, '#3b0f6e');
      poly(g, [[30, 0], [11, -6], [-14, -6], [-24, -3.6], [-24, 3.6], [-14, 6], [11, 6]], fgr, '#2a0a52', 2.1);
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 4, 0, 22, '#ffffff', 0.75 + 0.25 * Math.sin(time * 10)); g.restore();
      g.beginPath(); g.arc(4, 0, 3.6, 0, TAU); g.fillStyle = '#f472b6'; g.fill(); g.strokeStyle = '#2a0a52'; g.lineWidth = 1.2; g.stroke();
      g.restore();
      g.restore();
    } else if (hull.id === 'admin') {
      // ADMIN // ZERO — 백금-골드 에이스 + 골든 벌컨 + 4발 추진기 + 금색/크림슨 이중 회전 헤일로 + 다이아몬드 위성
      g.save();
      g.save(); g.rotate(time * 0.9); g.strokeStyle = 'rgba(255,209,102,0.9)'; g.lineWidth = 2.2; g.setLineDash([6, 4]); g.beginPath(); g.arc(0, 0, 29, 0, TAU); g.stroke(); g.setLineDash([]); g.restore();
      g.save(); g.rotate(-time * 0.7); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.save(); g.rotate(a); poly(g, [[44, 0], [51, -4.2], [46, -6], [40, -3.4]], 'rgba(255,59,92,0.82)', 'rgba(255,140,150,0.9)', 1); g.restore(); }
      g.restore();
      g.save(); g.rotate(time * 1.3); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.6; g.save(); g.rotate(a); g.strokeStyle = 'rgba(255,209,102,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(53, 0); g.lineTo(66, 0); g.stroke(); poly(g, [[72, 0], [67, -4.4], [62, 0], [67, 4.4]], '#ffe9a8', '#ff3b5c', 1); g.restore(); }
      g.restore();
      g.restore();
      g.save(); g.rotate(p.face);
      // 4 boosters (2 big center + 2 small outer)
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sy of [-8, 8]) { glowDot(g, -27 - flick * 4, sy, 22 * flick, '#ffb347', 0.9); glowDot(g, -35 - flick * 6, sy, 12 * flick, '#fff3d6', 0.9); }
      for (const sy of [-3, 3]) { glowDot(g, -26 - flick * 4, sy, 18 * flick, '#ffd166', 0.85); glowDot(g, -32 - flick * 5, sy, 9 * flick, '#ffffff', 0.85); }
      g.restore();
      // wide swept wings (platinum with gold edges)
      const wgr = g.createLinearGradient(2, -5, -24, -20); wgr.addColorStop(0, '#ffffff'); wgr.addColorStop(0.5, '#d4dde6'); wgr.addColorStop(1, '#8a98a8');
      poly(g, [[4, -4], [-10, -14], [-26, -21], [-16, -6]], wgr, '#ffd166', 1.8);
      poly(g, [[4, 4], [-10, 14], [-26, 21], [-16, 6]], wgr, '#ffd166', 1.8);
      // wing gold trim
      g.strokeStyle = '#ffd166'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, -7.2); g.lineTo(-17, -16); g.moveTo(0, 7.2); g.lineTo(-17, 16); g.stroke();
      // twin golden vulcans mounted on wings
      for (const sy of [-1, 1]) {
        const vy = sy * 11;
        g.fillStyle = '#d9a92a'; rr(g, -8, vy - 4, 16, 8, 2.5); g.fill(); g.strokeStyle = '#6a4a10'; g.lineWidth = 1.4; g.stroke();
        g.fillStyle = '#ffe9a8'; rr(g, 6, vy - 2.6, 26, 5.2, 1.6); g.fill(); g.strokeStyle = '#6a4a10'; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = '#3a2a08'; g.fillRect(20, vy - 1.2, 2.4, 2.4); g.fillRect(25, vy - 1.2, 2.4, 2.4);
        g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 33 + flick * 3, vy, 14 + 4 * flick, '#fff3c9', 0.85); g.restore();
      }
      // platinum fuselage
      const fgr = g.createLinearGradient(0, -7, 0, 7); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#eef5fb'); fgr.addColorStop(1, '#9fb2c4');
      poly(g, [[32, 0], [12, -6], [-14, -6], [-24, -4], [-24, 4], [-14, 6], [12, 6]], fgr, '#3a4a5a', 2.2);
      g.strokeStyle = '#ffd166'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(4, -4.6); g.lineTo(-16, -4.6); g.moveTo(4, 4.6); g.lineTo(-16, 4.6); g.moveTo(26, 0); g.lineTo(12, 0); g.stroke();
      // gold canopy
      g.beginPath(); g.ellipse(9, 0, 6.4, 2.5, 0, 0, TAU); g.fillStyle = '#ffd166'; g.fill(); g.strokeStyle = '#7a5a10'; g.lineWidth = 1.3; g.stroke();
      g.fillStyle = 'rgba(255,248,220,0.9)'; g.beginPath(); g.ellipse(10.4, -0.5, 2.2, 0.9, 0, 0, TAU); g.fill();
      // rear tail fins
      poly(g, [[-16, -4], [-25, -9], [-27, -5], [-19, -3]], '#c9d4de', '#ffd166', 1.3);
      poly(g, [[-16, 4], [-25, 9], [-27, 5], [-19, 3]], '#c9d4de', '#ffd166', 1.3);
      g.restore();
    } else {
      g.save(); g.rotate(p.face);
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, -24, 0, 22, '#5fd8ff', 0.85); g.restore();
      const fgr = g.createLinearGradient(0, -6, 0, 6); fgr.addColorStop(0, '#ffffff'); fgr.addColorStop(0.5, '#d6f4ff'); fgr.addColorStop(1, '#6fb4d8');
      poly(g, [[22, 0], [6, -6], [-14, -4.5], [-18, -2.2], [-18, 2.2], [-14, 4.5], [6, 6]], fgr, '#0b3a56', 2);
      g.restore();
    }
    if (awakenActive(hull)) { g.save(); g.save(); g.rotate(p.face + Math.PI / 2); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = HX(hull.accent, 0.9); g.lineWidth = 2; for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(sy * 18, -6); g.lineTo(sy * 28, 20); g.stroke(); g.beginPath(); g.arc(sy * 28, 20, 3.4, 0, TAU); g.stroke(); }
      g.restore(); g.save(); g.rotate(-time * 1.6); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,209,102,0.9)'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.arc(0, 0, 37, 0, TAU); g.stroke(); g.setLineDash([]); g.restore(); g.restore(); }
    if (p.muzzle > 0) { const mx = Math.cos(p.face) * 30, my = Math.sin(p.face) * 30; g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, mx, my, 34, hull.accent, 0.9); g.restore(); }
    g.restore();
    const bw = 32, frac = clamp(p.hp / p.maxHp, 0, 1);
    g.fillStyle = 'rgba(6,14,24,0.82)'; rr(g, p.x - bw / 2 - 1, p.y + 21, bw + 2, 6.5, 3); g.fill();
    g.fillStyle = frac > 0.5 ? '#5dffa0' : frac > 0.25 ? '#ffd166' : '#ff5d6c';
    rr(g, p.x - bw / 2, p.y + 22, Math.max(0.1, bw * frac), 4.5, 2.2); g.fill();
  }
  let lobbyLift = -30, lobbyLiftT = -99, lobbyLiftKey = '';
  function drawLobbyScene(g) {
    // v3: keep the showcase fighter visible above the (glass) hull panel, whatever its height
    if (lobbyLiftT < 0 || time - lobbyLiftT > 0.4 || lobbyLiftKey !== W + 'x' + H) {
      lobbyLiftT = time; lobbyLiftKey = W + 'x' + H;
      try {
        const pn = document.querySelector('.hull-panel');
        if (pn) {
          const r = pn.getBoundingClientRect();
          const shipY = H / 2 + (-78 - cam.y) * viewScale;
          const want = Math.min(r.top - 50, H * 0.60);
          lobbyLift = clamp((want - shipY) / viewScale, -130, -14);
        }
      } catch (e) { lobbyLift = -30; }
    }
    g.save(); g.translate(0, lobbyLift);
    drawPlayer(g);
    for (let i = 0; i < 6; i++) {
      const a = time * 0.35 + i * TAU / 6, R = 86 + Math.sin(time * 0.9 + i) * 14;
      const key = (i % 2 ? 'c' : 'g') + (i % 3);
      const spr = SPR.gems[key]; const s = SPR.gemSize[key] * 0.85;
      g.drawImage(spr, Math.cos(a) * R - s / 2, -96 + Math.sin(a) * R * 0.62 - s / 2, s, s);
    }
    g.restore();
  }

  /* ============================================================
     v3.1 SIGNATURE SKILL VFX — render-only layer.
     · No gameplay logic / balance / damage / cooldown / RNG change.
     · All glows = SPR.dot or pre-baked canvas (VFX.c) + 'lighter'.
     · VFX randomness = deterministic hash (vhash), never Math.random().
     ============================================================ */
  const VFX = {
    c: {}, ev: [], trail: new WeakMap(),
    bSeen: new Set(), sSeen: new Set(), pSeen: new Set(), hSeen: new Map(),
    prev: { run: -1, stage: -1, rift: false, ult: null, chrono: 0 },
    divT: -99, zeroT: -99, omegaT: -99, droneT: -99, chronoAt: -99, stormAt: -99,
    frame: 0, lod: 1
  };
  function vhash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function vh(n, a, b) { return a + (b - a) * vhash(n); }
  function vfxReset() {
    VFX.ev.length = 0; VFX.bSeen.clear(); VFX.sSeen.clear(); VFX.pSeen.clear(); VFX.hSeen.clear();
    VFX.trail = new WeakMap(); VFX.prev.ult = null; VFX.prev.chrono = 0;
    VFX.divT = -99; VFX.zeroT = -99; VFX.omegaT = -99; VFX.droneT = -99; VFX.chronoAt = -99; VFX.stormAt = -99;
  }
  function vfxAdd(k, x, y, r, dur, opt) {
    if (VFX.ev.length >= 72) VFX.ev.shift();
    const e = { k: k, x: x, y: y, r: r || 0, t0: time, dur: dur, seed: vhash(x * 0.37 + y * 0.61 + VFX.ev.length) * 100 };
    if (opt) for (const key in opt) e[key] = opt[key];
    VFX.ev.push(e); return e;
  }
  function vfxBake(key, w, h, fn) {
    let c = VFX.c[key]; if (c) return c;
    c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.translate(w / 2, h / 2); g.lineJoin = 'round'; g.lineCap = 'round';
    try { fn(g, w, h); } catch (err) { }
    VFX.c[key] = c; return c;
  }

  /* ---------- baked sprites ---------- */
  function vfxCrescent(evolved) {
    return vfxBake(evolved ? 'cresS' : 'cresB', 128, 128, function (g) {
      const HA = evolved ? 0.46 : 0.62, RC = 50, TH = evolved ? 5.2 : 7.0;
      const main = evolved ? '#9ff4ff' : '#8ff0ff';
      const outer = [], inner = [], N = 22;
      for (let i = 0; i <= N; i++) {
        const t = -1 + 2 * i / N, ang = t * HA;
        const prof = Math.pow(Math.max(0, 1 - Math.abs(t)), 0.62) * (t > 0 ? 1 : 0.6);
        const th = TH * prof + 0.35;
        outer.push([Math.cos(ang) * (RC + th), Math.sin(ang) * (RC + th)]);
        inner.push([Math.cos(ang) * (RC - th), Math.sin(ang) * (RC - th)]);
      }
      g.beginPath(); g.moveTo(outer[0][0], outer[0][1]);
      for (let i = 1; i <= N; i++) g.lineTo(outer[i][0], outer[i][1]);
      for (let i = N; i >= 0; i--) g.lineTo(inner[i][0], inner[i][1]);
      g.closePath();
      const rg = g.createRadialGradient(0, 0, RC - TH, 0, 0, RC + TH);
      rg.addColorStop(0, HX(main, 0.0));
      rg.addColorStop(0.45, HX(main, 0.55));
      rg.addColorStop(0.85, HX(evolved ? '#dff8ff' : '#e8fbff', 0.92));
      rg.addColorStop(1, HX('#ffffff', 0.98));
      g.fillStyle = rg; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.6; g.beginPath();
      for (let i = 3; i <= N - 1; i++) { if (i === 3) g.moveTo(outer[i][0], outer[i][1]); else g.lineTo(outer[i][0], outer[i][1]); }
      g.stroke();
    });
  }
  function vfxShuriken(cyan) {
    return vfxBake(cyan ? 'shurikenC' : 'shurikenV', 128, 128, function (g) {
      for (let i = 0; i < 4; i++) {
        g.save(); g.rotate(i * TAU / 4);
        g.beginPath();
        g.moveTo(7, 2);
        g.quadraticCurveTo(26, -6, 58, -7);
        g.quadraticCurveTo(38, 6, 30, 15);
        g.quadraticCurveTo(20, 10, 7, 6);
        g.closePath();
        const gr = g.createLinearGradient(8, 0, 58, 0);
        if (cyan) { gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(0.4, 'rgba(170,255,238,0.95)'); gr.addColorStop(1, 'rgba(80,240,205,0.35)'); }
        else { gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.4, 'rgba(210,190,255,0.92)'); gr.addColorStop(1, 'rgba(165,120,255,0.35)'); }
        g.fillStyle = gr; g.fill();
        g.strokeStyle = cyan ? 'rgba(225,255,250,0.95)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 1.3; g.stroke();
        g.restore();
      }
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
      g.strokeStyle = cyan ? 'rgba(120,255,230,0.9)' : 'rgba(190,150,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke();
    });
  }
  function vfxFlame(blue) {
    return vfxBake(blue ? 'flameB' : 'flameW', 56, 96, function (g) {
      g.beginPath();
      g.moveTo(0, -44);
      g.bezierCurveTo(11, -28, 22, -12, 20, 12);
      g.bezierCurveTo(18, 34, 8, 42, 0, 43);
      g.bezierCurveTo(-8, 42, -18, 34, -20, 12);
      g.bezierCurveTo(-22, -12, -11, -28, 0, -44);
      g.closePath();
      const gr = g.createRadialGradient(0, 26, 2, 0, 6, 52);
      if (blue) { gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(0.22, 'rgba(191,233,255,0.96)'); gr.addColorStop(0.55, 'rgba(74,180,255,0.85)'); gr.addColorStop(1, 'rgba(18,80,220,0)'); }
      else { gr.addColorStop(0, 'rgba(255,252,230,0.98)'); gr.addColorStop(0.18, 'rgba(255,214,96,0.97)'); gr.addColorStop(0.45, 'rgba(255,140,36,0.9)'); gr.addColorStop(0.75, 'rgba(255,74,16,0.55)'); gr.addColorStop(1, 'rgba(255,40,0,0)'); }
      g.fillStyle = gr; g.fill();
    });
  }
  function vfxSmoke() {
    return vfxBake('smoke', 64, 64, function (g) {
      const gr = g.createRadialGradient(0, 0, 2, 0, 0, 30);
      gr.addColorStop(0, 'rgba(64,68,80,0.62)'); gr.addColorStop(0.6, 'rgba(40,44,56,0.36)'); gr.addColorStop(1, 'rgba(20,24,34,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill();
    });
  }
  function vfxCrack(variant) {
    return vfxBake('crack' + variant, 256, 256, function (g) {
      const n = variant === 0 ? 11 : 13;
      for (let pass = 0; pass < 2; pass++) {
        g.strokeStyle = variant === 0 ? (pass ? 'rgba(255,240,190,0.95)' : 'rgba(255,120,30,0.5)') : (pass ? 'rgba(255,238,175,0.95)' : 'rgba(180,110,255,0.5)');
        g.lineWidth = pass ? 1.7 : 4.5;
        for (let i = 0; i < n; i++) {
          const a0 = i * TAU / n + vh(i * 3.1 + variant, -0.22, 0.22);
          const len = vh(i * 7.7 + variant * 2, 74, 118);
          let px = Math.cos(a0) * 5, py = Math.sin(a0) * 5;
          g.beginPath(); g.moveTo(px, py);
          for (let s2 = 1; s2 <= 5; s2++) {
            const d = len * s2 / 5; const j = vh(i * 13 + s2 * 5.3 + variant, -0.16, 0.16);
            px = Math.cos(a0 + j) * d; py = Math.sin(a0 + j) * d; g.lineTo(px, py);
            if (s2 === 3 && i % 2 === 0) { const bj = a0 + (i % 4 ? 0.55 : -0.55); g.lineTo(px + Math.cos(bj) * 16, py + Math.sin(bj) * 16); g.moveTo(px, py); }
          }
          g.stroke();
        }
      }
    });
  }
  function vfxAccretion() {
    return vfxBake('accretion', 256, 256, function (g) {
      const rg0 = g.createRadialGradient(0, 0, 24, 0, 0, 124);
      rg0.addColorStop(0, 'rgba(255,175,250,0.34)');
      rg0.addColorStop(0.35, 'rgba(200,115,255,0.18)');
      rg0.addColorStop(0.8, 'rgba(120,70,220,0.06)');
      rg0.addColorStop(1, 'rgba(80,40,160,0)');
      g.fillStyle = rg0; g.beginPath(); g.arc(0, 0, 124, 0, TAU); g.fill();
      for (let arm = 0; arm < 3; arm++) {
        for (let i = 0; i < 70; i++) {
          const t = i / 69; const r = 24 + t * 102; const ang = arm * TAU / 3 + t * 5.4;
          const x = Math.cos(ang) * r, y = Math.sin(ang) * r * 0.94;
          const sz = 2.0 + (1 - t) * 6.0 + vh(arm * 53 + i * 7, 0, 2.4);
          const al = 0.3 + 0.65 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
          g.fillStyle = t < 0.2 ? 'rgba(255,255,255,' + al + ')' : t < 0.5 ? 'rgba(255,160,250,' + al + ')' : 'rgba(180,115,255,' + al + ')';
          g.beginPath(); g.arc(x, y, sz * 0.5, 0, TAU); g.fill();
        }
      }
      g.lineWidth = 1.6;
      for (let arm = 0; arm < 3; arm++) {
        g.strokeStyle = arm % 2 ? 'rgba(255,190,250,0.5)' : 'rgba(200,150,255,0.5)';
        g.beginPath();
        for (let i = 0; i <= 40; i++) { const t = i / 40, r = 24 + t * 102, ang = arm * TAU / 3 + t * 5.4; if (i) g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r * 0.94); else g.moveTo(Math.cos(ang) * r, Math.sin(ang) * r * 0.94); }
        g.stroke();
      }
    });
  }
  function vfxSnow() {
    return vfxBake('snow', 128, 128, function (g) {
      g.strokeStyle = 'rgba(225,250,255,0.95)'; g.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate(i * TAU / 6);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -56); g.stroke();
        for (const d of [[-18, 12], [-31, 10], [-44, 7]]) {
          g.beginPath(); g.moveTo(0, d[0]); g.lineTo(d[1], d[0] - d[1] * 0.8); g.moveTo(0, d[0]); g.lineTo(-d[1], d[0] - d[1] * 0.8); g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.moveTo(0, -60); g.lineTo(3.2, -54); g.lineTo(0, -48); g.lineTo(-3.2, -54); g.closePath(); g.fill();
        g.restore();
      }
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(0, 0, 4.5, 0, TAU); g.fill();
    });
  }
  function vfxDial() {
    return vfxBake('dial', 400, 400, function (g) {
      g.strokeStyle = 'rgba(180,244,255,0.8)'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 186, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(180,244,255,0.4)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 168, 0, TAU); g.stroke();
      g.beginPath(); g.arc(0, 0, 108, 0, TAU); g.stroke();
      for (let i = 0; i < 60; i++) {
        const a = i * TAU / 60; const major = i % 5 === 0; const r0 = major ? 162 : 174, r1 = 186;
        g.strokeStyle = major ? 'rgba(215,250,255,0.9)' : 'rgba(150,230,255,0.5)'; g.lineWidth = major ? 2.6 : 1.2;
        g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
      }
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = k ? 'rgba(150,230,255,0.35)' : 'rgba(200,180,255,0.5)'; g.lineWidth = 1.3; g.beginPath();
        for (let i = 0; i < 3; i++) { const a = -TAU * k / 3 + i * TAU / 3; const x = Math.cos(a) * 108, y = Math.sin(a) * 108; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.closePath(); g.stroke();
      }
      g.strokeStyle = 'rgba(200,246,255,0.55)'; g.lineWidth = 1.4; g.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; const x = Math.cos(a) * 78, y = Math.sin(a) * 78; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath(); g.stroke();
      try {
        g.font = '600 20px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(210,248,255,0.85)';
        const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12 - Math.PI / 2; g.save(); g.translate(Math.cos(a) * 138, Math.sin(a) * 138); g.rotate(a + Math.PI / 2); g.fillText(R[i], 0, 0); g.restore(); }
      } catch (err) { }
    });
  }
  function vfxStormCloud() {
    return vfxBake('storm', 440, 190, function (g) {
      // dark belly layers
      for (let i = 0; i < 26; i++) {
        const x = -205 + i * 16.4 + vh(i * 3.3, -8, 8), y = -46 + vh(i * 7.1, -22, 16), r = vh(i * 5.7, 34, 62);
        const gr = g.createRadialGradient(x, y, 2, x, y, r);
        gr.addColorStop(0, 'rgba(68,98,152,0.98)'); gr.addColorStop(0.62, 'rgba(40,62,110,0.88)'); gr.addColorStop(1, 'rgba(12,22,48,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      // moonlit highlight crests
      for (let i = 0; i < 18; i++) {
        const x = -190 + i * 22 + vh(i * 2.1, -8, 8), y = -64 + vh(i * 4.3, -14, 14), r = vh(i * 6.1, 16, 30);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(180,215,255,0.62)'); gr.addColorStop(1, 'rgba(90,130,210,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      // charged underbelly glow spots
      for (let i = 0; i < 10; i++) {
        const x = -180 + i * 40 + vh(i * 2.2, -10, 10), y = 16 + vh(i * 4.4, -8, 14);
        const c = i % 2 ? 'rgba(127,228,255,0.5)' : 'rgba(255,209,102,0.42)';
        const gr = g.createRadialGradient(x, y, 0, x, y, 38); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, 38, 0, TAU); g.fill();
      }
    });
  }
  function vfxFrostScreen() {
    return vfxBake('frostS', 196, 424, function (g) {
      g.strokeStyle = 'rgba(190,240,255,0.55)'; g.lineCap = 'round';
      for (let i = 0; i < 34; i++) {
        const edge = i % 4; let x, y, dx, dy;
        if (edge === 0) { x = -98 + vh(i * 3.1, 0, 196); y = -212; dx = vh(i * 5.3, -0.6, 0.6); dy = 1; }
        else if (edge === 1) { x = -98 + vh(i * 3.1, 0, 196); y = 212; dx = vh(i * 5.3, -0.6, 0.6); dy = -1; }
        else if (edge === 2) { x = -98; y = -212 + vh(i * 4.7, 0, 424); dx = 1; dy = vh(i * 5.9, -0.6, 0.6); }
        else { x = 98; y = -212 + vh(i * 4.7, 0, 424); dx = -1; dy = vh(i * 5.9, -0.6, 0.6); }
        const len = vh(i * 6.7, 16, 58); const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        g.lineWidth = vh(i * 2.3, 0.7, 1.8);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * len, y + dy * len);
        const bx = x + dx * len * 0.55, by = y + dy * len * 0.55; const ba = Math.atan2(dy, dx) + (i % 2 ? 0.9 : -0.9);
        g.lineTo(bx + Math.cos(ba) * len * 0.35, by + Math.sin(ba) * len * 0.35);
        g.moveTo(bx, by); g.lineTo(bx + Math.cos(ba - 1.4) * len * 0.3, by + Math.sin(ba - 1.4) * len * 0.3);
        g.stroke();
      }
      for (let i = 0; i < 26; i++) { const x = -98 + vh(i * 8.1, 0, 196), y = -212 + vh(i * 6.3, 0, 424); g.fillStyle = 'rgba(230,250,255,' + vh(i, 0.3, 0.8) + ')'; g.beginPath(); g.arc(x, y, vh(i * 1.7, 0.7, 1.9), 0, TAU); g.fill(); }
    });
  }
  function vfxGlyph(ch, color) {
    return vfxBake('glyph' + ch + color, 24, 32, function (g) {
      g.font = '900 26px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = color; g.fillText(ch, 0, 1);
    });
  }
  function vfxDroneSprite(gold) {
    return vfxBake(gold ? 'droneG' : 'droneC', 64, 64, function (g) {
      const main = gold ? '#ffd166' : '#6fffe0', edge = gold ? '#fff3c9' : '#d9fff6', dark = gold ? '#7a5210' : '#0b4a55';
      g.beginPath(); g.moveTo(0, -22); g.lineTo(16, 2); g.lineTo(24, 16); g.lineTo(8, 9); g.lineTo(0, 16); g.lineTo(-8, 9); g.lineTo(-24, 16); g.lineTo(-16, 2); g.closePath();
      const gr = g.createLinearGradient(0, -22, 0, 16); gr.addColorStop(0, edge); gr.addColorStop(0.55, main); gr.addColorStop(1, dark);
      g.fillStyle = gr; g.fill(); g.strokeStyle = edge; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = main; g.beginPath(); g.moveTo(-6, 8); g.lineTo(-14, 24); g.lineTo(-2, 14); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(6, 8); g.lineTo(14, 24); g.lineTo(2, 14); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = gold ? '#7fe8ff' : '#ffffff'; g.beginPath(); g.ellipse(0, -6, 3.6, 6.5, 0, 0, TAU); g.fill();
      g.fillStyle = gold ? '#ff3b5c' : '#1d8fb0'; g.beginPath(); g.arc(0, -7, 1.8, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, -22, 2.2, 0, TAU); g.fill();
    });
  }
  function vfxMuzzleFan() {
    return vfxBake('mFan', 64, 64, function (g) {
      const q = g.createLinearGradient(0, 0, 30, 0); q.addColorStop(0, 'rgba(255,241,201,0.98)'); q.addColorStop(0.45, 'rgba(255,209,102,0.75)'); q.addColorStop(1, 'rgba(127,232,255,0)');
      g.fillStyle = q; g.beginPath(); g.moveTo(6, -3.4); g.lineTo(30, 0); g.lineTo(6, 3.4); g.closePath(); g.fill();
    });
  }

  /* ---------- render-side event detection (never touches logic) ---------- */
  function vfxTick() {
    VFX.frame++;
    if (mode === 'lobby' || runTime < VFX.prev.run - 0.0001 || stage !== VFX.prev.stage || inRift !== VFX.prev.rift) vfxReset();
    VFX.prev.run = runTime; VFX.prev.stage = stage; VFX.prev.rift = inRift;
    VFX.lod = enemies.length >= 150 ? 0.65 : enemies.length >= 80 ? 0.85 : 1.0;

    const nb = new Set();
    for (let i = 0; i < bullets.length; i++) nb.add(bullets[i]);
    if (nb.size || VFX.bSeen.size) {
      for (const b of VFX.bSeen) {
        if (nb.has(b)) continue;
        const tr = VFX.trail.get(b);
        const lx = tr && tr.p.length ? tr.p[tr.p.length - 1][0] : b.x, ly = tr && tr.p.length ? tr.p[tr.p.length - 1][1] : b.y;
        if (b.kind === 'nukeM') vfxAdd('nukeBoom', b.tx, b.ty, b.explR, 1.25);
        else if (b.kind === 'missile') vfxAdd('missileBoom', b.tx, b.ty, b.explR, 0.48);
        else if (b.kind === 'lob') vfxAdd('lobBoom', b.tx, b.ty, b.poolR, 0.36);
        else if (b.kind === 'dragon') vfxAdd('fireHit', lx, ly, 18, 0.24);
        else if (b.kind === 'homing') vfxAdd('homingPop', lx, ly, b.expl ? 26 : 10, 0.22);
      }
      VFX.bSeen = nb;
    }
    const ns = new Set();
    for (let i = 0; i < strikes.length; i++) ns.add(strikes[i]);
    if (ns.size || VFX.sSeen.size) {
      for (const s of VFX.sSeen) {
        if (ns.has(s)) continue;
        if (s.kind === 'hammer') vfxAdd('hammerImpact', s.x, s.y, s.r, 0.95);
        else if (s.kind === 'titan') vfxAdd('titanImpact', s.x, s.y, s.r, 1.3);
        else if (s.kind === 'bolt') vfxAdd('boltImpact', s.x, s.y, s.r, 0.42);
        else if (s.kind === 'ultbolt') vfxAdd('ultboltImpact', s.x, s.y, s.r, 0.62);
        else if (s.kind === 'valk') vfxAdd('valkBoom', s.x, s.y, s.r, 0.5);
        else if (s.kind === 'cryo2') vfxAdd('cryo2Boom', s.x, s.y, s.r, 0.42);
        else if (s.kind === 'hazard') vfxAdd('hazBoom', s.x, s.y, 56, 0.3, { hkind: s.hkind });
      }
      VFX.sSeen = ns;
    }
    const np = new Set();
    for (let i = 0; i < pools.length; i++) np.add(pools[i]);
    if (np.size || VFX.pSeen.size) {
      for (const p of np) if (!VFX.pSeen.has(p)) vfxAdd('poolIn', p.x, p.y, p.r, 0.36, { inf: p.kind === 'inferno', seed: p.seed });
      VFX.pSeen = np;
    }
    const nh = new Map();
    for (let i = 0; i < holes.length; i++) nh.set(holes[i], holes[i]);
    if (nh.size || VFX.hSeen.size) {
      for (const h of nh.keys()) if (!VFX.hSeen.has(h)) vfxAdd('holeIn', h.x, h.y, h.r, 0.45, { strong: h.strong });
      for (const h of VFX.hSeen.keys()) if (!nh.has(h)) { if (h.strong) vfxAdd('holeOut', h.x, h.y, h.r, 0.75); else vfxAdd('holeOutS', h.x, h.y, h.r, 0.4); }
      VFX.hSeen = nh;
    }
    const uk = activeUlt ? (activeUlt.kind + (activeUlt.admin ? 'A' : '')) : null;
    if (uk !== VFX.prev.ult) {
      if (uk === 'sweep') vfxAdd('ultSweepIn', player.x, player.y, 330, 0.7);
      else if (uk === 'sweepA') vfxAdd('ultSweepIn', player.x, player.y, 420, 0.8, { admin: true });
      else if (uk === 'storm') { VFX.stormAt = time; vfxAdd('ultStormIn', player.x, player.y, 280, 0.9); }
      else if (uk === 'barrage') vfxAdd('ultBarrageIn', player.x, player.y, 280, 0.7);
      if (!uk && VFX.prev.ult && VFX.prev.ult.indexOf('sweep') === 0) vfxAdd('ultSweepEnd', player.x, player.y, VFX.prev.ult === 'sweepA' ? 420 : 350, 0.65, { admin: VFX.prev.ult === 'sweepA' });
      VFX.prev.ult = uk;
    }
    if (chronoFreeze > 0 && VFX.prev.chrono <= 0) { VFX.chronoAt = time; vfxAdd('chronoIn', player.x, player.y, 430, 0.85, { admin: save.hulls.sel === 'admin' }); }
    VFX.prev.chrono = chronoFreeze;
    for (let i = 0; i < pulses.length; i++) { if (pulses[i].color === '#c9f4ff') { VFX.zeroT = time; break; } }
    for (let i = VFX.ev.length - 1; i >= 0; i--) { const e = VFX.ev[i]; if (time - e.t0 >= e.dur) VFX.ev.splice(i, 1); }
  }

  /* ---------- bullet trail helpers ---------- */
  function vfxTrail(b, maxAge) {
    let tr = VFX.trail.get(b);
    if (!tr) { tr = { p: [], t0: time }; VFX.trail.set(b, tr); }
    const p = tr.p; const last = p.length ? p[p.length - 1] : null;
    if (!last || (last[0] - b.x) * (last[0] - b.x) + (last[1] - b.y) * (last[1] - b.y) > 1.2) p.push([b.x, b.y, time]);
    const lim = (maxAge || 0.16) * (VFX.lod < 0.8 ? 0.72 : 1);
    while (p.length > 1 && time - p[0][2] > lim) p.shift();
    const capP = VFX.lod < 0.8 ? 6 : 10;
    while (p.length > capP) p.shift();
    return tr;
  }
  function vfxRibbon(g, pts, col, wBase, alpha, wTip, coreCol) {
    const n = pts ? pts.length : 0; if (n < 2) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    const wt = wTip || 1.6;
    g.strokeStyle = col;
    if (VFX.lod < 0.65) {
      g.globalAlpha = alpha * 0.5; g.lineWidth = wBase * 0.7;
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[n - 1][0], pts[n - 1][1]); g.stroke();
      g.globalAlpha = alpha * 0.9; g.strokeStyle = coreCol || '#ffffff'; g.lineWidth = Math.max(1.3, wt * 0.85);
      g.beginPath(); g.moveTo(pts[n - 2][0], pts[n - 2][1]); g.lineTo(pts[n - 1][0], pts[n - 1][1]); g.stroke();
      g.restore(); return;
    }
    const st = 1;
    for (let i = st; i < n; i++) {
      const k = i / (n - 1);
      g.globalAlpha = alpha * 0.58 * k;
      g.lineWidth = wt + (wBase - wt) * k;
      g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
    }
    g.globalAlpha = alpha * 0.9; g.strokeStyle = coreCol || '#ffffff'; g.lineWidth = Math.max(1.3, wt * 0.85);
    g.beginPath(); g.moveTo(pts[n - 2][0], pts[n - 2][1]); g.lineTo(pts[n - 1][0], pts[n - 1][1]); g.stroke();
    g.restore();
  }
  function vfxHex(g, r, rot) {
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath();
  }
  function vfxStar(g, x, y, r, rot, alpha, col) {
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = HX(col || '#ffffff', alpha); g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r * 0.7); g.lineTo(0, r * 0.7); g.stroke();
    g.restore();
  }

  /* ---------- bullets / weapon FX (v3.1 signature layer) ---------- */
  function drawBullets(g) {
    const hyper = !!weapons['hyper'];
    for (let bi = 0; bi < bullets.length; bi++) {
      const b = bullets[bi]; const k2 = b.kind;
      if (k2 === 'lob') {
        const tr = vfxTrail(b, 0.25);
        vfxRibbon(g, tr.p, '#ff7a1a', 12, 0.9, 2.6, '#ffe0a8');
        const ringR = (b.poolR || 40) * 0.8;
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = 'rgba(255,170,80,' + (0.3 + 0.2 * Math.sin(time * 12)) + ')'; g.lineWidth = 1.6; g.beginPath(); g.arc(b.tx, b.ty, ringR, 0, TAU); g.stroke();
        g.strokeStyle = 'rgba(255,226,140,0.4)'; g.lineWidth = 1.2; g.beginPath(); g.arc(b.tx, b.ty, ringR * 0.55, 0, TAU); g.stroke();
        glowDot(g, b.x, b.y, 36, '#ff9a3d', 0.5);
        g.translate(b.x, b.y); g.rotate(time * 9);
        g.drawImage(SPR.bullets.lob, -11, -11, 22, 22);
        g.globalAlpha = 0.92; g.drawImage(vfxFlame(false), -10, -16, 20, 30);
        g.restore();
        continue;
      }
      if (k2 === 'lance') continue;
      if (k2 === 'plasma') {
        const tr = vfxTrail(b, hyper ? 0.11 : 0.1);
        const ang = b.ang || 0;
        if (hyper) {
          vfxRibbon(g, tr.p, '#ffb300', 14, 0.95, 3.2, '#9ff4ff');
          g.save(); g.globalCompositeOperation = 'lighter';
          glowDot(g, b.x, b.y, 36, '#ffd166', 0.48); if (VFX.lod >= 0.65) glowDot(g, b.x, b.y, 18, '#bff6ff', 0.8);
          g.translate(b.x, b.y); g.rotate(ang);
          g.drawImage(SPR.bullets.plasma, -17, -17, 34, 34);
          glowDot(g, 7, -3.6, 9, '#ffd166', 0.95); glowDot(g, 7, 3.6, 9, '#8ff0ff', 0.95);
          g.restore();
        } else {
          vfxRibbon(g, tr.p, '#1f9dff', 12, 0.9, 2.8, '#9fe8ff');
          g.save(); g.globalCompositeOperation = 'lighter';
          glowDot(g, b.x, b.y, 32, '#4fb8ff', 0.42); if (VFX.lod >= 0.65) glowDot(g, b.x, b.y, 16, '#dffaff', 0.75);
          g.translate(b.x, b.y); g.rotate(ang);
          g.drawImage(SPR.bullets.plasma, -17, -17, 34, 34);
          glowDot(g, 6, 0, 8, '#ffffff', 0.95);
          g.restore();
        }
        continue;
      }
      if (k2 === 'pellet') {
        const tr = vfxTrail(b, 0.09);
        vfxRibbon(g, tr.p, '#ff9a1a', 8, 0.85, 2.2, '#ffe9a8');
        g.save(); g.globalCompositeOperation = 'lighter';
        glowDot(g, b.x, b.y, 20, '#ffd166', 0.46); glowDot(g, b.x, b.y, 10, '#fff6d8', 0.7);
        g.translate(b.x, b.y); g.rotate(b.ang || 0); g.drawImage(SPR.bullets.pellet, -12, -12, 24, 24); g.restore();
        continue;
      }
      if (k2 === 'dragon') {
        const tr = vfxTrail(b, 0.18);
        const fl = vfxFlame(false);
        vfxRibbon(g, tr.p, '#ff5a12', 17, 0.95, 4.5, '#ffb347');
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < tr.p.length && VFX.lod >= 0.65; i += 2) {
          const q = tr.p[i]; const kq = i / Math.max(1, tr.p.length - 1);
          const sz = (0.45 + 0.55 * kq) * 30;
          g.globalAlpha = 0.55 * kq;
          g.drawImage(fl, q[0] - sz * 0.5, q[1] - sz * 0.9, sz, sz * 1.75);
        }
        g.globalAlpha = 1;
        glowDot(g, b.x, b.y, 46, '#ff7a1a', 0.55); glowDot(g, b.x, b.y, 22, '#ffe9b0', 0.8);
        g.translate(b.x, b.y); g.rotate((b.ang || 0) + Math.PI / 2);
        g.globalAlpha = 0.95; g.drawImage(fl, -16, -34, 32, 50);
        g.globalAlpha = 1; g.drawImage(SPR.bullets.dragon, -19, -19, 38, 38);
        g.restore();
        continue;
      }
      if (k2 === 'boom') {
        const tr = vfxTrail(b, 0.3);
        vfxRibbon(g, tr.p, '#9a5cff', 13, 0.9, 3.2, '#efe4ff');
        g.save(); g.globalCompositeOperation = 'lighter';
        glowDot(g, b.x, b.y, 46, '#b57bff', 0.42); glowDot(g, b.x, b.y, 20, '#f2eaff', 0.72);
        g.translate(b.x, b.y); g.rotate(b.spin || 0);
        const s = 48; g.drawImage(vfxShuriken(false), -s / 2, -s / 2, s, s);
        g.restore();
        continue;
      }
      if (k2 === 'homing') {
        const om = b.expl ? 1 : 0;
        const tr = vfxTrail(b, 0.2);
        const age = time - tr.t0;
        vfxRibbon(g, tr.p, om ? '#ffb300' : '#00c8ff', om ? 13 : 11, 0.92, om ? 2.8 : 2.4, om ? '#9ff4ff' : '#c8fbff');
        g.save(); g.globalCompositeOperation = 'lighter';
        if (age < 0.14 && tr.p.length && VFX.lod >= 0.65) {
          const sx = tr.p[0][0], sy = tr.p[0][1];
          const tg = b.target && !b.target.dead ? b.target : null;
          const ex = tg ? tg.x : b.x, ey = tg ? tg.y : b.y;
          const la = (1 - age / 0.14) * 0.9;
          const lc = om ? '#ffd166' : '#6fffe0';
          g.strokeStyle = HX(lc, la * 0.55); g.lineWidth = om ? 5.5 : 3.8;
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,' + (la * 0.9) + ')'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
          if (om) VFX.omegaT = time; else VFX.droneT = time;
          if (tg) { g.strokeStyle = HX(lc, la); g.lineWidth = 1.6; g.save(); g.translate(ex, ey); g.rotate(Math.PI / 4 + time * 4); g.strokeRect(-7, -7, 14, 14); g.restore(); }
        }
        glowDot(g, b.x, b.y, om ? 30 : 24, om ? '#ffd166' : '#6fffe0', 0.46);
        glowDot(g, b.x, b.y, 14, '#ffffff', 0.72);
        g.translate(b.x, b.y); g.rotate((b.ang || 0) + Math.PI / 2);
        g.drawImage(SPR.bullets.homing, -14, -14, 28, 28);
        g.restore();
        continue;
      }
      if (k2 === 'missile' || k2 === 'nukeM') {
        const nuke = k2 === 'nukeM';
        const tr = vfxTrail(b, nuke ? 0.32 : 0.22);
        vfxRibbon(g, tr.p, nuke ? '#ff3b1a' : '#ff6a1a', nuke ? 20 : 14, 0.95, nuke ? 4 : 3.2, nuke ? '#ffe08a' : '#ffe0a8');
        g.save(); g.globalCompositeOperation = 'lighter';
        const kk = clamp(b.t / b.dur, 0, 1);
        if (nuke && VFX.lod >= 0.65) {
          const rc = kk > 0.72 ? '#fff1c9' : '#ff5a4a';
          const rr0 = b.explR || 135;
          g.strokeStyle = HX(rc, 0.55 + 0.3 * Math.sin(time * 22)); g.lineWidth = 2.4; g.beginPath(); g.arc(b.tx, b.ty, rr0, 0, TAU); g.stroke();
          g.strokeStyle = HX(rc, 0.85); g.lineWidth = 2; g.beginPath(); g.arc(b.tx, b.ty, Math.max(4, rr0 * kk), 0, TAU); g.stroke();
          g.beginPath(); g.moveTo(b.tx - 16, b.ty); g.lineTo(b.tx + 16, b.ty); g.moveTo(b.tx, b.ty - 16); g.lineTo(b.tx, b.ty + 16); g.stroke();
          g.save(); g.translate(b.tx, b.ty); g.rotate(time * 1.4); g.strokeStyle = HX(rc, 0.5); g.lineWidth = 1.8; g.setLineDash([10, 8]); g.beginPath(); g.arc(0, 0, rr0 * 0.72, 0, TAU); g.stroke(); g.setLineDash([]); g.restore();
        } else {
          g.strokeStyle = HX('#ffb347', 0.45); g.lineWidth = 1.6; g.beginPath(); g.arc(b.tx, b.ty, b.explR || 50, 0, TAU); g.stroke();
        }
        glowDot(g, b.x, b.y, nuke ? 54 : 36, nuke ? '#ff5a3c' : '#ffb347', 0.5);
        glowDot(g, b.x, b.y, nuke ? 26 : 18, '#fff1c9', 0.78);
        g.translate(b.x, b.y); g.rotate((b.ang || 0) + Math.PI / 2);
        const s = nuke ? 58 : 38; g.drawImage(SPR.bullets.missileShot, -s / 2, -s / 2, s, s);
        g.globalAlpha = 0.95; g.drawImage(vfxFlame(false), -s * 0.25, s * 0.2, s * 0.5, s * 0.7);
        g.restore();
        continue;
      }
      // fallback — original look
      const spr = SPR.bullets.plasma; const sz = spr.width / 2;
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.34; g.drawImage(SPR.dot('#6fe0ff'), b.x - sz * 0.8, b.y - sz * 0.8, sz * 1.6, sz * 1.6); g.globalAlpha = 1; g.translate(b.x, b.y); g.rotate(b.ang || 0); g.drawImage(spr, -sz / 2, -sz / 2, sz, sz); g.restore();
    }
    for (const b of ebullets) {
      if (b.kind === 'lance') { g.save(); g.globalCompositeOperation = 'lighter'; drawLine(g, b.x, b.y, b.ang, -30, 'rgba(255,90,110,0.7)', 8); drawLine(g, b.x, b.y, b.ang, -30, 'rgba(255,235,240,0.95)', 3); g.restore(); continue; }
      if (b.kind === 'shard') { g.save(); g.translate(b.x, b.y); g.rotate(b.ang); const c = b.color || '#a8ecff'; glowDot(g, 0, 0, 26, c, 0.6); g.fillStyle = '#eafaff'; g.beginPath(); g.moveTo(8, 0); g.lineTo(-2, -4); g.lineTo(-6, 0); g.lineTo(-2, 4); g.closePath(); g.fill(); g.restore(); continue; }
      const c = b.color || '#ff5fd0'; glowDotA(g, b.x, b.y, 34, c, 0.55);
      g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(SPR.bullets.orb, b.x - 11, b.y - 11, 22, 22); g.restore();
    }
  }

  /* ---------- signature beam styles ---------- */
  function vfxBeamRail(g, b, k, style) {
    const w = b.w, len = b.len, x0 = 12, L = len - x0;
    const gold = style === 'orbital';
    g.save(); g.translate(b.x, b.y); g.rotate(b.ang); g.globalCompositeOperation = 'lighter';
    const outer = gold ? '#ff9d1a' : '#1fa8ff';
    const mid = gold ? '#ffd166' : '#8fe8ff';
    const wid = 1 + (1 - k) * 1.3;
    g.fillStyle = HX(outer, 0.11 * k); g.fillRect(x0, -w * 2.0 * wid, L, w * 4.0 * wid);
    g.fillStyle = HX(outer, 0.26 * k); g.fillRect(x0, -w * 1.05 * wid, L, w * 2.1 * wid);
    g.fillStyle = HX(mid, 0.5 * k); g.fillRect(x0, -w * 0.56 * wid, L, w * 1.12 * wid);
    g.fillStyle = 'rgba(255,255,255,' + (0.86 * k) + ')'; g.fillRect(x0, -Math.max(1.5, w * 0.2), L, Math.max(3, w * 0.4));
    // flowing energy nodes
    const nn = gold ? 7 : 8;
    for (let i = 0; i < nn; i++) {
      const fx0 = x0 + ((i / nn + time * 1.9) % 1) * L;
      const nw = w * (0.34 + 0.16 * Math.sin(i * 2 + time * 14));
      g.fillStyle = HX('#ffffff', 0.55 * k); g.beginPath(); g.ellipse(fx0, 0, w * 0.24, nw, 0, 0, TAU); g.fill();
    }
    g.strokeStyle = HX(mid, 0.65 * k); g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(x0, -w * 1.08 * wid); g.lineTo(len, -w * 1.08 * wid); g.moveTo(x0, w * 1.08 * wid); g.lineTo(len, w * 1.08 * wid); g.stroke();
    // charge core ring at the muzzle
    g.strokeStyle = HX(mid, 0.9 * k); g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, w * 1.5 + (1 - k) * 22, 0, TAU); g.stroke();
    g.strokeStyle = HX('#ffffff', 0.9 * k); g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, w * 0.9, 0, TAU); g.stroke();
    glowDot(g, 0, 0, w * 2.0, outer, 0.14 * k);
    // impact spark at the far end
    g.save(); g.translate(len, 0);
    glowDot(g, 0, 0, w * 4.0, outer, 0.5 * k); glowDot(g, 0, 0, w * 2.0, '#ffffff', 0.75 * k);
    g.strokeStyle = HX('#ffffff', 0.9 * k); g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(-w * 1.9, 0); g.lineTo(w * 1.9, 0); g.moveTo(0, -w * 1.9); g.lineTo(0, w * 1.9); g.stroke();
    g.beginPath(); g.arc(0, 0, w * (1.2 + (1 - k) * 1.8), 0, TAU); g.stroke();
    g.restore();
    g.restore();
  }
  function vfxBeamUlt(g, b, k, admin) {
    const w = b.w, len = b.len, x0 = 14, L = len - x0;
    const col = admin ? b.color : '#bfe9ff';
    const inner = admin ? (b.color === '#ffd166' ? '#fff3c9' : '#ffd0d6') : '#ffffff';
    g.save(); g.translate(b.x, b.y); g.rotate(b.ang); g.globalCompositeOperation = 'lighter';
    g.fillStyle = HX(col, 0.10 * k); g.fillRect(x0, -w * 1.7, L, w * 3.4);
    g.fillStyle = HX(col, 0.26 * k); g.fillRect(x0, -w * 0.85, L, w * 1.7);
    g.fillStyle = HX(inner, 0.5 * k); g.fillRect(x0, -w * 0.44, L, w * 0.88);
    g.fillStyle = 'rgba(255,255,255,' + (0.9 * k) + ')'; g.fillRect(x0, -Math.max(2, w * 0.18), L, Math.max(4, w * 0.36));
    for (let i = 0; i < 9; i++) {
      const fx0 = x0 + ((i / 9 + time * 3.2) % 1) * L; const nw = w * (0.26 + 0.14 * Math.sin(i + time * 18));
      g.fillStyle = HX(inner, 0.7 * k); g.beginPath(); g.ellipse(fx0, 0, w * 0.2, nw, 0, 0, TAU); g.fill();
    }
    g.save(); g.translate(len, 0); glowDot(g, 0, 0, w * 3.4, col, 0.5 * k); glowDot(g, 0, 0, w * 1.8, '#ffffff', 0.75 * k);
    g.strokeStyle = HX(inner, 0.9 * k); g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, w * (1.1 + (1 - k) * 1.6), 0, TAU); g.stroke(); g.restore();
    g.restore();
  }
  function vfxBeamEnemy(g, b, k) {
    const w = b.w;
    g.save(); g.translate(b.x, b.y); g.rotate(b.ang); g.globalCompositeOperation = 'lighter';
    g.fillStyle = HX('#ff5a6a', 0.22 * k); g.fillRect(0, -w * 1.9, b.len, w * 3.8);
    g.fillStyle = HX('#ff8a96', 0.65 * k); g.fillRect(0, -w * 0.7, b.len, w * 1.4);
    g.fillStyle = 'rgba(255,240,242,' + 0.95 * k + ')'; g.fillRect(0, -Math.max(1, w * 0.25), b.len, Math.max(2, w * 0.5));
    g.restore();
  }
  function vfxBeamDivide(g, b, k, idx0) {
    const w = b.w, len = b.len, x0 = 16, L = len - x0;
    const cEdge = b.color === '#ff3b5c' ? '#ff3b5c' : '#bfe9ff';
    g.save(); g.translate(b.x, b.y); g.rotate(b.ang); g.globalCompositeOperation = 'lighter';
    g.fillStyle = HX(cEdge, 0.10 * k); g.fillRect(x0, -w * 1.7, L, w * 3.4);
    g.fillStyle = HX('#ff5fd0', 0.18 * k); g.fillRect(x0, -w * 0.95, L, w * 1.9);
    g.fillStyle = HX(cEdge, 0.32 * k); g.fillRect(x0, -w * 0.54, L, w * 1.08);
    g.fillStyle = 'rgba(255,255,255,' + (0.86 * k) + ')'; g.fillRect(x0, -Math.max(2, w * 0.2), L, Math.max(4, w * 0.4));
    // torn glitch edges
    const tb = Math.floor(time * 26);
    const slabC = ['rgba(255,255,255,' + 0.55 * k + ')', 'rgba(255,95,208,' + 0.6 * k + ')', 'rgba(127,232,255,' + 0.6 * k + ')'];
    for (let i = 0; i < (VFX.lod < 0.65 ? 0 : VFX.lod < 0.8 ? 3 : 6); i++) {
      const h1 = vhash(tb * 3.7 + i * 17.3 + idx0);
      const fx = x0 + h1 * L, lw2 = 18 + vhash(i * 5.1 + tb) * 46;
      const side = (i + idx0) % 2 ? 1 : -1;
      g.fillStyle = slabC[(i + idx0) % 3];
      g.fillRect(fx, side * (w * (0.42 + vhash(i * 2.2 + tb) * 0.32)) - 2, lw2, 4);
    }
    // flowing 0 / 1 glyphs (skipped when the screen is crowded with beams)
    if ((idx0 % 2 === 0 && VFX.lod >= 0.8) || beams.length <= 3) {
      const gl0 = vfxGlyph('0', '#bff6ff'), gl1 = vfxGlyph('1', '#ff9df0'), gl2 = vfxGlyph('0', '#ffe9a8');
      for (let i = 0; i < 7; i++) {
        const fx = x0 + ((i / 7 + time * 1.35) % 1) * L;
        const side = i % 2 ? 1 : -1; const gg = i % 3 === 0 ? gl1 : i % 3 === 1 ? gl0 : gl2;
        const gy = side * w * (0.35 + vhash(i * 4.4) * 0.35) - 14;
        g.globalAlpha = k * (0.82 + 0.18 * Math.sin(time * 20 + i));
        g.drawImage(gg, fx, gy, 20, 28);
      }
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 4; i++) {
      const fx = x0 + ((i / 4 + time * 0.8) % 1) * L;
      g.fillStyle = 'rgba(255,255,255,' + 0.85 * k + ')'; g.fillRect(fx, -w * 0.06, 3, w * 0.12);
    }
    // origin: torn rift
    g.save(); g.rotate(time * 3);
    glowDot(g, 0, 0, w * 2.0, '#e8f6ff', 0.22 * k); glowDot(g, 0, 0, w * 1.1, '#ff5fd0', 0.2 * k);
    g.strokeStyle = 'rgba(255,255,255,' + 0.9 * k + ')'; g.lineWidth = 2.2;
    for (let i = 0; i < (VFX.lod < 0.8 ? 1 : 3); i++) { g.beginPath(); g.ellipse(0, 0, w * 1.5, w * (0.4 + i * 0.22), i * 1.05, 0, TAU); g.stroke(); }
    g.restore();
    // end: shattering cube burst
    g.save(); g.translate(len, 0);
    glowDot(g, 0, 0, w * 2.1, '#ffffff', 0.34 * k); glowDot(g, 0, 0, w * 1.3, '#7fe8ff', 0.3 * k);
    if ((idx0 % 2 === 0 && VFX.lod >= 0.8) || beams.length <= 3) {
      for (let i = 0; i < 5; i++) {
        const a = vhash(i * 5.5 + tb) * TAU, d = w * (1.2 + vhash(i * 2.1 + tb) * 1.3);
        g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(time * 6 + i);
        g.strokeStyle = i % 2 ? 'rgba(255,95,208,' + 0.9 * k + ')' : 'rgba(191,246,255,' + 0.9 * k + ')'; g.lineWidth = 1.8; g.strokeRect(-4, -4, 8, 8);
        g.restore();
      }
    }
    g.restore();
    g.restore();
  }

  /* ---------- branching electric arc ---------- */
  function vfxDrawArc(g, a, idx) {
    const k = clamp(a.t / a.maxT, 0, 1);
    const w = a.w || 1.5;
    const tb = Math.floor(time * 24);
    const pathPts = [];
    for (let i = 0; i < a.pts.length - 1; i++) {
      const p = a.pts[i], q = a.pts[i + 1]; const dx = q[0] - p[0], dy = q[1] - p[1]; const L = Math.hypot(dx, dy) || 1;
      const segs = VFX.lod < 0.8 ? Math.max(2, Math.min(12, Math.floor(L / 36))) : Math.max(3, Math.min(30, Math.floor(L / 22)));
      const nx = -dy / L, ny = dx / L;
      if (i === 0) pathPts.push(p);
      for (let s2 = 1; s2 < segs; s2++) {
        const t2 = s2 / segs;
        const amp = Math.min(13, L * 0.1) * (0.5 + 0.5 * vhash(tb * 3.1 + i * 17 + s2 * 7.7 + idx * 3.3));
        const sg = vhash(tb * 5.3 + i * 11 + s2 * 13.1 + idx * 1.7) > 0.5 ? 1 : -1;
        pathPts.push([p[0] + dx * t2 + nx * amp * sg, p[1] + dy * t2 + ny * amp * sg]);
      }
      pathPts.push(q);
    }
    if (pathPts.length < 2) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.lineCap = 'round';
    for (let pass = 0; pass < 3; pass++) {
      g.strokeStyle = pass === 2 ? 'rgba(255,255,255,' + (0.96 * k) + ')' : pass === 1 ? HX(a.color, 0.9 * k) : HX(a.color, 0.42 * k);
      g.lineWidth = pass === 2 ? Math.max(1.1, w * 0.95) : pass === 1 ? w * 2.6 : w * 6.2;
      g.beginPath(); g.moveTo(pathPts[0][0], pathPts[0][1]);
      for (let i = 1; i < pathPts.length; i++) g.lineTo(pathPts[i][0], pathPts[i][1]);
      g.stroke();
    }
    // branching tendrils
    const branches = VFX.lod < 0.8 ? 1 : (pathPts.length > 8 ? (arcs.length > 14 ? 2 : 4) : 1);
    for (let bch = 0; bch < branches; bch++) {
      const bi = Math.floor(vhash(tb * 2.7 + bch * 9.1 + idx * 5.5) * (pathPts.length - 2)) + 1;
      const base = pathPts[bi]; const ang = vhash(tb * 1.9 + bch * 3.7 + idx) * TAU;
      const bl = 16 + vhash(tb * 4.3 + bch + idx * 2.1) * 26;
      g.beginPath(); g.moveTo(base[0], base[1]);
      let bx = base[0], by = base[1];
      for (let s2 = 1; s2 <= 3; s2++) {
        const aa = ang + (vhash(tb + s2 * 3.3 + bch) - 0.5) * 1.5;
        bx += Math.cos(aa) * bl / 3; by += Math.sin(aa) * bl / 3; g.lineTo(bx, by);
      }
      g.strokeStyle = HX(a.color, 0.8 * k); g.lineWidth = Math.max(1, w * 1.6); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,' + 0.75 * k + ')'; g.lineWidth = Math.max(0.8, w * 0.7); g.stroke();
    }
    // hit-point sparks
    if (a.pts.length > 2 && a.w <= 1.5) {
      for (let i = 1; i < a.pts.length; i++) {
        const p = a.pts[i]; glowDot(g, p[0], p[1], 34, a.color, 0.7 * k); glowDot(g, p[0], p[1], 16 + 8 * k, '#ffffff', 0.9 * k);
        g.strokeStyle = HX(a.color, 0.8 * k); g.lineWidth = 1.6; g.beginPath(); g.arc(p[0], p[1], 10 + (1 - k) * 16, 0, TAU); g.stroke();
      }
    } else if (pathPts.length > 1) {
      const p = pathPts[pathPts.length - 1]; glowDot(g, p[0], p[1], 30, a.color, 0.75 * k); glowDot(g, p[0], p[1], 14, '#ffffff', 0.9 * k);
    }
    g.restore();
  }

  /* ---------- ground pools / pulses / telegraphs / holes ---------- */
  function vfxDrawPool(g, p) {
    const inf = p.kind === 'inferno';
    const poolIdx = pools.indexOf(p);
    const fade = Math.min(1, p.t / 0.4) * (0.85 + 0.15 * Math.sin(time * 8 + p.seed));
    const sd = p.seed || 0;
    const R = p.r;
    g.save(); g.globalCompositeOperation = 'lighter';
    if (poolIdx < (VFX.lod < 0.8 ? 3 : 6)) {
      glowDot(g, p.x, p.y, R * 1.8, '#ff5a10', 0.13 * fade);
      glowDot(g, p.x, p.y, R * 1.15, inf ? '#ffd166' : '#ffb347', inf ? 0.2 * fade : 0.18 * fade);
    }
    if (poolIdx < 5 && VFX.lod >= 0.8) {
      const ck = vfxCrack(0);
      g.save(); g.translate(p.x, p.y); g.rotate(sd); g.globalAlpha = (inf ? 0.82 : 0.72) * fade;
      const cs = R * (inf ? 2.25 : 2.1); g.drawImage(ck, -cs / 2, -cs / 2, cs, cs); g.restore();
    }
    g.strokeStyle = HX(inf ? '#ffe9b0' : '#ffe08a', 0.55 * fade); g.lineWidth = 2.2; g.beginPath(); g.arc(p.x, p.y, R * 0.95, 0, TAU); g.stroke();
    if (inf) { g.strokeStyle = HX('#ffffff', 0.35 * fade); g.lineWidth = 1.4; g.beginPath(); g.arc(p.x, p.y, R * 1.08, time * 1.8, time * 1.8 + 2.4); g.stroke(); }
    g.restore();
    // rising flame tongues
    const fs = vfxFlame(false);
    const fn = VFX.lod < 0.8 ? (poolIdx < 3 ? 2 : 1) : (poolIdx < 5 ? (inf ? 3 : 4) : 2);
    for (let k = 0; k < fn; k++) {
      const h1 = vhash(sd * 13 + k * 7.1), h2 = vhash(sd * 5 + k * 3.7 + 2);
      const a = h1 * TAU + time * (inf ? 0.75 : 0.3) * (k % 2 ? 1 : -1);
      const rad = R * (0.12 + 0.58 * h2);
      const cyc = ((time * (inf ? 1.6 : 1.1) + h2 * 3) % 1);
      const sc = (0.62 + 0.62 * cyc) * (R / 50);
      const fx0 = p.x + Math.cos(a) * rad, fy0 = p.y + Math.sin(a) * rad - cyc * R * 1.0;
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, fade * (1 - cyc * 0.88) * (inf ? 0.9 : 0.82));
      g.drawImage(fs, fx0 - 15 * sc, fy0 - 46 * sc, 30 * sc, 54 * sc);
      g.restore();
    }
    if (poolIdx < (VFX.lod < 0.8 ? 2 : 6)) { // central fire column
      const ccyc = ((time * (inf ? 1.3 : 0.9) + sd) % 1);
      const csc = (0.9 + 0.5 * ccyc) * (R / 50);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, fade * (1 - ccyc * 0.85) * 0.75);
      g.drawImage(fs, p.x - 15 * csc, p.y - 46 * csc - ccyc * R * 0.55 - R * 0.15, 30 * csc, 54 * csc);
      g.restore();
    }
    if (!inf && poolIdx < 6) {
      const sm = vfxSmoke();
      for (let k = 0; k < 2; k++) {
        const cyc = ((time * 0.55 + k * 0.5 + sd) % 1);
        const sx = p.x + Math.sin(sd + k * 2.4) * R * 0.3, sy = p.y - cyc * R * 1.4;
        g.save(); g.globalAlpha = 0.45 * fade * (1 - cyc); g.drawImage(sm, sx - R * 0.42, sy - R * 0.42, R * 0.84, R * 0.84); g.restore();
      }
    } else if (poolIdx < 7) {
      // magma swirl + edge sparks (inferno EVO)
      g.save(); g.globalCompositeOperation = 'lighter'; g.translate(p.x, p.y); g.rotate(time * 2.1 + sd);
      for (let k = 0; k < 2; k++) { g.strokeStyle = HX(k ? '#ffffff' : '#ffd166', 0.46 * fade); g.lineWidth = 2.6 - k; g.beginPath(); g.arc(0, 0, R * (0.46 + k * 0.28), k * 2.1, k * 2.1 + 1.4); g.stroke(); }
      g.restore();
      for (let k = 0; k < 4; k++) {
        const tw = 0.5 + 0.5 * Math.sin(time * 11 + k * 1.9 + sd);
        const a = sd + k * TAU / 4 + time * 0.4;
        glowDotA(g, p.x + Math.cos(a) * R * 0.96, p.y + Math.sin(a) * R * 0.96, 16 + 12 * tw, tw > 0.55 ? '#ffffff' : '#ffe9a8', 0.85 * tw * fade);
      }
    }
  }
  function vfxDrawPulses(g) {
    for (let pi = 0; pi < pulses.length; pi++) {
      const p = pulses[pi];
      const k = 1 - p.t / p.maxT; const al = Math.max(0, 1 - k);
      const isZero = p.color === '#c9f4ff'; const isDiv = p.color === '#e8f6ff';
      const R = Math.max(0.5, p.r);
      const rot = time * (isZero ? 0.9 : 1.5);
      g.save(); g.globalCompositeOperation = 'lighter';
      glowDot(g, p.x, p.y, R * 1.3, p.color, 0.1 * al);
      g.translate(p.x, p.y);
      g.save(); g.rotate(rot);
      g.strokeStyle = HX(p.color, (isZero ? 0.72 : 0.85) * al); g.lineWidth = Math.max(1.4, p.w * (1 - k * 0.4) * 0.85);
      vfxHex(g, R, 0); g.stroke();
      g.rotate(-rot * 2.6);
      g.strokeStyle = 'rgba(255,255,255,' + (0.5 * al) + ')'; g.lineWidth = 1.4;
      vfxHex(g, R * 0.72, 0); g.stroke();
      g.restore();
      g.strokeStyle = HX(p.color, 0.55 * al); g.lineWidth = 1.4;
      g.beginPath();
      for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6; g.moveTo(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
      g.stroke();
      if (isZero) {
        const sn = vfxSnow(); const ss = R * 1.28;
        if (VFX.lod >= 0.8) { g.save(); g.rotate(-rot * 1.3); g.globalAlpha = 0.85 * al; g.drawImage(sn, -ss / 2, -ss / 2, ss, ss); g.restore(); }
        g.fillStyle = HX('#eafcff', 0.75 * al);
        for (let i = 0; i < 12; i++) {
          const a = rot + i * TAU / 12 + 0.26; const r0 = R * 0.95, r1 = R * 1.14 + 6 * (1 - k);
          g.beginPath(); g.moveTo(Math.cos(a - 0.035) * r0, Math.sin(a - 0.035) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + 0.035) * r0, Math.sin(a + 0.035) * r0); g.closePath(); g.fill();
        }
      } else if (isDiv) {
        // divide aura — shattering digital squares around the hex ring
        for (let i = 0; i < 8; i++) {
          const a = rot + i * TAU / 8; const d = R * (1.0 + 0.08 * Math.sin(time * 6 + i));
          g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(time * 3 + i);
          g.strokeStyle = i % 2 ? 'rgba(255,95,208,' + 0.85 * al + ')' : 'rgba(127,232,255,' + 0.85 * al + ')'; g.lineWidth = 1.6; g.strokeRect(-4, -4, 8, 8);
          g.restore();
        }
      }
      for (let i = 0; i < (VFX.lod < 0.8 ? 3 : 6); i++) {
        const a = rot * 1.5 + i * TAU / 6 + 0.5; const tw = 0.5 + 0.5 * Math.sin(time * 9 + i * 1.7 + p.x * 0.01);
        glowDot(g, Math.cos(a) * R, Math.sin(a) * R, 14 + 8 * tw, '#ffffff', 0.75 * al * tw);
      }
      g.restore();
    }
  }
  function vfxDrawStrikeTele(g, s) {
    if (s.kind === 'pod') {
      const k = 1 - s.t / 0.82;
      g.strokeStyle = 'rgba(255,140,130,' + (0.5 + 0.3 * Math.sin(time * 24)) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(255,80,70,0.12)'; g.beginPath(); g.arc(s.x, s.y, s.r * k, 0, TAU); g.fill();
      return;
    }
    if (s.kind === 'bolt' || s.kind === 'ultbolt') {
      const big = s.kind === 'ultbolt';
      const col = big ? '#ffd166' : '#9fdcff';
      g.save(); g.globalCompositeOperation = 'lighter';
      glowDot(g, s.x, s.y, s.r * (big ? 2.6 : 2.0), col, 0.8); glowDot(g, s.x, s.y, s.r * (big ? 1.1 : 0.85), '#ffffff', 0.95);
      g.strokeStyle = HX(col, 0.85); g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, 14 + Math.sin(time * 40) * 3, 0, TAU); g.stroke();
      g.restore();
      return;
    }
    if (s.kind === 'valk') {
      const k2 = clamp(1 - s.t / 0.42, 0, 1);
      const sd = vhash(s.x * 0.13 + s.y * 0.17) * 100;
      const sx = s.x + Math.cos(sd) * 170, sy = s.y - 340;
      const cx = s.x + Math.cos(sd) * 70, cy = s.y - 230;
      const qx = (1 - k2) * (1 - k2) * sx + 2 * (1 - k2) * k2 * cx + k2 * k2 * s.x;
      const qy = (1 - k2) * (1 - k2) * sy + 2 * (1 - k2) * k2 * cy + k2 * k2 * s.y;
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? 'rgba(255,243,214,0.9)' : 'rgba(255,140,50,0.5)';
        g.lineWidth = pass ? 2.4 : 7;
        g.beginPath();
        const startT = Math.max(0, k2 - 0.35);
        for (let i = 0; i <= 8; i++) { const tt = startT + (k2 - startT) * i / 8; const xx = (1 - tt) * (1 - tt) * sx + 2 * (1 - tt) * tt * cx + tt * tt * s.x; const yy = (1 - tt) * (1 - tt) * sy + 2 * (1 - tt) * tt * cy + tt * tt * s.y; if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
        g.stroke();
      }
      glowDot(g, qx, qy, 48, '#ff9a3d', 0.9); glowDot(g, qx, qy, 22, '#ffffff', 0.95);
      g.strokeStyle = HX('#ffb347', 0.75); g.lineWidth = 2.2; g.beginPath(); g.arc(s.x, s.y, s.r * 0.92, 0, TAU); g.stroke();
      g.strokeStyle = HX('#ffd166', 0.9); g.lineWidth = 1.8; g.beginPath(); g.arc(s.x, s.y, Math.max(4, s.r * 0.92 * k2), 0, TAU); g.stroke();
      g.fillStyle = 'rgba(255,150,60,0.10)'; g.beginPath(); g.arc(s.x, s.y, s.r * 0.92, 0, TAU); g.fill();
      g.restore();
      return;
    }
    let col = '#ffb347'; if (s.kind === 'titan') col = '#ffd166'; else if (s.kind === 'cryo2') col = '#bfe9ff'; else if (s.kind === 'hazard') col = s.hkind === 'tox' ? '#8dff6a' : s.hkind === 'frost' ? '#a8ecff' : '#ff8a4a';
    const rr2 = s.r; const kk = clamp(s.t / 0.6, 0, 1);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = HX(col, 0.06); g.beginPath(); g.arc(s.x, s.y, rr2, 0, TAU); g.fill();
    g.save(); g.translate(s.x, s.y); g.rotate(time * (s.kind === 'titan' ? 1.2 : 2));
    g.strokeStyle = HX(col, 0.8); g.lineWidth = s.kind === 'titan' ? 3 : 2.2;
    g.setLineDash(s.kind === 'titan' ? [12, 8] : [8, 7]); g.beginPath(); g.arc(0, 0, rr2, 0, TAU); g.stroke(); g.setLineDash([]);
    g.rotate(-time * 3.4);
    g.strokeStyle = HX(col, 0.55); g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, Math.max(2, rr2 * kk), 0, TAU); g.stroke();
    g.strokeStyle = HX(col, 0.85); g.lineWidth = 1.8; g.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(Math.cos(a) * rr2 * 0.82, Math.sin(a) * rr2 * 0.82); g.lineTo(Math.cos(a) * rr2 * 1.08, Math.sin(a) * rr2 * 1.08); }
    g.stroke();
    g.restore();
    if (s.kind === 'titan') { const fy = -kk * 190; glowDot(g, s.x, s.y + fy, 70, '#ffd166', 0.55 * (1 - kk * 0.5)); glowDot(g, s.x, s.y + fy, 34, '#ffffff', 0.7 * (1 - kk * 0.5)); }
    else if (s.kind === 'hammer') { const fy = -kk * 150; glowDot(g, s.x, s.y + fy, 42, '#ffb347', 0.5); }
    g.restore();
  }
  function vfxHoleDisk(g, h) {
    const k = Math.min(1, h.t / 0.4);
    const R = h.r; const rot = time * (h.strong ? 2.2 : 1.7) + h.seed;
    g.save(); g.globalCompositeOperation = 'lighter';
    glowDot(g, h.x, h.y, R * 2.2, h.strong ? '#b06bff' : '#7a5cff', 0.13 * k);
    const acc = vfxAccretion(); const lodS = VFX.lod < 0.8 ? 0.82 : 1; const sz = R * (h.strong ? 2.85 : 2.45) * lodS;
    g.save(); g.translate(h.x, h.y); g.rotate(rot);
    g.globalAlpha = 0.8 * k; g.drawImage(acc, -sz / 2, -sz / 2, sz, sz);
    if (VFX.lod >= 0.8) { g.rotate(-rot * 2.4); g.globalAlpha = 0.36 * k; g.drawImage(acc, -sz * 0.26, -sz * 0.26, sz * 0.52, sz * 0.52); }
    g.restore();
    g.strokeStyle = HX(h.strong ? '#ff9df0' : '#b09cff', 0.55 * k); g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const a0 = rot * (i % 2 ? -1 : 1) + i * 2.1; g.beginPath(); g.arc(h.x, h.y, R * (1.02 + i * 0.16), a0, a0 + 1.25); g.stroke(); }
    if (k > 0.5) {
      const ns = h.strong ? 9 : 6;
      for (let i = 0; i < ns; i++) {
        const ph = ((time * 0.6 + vhash(i * 1.3 + (h.seed || 0))) % 1);
        const a = vhash(i * 2.7 + (h.seed || 0)) * TAU + ph * 2.8 * (i % 2 ? 1 : -1);
        const rr0 = R * (1.85 - 1.3 * ph);
        glowDot(g, h.x + Math.cos(a) * rr0, h.y + Math.sin(a) * rr0, (h.strong ? 8 : 6) * (1 - ph * 0.4), i % 3 ? '#ff9df0' : '#ffffff', (1 - ph) * 0.8 * k);
      }
    }
    g.restore();
  }
  function vfxHoleCore(g, h) {
    const k = Math.min(1, h.t / 0.4);
    const R = h.r;
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = HX('#ffd0ff', 0.8 * k); g.lineWidth = 2.2; g.beginPath(); g.arc(h.x, h.y, R * 0.58, time * 3.2, time * 3.2 + 4.4); g.stroke();
    g.restore();
    g.fillStyle = '#04020a'; g.beginPath(); g.arc(h.x, h.y, R * 0.46, 0, TAU); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = HX(h.strong ? '#ffe0ff' : '#d9c4ff', 0.95 * k); g.lineWidth = 2.6; g.beginPath(); g.arc(h.x, h.y, R * 0.48, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,' + (0.85 * k) + ')'; g.lineWidth = 1.6; g.beginPath(); g.arc(h.x, h.y, R * 0.52, -time * 2.2, -time * 2.2 + 1.6); g.stroke();
    if (h.strong) { g.strokeStyle = HX('#ff9df0', 0.5 * k); g.lineWidth = 1.6; g.beginPath(); g.ellipse(h.x, h.y, R * 1.18, R * 0.5, time * 0.6 + h.seed, 0, TAU); g.stroke(); }
    g.restore();
  }

  /* ---------- impact / ultimate event visuals ---------- */
  function vfxDrawEvents(g) {
    for (let ei = 0; ei < VFX.ev.length; ei++) {
      const e = VFX.ev[ei]; const k = clamp((time - e.t0) / e.dur, 0, 1); const al = 1 - k; const R = e.r;
      const kk = e.k;
      if (VFX.lod < 0.65 && (kk === 'fireHit' || kk === 'homingPop' || kk === 'lobBoom' || kk === 'poolIn' || kk === 'holeIn' || kk === 'holeOutS' || kk === 'hazBoom' || kk === 'cryo2Boom')) continue;
      g.save(); g.globalCompositeOperation = 'lighter';
      if (kk === 'hammerImpact' || kk === 'titanImpact') {
        const big = kk === 'titanImpact';
        const cr = vfxCrack(big ? 1 : 0);
        const cs = R * (big ? 2.7 : 2.35) * (0.75 + 0.35 * Math.min(1, k * 3));
        if (big || VFX.lod >= 0.8) { g.save(); g.translate(e.x, e.y); g.rotate(e.seed || 0); g.globalAlpha = al * (big ? 0.95 : 0.9); g.drawImage(cr, -cs / 2, -cs / 2, cs, cs); g.restore(); }
        const r1 = R * (0.35 + k * 1.45), r2 = R * (0.15 + Math.max(0, k - 0.14) * 1.85);
        g.strokeStyle = HX(big ? '#ffe27a' : '#ffb347', 0.9 * al); g.lineWidth = big ? 4.2 : 3; g.beginPath(); g.arc(e.x, e.y, Math.max(1, r1), 0, TAU); g.stroke();
        if (k > 0.14) { g.strokeStyle = HX(big ? '#c08bff' : '#ffe9b0', 0.6 * al); g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, Math.max(1, r2), 0, TAU); g.stroke(); }
        glowDot(g, e.x, e.y, R * 2.4, big ? '#ffd166' : '#ff9a3d', 0.3 * al * al);
        const nd = VFX.lod < 0.8 ? 4 : (big ? 11 : 8);
        for (let i = 0; i < nd; i++) {
          const a = i * TAU / nd + vh(i * 3.7 + (e.seed || 0), -0.3, 0.3);
          const d = R * (0.22 + vh(i * 5.1 + (e.seed || 0), 0, 0.75) + k * 0.5);
          const rise = k * (big ? 58 : 34) * (0.4 + vh(i * 2.3, 0, 0.6)) - k * k * 22;
          const px = e.x + Math.cos(a) * d, py = e.y + Math.sin(a) * d - rise;
          const sz = (big ? 6 : 4) + vh(i * 7.3, 0, big ? 5 : 3);
          g.save(); g.translate(px, py); g.rotate(k * 8 * (i % 2 ? 1 : -1) + i);
          g.globalAlpha = al * 0.9;
          g.fillStyle = i % 3 ? '#8a7a66' : (big ? '#c9a85a' : '#c9854a');
          g.beginPath(); g.moveTo(-sz, -sz * 0.4); g.lineTo(sz * 0.8, -sz * 0.8); g.lineTo(sz, sz * 0.5); g.lineTo(-sz * 0.5, sz * 0.9); g.closePath(); g.fill();
          g.strokeStyle = big ? 'rgba(255,226,122,0.85)' : 'rgba(255,179,71,0.85)'; g.lineWidth = 1.1; g.stroke();
          g.restore();
        }
        if (big && k < 0.22) {
          const pa = 1 - k / 0.22;
          g.fillStyle = 'rgba(255,240,190,' + 0.55 * pa + ')'; g.fillRect(e.x - R * 0.18, e.y - 420, R * 0.36, 420);
          g.fillStyle = 'rgba(255,255,255,' + 0.8 * pa + ')'; g.fillRect(e.x - R * 0.06, e.y - 420, R * 0.12, 420);
        }
      } else if (kk === 'boltImpact' || kk === 'ultboltImpact') {
        const big = kk === 'ultboltImpact';
        const col = big ? '#ffd166' : '#9fdcff';
        glowDot(g, e.x, e.y, R * (big ? 2.8 : 2.3), col, 0.5 * al); glowDot(g, e.x, e.y, R * (big ? 1.4 : 1.15), '#ffffff', 0.75 * al);
        const nsp = VFX.lod < 0.8 ? 5 : (big ? 12 : 8);
        for (let i = 0; i < nsp; i++) {
          const a = i * TAU / nsp + vh(i + (e.seed || 0), -0.2, 0.2) + time * 3;
          const r0 = R * (0.25 + k * 0.4), r1 = R * (0.75 + k * 1.0) * (0.7 + vh(i * 3.1, 0, 0.5));
          g.strokeStyle = HX(col, 0.85 * al); g.lineWidth = big ? 2.4 : 1.8;
          g.beginPath(); g.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0);
          const ma = a + 0.2; g.lineTo(e.x + Math.cos(ma) * (r0 + r1) * 0.5, e.y + Math.sin(ma) * (r0 + r1) * 0.5);
          g.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1); g.stroke();
        }
        g.strokeStyle = HX(col, 0.85 * al); g.lineWidth = big ? 3.4 : 2.6; g.beginPath(); g.arc(e.x, e.y, R * (0.4 + k * 1.15), 0, TAU); g.stroke();
      } else if (kk === 'valkBoom' || kk === 'missileBoom') {
        const fs = vfxFlame(false);
        glowDot(g, e.x, e.y, R * 2.2, '#ff9a3d', 0.42 * al);
        for (let i = 0; i < (VFX.lod < 0.65 ? 3 : 5); i++) {
          const a = i * TAU / 5 + (e.seed || 0); const d = R * (0.2 + k * 0.55);
          g.save(); g.globalAlpha = al * 0.95; g.translate(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); g.rotate(a + Math.PI / 2);
          const sz = R * (0.7 + k * 0.9); g.drawImage(fs, -sz * 0.28, -sz * 0.55, sz * 0.56, sz * 0.95); g.restore();
        }
        g.strokeStyle = HX('#ffd166', 0.85 * al); g.lineWidth = 2.6; g.beginPath(); g.arc(e.x, e.y, R * (0.3 + k * 1.0), 0, TAU); g.stroke();
      } else if (kk === 'cryo2Boom') {
        g.save(); g.translate(e.x, e.y);
        g.strokeStyle = HX('#a8ecff', 0.9 * al); g.lineWidth = 2.6; vfxHex(g, R * (0.35 + k * 0.85), time * 1.6 + (e.seed || 0)); g.stroke();
        g.restore();
        glowDot(g, e.x, e.y, R * 1.8, '#c9f4ff', 0.6 * al);
      } else if (kk === 'poolIn') {
        g.strokeStyle = HX(e.inf ? '#ffe27a' : '#ff9a3d', 0.8 * al); g.lineWidth = 2.4; g.beginPath(); g.arc(e.x, e.y, R * (0.3 + k * 0.85), 0, TAU); g.stroke();
        glowDot(g, e.x, e.y, R * 1.5, e.inf ? '#ffb347' : '#ff7a1a', 0.2 * al);
      } else if (kk === 'fireHit') {
        glowDot(g, e.x, e.y, R * 1.9, '#ffb347', 0.5 * al); glowDot(g, e.x, e.y, R * 0.95, '#fff3d6', 0.7 * al);
      } else if (kk === 'homingPop') {
        glowDot(g, e.x, e.y, R * 2.3, R > 14 ? '#ffd166' : '#6fffe0', 0.48 * al); glowDot(g, e.x, e.y, R * 1.0, '#ffffff', 0.7 * al);
      } else if (kk === 'hazBoom') {
        const c = e.hkind === 'tox' ? '#8dff6a' : e.hkind === 'frost' ? '#a8ecff' : '#ff8a4a';
        g.strokeStyle = HX(c, 0.8 * al); g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, R * (0.4 + k * 0.9), 0, TAU); g.stroke();
      } else if (kk === 'holeIn') {
        g.strokeStyle = HX('#c08bff', 0.85 * al); g.lineWidth = 2.6; g.beginPath(); g.arc(e.x, e.y, R * (1.8 - k * 1.1), 0, TAU); g.stroke();
        glowDot(g, e.x, e.y, R * 2.0, '#b06bff', 0.28 * (1 - k));
      } else if (kk === 'holeOut' || kk === 'holeOutS') {
        const big = kk === 'holeOut';
        glowDot(g, e.x, e.y, R * (big ? 3.2 : 2.2), '#e0a8ff', (big ? 0.5 : 0.36) * al);
        glowDot(g, e.x, e.y, R * (big ? 1.7 : 1.1), '#ffffff', 0.65 * al * al);
        g.strokeStyle = HX('#d9b6ff', 0.9 * al); g.lineWidth = big ? 3.6 : 2.2; g.beginPath(); g.arc(e.x, e.y, R * (0.5 + k * (big ? 1.9 : 1.0)), 0, TAU); g.stroke();
        if (big) {
          g.strokeStyle = HX('#ff9df0', 0.7 * al); g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, R * (0.3 + Math.max(0, k - 0.2) * 2.2), 0, TAU); g.stroke();
          for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + (e.seed || 0); const r0 = R * (0.5 + k * 0.9), r1 = r0 + R * 0.55 * (1 - k); g.strokeStyle = HX(i % 2 ? '#ff9df0' : '#d9b6ff', 0.8 * al); g.lineWidth = 2; g.beginPath(); g.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0); g.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1); g.stroke(); }
        }
      } else if (kk === 'nukeBoom') {
        glowDot(g, e.x, e.y, R * (2.1 - k * 0.7), '#fff3c9', (1 - k) * (1 - k) * 0.5);
        g.strokeStyle = HX('#ffd166', 0.9 * al); g.lineWidth = 5; g.beginPath(); g.arc(e.x, e.y, R * (0.5 + k * 1.7), 0, TAU); g.stroke();
        g.strokeStyle = HX('#ff7a3a', 0.75 * al); g.lineWidth = 3.4; g.beginPath(); g.arc(e.x, e.y, R * (0.3 + k * 2.25), 0, TAU); g.stroke();
        g.strokeStyle = HX('#ff3b5c', 0.6 * al); g.lineWidth = 2.2; g.beginPath(); g.arc(e.x, e.y, R * (0.2 + k * 2.75), 0, TAU); g.stroke();
        g.strokeStyle = HX('#ffe9b0', 0.55 * al); g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y, R * (0.7 + k * 1.5), Math.PI, TAU); g.stroke();
        const fs = vfxFlame(false);
        for (let i = 0; i < 3; i++) {
          const hgt = R * (0.5 + k * 1.75) * (0.8 + i * 0.16);
          const wdt = R * (0.64 - i * 0.12) * (0.8 + k * 0.3);
          g.globalAlpha = al * 0.78; g.save(); g.translate(e.x, e.y - hgt); g.drawImage(fs, -wdt / 2, -wdt * 0.72, wdt, wdt * 1.44); g.restore();
        }
        for (let i = 0; i < (VFX.lod < 0.65 ? 4 : 6); i++) {
          const a = (i / (VFX.lod < 0.65 ? 4 : 6)) * Math.PI + Math.PI;
          const cx0 = e.x + Math.cos(a) * R * (0.55 + k * 0.85), cy0 = e.y - R * (1.35 + k * 0.65) + Math.sin(a) * R * 0.26;
          const sz = R * (0.66 + k * 0.36);
          g.globalAlpha = al * 0.82; g.drawImage(fs, cx0 - sz / 2, cy0 - sz * 0.6, sz, sz * 1.1);
        }
        g.globalAlpha = 1;
        g.strokeStyle = HX('#ffd166', 0.5 * al); g.lineWidth = 2.4; g.beginPath(); g.ellipse(e.x, e.y - R * (1.35 + k * 0.65), R * (0.9 + k * 0.7), R * (0.34 + k * 0.2), 0, 0, TAU); g.stroke();
      } else if (kk === 'ultSweepIn' || kk === 'ultBarrageIn' || kk === 'ultStormIn' || kk === 'ultSweepEnd' || kk === 'chronoIn') {
        const admin = !!e.admin;
        const col = kk === 'ultSweepEnd' ? (admin ? '#ff3b5c' : '#bfe9ff') : kk === 'chronoIn' ? '#c9b6ff' : kk === 'ultBarrageIn' ? '#ff9a3d' : kk === 'ultStormIn' ? '#ffd166' : (admin ? '#ffd166' : '#5fd8ff');
        glowDot(g, e.x, e.y, R * 1.6, col, 0.3 * al);
        g.strokeStyle = HX(col, 0.9 * al); g.lineWidth = 4.2; g.beginPath(); g.arc(e.x, e.y, R * (0.3 + k * 0.9), 0, TAU); g.stroke();
        g.strokeStyle = HX('#ffffff', 0.75 * al); g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, R * (0.2 + k * 0.62), 0, TAU); g.stroke();
        const nr = 14;
        for (let i = 0; i < nr; i++) {
          const a = i * TAU / nr + (e.seed || 0) * 0.1;
          const r0 = R * (0.35 + k * 0.35), r1 = r0 + R * 0.55 * (0.5 + 0.5 * vh(i * 3.3, 0, 1)) * (0.4 + k);
          g.strokeStyle = HX(i % 2 ? col : '#ffffff', 0.65 * al); g.lineWidth = 2;
          g.beginPath(); g.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0); g.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1); g.stroke();
        }
      } else if (kk === 'divideSlash') {
        const ang0 = e.ang || 0; const sc0 = e.r || 190;
        for (let i = 0; i < (VFX.lod < 0.65 ? 1 : 2); i++) {
          const a = ang0 + i * (Math.PI / 2) - 0.45;
          const grow = Math.min(1, k * 3.2); const fadeS = Math.max(0, 1 - k) * 1.2;
          g.save(); g.translate(e.x, e.y); g.rotate(a);
          const L = sc0 * (0.5 + grow * 1.05), hw = sc0 * 0.15 * (1 - k * 0.6);
          g.globalAlpha = Math.min(1, fadeS);
          g.fillStyle = i ? 'rgba(255,95,208,0.32)' : 'rgba(127,232,255,0.32)';
          g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -hw); g.lineTo(L, 0); g.lineTo(0, hw); g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.6)';
          g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -hw * 0.22); g.lineTo(L, 0); g.lineTo(0, hw * 0.22); g.closePath(); g.fill();
          g.strokeStyle = i ? 'rgba(255,95,208,0.9)' : 'rgba(127,232,255,0.9)'; g.lineWidth = 2.2; g.stroke();
          g.restore();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < (VFX.lod < 0.65 ? 0 : VFX.lod < 0.8 ? 5 : 12); i++) {
          const a = i * TAU / 12 + (e.seed || 0); const d = sc0 * (0.2 + k * (0.9 + vh(i * 3.7, 0, 0.7)));
          const cx0 = e.x + Math.cos(a) * d, cy0 = e.y + Math.sin(a) * d;
          const sz = 5 + vh(i * 5.3, 0, 6) * (1 - k * 0.4);
          g.save(); g.translate(cx0, cy0); g.rotate(k * (i % 2 ? 5 : -5) + i); g.globalAlpha = al * 0.95;
          g.fillStyle = i % 3 === 0 ? 'rgba(255,95,208,0.75)' : i % 3 === 1 ? 'rgba(127,232,255,0.75)' : 'rgba(255,233,168,0.8)';
          g.fillRect(-sz / 2, -sz / 2, sz, sz);
          g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.1; g.strokeRect(-sz / 2, -sz / 2, sz, sz);
          g.restore();
        }
      }
      g.restore();
    }
  }

  function drawWeaponFX(g) {
    /* ---------- muzzle flash ---------- */
    if (player.muzzle > 0) {
      const mk = clamp(player.muzzle / 0.06, 0, 1);
      g.save(); g.translate(player.x, player.y); g.rotate(player.face); g.globalCompositeOperation = 'lighter';
      if (weapons['hyper']) {
        const fan = vfxMuzzleFan();
        g.globalAlpha = mk;
        for (let i = -1; i <= 1; i++) {
          g.save(); g.rotate(i * 0.17);
          g.drawImage(fan, 10, -26, 64, 52);
          g.restore();
        }
        glowDot(g, 24, 0, 54, '#ffd166', 0.9); glowDot(g, 26, 0, 30, '#dff8ff', 0.95);
      } else if (weapons['dragon'] || weapons['shotgun']) {
        const dr = !!weapons['dragon'];
        const n = dr ? 7 : 5, spread = dr ? 0.5 : 0.42;
        const fs = vfxFlame(false);
        g.globalAlpha = mk * 0.9;
        for (let i = 0; i < n; i++) {
          const an = (i - (n - 1) / 2) * (spread / ((n - 1) / 2));
          g.save(); g.rotate(an); g.translate(12, 0);
          const sc = dr ? 1.15 : 0.85;
          g.drawImage(fs, -10 * sc, -16 * sc, 46 * sc, 32 * sc);
          g.restore();
        }
        glowDot(g, 26, 0, dr ? 86 : 62, dr ? '#ff7a1a' : '#ffd166', 0.85);
        glowDot(g, 30, 0, dr ? 44 : 32, '#fff3d6', 0.95);
      } else {
        g.globalAlpha = mk;
        g.strokeStyle = 'rgba(191,246,255,0.95)'; g.lineWidth = 2.6; g.beginPath(); g.arc(26, 0, 10 + (1 - mk) * 10, 0, TAU); g.stroke();
        g.strokeStyle = 'rgba(95,216,255,0.6)'; g.lineWidth = 4.5; g.beginPath(); g.arc(22, 0, 8 + (1 - mk) * 16, 0, TAU); g.stroke();
        glowDot(g, 28, 0, 42, '#5fd8ff', 0.85); glowDot(g, 30, 0, 20, '#ffffff', 0.95);
      }
      g.restore();
    }

    /* ---------- energy blades → crescent slashes ---------- */
    const bw = weapons['blade'];
    if (bw && bw.st.blades) {
      const cr = vfxCrescent(false);
      for (let bi = 0; bi < bw.st.blades.length; bi++) {
        const bl = bw.st.blades[bi];
        const sc = (bl.R / 50) * 1.0;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let gh = 2; gh >= 1 && VFX.lod >= 0.65; gh--) {
          g.strokeStyle = HX('#8ff0ff', 0.26 / gh); g.lineWidth = 8 / gh; g.lineCap = 'round';
          g.beginPath(); g.arc(player.x, player.y, bl.R, bl.a - gh * 0.24 - 0.46, bl.a - gh * 0.1); g.stroke();
        }
        g.save(); g.translate(player.x, player.y); g.rotate(bl.a);
        g.globalAlpha = 0.95; g.drawImage(cr, -64 * sc, -64 * sc, 128 * sc, 128 * sc);
        g.restore();
        glowDot(g, bl.x, bl.y, 32, '#8ff0ff', 0.4); glowDot(g, bl.x, bl.y, 12, '#ffffff', 0.7);
        g.restore();
      }
    }
    const sw = weapons['blade_storm'];
    if (sw && sw.st.blades) {
      const cr = vfxCrescent(true);
      const R0 = sw.st.blades[0].R;
      const sc = (R0 / 50) * 0.98;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let ri = 0; ri < 2; ri++) {
        g.strokeStyle = ri ? 'rgba(255,226,140,0.20)' : 'rgba(143,240,255,0.26)';
        g.lineWidth = ri ? 2 : 4;
        const rr0 = R0 + (ri ? -13 : 4); const a0 = time * (ri ? 3.1 : -2.4);
        g.beginPath(); g.arc(player.x, player.y, rr0, a0, a0 + 2.1); g.stroke();
        g.beginPath(); g.arc(player.x, player.y, rr0, a0 + Math.PI, a0 + Math.PI + 2.1); g.stroke();
      }
      for (let bi = 0; bi < sw.st.blades.length; bi++) {
        const bl = sw.st.blades[bi];
        if (VFX.lod < 0.65) {
          g.strokeStyle = 'rgba(160,240,255,0.5)'; g.lineWidth = 20; g.lineCap = 'round';
          g.beginPath(); g.arc(player.x, player.y, R0, bl.a - 0.38, bl.a + 0.3); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4;
          g.beginPath(); g.arc(player.x, player.y, R0 + 5, bl.a - 0.34, bl.a + 0.28); g.stroke();
          continue;
        }
        for (let gh = 3; gh >= 1 && VFX.lod >= 0.65; gh--) {
          g.strokeStyle = HX(gh === 1 ? '#8ff0ff' : '#5fd8ff', 0.28 / gh); g.lineWidth = 11 / gh; g.lineCap = 'round';
          g.beginPath(); g.arc(player.x, player.y, R0, bl.a - gh * 0.26 - 0.5, bl.a - gh * 0.09); g.stroke();
        }
        g.save(); g.translate(player.x, player.y); g.rotate(bl.a);
        g.globalAlpha = 1; g.drawImage(cr, -64 * sc, -64 * sc, 128 * sc, 128 * sc);
        g.restore();
        glowDot(g, bl.x, bl.y, 44, '#8ff0ff', 0.36); glowDot(g, bl.x, bl.y, 16, '#fff6d8', 0.75);
        const tb0 = Math.floor(time * 14);
        const sp = vhash(tb0 * 7 + bi * 31);
        if (sp > 0.55) {
          const sa = bl.a + (sp - 0.5) * 1.4;
          vfxStar(g, player.x + Math.cos(sa) * (R0 + vh(bi + tb0, -12, 12)), player.y + Math.sin(sa) * (R0 + vh(bi + tb0, -12, 12)), 12 + sp * 8, sa, 0.9, sp > 0.8 ? '#ffe27a' : '#ffffff');
        }
      }
      g.restore();
    }

    /* ---------- cyclone discs → spiral shuriken + wind ribbons ---------- */
    const cw = weapons['cyclone'];
    if (cw && cw.st.discs) {
      const sh = vfxShuriken(true);
      const R0 = Math.hypot(cw.st.discs[0].x - player.x, cw.st.discs[0].y - player.y) || 152;
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (let ri = 0; ri < (VFX.lod < 0.65 ? 1 : 3); ri++) {
        const a0 = time * (1.8 + ri * 0.8) * (ri % 2 ? -1 : 1) + ri * 2.1;
        g.strokeStyle = ri === 1 ? 'rgba(255,255,255,0.24)' : 'rgba(111,255,224,0.3)';
        g.lineWidth = 3.4 - ri * 0.7;
        g.beginPath(); g.arc(player.x, player.y, R0 * (0.55 + ri * 0.22), a0, a0 + 1.5); g.stroke();
        g.beginPath(); g.arc(player.x, player.y, R0 * (0.55 + ri * 0.22), a0 + Math.PI, a0 + Math.PI + 1.5); g.stroke();
      }
      for (let di = 0; di < cw.st.discs.length; di++) {
        const d = cw.st.discs[di];
        const R = Math.hypot(d.x - player.x, d.y - player.y) || R0;
        const dir = (di % 2) ? -1 : 1;
        for (let ri = 0; ri < 3; ri++) {
          const span0 = 0.16 + ri * 0.14;
          g.strokeStyle = ri === 1 ? 'rgba(255,255,255,' + (0.5 - ri * 0.13) + ')' : 'rgba(111,255,224,' + (0.45 - ri * 0.12) + ')';
          g.lineWidth = 8 - ri * 2.4;
          g.beginPath(); g.arc(player.x, player.y, R + (ri - 1) * 4, d.a - dir * span0 * 2.4, d.a - dir * 0.05, dir < 0); g.stroke();
        }
        for (let wi = 0; wi < (VFX.lod < 0.8 ? 1 : 3); wi++) {
          const wa = d.a - dir * (0.25 + wi * 0.22);
          const wl = 18 + vh(di * 7 + wi * 3 + Math.floor(time * 16), 0, 16);
          g.strokeStyle = 'rgba(225,255,250,' + (0.55 - wi * 0.14) + ')'; g.lineWidth = 1.6; g.beginPath();
          const r1 = R + vh(di + wi, -14, 14);
          g.moveTo(player.x + Math.cos(wa) * r1, player.y + Math.sin(wa) * r1);
          g.lineTo(player.x + Math.cos(wa - dir * 0.16) * (r1 + wl * 0.2 * dir), player.y + Math.sin(wa - dir * 0.16) * (r1 + wl * 0.2 * dir));
          g.stroke();
        }
        glowDot(g, d.x, d.y, 66, '#6fffe0', 0.32); glowDot(g, d.x, d.y, 30, '#ffffff', 0.4);
        g.save(); g.translate(d.x, d.y); g.rotate(d.spin);
        const s = 76; g.drawImage(sh, -s / 2, -s / 2, s, s);
        g.restore();
      }
      g.restore();
    }

    /* ---------- orbital drones / omega wing ---------- */
    for (const id of ['drone', 'omega']) {
      const w = weapons[id]; if (!w) continue;
      const om = id === 'omega';
      const lv = om ? 5 : w.lv; const n = om ? 4 : 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0);
      const R = om ? 66 : 58; const a0 = w.st.a || 0;
      const spr = vfxDroneSprite(om);
      const pos = [];
      for (let i = 0; i < n; i++) pos.push([player.x + Math.cos(a0 + i * TAU / n) * R, player.y + Math.sin(a0 + i * TAU / n) * R, a0 + i * TAU / n]);
      if (om && time - VFX.omegaT < 0.12 && n >= 4) {
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 2; i++) {
          const p = pos[i], q = pos[(i + 2) % n];
          g.strokeStyle = HX(i ? '#ffd166' : '#6fffe0', 0.5); g.lineWidth = 5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
          const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; glowDot(g, mx, my, 34, i ? '#ffd166' : '#6fffe0', 0.9); vfxStar(g, mx, my, 16, time * 5, 0.95, '#ffffff');
        }
        g.restore();
      }
      for (let i = 0; i < n; i++) {
        const x = pos[i][0], y = pos[i][1], a = pos[i][2];
        g.save(); g.translate(x, y);
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = HX(om ? '#ffd166' : '#6fffe0', 0.3); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.stroke();
        g.restore();
        g.rotate(a + Math.PI / 2);
        g.save(); g.globalCompositeOperation = 'lighter';
        const fk = 0.7 + 0.3 * Math.sin(time * 34 + i * 1.3);
        glowDot(g, 0, 16 + 4 * fk, 22 * fk, om ? '#ffd166' : '#6fffe0', 0.9);
        glowDot(g, 0, 20 + 5 * fk, 10 * fk, '#ffffff', 0.9);
        g.restore();
        g.drawImage(spr, -19, -19, 38, 38);
        g.restore();
      }
    }

    /* ---------- signature beams ---------- */
    let divideSeen = false;
    for (let bi2 = 0; bi2 < beams.length; bi2++) {
      const b = beams[bi2]; const k = Math.max(0, b.t / b.maxT);
      if (b.color === '#ff5a6a') { vfxBeamEnemy(g, b, k); continue; }
      if (b.len >= 770) { vfxBeamDivide(g, b, k, bi2); divideSeen = true; continue; }
      if (b.len >= 700) { vfxBeamUlt(g, b, k, true); continue; }
      if (b.len === 660 || (b.len >= 630 && b.len < 700 && b.color === '#bfe9ff')) { vfxBeamUlt(g, b, k, false); continue; }
      if (b.len <= 450) { vfxBeamRail(g, b, k, 'orbital'); continue; }
      vfxBeamRail(g, b, k, 'rail');
    }
    if (divideSeen && time - VFX.divT > 0.3) {
      VFX.divT = time; let a0 = 0;
      for (const b of beams) if (b.len >= 770) { a0 = b.ang; break; }
      vfxAdd('divideSlash', player.x, player.y, 155, 0.55, { ang: a0 });
    }

    /* ---------- branching electric arcs ---------- */
    for (let ai = 0; ai < arcs.length; ai++) vfxDrawArc(g, arcs[ai], ai);

    /* ---------- generic shock rings ---------- */
    for (const r of rings) {
      const k = 1 - r.t / r.maxT; const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 2.2));
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = HX(r.color, Math.max(0, 1 - k) * 0.9); g.lineWidth = r.w * (1 - k * 0.5); g.beginPath(); g.arc(r.x, r.y, Math.max(0.1, rad), 0, TAU); g.stroke(); g.restore();
    }

    /* ---------- ult sweep afterimage arc ---------- */
    if (activeUlt && activeUlt.kind === 'sweep') {
      const A = activeUlt;
      const cur = A.ang + A.step * TAU / A.n;
      const col = A.admin ? '#ffd166' : '#bfe9ff';
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let tr = 0; tr < 4; tr++) {
        const a1 = cur - tr * 0.12; const al = (0.42 - tr * 0.09);
        g.strokeStyle = HX(tr === 0 ? '#ffffff' : col, al); g.lineWidth = A.width * (0.55 - tr * 0.08);
        g.beginPath(); g.arc(player.x, player.y, A.len * 0.93, a1 - 0.42, a1 + 0.08); g.stroke();
      }
      g.restore();
    }

    /* ---------- event horizon cores over enemies ---------- */
    for (const h of holes) vfxHoleCore(g, h);

    /* ---------- impact / ult events ---------- */
    vfxDrawEvents(g);
  }

  function drawParticles(g) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const p of parts) { const k = clamp(p.life / p.max, 0, 1); g.globalAlpha = k; const c = SPR.dot(p.color); const s = p.size * (0.6 + 0.6 * k); g.drawImage(c, p.x - s / 2, p.y - s / 2, s, s); }
    g.globalAlpha = 1; g.restore();
  }
  function drawDmgTexts(g) {
    const skip0 = dmgts.length > 26 ? dmgts.length - 26 : 0;
    for (let di = skip0; di < dmgts.length; di++) {
      const t = dmgts[di];
      const k = clamp(t.life / t.max, 0, 1); const age = 1 - k;
      // v3: elastic pop-in scale + neon bloom pass for critical hits
      const pop = t.crit ? 1 + 0.55 * Math.exp(-age * 9) * Math.cos(age * 20) : 1 + 0.12 * Math.exp(-age * 12);
      g.save(); g.globalAlpha = Math.min(1, k * 2.2);
      g.font = (t.crit ? '900 ' : '700 ') + Math.round((t.crit ? 17 : 13) * Math.max(0.6, pop)) + 'px ' + FONT;
      g.textAlign = 'center';
      if (t.crit) {
        g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,170,40,0.34)';
        g.fillText(t.txt, t.x, t.y); g.fillText(t.txt, t.x + 0.9, t.y - 0.9); g.fillText(t.txt, t.x - 0.9, t.y + 0.9);
        g.globalCompositeOperation = 'source-over';
      }
      g.lineWidth = 3; g.strokeStyle = 'rgba(4,10,18,0.9)';
      g.strokeText(t.txt, t.x, t.y); g.fillStyle = t.crit ? '#ffe08a' : (t.txt === 'IMMUNE' || t.txt === 'ERROR' ? '#ff5d6c' : '#f2f8ff');
      g.fillText(t.txt, t.x, t.y); g.restore();
    }
  }
  function drawJoystick(g) {
    if (input.active) {
      g.strokeStyle = 'rgba(120,220,255,0.55)'; g.lineWidth = 2; g.beginPath(); g.arc(input.ox, input.oy, 46, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(90,190,255,0.10)'; g.beginPath(); g.arc(input.ox, input.oy, 46, 0, TAU); g.fill();
      const kx = input.ox + input.kx, ky = input.oy + input.ky;
      g.fillStyle = 'rgba(140,230,255,0.32)'; g.strokeStyle = 'rgba(190,245,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(kx, ky, 19, 0, TAU); g.fill(); g.stroke();
    } else {
      const bx = W / 2, by = H - 122;
      g.strokeStyle = 'rgba(120,220,255,0.22)'; g.lineWidth = 1.8; g.beginPath(); g.arc(bx, by, 44, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(120,220,255,0.05)'; g.beginPath(); g.arc(bx, by, 44, 0, TAU); g.fill();
      g.fillStyle = 'rgba(150,230,255,0.28)';
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.save(); g.translate(bx + Math.cos(a) * 44, by + Math.sin(a) * 44); g.rotate(a); g.beginPath(); g.moveTo(5, 0); g.lineTo(-3, -4); g.lineTo(-3, 4); g.closePath(); g.fill(); g.restore(); }
      g.strokeStyle = 'rgba(120,220,255,0.25)'; g.beginPath(); g.arc(bx, by, 16, 0, TAU); g.stroke();
    }
  }
  function render() {
    if (!ctx) return;
    const g = ctx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(g);
    const sx = (Math.random() - 0.5) * shake * 2, sy = (Math.random() - 0.5) * shake * 2;
    g.save(); g.translate(W / 2 + sx, H / 2 + sy); g.scale(viewScale, viewScale); g.translate(-cam.x, -cam.y);
    if (mode === 'lobby') drawLobbyScene(g);
    else { drawGround(g); drawArenaRing(g); drawRiftPortal(g); drawPickups(g); drawEnemies(g); drawCompanion(g); drawPlayer(g); drawBullets(g); drawWeaponFX(g); drawParticles(g); drawDmgTexts(g); }
    g.restore();
    drawScreenFX(g);
    drawIndicators(g);
    if (mode === 'playing') drawJoystick(g);
  }
  function drawArenaRing(g) {
    if (!arena) return;
    const A = arena; const pul = 0.65 + 0.35 * Math.sin(time * 4.2);
    g.save();
    g.strokeStyle = 'rgba(255,60,80,' + (0.55 + 0.25 * pul) + ')'; g.lineWidth = 4; g.beginPath(); g.arc(A.x, A.y, A.r, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,120,140,0.30)'; g.lineWidth = 12; g.beginPath(); g.arc(A.x, A.y, A.r + 6, 0, TAU); g.stroke();
    g.setLineDash([16, 12]); g.strokeStyle = 'rgba(255,200,210,0.55)'; g.lineWidth = 2; g.beginPath(); g.arc(A.x, A.y, A.r - 10, time * 0.4, time * 0.4 + TAU); g.stroke(); g.setLineDash([]);
    g.restore();
  }

  /* ---------- HUD ---------- */
  function refreshSlots() {
    slotsDirty = false; const el = $('slots'); if (!el) return;
    let h = '';
    for (const id of Object.keys(weapons)) {
      const w = weapons[id]; const isMythic = id === 'divide' || !!w.mythic; const evDef = D.EVO_MAP[id];
      const isEvo = isMythic || (!!w.evolved && !!evDef);
      const baseDef = isMythic ? (D.WEAPON_MAP.blackhole || D.WEAPONS[0]) : (evDef ? (D.WEAPON_MAP[evDef.base] || D.WEAPONS[0]) : (D.WEAPON_MAP[id] || D.WEAPONS[0]));
      const name = isMythic ? (typeof MYTHIC !== 'undefined' ? MYTHIC.name : 'DIVIDE // ZERO') : (evDef && isEvo ? evDef.name : baseDef.name);
      const col = isMythic ? '#e8f6ff' : isEvo ? (evDef.color || '#ffd166') : baseDef.color;
      h += '<div class="slot ' + (isEvo ? 'evo' : '') + (isMythic ? ' mythic' : '') + '" style="--c:' + col + '" title="' + name + '"><span class="ico">' + svg(baseDef.id) + '</span><i class="lv">' + (isMythic ? 'MYTH' : isEvo ? 'MAX' : 'Lv' + w.lv) + '</i></div>';
    }
    if (Object.keys(passives).length) {
      h += '<span class="slot-sep"></span>';
      for (const id in passives) { const p = D.PASSIVE_MAP[id]; if (!p) continue; h += '<div class="slot pas" style="--c:#8fe6ff" title="' + p.name + '"><span class="ico">' + svg(id) + '</span><i class="lv">' + passives[id] + '</i></div>'; }
    }
    if (runRelics.length) {
      h += '<span class="slot-sep"></span>';
      for (const id of runRelics) { const r = D.RELIC_MAP[id]; if (!r) continue; h += '<div class="slot relic" style="--c:' + r.color + '" title="' + r.name + '"><span class="ico">' + svg(r.icon) + '</span></div>'; }
    }
    el.innerHTML = h;
  }
  function syncHud() {
    if (mode === 'lobby' || !$('hud')) return;
    const lv = level; if (lastHud.lv !== lv) { $('lvBadge').textContent = lv; lastHud.lv = lv; }
    const xt = Math.round(clamp(xp / xpNeed, 0, 1) * 100); if (lastHud.xp !== xt) { $('xpFill').style.width = xt + '%'; lastHud.xp = xt; }
    const tm = mmss(stageTime); if (lastHud.tm !== tm) { $('hudTimer').textContent = tm; lastHud.tm = tm; }
    if (lastHud.k !== kills) { $('hudKills').textContent = fmt(kills); lastHud.k = kills; }
    const g = Math.floor(runGold); if (lastHud.g !== g) { $('hudGold').textContent = fmt(g); lastHud.g = g; }
    const stg = 'S' + pad2(stage) + ' · ' + SEC.name; if (lastHud.stg !== stg) { $('hudStage').textContent = stg; lastHud.stg = stg; }
    const vt = variantIdx > 0 ? variant.tag : '기본형'; if (lastHud.vt !== vt) { $('hudVariant').textContent = vt; $('hudVariant').style.color = variant.color; lastHud.vt = vt; }
    { const hd2 = $('hudDev'); if (hd2) hd2.classList.toggle('hidden', !devRun); }
    if (slotsDirty) refreshSlots();
    { // v4.0 도파민 HUD: 킬 콤보 + 피버 게이지 + 대시 쿨
      const cb = $('comboBox');
      if (cb) {
        const showCombo = combo >= 2;
        if (lastHud.comboVis !== showCombo) { lastHud.comboVis = showCombo; cb.classList.toggle('hidden', !showCombo); }
        if (lastHud.combo !== combo) { lastHud.combo = combo; $('comboN').textContent = combo; }
        const cw = Math.round(clamp(comboT / 2.6, 0, 1) * 100);
        if (lastHud.comboW !== cw) { lastHud.comboW = cw; $('comboBar').style.width = cw + '%'; }
      }
      const fb = $('feverBox');
      if (fb) {
        const active = feverT > 0;
        if (lastHud.feverA !== active) { lastHud.feverA = active; fb.classList.toggle('active', active); }
        const fv = active ? Math.round(clamp(feverT / 6, 0, 1) * 100) : Math.round(fever);
        if (lastHud.fever !== fv) { lastHud.fever = fv; $('feverFill').style.width = fv + '%'; }
        const ft = active ? ('OVERDRIVE ' + feverT.toFixed(1) + 's') : (Math.round(fever) + '%');
        if (lastHud.feverTxt !== ft) { lastHud.feverTxt = ft; $('feverPct').textContent = ft; }
      }
      const db = $('dashBtn');
      if (db) {
        const dr = Math.round((1 - clamp(dashCd / (dashCdMax || 1.9), 0, 1)) * 100);
        if (lastHud.dash !== dr) { lastHud.dash = dr; db.style.setProperty('--p', dr); db.classList.toggle('ready', dashCd <= 0); }
      }
    }
    { const ub = $('ultBtn');
      if (ub) {
        ub.style.setProperty('--p', Math.round(ultCharge));
        ub.classList.toggle('ready', ultCharge >= 100 && !activeUlt);
        ub.classList.toggle('active', !!activeUlt);
        const hd = D.HULL_MAP[save.hulls.sel] || D.HULLS[0];
        if (lastHud.ultHull !== hd.id) { lastHud.ultHull = hd.id; const ud = ULT_DEF[hd.id] || ULT_DEF.vanguard; $('ultIco').innerHTML = svg(ud.ico); $('ultName').textContent = ud.name; ub.style.setProperty('--c', hd.accent); }
      } }
    const b = bosses[0]; const wrap = $('bossWrap');
    if (b) {
      wrap.classList.remove('hidden');
      if (lastHud.bn !== b.bossName) { $('bossName').textContent = b.bossName; lastHud.bn = b.bossName; }
      const ph = b.hidden ? 'ERROR' : (b.phaseLevel === 3 ? 'PHASE 3' : b.phaseLevel === 2 ? 'PHASE 2 · 격노' : 'PHASE 1');
      if (lastHud.bp !== ph) { $('bossPhase').textContent = ph; lastHud.bp = ph; }
      const fill = b.hidden ? 1 : clamp(b.hp / b.maxHp, 0, 1);
      if (lastHud.bf !== fill) { $('bossFill').style.width = Math.round(fill * 100) + '%'; lastHud.bf = fill; }
      const hint = b.hidden ? '처치 불가 — ERROR' : b.hint; if (lastHud.bh !== hint) { $('bossHint').textContent = hint; lastHud.bh = hint; }
      wrap.classList.toggle('hiddenboss', !!b.hidden); wrap.classList.toggle('enraged', !!b.enraged && !b.hidden);
      lastHud.bossOn = true;
    } else if (lastHud.bossOn) { wrap.classList.add('hidden'); lastHud.bossOn = false; }
  }
  function showBanner(o) {
    if (simulating || !o) return;
    const b = $('banner'); b.className = ''; if (o.cls) String(o.cls).split(/\s+/).forEach(function (c) { if (c) b.classList.add(c); });
    $('bnTitle').innerHTML = o.title || ''; $('bnSub').textContent = o.sub || ''; $('bnHint').textContent = o.hint || '';
    void b.offsetWidth; b.classList.add('show'); bannerT = o.dur || 2.2;
  }
  /* v4.0.1: 콤보 마일스톤 텍스트(×20/×50/…)는 배너와 겹치지 않도록 화면 하단 고정 영역(#comboPop)에 표시 */
  function showComboPop(txt) {
    const el = $('comboPop'); if (!el) return;
    el.textContent = txt;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    comboPopT = 1.05;
  }
  function hideComboPop() {
    comboPopT = 0; const el = $('comboPop'); if (el) el.classList.remove('show');
  }
  function toast(msg) {
    const t = $('toast'); if (!t) return; t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }
  function hideAllOverlays() {
    ['lobby', 'levelup', 'pauseO', 'roulette', 'result', 'reviveO', 'relicO', 'riftPrompt', 'sheetUpgrade', 'sheetCodex', 'sheetEquip', 'sheetDaily', 'sheetAch', 'sheetBackup', 'sheetDrone', 'sheetHangar'].forEach(function (id) { const el = $(id); if (el) el.classList.add('hidden'); });
  }

  /* ---------- level up cards render ---------- */
  function renderLevelCards() {
    $('luLevel').textContent = 'LV ' + level;
    let h = '';
    curCards.forEach(function (c, i) {
      const inf = cardInfo(c);
      const rar = c.rarity || (inf.evo ? 'epic' : 'common');
      const badge = c.badge ? '<span class="card-badge">' + c.badge + '</span>' : '';
      h += '<button class="card ' + (inf.evo ? 'evo ' : '') + 'rarity-' + rar + '" data-i="' + i + '" style="--c:' + inf.color + '">' +
        '<div class="card-ico">' + svg(inf.icon) + '</div>' +
        '<div class="card-body"><div class="card-top"><span class="card-name">' + inf.title + '</span><span class="card-tag">' + inf.tag + '</span></div>' +
        '<div class="card-sub">' + inf.sub + badge + '</div><div class="card-desc">' + inf.desc + '</div></div>' +
        '<span class="card-rarity r-' + rar + '">' + (RARITY_LABEL[rar] || 'NORMAL') + '</span></button>';
    });
    $('luCards').innerHTML = h;
    const rb = $('luReroll'); rb.classList.toggle('disabled', rerollsLeft <= 0); $('luRerollN').textContent = '남은 리롤 ' + rerollsLeft + '회';
  }

  /* ---------- result screen ---------- */
  /* ---------- v4.0: hull unlock conditions & progress ---------- */
  function legendEquipped() { let n = 0; const eq = save.equip.equipped; for (const sl of ['weapon', 'glove', 'plate', 'booster']) { const it = eq[sl]; if (it && it.g === 'legend') n++; } return n; }
  function hullOwned(hd) { return save.hulls.unlocked.indexOf(hd.id) >= 0; }
  /* v4.0.1: 스테이지 클리어 조건의 진행도는 '최고 클리어 스테이지 / 목표 스테이지'로 계산한다.
     (기존 maxStage 기준은 maxStage만 높고 cleared가 비어 있는 세이브에서 미달성인데도 100%로 꽉 찼음) */
  function maxClearedStage() {
    let m = 0; const cl = save.prog.cleared || {};
    for (const k in cl) { const n = +k; if (cl[k] && n >= 1 && n <= 100 && n > m) m = n; }
    return m;
  }
  function stageClearDenomPct(need, scale) {
    if (save.prog.cleared[need]) return scale;
    return Math.round(clamp(maxClearedStage() / need, 0, 1) * scale);
  }
  function hullProgress(hd) {
    const total = hd.cost || 0;
    const c = hd.cond;
    if (!c) { const ok = save.cores >= total; return { condOk: true, ok: ok, need: 1, cur: 1, pct: 100, label: total ? ('코어 ' + fmt(Math.min(save.cores, total)) + '/' + fmt(total)) : '기본 기체' }; }
    if (c.type === 'kills') { const cur = Math.min(c.need, save.stats.kills || 0); const ok = cur >= c.need; return { condOk: ok, ok: ok && save.cores >= total, need: c.need, cur: cur, pct: Math.round(cur / c.need * 100), label: '누적 ' + fmt(cur) + '/' + fmt(c.need) + '킬' }; }
    if (c.type === 'clear') { const cl = !!save.prog.cleared[c.need]; return { condOk: cl, ok: cl && save.cores >= total, need: 1, cur: cl ? 1 : 0, pct: stageClearDenomPct(c.need, 100), label: 'S' + c.need + (cl ? ' 클리어 ✓' : ' 미달성') }; }
    if (c.type === 'boss') { const cur = Math.min(c.need, save.stats.bossKills || 0); const ok = cur >= c.need; return { condOk: ok, ok: ok && save.cores >= total, need: c.need, cur: cur, pct: Math.round(cur / c.need * 100), label: '보스 ' + cur + '/' + c.need }; }
    if (c.type === 'fever') { const cur = Math.min(c.need, save.stats.feverCount || 0); const ok = cur >= c.need; return { condOk: ok, ok: ok && save.cores >= total, need: c.need, cur: cur, pct: Math.round(cur / c.need * 100), label: '피버 ' + cur + '/' + c.need }; }
    if (c.type === 'clearLegend') {
      const cl = !!save.prog.cleared[c.need]; const lg = legendEquipped() > 0; const ok = cl && lg;
      const pct = Math.round(stageClearDenomPct(c.need, 50) + (lg ? 50 : 0));
      return { condOk: ok, ok: ok && save.cores >= total, need: 2, cur: (cl ? 1 : 0) + (lg ? 1 : 0), pct: pct, label: 'S' + c.need + (cl ? ' 클리어 ✓' : ' 미달성') + ' · 전설 장비 ' + (lg ? '1/1 ✓' : '0/1') };
    }
    if (c.type === 'clearOrBoss') {
      const cl = !!save.prog.cleared[c.need]; const bc = Math.min(c.boss, save.stats.bossKills || 0); const ok = cl || bc >= c.boss;
      const pct = cl ? 100 : Math.round(stageClearDenomPct(c.need, 50) + bc / c.boss * 50);
      return { condOk: ok, ok: ok && save.cores >= total, need: c.boss, cur: bc, pct: pct, label: cl ? ('S' + c.need + ' 클리어 ✓') : ('S' + c.need + ' 미달성 · 보스 ' + bc + '/' + c.boss) };
    }
    return { condOk: true, ok: save.cores >= total, need: 1, cur: 1, pct: 100, label: '' };
  }
  function hullShortLabel(hd) {
    const pr = hullProgress(hd); const c = hd.cond;
    if (!c) return '코어 ' + Math.min(save.cores, hd.cost) + '/' + hd.cost;
    if (c.type === 'kills') return Math.min(pr.cur, c.need) + '/' + c.need + '킬';
    if (c.type === 'clear') return 'S' + c.need + (save.prog.cleared[c.need] ? ' ✓' : ' 미달성');
    if (c.type === 'boss') return '보스 ' + pr.cur + '/' + c.need;
    if (c.type === 'fever') return '피버 ' + pr.cur + '/' + c.need;
    if (c.type === 'clearLegend') return 'S' + c.need + (save.prog.cleared[c.need] ? '✓' : ' 미달성') + '·전설' + (legendEquipped() > 0 ? '✓' : '0/1');
    if (c.type === 'clearOrBoss') return save.prog.cleared[c.need] ? ('S' + c.need + ' ✓') : ('보스 ' + pr.cur + '/' + c.boss);
    return pr.label;
  }
  function hullCondText(hd) {
    const c = hd.cond; if (!c) return '';
    if (c.type === 'kills') return '누적 ' + fmt(c.need) + '킬 달성';
    if (c.type === 'clear') return 'S' + c.need + ' 클리어';
    if (c.type === 'boss') return '보스 ' + c.need + '회 처치';
    if (c.type === 'fever') return '피버 ' + c.need + '회 발동';
    if (c.type === 'clearLegend') return 'S' + c.need + ' 클리어 + 전설 장비 1개 장착';
    if (c.type === 'clearOrBoss') return 'S' + c.need + ' 클리어 또는 보스 ' + c.boss + '회 처치';
    return '';
  }
  function nearMissLine(info) {
    if (lastBossFrac > 0 && lastBossFrac < 1) return '보스 체력 ' + Math.round((1 - lastBossFrac) * 100) + '% 남음! 한 방이 모자랐다!';
    const order = D.HULLS.filter(function (h) { return !h.admin; });
    for (const h of order) {
      if (hullOwned(h)) continue;
      const p = hullProgress(h);
      const parts = [];
      if (save.cores < h.cost) parts.push('코어 ' + fmt(save.cores) + '/' + fmt(h.cost));
      if (!p.condOk) parts.push(p.label);
      if (!parts.length) parts.push('조건 충족 — 열기만 하면 된다!');
      return '다음 기체 [' + h.name + '] 해금까지 ' + parts.join(' · ');
    }
    return '모든 기체 해금 완료 — S101+ 무한 모드에 도전!';
  }
  function titleBadgeHtml(achId) {
    const a = D.ACH.find(function (x) { return x.id === achId; }); if (!a) return '';
    return '<span class="title-badge tier-' + a.tier + (a.id === 'stage200' ? ' t200' : '') + (a.mythicTitle ? ' tmythic' : '') + '">' + svg('star') + a.title + '</span>';
  }
  function showResult(info) {
    const r = $('result'); r.classList.remove('hidden');
    const mythicWin = info.result === 'mythic';
    const cleared = info.result === 'clear' || mythicWin;
    $('resTitle').textContent = mythicWin ? '★ 시스템 초월 ★' : info.hidden ? '전멸 — ERROR' : cleared ? '스테이지 클리어!' : '작전 실패';
    $('resTitle').className = 'res-title ' + (mythicWin ? 'clear mythic' : info.hidden ? 'error' : cleared ? 'clear' : 'dead');
    $('resSub').textContent = mythicWin ? 'S200 · NULL // SINGULARITY 격파 — 디바이드 제로가 불사 장벽을 찢었다! [MYTHIC HIDDEN] 업적 · 칭호 "시스템 초월자" 해금!' : info.hidden ? 'NULL // SINGULARITY — 이 개체는 처치할 수 없습니다. 여기까지 온 것 자체가 기적입니다.' : ('S' + pad2(info.stage) + ' · ' + D.SECTORS[sectorIdxOf(info.stage)].name + (cleared ? ' — 보스 격파!' : ' — 기체 손실'));
    $('resStats').innerHTML = '<div class="rs"><span>생존 시간</span><b>' + mmss(info.time) + '</b></div><div class="rs"><span>처치</span><b>' + fmt(info.kills) + '</b></div><div class="rs"><span>레벨</span><b>' + info.level + '</b></div><div class="rs"><span>점수</span><b>' + fmt(info.score) + '</b></div>';
    let extra = '';
    if (info.dev) extra += '<div class="res-note devnote">[DEV] 관리자 전용 기체 — 기록 · 도감 · 업적 · 칭호 비적용</div>';
    if (info.mastery && info.mastery.gain > 0) { const hm = D.HULL_MAP[save.hulls.sel]; extra += '<div class="res-evos">기체 숙련도 +' + fmt(info.mastery.gain) + ' · ' + (hm ? hm.name : '') + ' Lv.' + info.mastery.lv + '</div>'; }
    if (info.mastery && info.mastery.awakenedNow) { const hm2 = D.HULL_MAP[save.hulls.sel]; const awa = hm2 ? D.AWAKEN[hm2.id] : null; extra += '<div class="res-unlock">[각성] 해금! ' + (hm2 ? hm2.name : '') + (awa ? ' — ' + awa.desc : '') + '</div>'; }
    if (save.ach.title) extra += '<div class="res-titleline">칭호 ' + titleBadgeHtml(save.ach.title) + '</div>';
    if (info.evos.length) extra += '<div class="res-evos">완성한 조합: ' + info.evos.map(function (e) { return D.EVO_MAP[e] ? D.EVO_MAP[e].name : (e === 'divide' ? MYTHIC.name : e); }).join(', ') + '</div>';
    if (mythicWin) extra += '<div class="res-unlock mythicline">[MYTHIC HIDDEN] 최상위 칭호 — ' + titleBadgeHtml('sys_transcend') + ' <span class="ach-opt">공격력 +25% · 공격속도 +15% · 치명타 +10% · 골드 +25% (유일한 신화 등급 특전)</span></div>';
    if (info.firstClear) extra += '<div class="res-unlock">최초 클리어 보상! ' + (info.unlockedStage === 101 ? '무한 모드(S101+) 해금!' : 'S' + pad2(info.unlockedStage) + ' 해금') + '</div>';
    if (!cleared && !info.hidden && info.stage !== 200) extra += '<div class="res-note">부활은 판당 최대 2회 · 남은 부활 ' + info.revivesLeft + '회' + (info.revivesLeft > 0 ? ' · 다음 부활 코어 ' + REVIVE_COST[2 - info.revivesLeft] : '') + '</div>';
    // v4.0: 니어미스 엔딩 훅 — 구체적 한 줄 (보스 잔여 체력 / 다음 기체 해금까지)
    const isDeadRes = info.result === 'dead' && !info.hidden && info.stage !== 200;
    if (isDeadRes) extra += '<div class="res-nearmiss">' + nearMissLine(info) + '</div>';
    $('resExtra').innerHTML = extra;
    $('resGold').innerHTML = '<span class="chip gold">' + svg('coin') + ' +' + fmt(info.gold) + '</span><span class="chip core">' + svg('core') + ' +' + fmt(info.cores) + '</span>';
    $('resLobby').textContent = '로비로';
    $('resRetry').textContent = isDeadRes ? '재출격 ▶ (3)' : '재도전';
    $('resRetry').classList.remove('hidden'); $('resRetry').classList.toggle('main', isDeadRes); $('resRetry').classList.toggle('auto', isDeadRes);
    retryTimer = isDeadRes ? 3.0 : 0;
    const nx = $('resNext');
    if (cleared && info.unlockedStage && info.stage < 100) { nx.classList.remove('hidden'); nx.textContent = '다음 스테이지 S' + pad2(info.unlockedStage) + ' ▶'; nx.dataset.stage = info.unlockedStage; }
    else nx.classList.add('hidden');
    const en = $('resEndless'); if (en) en.classList.toggle('hidden', !(cleared && info.stage === 100));
    Sfx.play(cleared ? 'clear' : 'over');
  }

  /* ---------- lobby ---------- */
  function maxEndlessSel() { return 100 + Math.min(100, 1 + (save.prog.endless.clearedMax || 0)); }
  function showLobby() {
    mode = 'lobby'; retryTimer = 0; hideAllOverlays(); $('hud').classList.add('hidden'); $('lobby').classList.remove('hidden');
    if (Sfx.bgmMode) Sfx.bgmMode('lobby');
    player.x = 0; player.y = -78; player.maxHp = st.maxHp || 100; player.hp = player.maxHp; player.inv = 0; player.face = 0; player.muzzle = 0; playerChill = 0; hurtT = 0; flashT = 0; shake = 0; glitchT = 0;
    if (selStage < 1) selStage = 1;
    refreshLobby();
  }
  function refreshLobby() {
    if (mode !== 'lobby') return;
    const maxSelL = save.prog.maxStage >= 101 ? maxEndlessSel() : Math.min(100, Math.max(1, save.prog.maxStage));
    selStage = clamp(selStage, 1, maxSelL);
    const sIdx = sectorIdxOf(selStage); SEC = D.SECTORS[sIdx]; variantIdx = sIdx; variant = D.VARIANTS[sIdx];
    $('lbGold').textContent = fmt(save.gold); $('lbCores').textContent = fmt(save.cores);
    const clearedN = Object.keys(save.prog.cleared).length;
    hideComboPop();
    $('lbBest').textContent = '클리어 ' + clearedN + '/100' + (save.prog.endless.bestWave ? ' · 무한 W' + save.prog.endless.bestWave : '');
    const sh = $('lbShard'); if (sh) { if ((save.shard || 0) > 0) { sh.classList.remove('hidden'); sh.innerHTML = svg('core') + ' 제네시스 파편 ×' + save.shard; } else sh.classList.add('hidden'); }
    $('lbTitle').innerHTML = save.ach.title ? titleBadgeHtml(save.ach.title) : '<span class="no-title">칭호 없음 — 업적에서 장착</span>';
    { const db = $('lbDevBadge'); if (db) db.classList.toggle('hidden', save.hulls.sel !== 'admin'); }
    renderHullCards(); renderSectorTabs(); renderStageSel(); updateDailyBadge();
    $('btnSound').textContent = save.set.sound ? '사운드 ON' : '사운드 OFF';
    updateBgmBtns();
  }
  function updateBgmBtns() {
    const b = $('btnBgm'); if (b) b.textContent = save.set.bgm ? 'BGM ON' : 'BGM OFF';
    const p = $('pBgm'); if (p) p.textContent = 'BGM ' + (save.set.bgm ? 'ON' : 'OFF');
  }
  function renderHullCards() {
    let h = '';
    for (const hd of D.HULLS) {
      if (hd.admin && save.hulls.unlocked.indexOf('admin') < 0) continue;
      const un = save.hulls.unlocked.indexOf(hd.id) >= 0; const sel = save.hulls.sel === hd.id;
      const pr = hullProgress(hd);
      const tierBadge = hd.admin ? '<i class="hull-tier hidden">HID</i>' : '<i class="hull-tier t' + hd.tier + '">T' + hd.tier + '</i>';
      let mHtml = '';
      if (!hd.admin && D.MASTERY_HULLS.indexOf(hd.id) >= 0) {
        const ms = save.mastery[hd.id] || { exp: 0, lv: 1, awakened: false, on: true };
        const pct = masteryPct(ms);
        mHtml = '<span class="hull-mbar"><i style="width:' + pct + '%"></i></span>' + (ms.awakened ? '<span class="hull-awk' + (ms.on ? '' : ' off') + '" data-awk="' + hd.id + '">각성</span>' : '<span class="hull-mlv">숙련 Lv.' + ms.lv + '</span>');
      } else if (!un) {
        mHtml = '<span class="hull-mbar hull-cbar"><i style="width:' + pr.pct + '%"></i></span><span class="hull-cond">' + hullShortLabel(hd) + '</span>';
      } else if (hd.admin) {
        mHtml = '<span class="hull-mlv">관리자</span>';
      } else {
        mHtml = '<span class="hull-mlv">' + (hd.cond ? '해금 완료' : '스타터') + '</span>';
      }
      const subHtml = un ? hd.perk : (svg('lock') + ' ' + hd.cost + 'C');
      h += '<button class="hull ' + (sel ? 'sel ' : '') + (un ? '' : 'locked') + '" data-hull="' + hd.id + '" style="--a:' + hd.accent + '">' + tierBadge + (awakenActive(hd) ? '<i class="hull.awt">✦</i>' : '') + '<span class="hull-ico">' + svg(hd.icon) + '</span><span class="hull-name">' + hd.name + '</span><span class="hull-sub">' + subHtml + '</span>' + mHtml + (sel ? '<i class="hull-check">✓</i>' : '') + '</button>';
    }
    $('hullRow').innerHTML = h;
  }
  function renderHangar() {
    const el = $('hgList'); if (!el) return;
    $('hgCores').textContent = fmt(save.cores);
    let h = '';
    for (const hd of D.HULLS) {
      if (hd.admin && !hullOwned(hd)) continue;
      const un = hullOwned(hd); const sel = save.hulls.sel === hd.id; const pr = hullProgress(hd);
      const tier = hd.admin ? 'HIDDEN' : 'T' + hd.tier;
      const tierName = hd.admin ? '히든' : (hd.tier === 1 ? '스타터' : hd.tier === 2 ? '희귀' : hd.tier === 3 ? '에픽' : hd.tier === 4 ? '레전드' : '미틱');
      const startName = D.EVO_MAP[hd.start] ? (D.EVO_MAP[hd.start].name + ' (진화)') : (D.WEAPON_MAP[hd.start] ? D.WEAPON_MAP[hd.start].name : hd.start);
      h += '<div class="hg-card ' + (sel ? 'sel ' : '') + (un ? '' : 'locked') + '" style="--a:' + hd.accent + '">' +
        '<div class="hg-top"><span class="hg-ico">' + svg(hd.icon) + '</span><div class="hg-mid"><div class="hg-name">' + hd.name + ' <span class="hg-en">' + hd.en + '</span></div>' +
        '<div class="hg-meta"><span class="hg-tier t' + (hd.admin ? 0 : hd.tier) + '">' + tier + ' · ' + tierName + '</span><span class="hg-startw">시작: ' + startName + '</span></div>' +
        '<div class="hg-desc">' + hd.desc + '</div></div>' +
        '<button class="hg-act ' + (sel ? 'on' : (un ? '' : (pr.ok ? 'buyable' : 'poor'))) + '" data-hg="' + hd.id + '">' + (sel ? '선택됨' : un ? '선택' : pr.ok ? ('해금 ◆' + hd.cost) : (pr.condOk ? ('◆' + hd.cost + ' 부족') : '조건 미달')) + '</button></div>' +
        '<div class="hg-perk">' + hd.perk + '</div>' +
        (un ? '' : '<div class="hg-condrow"><span>' + hullCondText(hd) + '</span><b>' + pr.label + '</b></div><div class="hg-bar"><i style="width:' + pr.pct + '%"></i></div>') +
        '<div class="hg-foot">코어 ' + (hd.admin ? '—' : fmt(hd.cost)) + ' · ' + (un ? '해금 완료' : (pr.condOk ? '조건 충족' : '조건 진행 ' + pr.pct + '%')) + '</div></div>';
    }
    el.innerHTML = h;
  }
  function hullCardClick(id) {
    const hd = D.HULL_MAP[id]; if (!hd) return;
    const un = hullOwned(hd);
    if (un) {
      save.hulls.sel = id; persist('hulls'); save.codex.hulls[id] = true; persist('codex'); Sfx.play('click');
      refreshLobby(); if ($('sheetHangar') && !$('sheetHangar').classList.contains('hidden')) renderHangar();
      toast(hd.name + ' 기체 선택'); return;
    }
    const pr = hullProgress(hd);
    if (!pr.condOk) { Sfx.play('deny'); toast('해금 조건 미달 — ' + pr.label + ' (' + hullCondText(hd) + ')'); return; }
    if (save.cores >= hd.cost) {
      save.cores -= hd.cost; save.hulls.unlocked.push(id); save.hulls.sel = id; save.codex.hulls[id] = true; persist('cores'); persist('hulls'); persist('codex');
      Sfx.play('evolve'); toast(hd.name + ' 해금! (-' + hd.cost + ' 코어)'); checkAch(); refreshLobby();
      if ($('sheetHangar') && !$('sheetHangar').classList.contains('hidden')) renderHangar();
    } else { Sfx.play('deny'); toast('코어가 부족합니다 (' + hd.cost + ' 필요)'); }
  }
  function renderSectorTabs() {
    let h = ''; const curS = selStage > 100 ? 11 : sectorIdxOf(selStage) + 1;
    for (let i = 1; i <= 10; i++) {
      const start = (i - 1) * 10 + 1; const unlocked = start <= save.prog.maxStage; const active = (selStage <= 100 && sectorIdxOf(selStage) + 1 === i);
      h += '<button class="stab ' + (active ? 'on ' : '') + (unlocked ? '' : 'lock') + '" data-sec="' + i + '">' + (unlocked ? '' : svg('lock')) + start + '-' + (start + 9) + '</button>';
    }
    const eUn = save.prog.maxStage >= 101;
    h += '<button class="stab ' + (selStage > 100 ? 'on ' : '') + (eUn ? '' : 'lock') + '" data-sec="11">' + (eUn ? '' : svg('lock')) + '∞ 무한</button>';
    $('sectorTabs').innerHTML = h;
  }
  function renderStageSel() {
    const s = selStage; const maxSel = Math.min(100, Math.max(1, save.prog.maxStage));
    if (s > 100) {
      const w = s - 100; const mx = maxEndlessSel();
      $('stNum').textContent = '∞'; $('stName').textContent = '무한 모드 · 웨이브 ' + w;
      $('stSub').textContent = (w >= 51 ? 'S151+ 파편 재파밍 구간 · ' : '') + '최고 W' + save.prog.endless.bestWave + ' · ' + (s >= 200 ? '???' : bossDefFor(sectorIdxOf(s), 'sector').name);
      $('stPrev').disabled = false; $('stNext').disabled = s >= mx;
      $('btnStart').innerHTML = '무한 모드 출격 <span class="play">▶</span>';
    } else {
      const sIdx = sectorIdxOf(s);
      $('stNum').textContent = 'S' + pad2(s); $('stName').textContent = D.SECTORS[sIdx].name + ' · ' + (sIdx > 0 ? D.VARIANTS[sIdx].tag : '기본형');
      const bt = bossTypeForStage(s);
      $('stSub').textContent = (bt === 'sector' ? '최종보스 ' : bt === 'mid' ? '중간보스 ' : '보스 ') + bossDefFor(sIdx, bt).name + '  ·  변이 ' + (sIdx + 1) + '단계';
      $('stPrev').disabled = s <= 1; $('stNext').disabled = s >= maxSel;
      $('btnStart').innerHTML = '출격 <span class="play">▶</span>';
    }
  }
  function updateDailyBadge() {
    const ds = dailyState(); const b = $('btnDaily'); if (!b) return;
    b.classList.toggle('ready', ds.canClaim);
    $('btnDailyTxt').textContent = ds.canClaim ? '출석 보급' : '출석 완료';
    $('btnDailyDot').style.display = ds.canClaim ? 'inline-block' : 'none';
  }

  /* ---------- sheets ---------- */
  function openSheet(id) {
    ['sheetUpgrade', 'sheetCodex', 'sheetEquip', 'sheetDaily', 'sheetAch', 'sheetBackup', 'sheetDrone', 'sheetHangar'].forEach(function (x) { const e2 = $(x); if (e2) e2.classList.add('hidden'); });
    $(id).classList.remove('hidden'); Sfx.play('click');
  }
  function closeSheets() { ['sheetUpgrade', 'sheetCodex', 'sheetEquip', 'sheetDaily', 'sheetAch', 'sheetBackup', 'sheetDrone', 'sheetHangar'].forEach(function (x) { const e2 = $(x); if (e2) e2.classList.add('hidden'); }); Sfx.play('click'); }

  function renderUpgrades() {
    $('upGold').textContent = fmt(save.gold); $('upCores').textContent = fmt(save.cores);
    const curPct = { atk: 5, hp: 10, spd: 3, xp: 6, magnet: 10, crit: 2 };
    let h = '';
    for (const m of D.META) {
      const lv = save.meta[m.id] || 0; const maxed = lv >= m.max; const cost = D.goldCost(lv); const can = !maxed && save.gold >= cost;
      let pips = ''; for (let i = 0; i < m.max; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
      h += '<div class="up-row"><div class="up-ico" style="color:' + m.color + '">' + svg(m.icon) + '</div><div class="up-mid"><div class="up-name">' + m.name + ' <span class="up-lv">Lv.' + lv + '/' + m.max + '</span></div><div class="up-desc">' + m.desc + ' <span class="up-cur">(현재 +' + Math.round(lv * curPct[m.id] * 10) / 10 + (m.id === 'hp' ? '' : '%') + ')</span></div><div class="pips">' + pips + '</div></div><button class="buy ' + (maxed ? 'maxed' : (can ? '' : 'poor')) + '" data-meta="' + m.id + '" ' + (maxed ? 'disabled' : '') + '>' + (maxed ? 'MAX' : fmt(cost) + ' G') + '</button></div>';
    }
    $('upList').innerHTML = h;
    const rl = save.meta.reroll || 0; const rmax = rl >= D.REROLL.max; const rcost = D.REROLL.costs[rl] || 0; const rcan = !rmax && save.cores >= rcost;
    $('upReroll').innerHTML = '<div class="up-row"><div class="up-ico" style="color:#c08bff">' + svg('reroll') + '</div><div class="up-mid"><div class="up-name">카드 리롤 <span class="up-lv">Lv.' + rl + '/' + D.REROLL.max + '</span></div><div class="up-desc">판당 리롤 ' + (1 + rl) + '회 · 다음 리롤 1회 추가 <span class="up-cur">(코어 소모)</span></div></div><button class="buy ' + (rmax ? 'maxed' : (rcan ? '' : 'poor')) + '" data-reroll="1" ' + (rmax ? 'disabled' : '') + '>' + (rmax ? 'MAX' : fmt(rcost) + ' ◆') + '</button></div>';
  }
  function buyMeta(id) {
    const m = D.META.find(function (x) { return x.id === id; }); if (!m) return;
    const lv = save.meta[id] || 0; if (lv >= m.max) return; const cost = D.goldCost(lv);
    if (save.gold < cost) { Sfx.play('deny'); toast('골드가 부족합니다'); return; }
    save.gold -= cost; save.meta[id] = lv + 1; persist('gold'); persist('meta'); Sfx.play('buy'); renderUpgrades(); refreshLobby(); toast(m.name + ' Lv.' + (lv + 1) + ' 강화!');
  }
  function buyReroll() {
    const rl = save.meta.reroll || 0; if (rl >= D.REROLL.max) return; const cost = D.REROLL.costs[rl];
    if (save.cores < cost) { Sfx.play('deny'); toast('코어가 부족합니다'); return; }
    save.cores -= cost; save.meta.reroll = rl + 1; persist('cores'); persist('meta'); Sfx.play('buy'); renderUpgrades(); refreshLobby(); toast('카드 리롤 +1 (판당 ' + (1 + rl + 1) + '회)');
  }

  let cxTab = 'evo';
  function codexCounts() {
    const c = save.codex || {};
    const hullsG = D.HULLS.filter(function (hd) { return !!(c.hulls && c.hulls[hd.id]); }).length;
    const monsG = D.MONSTERS.filter(function (id) { return !!(c.mons && c.mons[id]); }).length + D.VARIANTS.filter(function (v, i) { return !!(c.mons && c.mons['v' + i]); }).length;
    let bossG = 0; for (let i = 0; i < 10; i++) { if (c.bosses && c.bosses['mid:' + i]) bossG++; if (c.bosses && c.bosses['sector:' + i]) bossG++; }
    for (const r of D.RHIDDEN) if (c.bosses && c.bosses['rhidden:' + r.id]) bossG++;
    if (c.bosses && c.bosses['hidden:200']) bossG++;
    const wG = D.WEAPONS.filter(function (w) { return !!(c.weapons && c.weapons[w.id]); }).length + D.PASSIVES.filter(function (p) { return !!(c.passives && c.passives[p.id]); }).length;
    const evoG = D.EVOS.filter(function (e) { return !!(c.evos && c.evos[e.id]); }).length + (c.mythic ? 1 : 0);
    const eqG = Object.keys(c.equip || {}).filter(function (k) { const p = k.split('|'); return D.EQUIP_SERIES_MAP[p[0]] && D.EQUIP_GRADE_IDX[p[1]] !== undefined; }).length;
    const drG = Object.keys(c.drones || {}).filter(function (k) { const p = k.split('|'); return D.DRONE_TYPE_MAP[p[0]] && D.DRONE_GRADE_IDX[p[1]] !== undefined; }).length;
    const relG = D.RELICS.filter(function (r) { return !!(c.relics && c.relics[r.id]); }).length;
    const hidG = D.HIDDEN_ITEMS.filter(function (h2) { return !!(c.hidden && c.hidden[h2.id]); }).length;
    const cats = {
      hull: { got: hullsG, total: D.HULLS.length },
      monster: { got: monsG, total: D.MONSTERS.length + D.VARIANTS.length },
      boss: { got: bossG, total: 10 + 10 + D.RHIDDEN.length + 1 },
      weapon: { got: wG, total: D.WEAPONS.length + D.PASSIVES.length },
      evo: { got: evoG, total: D.EVOS.length + 1 },
      equip: { got: eqG, total: D.EQUIP_SERIES.length * D.EQUIP_GRADES.length },
      drone: { got: drG, total: D.DRONE_TYPES.length * D.DRONE_GRADES.length },
      relic: { got: relG, total: D.RELICS.length },
      hidden: { got: hidG, total: D.HIDDEN_ITEMS.length }
    };
    let got = 0, total = 0; for (const k in cats) { got += cats[k].got; total += cats[k].total; }
    cats.overall = { got: got, total: total };
    return cats;
  }
  function cxProgHtml(label, got, total) {
    const pct = total ? Math.round(got / total * 100) : 0;
    return '<div class="cx-prog"><div class="cx-prog-top"><span>' + label + '</span><b>' + got + ' / ' + total + ' · ' + pct + '%</b></div><div class="cx-prog-bar"><i style="width:' + pct + '%"></i></div></div>';
  }
  function openCodex(tab) { cxTab = tab || cxTab; renderCodex(); openSheet('sheetCodex'); }
  function renderCodex() {
    document.querySelectorAll('#cxTabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === cxTab); });
    const body = $('cxBody'); let h = '';
    const C = codexCounts();
    const CATN = { hull: '기체', monster: '적', boss: '보스', weapon: '무기', evo: 'EVO', equip: '장비', drone: '드론', relic: '금단의 유물', hidden: '히든 아이템' };
    h += cxProgHtml('전체 수집 달성률', C.overall.got, C.overall.total);
    const cur = C[cxTab] || C.evo;
    h += cxProgHtml(CATN[cxTab] || '', cur.got, cur.total);
    if (cxTab === 'evo') {
      for (const ev of D.EVOS) {
        const base = D.WEAPON_MAP[ev.base], need = D.PASSIVE_MAP[ev.need]; const un = !!save.codex.evos[ev.id];
        h += '<div class="cx-row ' + (un ? '' : 'dim') + '"><div class="cx-chain"><span class="cxi" style="color:' + base.color + '">' + svg(base.id) + '</span><span class="cx-plus">+</span><span class="cxi" style="color:#8fe6ff">' + svg(need.id) + '</span><span class="cx-arrow">→</span><span class="cxo" style="color:' + (un ? ev.color : '#5a6a80') + '">' + svg(base.id) + '</span></div><div class="cx-info"><div class="cx-name" style="color:' + (un ? ev.color : '#b9c8da') + '">' + ev.name + ' ' + (un ? '<span class="cx-badge on">해금</span>' : '<span class="cx-badge">미해금</span>') + '</div><div class="cx-req">' + base.name + ' Lv.5 + ' + need.name + '</div><div class="cx-desc">' + ev.desc + '</div></div></div>';
      }
      { const mu = !!(save.codex && save.codex.mythic);
        h += '<div class="cx-row mythicrow ' + (mu ? '' : 'dim') + '"><div class="cx-chain"><span class="cxi" style="color:#c08bff">' + svg('blackhole') + '</span><span class="cx-plus">+</span><span class="cxi" style="color:#e8f6ff">' + svg('core') + '</span><span class="cx-arrow">→</span><span class="cxo" style="color:' + (mu ? '#e8f6ff' : '#5a6a80') + '">' + svg(mu ? 'blackhole' : 'lock') + '</span></div><div class="cx-info"><div class="cx-name" style="color:' + (mu ? '#e8f6ff' : '#b9c8da') + '">' + (mu ? 'DIVIDE // ZERO — 디바이드 제로' : '???') + ' ' + (mu ? '<span class="cx-badge on">MYTHIC</span>' : '<span class="cx-badge">???</span>') + '</div><div class="cx-req">' + (mu ? '싱귤래리티 + 제네시스 파편 → MYTHIC 특수무기' : '??? — S151+ 무한 모드에서만 무언가를 얻을 수 있다') + '</div><div class="cx-desc">' + (mu ? MYTHIC.desc : '아직 알려지지 않은 단 하나의 무기') + '</div></div></div>'; }
    } else if (cxTab === 'hull') {
      h += '<div class="cx-sec">전술 기체 — ' + D.HULLS.filter(function (x) { return !x.admin; }).length + '종 (+ 히든 1)</div>';
      for (const hd of D.HULLS) {
        const seen = !!save.codex.hulls[hd.id];
        if (!seen) {
          h += '<div class="cx-row ' + (hd.admin ? 'hellrow ' : '') + 'dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-desc">아직 발견하지 못한 기체</div></div></div>';
        } else {
          const mi = masteryInfo(hd.id);
          const awk = (mi.awakened && !hd.admin) ? ' <span class="cx-badge on">각성</span>' : '';
          const tierTag = hd.admin ? '히든' : ('T' + hd.tier);
          h += '<div class="cx-row"><div class="cx-ico" style="color:' + hd.accent + '">' + svg(hd.icon) + '</div><div class="cx-info"><div class="cx-name" style="color:' + hd.accent + '">' + hd.name + ' <span class="cx-tag">' + hd.en + '</span> <span class="cx-tag">' + tierTag + '</span>' + awk + '</div><div class="cx-desc">' + hd.desc + ' — ' + hd.perk + '</div>' + (hd.admin ? '<div class="cx-req">관리자 전용 기체 · 기록/보상 비적용</div>' : (D.MASTERY_HULLS.indexOf(hd.id) >= 0 ? '<div class="cx-req">숙련도 Lv.' + mi.lv + '/5' + (mi.awakened ? (mi.on ? ' · 각성 ON' : ' · 각성 OFF') : '') + '</div>' : '<div class="cx-req">' + (hd.cond ? hullCondText(hd) : '기본 지급') + '</div>')) + '</div></div>';
        }
      }
    } else if (cxTab === 'weapon') {
      h += '<div class="cx-sec">기본 무기 (' + D.WEAPONS.filter(function (w) { return !!save.codex.weapons[w.id]; }).length + '/' + D.WEAPONS.length + ')</div>';
      for (const w of D.WEAPONS) {
        const seen = !!save.codex.weapons[w.id];
        if (seen) h += '<div class="cx-row"><div class="cx-ico" style="color:' + w.color + '">' + svg(w.id) + '</div><div class="cx-info"><div class="cx-name" style="color:' + w.color + '">' + w.name + ' <span class="cx-tag">' + w.tag + '</span></div><div class="cx-desc">' + w.desc + '</div><div class="cx-req">' + w.detail(5) + '</div></div></div>';
        else h += '<div class="cx-row dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-desc">아직 획득하지 못한 무기</div></div></div>';
      }
      h += '<div class="cx-sec">패시브 (' + D.PASSIVES.filter(function (p) { return !!save.codex.passives[p.id]; }).length + '/' + D.PASSIVES.length + ')</div>';
      for (const p of D.PASSIVES) {
        const seen = !!save.codex.passives[p.id];
        if (seen) h += '<div class="cx-row"><div class="cx-ico" style="color:#8fe6ff">' + svg(p.id) + '</div><div class="cx-info"><div class="cx-name">' + p.name + ' <span class="cx-tag">' + p.short + '</span></div><div class="cx-desc">' + p.desc + ' (Lv.1~5)</div></div></div>';
        else h += '<div class="cx-row dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-desc">아직 획득하지 못한 패시브</div></div></div>';
      }
    } else if (cxTab === 'monster') {
      h += '<div class="cx-sec">일반 개체 (' + D.MONSTERS.filter(function (id) { return save.codex.mons[id]; }).length + '/' + D.MONSTERS.length + ')</div><div class="mon-grid">';
      for (const id of D.MONSTERS) {
        const T = D.ETYPES[id]; const seen = !!save.codex.mons[id]; const sec = D.MONSTER_SECTOR[id] || 1;
        h += '<div class="mon ' + (seen ? '' : 'unseen') + '"><canvas class="mon-cv" data-spr="' + T.spr + '" width="72" height="72"></canvas><div class="mon-name">' + (seen ? T.name : '???') + '</div><div class="mon-sec">' + D.SECTOR_UNLOCK[sec] + '</div><div class="mon-desc">' + (seen ? T.desc : '아직 조우하지 못한 개체') + '</div></div>';
      }
      h += '</div><div class="cx-sec">섹터 변이 개체 (' + D.VARIANTS.filter(function (v, i) { return save.codex.mons['v' + i]; }).length + '/' + D.VARIANTS.length + ')</div>';
      for (let i = 0; i < D.VARIANTS.length; i++) {
        const V = D.VARIANTS[i]; const seen = !!save.codex.mons['v' + i];
        h += '<div class="cx-row var-row ' + (seen ? '' : 'dim') + '"><span class="var-dot" style="background:' + V.color + ';box-shadow:0 0 10px ' + V.color + '"></span><div class="cx-info"><div class="cx-name" style="color:' + (seen ? V.color : '#b9c8da') + '">' + (seen ? V.tag : '???') + ' <span class="cx-req">S' + pad2(i * 10 + 1) + '~S' + pad2(i * 10 + 10) + '</span></div><div class="cx-desc">' + (seen ? V.desc : '아직 조우하지 못한 변이') + '</div></div></div>';
      }
    } else if (cxTab === 'boss') {
      h += '<div class="cx-sec">중간보스 — ELITE BOSS · 중형 지휘함 (S5, S15 … S95)</div>';
      for (let i = 0; i < 10; i++) {
        const m = MIDBOSS[i]; const seen = !!save.codex.bosses['mid:' + i];
        h += '<div class="cx-row ' + (seen ? '' : 'dim') + '"><div class="cx-ico" style="color:' + (seen ? D.SECTORS[i].accent : '#5a6a80') + '">' + svg('skull') + '</div><div class="cx-info"><div class="cx-name">' + (seen ? m.name : '???') + ' <span class="cx-req">S' + pad2(i * 10 + 5) + '</span></div><div class="cx-desc">' + (seen ? ('고유 능력: ' + m.hint) : '아직 조우하지 못한 중간보스') + '</div></div></div>';
      }
      h += '<div class="cx-sec">섹터 최종보스 10종 — SECTOR BOSS (S10 … S100)</div>';
      for (let i = 0; i < 10; i++) {
        const sec = D.SECTORS[i]; const def = bossDefFor(i, 'sector'); const seen = !!save.codex.bosses['sector:' + i];
        h += '<div class="cx-row ' + (seen ? '' : 'dim') + '"><div class="cx-ico" style="color:' + (seen ? (sec.boss.tint || '#ff5d6c') : '#5a6a80') + '">' + svg('skull') + '</div><div class="cx-info"><div class="cx-name">' + (seen ? def.name : '???') + ' <span class="cx-req">S' + pad2(i * 10 + 10) + ' · ' + (def.twin ? '트윈' : '다중 패턴') + '</span></div><div class="cx-desc">' + (seen ? ('패턴: ' + def.hint) : '아직 조우하지 못한 최종보스') + '</div></div></div>';
      }
      h += '<div class="cx-sec">랜덤 히든 보스 (' + D.RHIDDEN.filter(function (r) { return !!save.codex.bosses['rhidden:' + r.id]; }).length + '/' + D.RHIDDEN.length + ')</div>';
      for (const r of D.RHIDDEN) {
        const seen = !!save.codex.bosses['rhidden:' + r.id]; const def = !!save.codex.bosses['rhidden:' + r.id + ':defeated'];
        if (seen) h += '<div class="cx-alt"><div class="cx-ico" style="color:' + r.color + '">' + svg('skull') + '</div><div class="cx-info"><div class="cx-name" style="color:' + r.color + '">' + r.name + ' <span class="cx-tag">' + r.en + '</span>' + (def ? ' <span class="cx-badge on">격파</span>' : '') + '</div><div class="cx-desc">' + r.desc + ' — ' + r.hint + '</div></div></div>';
        else h += '<div class="cx-alt dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-desc">아직 목격하지 못한 히든 보스</div></div></div>';
      }
      const hs = !!save.codex.bosses['hidden:200']; const hd = !!save.codex.bosses['hidden:200:defeated'];
      h += '<div class="cx-sec">히든 보스 — STAGE 200</div><div class="cx-row hellrow ' + (hs ? '' : 'dim') + '"><div class="cx-ico" style="color:' + (hs ? '#c08bff' : '#5a6a80') + '">' + svg('skull') + '</div><div class="cx-info"><div class="cx-name">' + (hs ? 'NULL // SINGULARITY' : '???') + ' <span class="cx-req">STAGE 200</span>' + (hd ? ' <span class="cx-badge on">MYTHIC 격파</span>' : '') + '</div><div class="cx-desc">' + (hd ? '디바이드 제로로 불사 장벽을 찢고 격파했다.' : hs ? '미지의 개체. 처치할 수 없다.' : '아직 목격하지 못한 무언가') + '</div></div></div>';
    } else if (cxTab === 'equip') {
      for (const sl of D.EQUIP_SLOTS) {
        h += '<div class="cx-sec">' + sl.name + ' 부위</div>';
        for (const se of D.EQUIP_SERIES.filter(function (x) { return x.slot === sl.id; })) {
          let pips = ''; let any = false;
          for (const gd of D.EQUIP_GRADES) { const seen = !!save.codex.equip[se.id + '|' + gd.id]; if (seen) any = true; pips += '<span class="cx-gp ' + (seen ? 'on' : '') + '" style="--gc:' + gd.color + '">' + (seen ? gd.name : '?') + '</span>'; }
          if (any) h += '<div class="cx-row"><div class="cx-ico" style="color:#8fe6ff">' + svg(sl.icon) + '</div><div class="cx-info"><div class="cx-name">' + se.name + ' <span class="cx-tag">' + se.desc + '</span></div><div class="cx-grade-pips">' + pips + '</div></div></div>';
          else h += '<div class="cx-row dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-grade-pips">' + pips + '</div></div></div>';
        }
      }
    } else if (cxTab === 'drone') {
      for (const T of D.DRONE_TYPES) {
        h += '<div class="cx-sec">' + T.role + ' — ' + T.name + ' (' + D.DRONE_GRADES.filter(function (G) { return !!save.codex.drones[T.id + '|' + G.id]; }).length + '/' + D.DRONE_GRADES.length + ')</div>';
        for (const G of D.DRONE_GRADES) {
          const seen = !!save.codex.drones[T.id + '|' + G.id];
          if (seen) h += '<div class="cx-row"><div class="cx-ico" style="color:' + T.color + '">' + svg(T.icon) + '</div><div class="cx-info"><div class="cx-name" style="color:' + G.color + '">' + G.name + ' ' + T.name + ' <span class="cx-tag">' + T.role + '</span></div><div class="cx-desc">' + T.desc + '</div></div></div>';
          else h += '<div class="cx-row dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-desc">아직 발견하지 못한 동반 드론</div></div></div>';
        }
      }
    } else if (cxTab === 'relic') {
      h += '<div class="cx-sec">금단의 유물 — 양날의 검 (' + C.relic.got + '/' + C.relic.total + ')</div>';
      for (const r of D.RELICS) {
        const seen = !!save.codex.relics[r.id];
        if (seen) h += '<div class="cx-row"><div class="cx-ico" style="color:' + r.color + '">' + svg(r.icon) + '</div><div class="cx-info"><div class="cx-name" style="color:' + r.color + '">' + r.name + '</div><div class="cx-desc">' + r.desc + '</div><div class="cx-req">▲ ' + r.buff + ' / ▼ ' + r.risk + '</div></div></div>';
        else h += '<div class="cx-row dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-desc">아직 발견하지 못한 금단의 유물</div></div></div>';
      }
    } else if (cxTab === 'hidden') {
      h += '<div class="cx-sec">히든 아이템 (' + C.hidden.got + '/' + C.hidden.total + ')</div>';
      for (const it of D.HIDDEN_ITEMS) {
        const seen = !!save.codex.hidden[it.id];
        if (seen) h += '<div class="cx-row"><div class="cx-ico" style="color:' + it.color + '">' + svg(it.icon) + '</div><div class="cx-info"><div class="cx-name" style="color:' + it.color + '">' + it.name + ' <span class="cx-badge on">발견</span></div><div class="cx-desc">' + it.desc + '</div></div></div>';
        else h += '<div class="cx-row dim"><div class="cx-ico" style="color:#5a6a80">' + svg('lock') + '</div><div class="cx-info"><div class="cx-name">??? <span class="cx-badge">미발견</span></div><div class="cx-desc">아직 발견하지 못한 항목</div></div></div>';
      }
    }
    body.innerHTML = h;
    if (cxTab === 'monster') {
      body.querySelectorAll('canvas[data-spr]').forEach(function (c) {
        const spr = SPR.enemies[c.dataset.spr]; if (!spr) return; const g = c.getContext('2d'); const s = spr.size; const d = 72 * 0.92;
        g.drawImage(spr.n[0], (72 - d) / 2, (72 - d) / 2, d, d);
      });
    }
  }

  /* ---------- equipment system ---------- */
  function rollGrade(weights) { let tot = 0; for (const w of weights) tot += w; let r = Math.random() * tot; for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return D.EQUIP_GRADES[i].id; } return 'common'; }
  let lastPullMsg = '';
  function grantEquip(slotId, grade) {
    if (devRun) return null;
    const pool = D.EQUIP_SERIES.filter(function (x) { return !slotId || x.slot === slotId; });
    if (!pool.length) return null;
    if (save.equip.inv.length >= 80) autoCraft(true);
    if (save.equip.inv.length >= 80) { if (!simulating) toast('장비 인벤토리 가득 참'); return null; }
    const s = pick(pool);
    const it = { u: ++save.equip.uid, s: s.id, g: grade };
    save.equip.inv.push(it);
    const gd = D.EQUIP_GRADE_MAP[grade];
    if (!simulating) {
      let eqd = false;
      if (!save.equip.equipped[s.slot]) { save.equip.inv.pop(); save.equip.equipped[s.slot] = it; eqd = true; }
      persist('equip');
      toast((eqd ? '장착: ' : '획득: ') + gd.name + ' ' + s.name);
      Sfx.play(grade === 'legend' || grade === 'epic' ? 'evolve' : 'box');
      checkAch();
    }
    return it;
  }
  function autoCraft(silent) {
    let crafted = 0, epic = 0, legend = 0;
    const grades = ['common', 'rare', 'epic'];
    for (const gi of [0, 1, 2]) {
      const gid = grades[gi]; const next = D.EQUIP_GRADES[gi + 1].id;
      for (const s of D.EQUIP_SERIES) {
        let guard = 0;
        while (guard++ < 40) {
          const idxs = [];
          save.equip.inv.forEach(function (it, i) { if (it.s === s.id && it.g === gid) idxs.push(i); });
          if (idxs.length < 3) break;
          const take = idxs.slice(0, 3).sort(function (a, b) { return b - a; });
          for (const ix of take) save.equip.inv.splice(ix, 1);
          save.equip.inv.push({ u: ++save.equip.uid, s: s.id, g: next });
          crafted++; if (next === 'epic') epic++; if (next === 'legend') legend++;
          if (!simulating) Sfx.play('buy');
        }
      }
    }
    if (crafted) {
      save.stats.epicsCrafted = (save.stats.epicsCrafted || 0) + epic;
      save.stats.legendsCrafted = (save.stats.legendsCrafted || 0) + legend;
      persist('equip'); persist('stats');
      if (!silent) { lastPullMsg = '일괄 합성 완료: ' + crafted + '회 합성 (에픽 ' + epic + ' · 전설 ' + legend + ')'; checkAch(); renderEquip(); refreshLobby(); }
    } else if (!silent) { lastPullMsg = '합성 가능한 장비가 없습니다 (같은 시리즈·같은 등급 3개 필요)'; Sfx.play('deny'); renderEquip(); }
    return crafted;
  }
  function equipItem(u) {
    const i = save.equip.inv.findIndex(function (it) { return it.u === u; }); if (i < 0) return;
    const it = save.equip.inv[i]; const slot = D.EQUIP_SERIES_MAP[it.s].slot;
    const old = save.equip.equipped[slot];
    save.equip.inv.splice(i, 1);
    if (old) save.equip.inv.push(old);
    save.equip.equipped[slot] = it;
    persist('equip'); Sfx.play('buy'); toast('장착: ' + D.EQUIP_GRADE_MAP[it.g].name + ' ' + D.EQUIP_SERIES_MAP[it.s].name);
    checkAch(); renderEquip(); refreshLobby();
  }
  function unequip(slot) {
    const it = save.equip.equipped[slot]; if (!it) return;
    save.equip.equipped[slot] = null;
    if (save.equip.inv.length < 90) save.equip.inv.push(it);
    persist('equip'); Sfx.play('click'); renderEquip(); refreshLobby();
  }
  function pullBox(kind) {
    const cfg = D.PULL[kind]; if (!cfg) return;
    if (cfg.cur === 'gold') { if (save.gold < cfg.cost) { Sfx.play('deny'); toast('골드가 부족합니다'); return; } save.gold -= cfg.cost; persist('gold'); }
    else { if (save.cores < cfg.cost) { Sfx.play('deny'); toast('코어가 부족합니다'); return; } save.cores -= cfg.cost; persist('cores'); }
    save.equip.pulls[kind] = (save.equip.pulls[kind] || 0) + 1;
    let g = null; let pity = save.equip.pity[kind] || 0;
    if (pity + 1 >= cfg.pity) { g = D.EQUIP_GRADES[cfg.pityGrade].id; pity = 0; }
    else { g = rollGrade(cfg.rates); if (D.EQUIP_GRADE_IDX[g] >= cfg.pityGrade) pity = 0; else pity++; }
    save.equip.pity[kind] = pity;
    const slot = pick(D.EQUIP_SLOTS).id;
    const got = grantEquip(slot, g);
    persist('equip');
    lastPullMsg = cfg.label + ' 개봉: ' + (got ? (D.EQUIP_GRADE_MAP[g].name + ' ' + D.EQUIP_SERIES_MAP[got.s].name + ' (' + D.EQUIP_SLOT_MAP[slot].name + ')') : '인벤토리 가득 참');
    Sfx.play(g === 'legend' ? 'evolve' : g === 'epic' ? 'evolve' : 'box');
    checkAch(); renderEquip(); refreshLobby();
  }
  function equipStatLine(sd, gi) {
    const v = sd.vals[gi];
    const tx = D.EQUIP_STAT_TEXT && D.EQUIP_STAT_TEXT[sd.stat];
    if (tx) return tx(v);
    return sd.desc + ' ' + v;
  }
  function renderEquip() {
    $('eqGold').textContent = fmt(save.gold); $('eqCores').textContent = fmt(save.cores);
    let h = '';
    for (const sl of D.EQUIP_SLOTS) {
      const it = save.equip.equipped[sl.id]; let inner;
      if (it) {
        const sd = D.EQUIP_SERIES_MAP[it.s]; const gd = D.EQUIP_GRADE_MAP[it.g]; const gi = D.EQUIP_GRADE_IDX[it.g];
        inner = '<span class="eq-ico" style="color:' + gd.color + '">' + svg(sl.icon) + '</span><span class="eq-info"><b style="color:' + gd.color + '">' + sd.name + '</b><small>' + gd.name + ' · ' + equipStatLine(sd, gi) + '</small></span><button class="mini-btn" data-unequip="' + sl.id + '">해제</button>';
      } else inner = '<span class="eq-ico empty">' + svg(sl.icon) + '</span><span class="eq-info"><b>' + sl.name + '</b><small>미장착</small></span>';
      h += '<div class="eq-slot ' + (it ? 'on' : '') + '">' + inner + '</div>';
    }
    $('eqSlots').innerHTML = h;
    { const sbE = setBonus(); const se = $('eqSet');
      if (se) {
        if (sbE.legend4) se.innerHTML = '<div class="eq-set on ' + (sbE.legendSync ? 'sync' : '') + '">' + svg('star') + (sbE.legendSync ? ('전설 풀싱크 세트 — ' + (FAM_NAME[sbE.fam] || sbE.fam) + ' · 공격력 +10% · 치명타 +5% · 이동 +5% · 체력 +8%') : '전설 4세트 활성 — 공격력 +5% · 치명타 +2% · 체력 +5%') + '<small>기체 주변 전용 네온 오라 링 활성화</small></div>';
        else se.innerHTML = '<div class="eq-set">전설 세트 ' + (sbE.legendN || 0) + '/4 — 전설 4부위 장착 시 네온 오라 + 세트 보너스<small>계열: assault(돌격) / precision(정밀) / overdrive(오버드라이브) — 같은 계열 전설 4부위면 풀싱크</small></div>';
      } }
    const items = save.equip.inv.slice().sort(function (a, b) {
      const sa = D.EQUIP_SLOTS.findIndex(function (x) { return x.id === D.EQUIP_SERIES_MAP[a.s].slot; }), sb = D.EQUIP_SLOTS.findIndex(function (x) { return x.id === D.EQUIP_SERIES_MAP[b.s].slot; });
      return (sa - sb) || (D.EQUIP_GRADE_IDX[b.g] - D.EQUIP_GRADE_IDX[a.g]);
    });
    let ih = '';
    if (!items.length) ih = '<div class="eq-empty">보유 장비가 없습니다. 보스·정예 처치 또는 상자 뽑기로 획득하세요.<br>같은 시리즈·같은 등급 3개 → 상위 등급 1개 합성!</div>';
    for (const it of items) {
      const sd = D.EQUIP_SERIES_MAP[it.s]; const gd = D.EQUIP_GRADE_MAP[it.g]; const gi = D.EQUIP_GRADE_IDX[it.g];
      ih += '<button class="eq-item g-' + it.g + '" data-eq="' + it.u + '" style="--gc:' + gd.color + '"><span class="eq-item-name">' + sd.name + '</span><span class="eq-item-grade">' + gd.name + ' · ' + equipStatLine(sd, gi) + '</span><span class="eq-item-stat">' + sd.desc + ' · ' + D.EQUIP_SLOT_MAP[sd.slot].name + '</span></button>';
    }
    $('eqInv').innerHTML = ih;
    $('eqCount').textContent = save.equip.inv.length + '/80';
    const pg = D.PULL.gold, pc = D.PULL.core;
    $('eqPullGold').innerHTML = svg('coin') + ' ' + fmt(pg.cost) + ' G'; $('eqPullCore').innerHTML = svg('core') + ' ' + fmt(pc.cost);
    $('eqPullGold').classList.toggle('disabled', save.gold < pg.cost); $('eqPullCore').classList.toggle('disabled', save.cores < pc.cost);
    $('eqRates').innerHTML = '골드 상자 — 일반 ' + pg.rates[0] + '% · 희귀 ' + pg.rates[1] + '% · 에픽 ' + pg.rates[2] + '% · ' + pg.pity + '회 천장(에픽 이상) · 현재 ' + save.equip.pity.gold + '/' + pg.pity +
      '<br>코어 상자 — 희귀 ' + pc.rates[1] + '% · 에픽 ' + pc.rates[2] + '% · 전설 ' + pc.rates[3] + '% · ' + pc.pity + '회 천장(전설) · 현재 ' + save.equip.pity.core + '/' + pc.pity;
    $('eqMsg').textContent = lastPullMsg || '';
  }

  /* ---------- daily system ---------- */
  function dateStr(offsetDays) { const d = new Date(Date.now() + (offsetDays || 0) * 86400000); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function dailyState() {
    const today = dateStr(0), yest = dateStr(-1);
    const future = !!save.daily.last && save.daily.last > today; // 미래 날짜로 조작된 경우: 실제 날짜가 따라올 때까지 수령 차단
    const claimedToday = save.daily.last === today || future;
    let streak = save.daily.streak || 0;
    if (save.daily.last && save.daily.last !== today && save.daily.last !== yest && !future) streak = 0;
    const day = ((streak) % 7) + 1;
    return { today: today, claimedToday: claimedToday, streak: streak, day: day, canClaim: !claimedToday };
  }
  function claimDaily() {
    const ds = dailyState(); if (ds.claimedToday) { Sfx.play('deny'); return; }
    let streak = save.daily.last === dateStr(-1) ? (save.daily.streak || 0) + 1 : 1;
    save.daily.streak = streak; save.daily.last = ds.today; save.daily.claimedCount = (save.daily.claimedCount || 0) + 1;
    if (streak > (save.stats.bestStreak || 0)) save.stats.bestStreak = streak;
    const day = ((streak - 1) % 7) + 1; const rw = D.DAILY[day - 1];
    save.gold += rw.gold; save.cores += rw.cores;
    persist('daily'); persist('gold'); persist('cores'); persist('stats');
    checkAch(); renderDaily(); refreshLobby(); Sfx.play(rw.cores ? 'evolve' : 'buy');
    toast('일일 보급 ' + day + '일차: 골드 +' + rw.gold + (rw.cores ? ' · 코어 +' + rw.cores : ''));
  }
  function renderDaily() {
    const ds = dailyState();
    $('dailyStreak').textContent = '연속 ' + ds.streak + '일 · 보유 코어 ' + fmt(save.cores);
    let h = '';
    for (const rw of D.DAILY) {
      const isToday = rw.d === ds.day && !ds.claimedToday; const passed = ds.claimedToday ? rw.d <= ds.day : rw.d < ds.day;
      h += '<div class="day ' + (isToday ? 'today ' : '') + (passed ? 'done ' : '') + (rw.d === 7 ? 'big' : '') + '"><div class="day-n">DAY ' + rw.d + '</div><div class="day-r">' + svg('coin') + ' ' + rw.gold + '</div>' + (rw.cores ? '<div class="day-c">' + svg('core') + ' +' + rw.cores + '</div>' : '') + '<div class="day-s">' + (passed ? '완료' : isToday ? '오늘' : '대기') + '</div></div>';
    }
    $('dailyGrid').innerHTML = h;
    const b = $('dailyBtn'); b.classList.toggle('disabled', ds.claimedToday);
    $('dailyBtnTxt').textContent = ds.claimedToday ? '오늘 수령 완료' : ('DAY ' + ds.day + ' 보급 받기 (+' + D.DAILY[ds.day - 1].gold + (D.DAILY[ds.day - 1].cores ? ' · 코어 +' + D.DAILY[ds.day - 1].cores : '') + ')');
  }

  /* ---------- achievements ---------- */
  const ACH_TIER = { common: { name: '일반', color: '#9fb0c4' }, rare: { name: '희귀', color: '#4aa8ff' }, hero: { name: '영웅', color: '#b06bff' }, hell: { name: '지옥·히든', color: '#ff5d6c' }, mythic: { name: '신화 · MYTHIC', color: '#e8f6ff' } };
  function achProgress() {
    const s = save.stats, evos = Object.keys(save.codex.evos).length, clears = save.prog.cleared;
    const eqs = Object.keys(save.equip.equipped).map(function (k) { return save.equip.equipped[k]; }).filter(Boolean);
    const maxEq = eqs.length ? Math.max.apply(null, eqs.map(function (it) { return D.EQUIP_GRADE_IDX[it.g]; })) : -1;
    const allLeg = ['weapon', 'glove', 'plate', 'booster'].every(function (sl) { return save.equip.equipped[sl] && save.equip.equipped[sl].g === 'legend'; });
    return {
      first_sortie: s.runs >= 1, login_1: (save.daily.claimedCount || 0) >= 1, first_boss: s.bossKills >= 1, first_evo: evos >= 1,
      kills_1000: s.kills >= 1000, first_equip: maxEq >= 0, clear_5: !!clears[5], clear_10: !!clears[10], treasure_1: s.treasureKills >= 1,
      gold_1000: s.goldTotal >= 1000, boss_5: s.bossKills >= 5, kills_10000: s.kills >= 10000, clear_25: !!clears[25], evos_6: evos >= 6,
      epic_craft: (s.epicsCrafted || 0) >= 1, evo2_run: (s.maxEvosRun || 0) >= 2, login_7: (s.bestStreak || save.daily.streak || 0) >= 7, runs_10: s.runs >= 10,
      equip_rare: maxEq >= 1, clear_20: !!clears[20], kills_50000: s.kills >= 50000, clear_50: !!clears[50], evos_12: evos >= 12,
      legend_craft: (s.legendsCrafted || 0) >= 1, no_revive_s30: !!s.noReviveS30, evo4_run: (s.maxEvosRun || 0) >= 4, hulls_all: D.HULLS.filter(function (x) { return !x.admin && save.hulls.unlocked.indexOf(x.id) >= 0; }).length >= 12,
      clear_75: !!clears[75], equip_epic: maxEq >= 2, clear_100: !!clears[100], no_revive_s100: !!s.noReviveS100, evo6_run: (s.maxEvosRun || 0) >= 6,
      boss_nohit: !!s.noHitBoss10, legend_full: allLeg, treasure_20: s.treasureKills >= 20, endless_150: (save.prog.endless.bestWave || 0) >= 50,
      stage200: !!save.codex.bosses['hidden:200'], boss_50: s.bossKills >= 50, all_clear: Object.keys(clears).length >= 100,
      sys_transcend: !!save.codex.bosses['hidden:200:defeated']
    };
  }
  function achCur(id) {
    const s = save.stats;
    switch (id) {
      case 'kills_1000': case 'kills_10000': case 'kills_50000': return s.kills;
      case 'treasure_1': case 'treasure_20': return s.treasureKills;
      case 'gold_1000': return s.goldTotal;
      case 'boss_5': case 'boss_50': return s.bossKills;
      case 'evos_6': case 'evos_12': return Object.keys(save.codex.evos).length;
      case 'evo2_run': case 'evo4_run': case 'evo6_run': return s.maxEvosRun || 0;
      case 'login_7': return Math.min(7, s.bestStreak || save.daily.streak || 0);
      case 'runs_10': return s.runs;
      case 'hulls_all': return D.HULLS.filter(function (x) { return !x.admin && save.hulls.unlocked.indexOf(x.id) >= 0; }).length;
      case 'endless_150': return Math.min(150, 100 + (save.prog.endless.bestWave || 0));
      case 'all_clear': return Object.keys(save.prog.cleared).length;
    }
    return null;
  }
  function checkAch() {
    if (simulating) return false;
    const done = achProgress(); let changed = false;
    for (const a of D.ACH) { if (done[a.id] && !save.ach.done[a.id]) { save.ach.done[a.id] = true; changed = true; } }
    if (changed) { persist('ach'); }
    return changed;
  }
  function claimAch(id) {
    const a = D.ACH.find(function (x) { return x.id === id; }); if (!a) return;
    if (!save.ach.done[id] || save.ach.claimed[id]) { Sfx.play('deny'); return; }
    save.ach.claimed[id] = true; save.cores += a.cores; persist('ach'); persist('cores');
    Sfx.play('buy'); toast('업적 보상: ' + a.name + ' · 코어 +' + a.cores); renderAch(); refreshLobby();
  }
  function equipTitle(id) {
    if (save.ach.title === id) { save.ach.title = ''; persist('ach'); Sfx.play('click'); renderAch(); refreshLobby(); return; }
    if (!save.ach.claimed[id]) { Sfx.play('deny'); toast('보상 수령 후 칭호를 장착할 수 있습니다'); return; }
    save.ach.title = id; persist('ach'); Sfx.play('buy'); renderAch(); refreshLobby();
  }
  function renderAch() {
    checkAch();
    const done = save.ach.done;
    $('achHead').innerHTML = '달성 ' + Object.keys(done).length + '/' + D.ACH.length + ' · 보유 코어 ' + fmt(save.cores) + (save.ach.title ? ' · 장착 칭호 ' + titleBadgeHtml(save.ach.title) : '');
    let h = '';
    for (const tier of ['common', 'rare', 'hero', 'hell', 'mythic']) {
      const T = ACH_TIER[tier];
      h += '<div class="ach-tier-head" style="color:' + T.color + '"><i></i>' + T.name + '</div>';
      for (const a of D.ACH) {
        if (a.tier !== tier) continue;
        const isDone = !!done[a.id], claimed = !!save.ach.claimed[a.id], eq = save.ach.title === a.id;
        const cur = achCur(a.id); const secret = a.secret && !isDone;
        h += '<div class="ach-row tier-' + tier + ' ' + (isDone ? 'done' : '') + ' ' + (claimed ? 'claimed' : '') + '">' +
          '<span class="ach-ico">' + svg(secret ? 'lock' : 'star') + '</span>' +
          '<div class="ach-info"><div class="ach-name">' + (secret ? '???' : a.name) + ' ' + (isDone ? titleBadgeHtml(a.id) : '') + '</div>' +
          '<div class="ach-desc">' + (secret ? '히든 업적' : a.desc) + (cur !== null && a.goal && !isDone ? ' <b>(' + fmt(Math.min(cur, a.goal)) + '/' + fmt(a.goal) + ')</b>' : '') + '</div>' + (a.opt ? '<div class="ach-opt">' + a.opt + ' · 유일한 신화 등급 특전</div>' : '') + '</div>' +
          '<div class="ach-act">' + (claimed ? ('<button class="mini-btn ' + (eq ? 'on' : '') + '" data-title="' + a.id + '">' + (eq ? '장착중' : '칭호 장착') + '</button>') : isDone ? ('<button class="buy" data-claim="' + a.id + '">보상 ' + svg('core') + a.cores + '</button>') : '<span class="ach-wait">' + (a.tier === 'hell' ? '지옥' : '진행중') + '</span>') + '</div></div>';
      }
    }
    $('achBody').innerHTML = h;
  }

  /* ---------- backup sheet ---------- */
  function openBackup() { $('bkText').value = exportJson(); $('bkMsg').textContent = '이 JSON을 복사해 보관하거나, 붙여넣고 복원을 누르세요.'; openSheet('sheetBackup'); }

  /* ---------- frame loop ---------- */
  function updateLobby(dt) {
    time += dt;
    player.x = 0; player.y = -78; player.face = time * 0.5; player.hp = player.maxHp; player.inv = 0; player.muzzle = 0;
    cam.x = Math.sin(time * 0.13) * 34; cam.y = -70 + Math.cos(time * 0.1) * 16;
    if (Math.random() < dt * 3 && parts.length < 200) parts.push({ x: rand(-180, 180), y: rand(-40, 220), vx: rand(-10, 10), vy: rand(-24, -8), life: rand(1, 2), max: 2, size: rand(6, 12), color: '#5fd8ff', drag: 0.02 });
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; }
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    const now = ts || performance.now();
    let dt = (now - lastTs) / 1000; lastTs = now;
    if (!isFinite(dt) || dt < 0) dt = 0; dt = Math.min(0.05, dt);
    fpsAcc += dt; fpsCnt++; if (fpsAcc >= 0.5) {
      fpsNow = Math.round(fpsCnt / fpsAcc); fpsAcc = 0; fpsCnt = 0;
      if (fpsNow < 47 && renderRes > 0.56 && mode === 'playing') { renderRes = Math.max(0.55, renderRes - 0.15); resize(); }
      else if (fpsNow >= 58 && renderRes < 1 && mode === 'playing' && enemies.length < 120) { renderRes = Math.min(1, renderRes + 0.15); resize(); }
    }
    if (mode === 'playing') {
      if (hitStop > 0) hitStop = Math.max(0, hitStop - dt);
      else if (slowT > 0) update(dt * 0.42);   // JUST 회피 쇼트 슬로모션
      else update(dt);
      syncHud();
    } else if (mode === 'roulette') {
      rouT += dt;
      if (rouPhase === 0) {
        const ci = Math.floor(rouT / 0.065);
        if (ci !== rouLastCycle) { rouLastCycle = ci; $('rlName').textContent = pick(D.EVOS).name; }
        if (rouT >= 1.15) finishRoulette();
      } else {
        const hits = rouResult && rouResult.hits ? rouResult.hits : 1;
        if (hits > 1) {
          const totalGold = (rouResult.results || []).reduce(function (s, x) { return s + (x.gold || 0); }, 0);
          const k = Math.min(1, rouT / 0.85); const ez = 1 - Math.pow(1 - k, 3);
          const el = $('rlCount'); if (el) el.textContent = '+' + fmt(Math.round(totalGold * ez));
        }
        const autoT = hits > 1 ? 4.8 : 3.3;
        if (rouT >= autoT) closeRoulette();
      }
    } else if (mode === 'lobby') updateLobby(dt);
    // v4.0: 게임오버 3초 원버튼 재출격 카운트다운
    if (mode === 'gameover' && retryTimer > 0) {
      retryTimer -= dt;
      const rb0 = $('resRetry');
      if (rb0) { const nn = Math.max(0, Math.ceil(retryTimer)); rb0.textContent = '재출격 ▶ (' + nn + ')'; }
      if (retryTimer <= 0) { retryTimer = 0; if (rb0 && !$('result').classList.contains('hidden')) rb0.click(); }
    }
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('show'); }
    if (comboPopT > 0) { comboPopT -= dt; if (comboPopT <= 0) { const cpEl = $('comboPop'); if (cpEl) cpEl.classList.remove('show'); } }
    render();
  }

  /* ---------- init & input ---------- */
  function resize() {
    if (!cv) return;
    W = cv.clientWidth || window.innerWidth; H = cv.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2) * renderRes;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    viewScale = clamp(W / 390, 1, 1.3); viewW = W / viewScale; viewH = H / viewScale;
    bgGrad = null; vigGrad = null;
  }
  function snapshot() {
    return {
      mode: mode, stage: stage, stageTime: stageTime, kills: kills, runGold: runGold, runCores: runCores, totalGold: save.gold, totalCores: save.cores,
      level: level, hp: Math.round(player.hp), maxHp: player.maxHp, xp: Math.round(xp), xpNeed: xpNeed, enemies: enemies.length,
      bosses: bosses.map(function (b) { return { name: b.bossName, hp: Math.round(b.hp), maxHp: b.maxHp, type: b.bossType, phase: b.phaseLevel, immune: !!b.immune, rhidden: !!b.rhidden, rid: b.rhbId || null }; }),
      weapons: Object.keys(weapons).map(function (id) { return { id: id, lv: weapons[id].lv, evolved: !!weapons[id].evolved }; }),
      passives: Object.assign({}, passives), evosUnlocked: Object.keys(save.codex.evos), revivesLeft: revivesLeft, pendingLv: pendingLv, rerollsLeft: rerollsLeft,
      stageCleared: stageCleared, playerPos: { x: Math.round(player.x), y: Math.round(player.y) }, hidden: !!hiddenStage, title: save.ach.title, invCount: save.equip.inv.length,
      equip: save.equip.equipped, fps: fpsNow, selStage: selStage, ultCharge: Math.round(ultCharge), activeUlt: activeUlt ? activeUlt.kind : null, chronoFreeze: chronoFreeze, weather: { gravityT: gravityT, gravityKind: gravityKind, goldRushT: goldRushT, blackoutT: blackoutT }, setBonus: setBonus(), devRun: devRun,
      modalOpen: ['sheetUpgrade', 'sheetCodex', 'sheetEquip', 'sheetDaily', 'sheetAch', 'sheetBackup', 'sheetDrone', 'sheetHangar'].filter(function (id) { return !$(id).classList.contains('hidden'); }),
      relics: runRelics.slice(), companion: compDrone ? { type: compDrone.type, grade: compDrone.grade, lv: compDrone.lv, fired: compDrone.fired, pulses: compDrone.pulses, healed: compDrone.healed, collected: compDrone.collected } : null, droneBarrier: droneBarrier, playerInv: Math.round(player.inv * 100) / 100, runTime: Math.round(runTime * 10) / 10,
      capsules: enemies.filter(function (e) { return e.capsule && !e.dead; }).map(function (e) { return { rarity: e.rarity, hp: Math.round(e.hp), maxHp: e.maxHp, t: Math.round(e.capT * 10) / 10 }; }),
      rift: { inRift: inRift, t: Math.round(riftT * 10) / 10, portal: !!riftPortal, portalT: riftPortal ? Math.round(riftPortal.t * 10) / 10 : 0, prompt: riftPromptOn, guards: enemies.filter(function (e) { return e.riftGuard && !e.dead; }).length },
      rhbSpawned: rhbSpawned, rhbCount: rhbCount, relicOffers: relicOffers.slice(), mastery: save.mastery, drones: save.drones,
      combo: combo, comboMax: comboMax, comboT: Math.round(comboT * 100) / 100, comboPop: comboPopT, fever: Math.round(fever * 10) / 10, feverT: Math.round(feverT * 100) / 100, feverCount: feverCount, runFeverCount: runFeverCount,
      dashCd: Math.round(dashCd * 100) / 100, slowT: slowT, arena: arena ? { x: arena.x, y: arena.y, r: arena.r } : null, goldDrones: goldDroneSpawned, chainBlasts: chainBlasts.length, retry: retryTimer, lastBossFrac: lastBossFrac, firstLvT: firstLvT,
      cardRarities: curCards.map(function (c) { return { kind: c.kind, rarity: c.rarity || null, badge: c.badge || '' }; })
    };
  }
  function openAdminModal() {
    const o = $('adminO'); if (!o) return;
    $('adminCode').value = ''; $('adminMsg').textContent = '';
    $('admHide').classList.toggle('hidden', save.hulls.unlocked.indexOf('admin') < 0);
    o.classList.remove('hidden'); setTimeout(function () { try { $('adminCode').focus(); } catch (e) { } }, 60);
  }
  function adminSubmit() {
    const code = ($('adminCode').value || '').trim().toUpperCase();
    if (code === '0000' || code === 'DEV') {
      if (save.hulls.unlocked.indexOf('admin') < 0) { save.hulls.unlocked.push('admin'); save.codex.hulls.admin = true; persist('codex'); }
      save.hulls.sel = 'admin'; persist('hulls'); $('adminO').classList.add('hidden'); Sfx.play('evolve');
      toast('관리자 전용 기체 해금: ADMIN // ZERO'); refreshLobby();
    } else { $('adminMsg').textContent = '코드가 올바르지 않습니다.'; Sfx.play('deny'); }
  }
  function adminHide() {
    save.hulls.unlocked = save.hulls.unlocked.filter(function (x) { return x !== 'admin'; });
    if (save.hulls.sel === 'admin') save.hulls.sel = 'vanguard';
    persist('hulls'); $('adminO').classList.add('hidden'); Sfx.play('click'); toast('관리자 기체 숨김'); refreshLobby();
  }
  function init() {
    cv = $('cv'); ctx = cv.getContext('2d');
    try { if (window.ART) window.ART.load(); } catch (e) { }
    loadSave(); Sfx.setEnabled(save.set.sound);
    if (Sfx.bgmSetEnabled) { Sfx.bgmSetEnabled(save.set.bgm !== false); Sfx.bgmMode('lobby'); }
    resize(); window.addEventListener('resize', resize);
    selStage = save.prog.maxStage >= 101 ? 100 : Math.min(100, Math.max(1, save.prog.maxStage));
    // pointer joystick
    cv.addEventListener('pointerdown', function (e) {
      Sfx.unlock();
      if (mode !== 'playing') return;
      if (input.active) return;
      input.active = true; input.id = e.pointerId; input.ox = e.clientX; input.oy = e.clientY; input.kx = 0; input.ky = 0; input.mag = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { }
      e.preventDefault();
    }, { passive: false });
    cv.addEventListener('pointermove', function (e) {
      if (!input.active || e.pointerId !== input.id) return;
      let dx = e.clientX - input.ox, dy = e.clientY - input.oy; const len = Math.hypot(dx, dy); const maxR = 46;
      if (len > maxR) { dx = dx / len * maxR; dy = dy / len * maxR; }
      input.kx = dx; input.ky = dy; input.mag = Math.min(1, len / maxR);
      e.preventDefault();
    }, { passive: false });
    function endPtr(e) { if (!input.active || e.pointerId !== input.id) return; input.active = false; input.id = null; input.kx = 0; input.ky = 0; input.mag = 0; }
    cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr); cv.addEventListener('pointerleave', endPtr);
    // keyboard
    window.addEventListener('keydown', function (e) {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft') keys.left = true; else if (k === 'd' || k === 'arrowright') keys.right = true;
      else if (k === 'w' || k === 'arrowup') keys.up = true; else if (k === 's' || k === 'arrowdown') keys.down = true;
      else if (k === 'p' || k === 'escape') { if (mode === 'playing') pauseGame(); else if (mode === 'paused') resumeGame(); }
      else if (mode === 'playing' && k === ' ') { e.preventDefault(); tryUlt(); }
      else if (mode === 'playing' && (k === 'shift' || k === 'x')) { e.preventDefault(); tryDash(); }
      else if (mode === 'levelup' && (k === '1' || k === '2' || k === '3')) pickCardIndex(+k - 1);
      else if (mode === 'levelup' && k === 'r') rerollCards();
    });
    window.addEventListener('keyup', function (e) {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft') keys.left = false; else if (k === 'd' || k === 'arrowright') keys.right = false;
      else if (k === 'w' || k === 'arrowup') keys.up = false; else if (k === 's' || k === 'arrowdown') keys.down = false;
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && mode === 'playing') pauseGame(); });
    // v4.0.1: iOS Safari / Pickle WebView — 무음 스위치·백그라운드 복귀(interrupted) 후에도
    // 매 제스처마다 오디오 컨텍스트가 running이 아니면 다시 unlock한다 (1회성 해제·removeEventListener 금지).
    ['touchstart', 'touchend', 'pointerdown', 'click'].forEach(function (evt) {
      window.addEventListener(evt, function () { if (Sfx.needsUnlock && Sfx.needsUnlock()) Sfx.unlock(); }, { passive: true, capture: true });
    });
    window.addEventListener('pageshow', function () { if (Sfx.needsUnlock && Sfx.needsUnlock()) Sfx.unlock(); });
    // lobby buttons
    $('btnStart').addEventListener('click', function () { Sfx.unlock(); startRun(selStage); });
    $('stPrev').addEventListener('click', function () { Sfx.play('click'); if (selStage > 101) selStage--; else if (selStage === 101) selStage = 100; else selStage = Math.max(1, selStage - 1); refreshLobby(); });
    $('stNext').addEventListener('click', function () { if (selStage > 100) { if (selStage < maxEndlessSel()) { selStage++; Sfx.play('click'); refreshLobby(); } else Sfx.play('deny'); return; } const maxSel = Math.min(100, save.prog.maxStage); if (selStage < maxSel) { selStage++; Sfx.play('click'); refreshLobby(); } else Sfx.play('deny'); });
    $('sectorTabs').addEventListener('click', function (e) {
      const b = e.target.closest('.stab'); if (!b) return;
      const sec = +b.dataset.sec;
      if (sec === 11) { if (save.prog.maxStage >= 101) { selStage = maxEndlessSel(); Sfx.play('click'); refreshLobby(); } else { Sfx.play('deny'); toast('S100 클리어 후 해금됩니다'); } return; }
      const start = (sec - 1) * 10 + 1;
      if (start <= save.prog.maxStage) { selStage = start; Sfx.play('click'); refreshLobby(); } else { Sfx.play('deny'); toast('이전 스테이지를 클리어하면 해금됩니다'); }
    });
    $('hullRow').addEventListener('click', function (e) {
      const awk = e.target.closest('[data-awk]');
      if (awk) { toggleAwaken(awk.dataset.awk); return; }
      const b = e.target.closest('.hull'); if (!b) return;
      hullCardClick(b.dataset.hull);
    });
    $('btnDrone').addEventListener('click', function () { drMsg = ''; renderDroneSheet(); openSheet('sheetDrone'); });
    $('drClose').addEventListener('click', closeSheets);
    $('drList').addEventListener('click', function (e) { const eq = e.target.closest('[data-deq]'); if (eq) { equipDrone(+eq.dataset.deq); return; } const up = e.target.closest('[data-dup]'); if (up) { levelDrone(+up.dataset.dup); } });
    $('relicCards').addEventListener('click', function (e) { const c = e.target.closest('[data-relic]'); if (c) { Sfx.play('click'); takeRelic(c.dataset.relic); } });
    $('relicSkip').addEventListener('click', declineRelic);
    $('riftEnterBtn').addEventListener('click', function () { enterRift(); });
    $('riftSkipBtn').addEventListener('click', dismissRiftPortal);
    $('btnUpgrade').addEventListener('click', function () { renderUpgrades(); openSheet('sheetUpgrade'); });
    $('btnCodex').addEventListener('click', function () { openCodex('evo'); });
    $('btnEquip').addEventListener('click', function () { lastPullMsg = ''; renderEquip(); openSheet('sheetEquip'); });
    $('btnDaily').addEventListener('click', function () { renderDaily(); openSheet('sheetDaily'); });
    $('btnAch').addEventListener('click', function () { renderAch(); openSheet('sheetAch'); });
    $('btnBackup').addEventListener('click', openBackup);
    // v4.0.1: 사운드/BGM 토글은 클릭 제스처 안에서 즉시 unlock + 확인용 click음을 재생(청음용)
    $('btnSound').addEventListener('click', function () { save.set.sound = !save.set.sound; persist('set'); Sfx.unlock(); Sfx.setEnabled(save.set.sound); Sfx.play('click', { force: true }); refreshLobby(); updateBgmBtns(); });
    $('btnBgm').addEventListener('click', function () { save.set.bgm = !save.set.bgm; persist('set'); Sfx.unlock(); Sfx.bgmSetEnabled(save.set.bgm); Sfx.play('click', { force: true }); refreshLobby(); updateBgmBtns(); });
    $('pBgm').addEventListener('click', function () { save.set.bgm = !save.set.bgm; persist('set'); Sfx.unlock(); Sfx.bgmSetEnabled(save.set.bgm); Sfx.play('click', { force: true }); updateBgmBtns(); });
    $('btnHangar').addEventListener('click', function () { renderHangar(); openSheet('sheetHangar'); });
    $('hgClose').addEventListener('click', closeSheets);
    $('hgList').addEventListener('click', function (e) { const b = e.target.closest('[data-hg]'); if (b) hullCardClick(b.dataset.hg); });
    // sheet close buttons
    document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', closeSheets); });
    $('upClose').addEventListener('click', closeSheets); $('cxClose').addEventListener('click', closeSheets); $('eqClose').addEventListener('click', closeSheets);
    $('dailyClose').addEventListener('click', closeSheets); $('achClose').addEventListener('click', closeSheets); $('bkClose').addEventListener('click', closeSheets);
    // upgrade sheet delegation
    $('upList').addEventListener('click', function (e) { const b = e.target.closest('[data-meta]'); if (b) buyMeta(b.dataset.meta); });
    $('upReroll').addEventListener('click', function (e) { const b = e.target.closest('[data-reroll]'); if (b) buyReroll(); });
    // codex tabs
    $('cxTabs').addEventListener('click', function (e) { const b = e.target.closest('button[data-tab]'); if (!b) return; cxTab = b.dataset.tab; renderCodex(); Sfx.play('click'); });
    // equip sheet
    $('eqSlots').addEventListener('click', function (e) { const b = e.target.closest('[data-unequip]'); if (b) unequip(b.dataset.unequip); });
    $('eqInv').addEventListener('click', function (e) { const b = e.target.closest('[data-eq]'); if (b) equipItem(+b.dataset.eq); });
    $('eqCraft').addEventListener('click', function () { lastPullMsg = ''; autoCraft(false); });
    $('eqPullGold').addEventListener('click', function () { pullBox('gold'); });
    $('eqPullCore').addEventListener('click', function () { pullBox('core'); });
    // daily
    $('dailyBtn').addEventListener('click', claimDaily);
    // ach
    $('achBody').addEventListener('click', function (e) {
      const c = e.target.closest('[data-claim]'); if (c) { claimAch(c.dataset.claim); return; }
      const tl = e.target.closest('[data-title]'); if (tl) equipTitle(tl.dataset.title);
    });
    // backup
    $('bkCopy').addEventListener('click', function () { const ta = $('bkText'); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; } $('bkMsg').textContent = ok ? '클립보드에 복사했습니다.' : '복사가 막혔습니다. 직접 선택해 복사해 주세요.'; Sfx.play('click'); });
    $('bkApply').addEventListener('click', function () {
      const ok = importJson($('bkText').value);
      if (ok) { Sfx.setEnabled(save.set.sound); selStage = clamp(save.prog.maxStage, 1, 101); $('bkMsg').textContent = '복원 완료! 로비와 기록이 갱신되었습니다.'; Sfx.play('buy'); refreshLobby(); }
      else { $('bkMsg').textContent = '올바른 백업 JSON이 아닙니다.'; Sfx.play('deny'); }
    });
    // ult button
    $('ultBtn').addEventListener('click', function (e) { e.preventDefault(); tryUlt(); });
    $('dashBtn').addEventListener('click', function (e) { e.preventDefault(); tryDash(); });
    $('rlSkip').addEventListener('click', function () { if (mode === 'roulette' && rouPhase === 0) { Sfx.play('click'); finishRoulette(); } });
    // hidden admin hull: 7 taps on logo
    let logoTaps = 0, logoTimer = 0;
    const logoEl = document.querySelector('.logo');
    if (logoEl) logoEl.addEventListener('click', function () {
      const now = performance.now(); if (now - logoTimer > 1800) logoTaps = 0; logoTaps++; logoTimer = now;
      if (logoTaps >= 7) { logoTaps = 0; openAdminModal(); }
    });
    $('admOk').addEventListener('click', adminSubmit);
    $('admCancel').addEventListener('click', function () { $('adminO').classList.add('hidden'); Sfx.play('click'); });
    $('admHide').addEventListener('click', adminHide);
    $('adminCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') adminSubmit(); });
    // levelup overlay
    $('luCards').addEventListener('click', function (e) { const c = e.target.closest('.card'); if (c) pickCardIndex(+c.dataset.i); });
    $('luReroll').addEventListener('click', rerollCards);
    // pause overlay
    $('pauseBtn').addEventListener('click', pauseGame);
    $('pResume').addEventListener('click', resumeGame);
    $('pQuit').addEventListener('click', quitRun);
    // roulette
    $('rlOk').addEventListener('click', closeRoulette);
    // revive
    $('revBtn').addEventListener('click', doRevive);
    $('revGiveUp').addEventListener('click', giveUpRevive);
    // result buttons
    $('resLobby').addEventListener('click', function () { $('result').classList.add('hidden'); showLobby(); Sfx.play('click'); });
    $('resRetry').addEventListener('click', function () { $('result').classList.add('hidden'); startRun(stage > 100 ? 101 : stage); });
    $('resNext').addEventListener('click', function () { const s = +(this.dataset.stage || 0); if (s) { $('result').classList.add('hidden'); startRun(s); } });
    $('resEndless').addEventListener('click', continueEndless);

    // debug / test hooks
    window.__ZS = {
      state: snapshot,
      start: function (s) { startRun(s); },
      lobby: showLobby,
      pause: pauseGame, resume: resumeGame,
      give: function (id, lv, evoId) {
        if (id === 'divide') { weapons['divide'] = { id: 'divide', lv: 7, evolved: true, mythic: true, t: 0.1, st: {} }; recompute(); slotsDirty = true; refreshSlots(); return; }
        if (evoId) { const ev = D.EVO_MAP[evoId]; if (ev) { delete weapons[ev.base]; weapons[evoId] = { id: evoId, lv: 6, evolved: true, t: 0.1, st: {} }; } }
        else if (D.WEAPON_MAP[id]) weapons[id] = { id: id, lv: lv || 1, evolved: false, t: 0.1, st: {} };
        else if (D.PASSIVE_MAP[id]) passives[id] = lv || 1;
        recompute(); slotsDirty = true; refreshSlots();
      },
      evolve: function (evoId) { monsters: { } ; evolve(evoId); },
      xp: function (v) { addXp(v); },
      levelUp: function () { pendingLv++; openLevelUp(); },
      pick: pickCardIndex, reroll: rerollCards, cards: function () { return curCards.map(function (c) { return Object.assign({ info: cardInfo(c) }, c); }); },
      spawn: function (n, type) { for (let i = 0; i < n; i++) spawnEnemy(type || 'beetle', player.x + rand(-200, 200), player.y + rand(-200, 200), {}); },
      spawnElite: spawnElite,
      spawnBoss: function (bt) { spawnBossNow(bt || bossTypeForStage()); bossWarned = true; bossSpawned = true; },
      spawnHidden: function () { hiddenStage = true; spawnHiddenBoss(); },
      setTime: function (t) { stageTime = t; },
      hurt: function (n) { if ((n || 9999) >= 9999) { player.inv = 0; player.hp = 0; onPlayerDown(); } else { player.inv = 0; hitPlayer(n); } },
      killBoss: function () { for (const b of bosses.slice()) { if (!b.hidden) dealDamage(b, 1e12, { noCrit: true, silent: true }); } },
      damageBoss: function (n) { for (const b of bosses.slice()) { if (!b.hidden || b.mythicBroken || weapons['divide']) dealDamage(b, n, { noCrit: true, silent: true, raw: true }); } },
      openBox: function () { openBox({ x: 0, y: 0 }); },
      closeRoulette: closeRoulette,
      meta: function (obj) { for (const k in obj) save.meta[k] = obj[k]; persist('meta'); },
      refreshLobby: refreshLobby, renderHangar: renderHangar,
      addGold: function (n) { save.gold = Math.max(0, save.gold + n); persist('gold'); refreshLobby(); renderUpgrades(); renderEquip(); },
      addCores: function (n) { save.cores = Math.max(0, save.cores + n); persist('cores'); refreshLobby(); renderUpgrades(); renderEquip(); },
      grantEquip: grantEquip, autoCraft: autoCraft, equipItem: equipItem, unequip: unequip, pullBox: pullBox,
      claimDaily: claimDaily, dailyState: dailyState, checkAch: checkAch, achProgress: achProgress, claimAch: claimAch, equipTitle: equipTitle,
      exportJson: exportJson, importJson: importJson, simulate: simulate, save: save, D: D, SPR: SPR,
      art: function () { return window.ART ? { ready: window.ART.allReady(), status: window.ART.status() } : null; }, hurtT: function () { return hurtT; },
      vfxDebug: function (key) { const c = VFX.c[key]; if (!c) return null; const q = c.getContext('2d'); const d = q.getImageData(0, 0, c.width, c.height).data; let n = 0, mx = 0; for (let i = 3; i < d.length; i += 4) { if (d[i] > 8) n++; if (d[i] > mx) mx = d[i]; } return { w: c.width, h: c.height, opaque: n, maxA: mx }; },
      vfxInfo: function () { return { bullets: bullets.length, arcs: arcs.length, arcMax: arcs.reduce(function (m, a) { return Math.max(m, a.t / a.maxT); }, 0), beams: beams.length, rings: rings.length, parts: parts.length, pools: pools.length, holes: holes.length, ev: VFX.ev.length, evKinds: VFX.ev.map(function (e) { return e.k; }), res: renderRes, chrono: chronoFreeze, ult: activeUlt ? activeUlt.kind : null, ultT: activeUlt ? activeUlt.t : 0, pulses: pulses.length, pulseT: pulses.reduce(function (m, p) { return Math.max(m, p.t / p.maxT); }, 0), strikes: strikes.length, strikeT: strikes.reduce(function (m, s2) { return Math.max(m, s2.t); }, 0), beamT: beams.reduce(function (m, b2) { return Math.max(m, b2.t / b2.maxT); }, 0) }; },
      v2: {
        spawnRandomHidden: function (id) { return !!spawnRandomHidden(id); },
        killRandomHidden: function () { for (const b of bosses.slice()) if (b.rhidden) dealDamage(b, 1e12, { noCrit: true, silent: true }); },
        offerRelic: function (id) { return offerRelic(id); },
        takeRelic: takeRelic, declineRelic: declineRelic, queueRelic: queueRelicOffer,
        spawnCapsule: function (rarity) { return !!spawnCapsule(rarity); },
        destroyCapsules: function () { for (const e of enemies.slice()) if (e.capsule && !e.dead) dealDamage(e, 1e12, { noCrit: true, silent: true }); },
        enterRift: function () { return enterRift(riftPortal || { x: player.x, y: player.y, t: 10, maxT: 18 }); },
        spawnPortal: function () { return !!spawnRiftPortal(); },
        dismissPortal: dismissRiftPortal,
        killGuards: function () { for (const e of enemies.slice()) if (e.riftGuard && !e.dead) dealDamage(e, 1e12, { noCrit: true, silent: true }); },
        setRiftT: function (t) { riftT = t; },
        giveDrone: function (type, grade, lv, equip) {
          const g = grade || 'common'; const gi = D.DRONE_GRADE_IDX[g];
          if (!D.DRONE_TYPE_MAP[type] || gi === undefined) return null;
          let d = save.drones.owned.find(function (x) { return x.t === type && x.g === g; });
          if (d) { if (lv) d.lv = lv; } else { d = { u: save.drones.uid++, t: type, g: g, lv: lv || 1 }; save.drones.owned.push(d); }
          save.codex.drones[type + '|' + g] = true;
          if (equip !== false) save.drones.equipped = d.u;
          persist('drones'); persist('codex'); renderDroneSheet(); return d;
        },
        grantDroneDrop: function (source, minGrade) { return grantDroneDrop(source, minGrade); },
        equipDrone: equipDrone, levelDrone: levelDrone, toggleAwaken: toggleAwaken,
        addMastery: function (hull, exp) { return addMastery(hull, exp); },
        setMastery: function (hull, exp, on) { const m = save.mastery[hull] || (save.mastery[hull] = { exp: 0, lv: 1, awakened: false, on: true }); m.exp = exp; m.lv = masteryLvFor(exp); m.awakened = m.lv >= D.MASTERY_DEF.awakenLv; m.on = on !== false; persist('mastery'); recompute(); refreshLobby(); return m; },
        recordHidden: recordHidden, codexCounts: codexCounts, openCodex: openCodex, renderCodex: renderCodex,
        openDrone: function () { drMsg = ''; renderDroneSheet(); openSheet('sheetDrone'); }, renderDrone: renderDroneSheet,
        relicMods: relicMods, masteryInfo: masteryInfo,
        droneSet: function (k, v) { if (compDrone && k in compDrone) { compDrone[k] = v; return true; } return false; },
        droneStats: function (type, grade, lv) {
          const gi = D.DRONE_GRADE_IDX[grade]; if (!D.DRONE_TYPE_MAP[type] || gi === undefined) return null;
          lv = Math.max(1, Math.min(D.DRONE_LEVEL_MAX, lv || 1)); const mu = D.DRONE_GRADES[gi].mul; const T = D.DRONE_TUNE[type];
          if (type === 'attack') return { grade: grade, mul: mu, interval: T.interval[gi] / (1 + (lv - 1) * 0.04), dmg: (T.dmg + T.dmgLv * (lv - 1)) * mu };
          if (type === 'defense') return { grade: grade, mul: mu, interval: T.interval[gi] / (1 + (lv - 1) * 0.03), radius: T.radius[gi] + (lv - 1) * 4, barrier: T.barrier };
          if (type === 'heal') return { grade: grade, mul: mu, interval: T.interval[gi] / (1 + (lv - 1) * 0.03), pct: T.pct * mu, flat: T.flat * lv * mu };
          return { grade: grade, mul: mu, interval: T.interval / (1 + (lv - 1) * 0.03), pickup: T.pickup[gi] + (lv - 1) * 0.02, gold: T.gold[gi] + Math.floor((lv - 1) / 2) };
        },
        ultInfo: function () { return activeUlt ? { kind: activeUlt.kind, n: activeUlt.n || 0, dmg: activeUlt.dmg || 0, mul: activeUlt.mul || 1, t: activeUlt.t || 0 } : null; },
        setCapsuleT: function (t) { for (const e of enemies) if (e.capsule && !e.dead) e.capT = t; },
        damageCapsules: function (n) { for (const e of enemies.slice()) if (e.capsule && !e.dead) dealDamage(e, n, { noCrit: true, silent: true }); },
        portalNear: function (d) { if (riftPortal) { var a = rand(0, TAU); riftPortal.x = player.x + Math.cos(a) * (d || 30); riftPortal.y = player.y + Math.sin(a) * (d || 30); return true; } return false; },
        setRevives: function (n) { revivesLeft = Math.max(0, n | 0); refreshRevivePips(); },
        resetV2: function () { runRelics = []; pendingRelic = false; inRift = false; riftSnap = null; riftPortal = null; compDrone = null; droneBarrier = 0; }
      },
      ult: function () { ultCharge = 100; tryUlt(); }, continueEndless: continueEndless, weather: triggerWeather, nearBoss: function (d) { const b = bosses[0]; if (!b) return; const a = rand(0, TAU); b.x = player.x + Math.cos(a) * (d || 190); b.y = player.y + Math.sin(a) * (d || 190) * 0.8; b.kx = 0; b.ky = 0; }, nearBossAt: function (x, y) { const b = bosses[0]; if (!b) return; b.x = player.x + x; b.y = player.y + y; b.kx = 0; b.ky = 0; }, heal: function () { player.hp = player.maxHp; }, clearMap: function () { enemies.length = 0; ebullets.length = 0; }, stat: function () { return st; }, setShard: function (n) { save.shard = Math.max(0, n | 0); persist('shard'); }, rollShard: function (kind) { const before = save.shard || 0; rollShard(kind); return (save.shard || 0) - before; }, recompute: recompute, forceStage: function (s) { save.prog.maxStage = Math.max(save.prog.maxStage, Math.min(101, s)); persist('prog'); selStage = Math.min(101, s); refreshLobby(); },
      v4: {
        dash: function () { return tryDash(); },
        threat: threatNearby,
        setFever: function (v) { fever = clamp(v || 0, 0, 100); return fever; },
        triggerFever: function () { fever = 100; activateFever(); return { feverT: feverT, feverCount: feverCount }; },
        info: function () { return { mode: typeof mode !== 'undefined' ? mode : null, fever: fever, feverT: feverT, feverCount: feverCount, runFeverCount: runFeverCount, combo: combo, comboT: comboT, comboMax: comboMax, dashCd: dashCd, dashT: dashT, slowT: slowT, arena: arena ? { x: arena.x, y: arena.y, r: arena.r } : null, goldDrones: goldDroneSpawned, chainBlasts: chainBlasts.length, justDodges: save.stats.justDodges || 0 }; },
        forceJackpot: function (n) { forceJackpot = n | 0; return forceJackpot; },
        spawnGoldDroneNow: function () { const g = spawnGoldenDrone(); return g ? goldDroneSpawned : -1; },
        killGoldDrones: function () { let n = 0; for (const e of enemies.slice()) if (e.goldDrone && !e.dead) { dealDamage(e, 1e12, { noCrit: true, silent: true }); n++; } return n; },
        spawnChain: function (n) { for (let i = 0; i < (n || 4); i++) { const a = i * TAU / (n || 4); spawnEnemy('beetle', player.x + Math.cos(a) * 60, player.y + Math.sin(a) * 60, {}); } return enemies.length; },
        hullProgress: function (id) { const hd = D.HULL_MAP[id]; return hd ? hullProgress(hd) : null; },
        nearMiss: function () { return nearMissLine({}); },
        openHangar: function () { renderHangar(); openSheet('sheetHangar'); return document.querySelectorAll('#hgList .hg-card').length; },
        rarities: function () { return curCards.map(function (c) { return { kind: c.kind, id: c.id || null, rarity: c.rarity || null, badge: c.badge || '' }; }); },
        bgm: function () { return Sfx.bgmInfo ? Sfx.bgmInfo() : null; },
        pack: function () { return Sfx.packInfo ? Sfx.packInfo() : null; },
        unlockAllHulls: function () { for (const h of D.HULLS) if (save.hulls.unlocked.indexOf(h.id) < 0) save.hulls.unlocked.push(h.id); persist('hulls'); refreshLobby(); return save.hulls.unlocked.length; },
        forceGold: function () { save.stats.goldKills = save.stats.goldKills || 0; },
        setLastBossFrac: function (v) { lastBossFrac = v; },
        setRetry: function (t) { retryTimer = t; },
        stageParams: function (s) { return stageParams(s); },
        bossHpScale: bossHpScale,
        goldMul: function () { return goldMul(); },
        dealToBoss: function (base, noCrit) { const b = bosses[0]; if (!b) return null; const hp0 = b.hp; const d = dealDamage(b, base, { noCrit: noCrit !== false, silent: true }); return { dmg: d, hp0: hp0, hp: b.hp }; },
        forceCritHit: function (base) {
          const e = enemies.find(function (x) { return !x.dead && !x.boss && !x.capsule; });
          if (!e) return null; const hp0 = e.hp; hitStop = 0; shake = 0;
          const d = dealDamage(e, base, { forceCrit: true });
          return { dmg: d, hitStop: hitStop, shake: shake, hp0: hp0, hp: e.hp, crit: true };
        },
        cardProbe: function (c) { const cc = decorateCard(Object.assign({}, c)); return { rarity: cc.rarity, badge: cc.badge }; },
        chainProbe: function () {
          enemies.length = 0; ebullets.length = 0; chainBlasts.length = 0;
          const p = spawnEnemy('beetle', player.x + 120, player.y, {}), q = spawnEnemy('beetle', player.x + 175, player.y, {});
          if (!p || !q) return null; p.hp = p.maxHp = 5; q.hp = q.maxHp = 5;
          rebuildGrid();
          explode(p.x, p.y, 30, 50, { color: '#ffb347' });
          return { chainBlasts: chainBlasts.length, pDead: p.dead, qDead: q.dead, qHp: q.hp, kills: kills };
        },
        spawnNear: function (type, dist) { const a = rand(0, TAU); const e = spawnEnemy(type || 'beetle', player.x + Math.cos(a) * (dist || 24), player.y + Math.sin(a) * (dist || 24), {}); return !!e; },
        setPlayerPos: function (x, y) { player.x = x; player.y = y; cam.x = x; cam.y = y; return { x: player.x, y: player.y }; },
        setStat: function (k, v) { st[k] = v; return st[k]; },
        enemyCount: function () { return enemies.filter(function (e) { return !e.dead; }).length; },
        goldDronesInField: function () { return enemies.filter(function (e) { return e.goldDrone && !e.dead; }).length; },
        killNear: function (count) {
          let n = 0; const list = enemies.slice();
          for (const e of list) { if (n >= (count || 999)) break; if (e.dead || e.boss || e.capsule) continue; dealDamage(e, 1e12, { noCrit: true, silent: true }); n++; }
          return n;
        },
        setDashCd: function (v) { dashCd = v || 0; return dashCd; },
        setFeverT: function (v) { feverT = Math.max(0, v || 0); return feverT; },
        setRevives: function (n) { revivesLeft = Math.max(0, n | 0); return revivesLeft; },
        ageGoldDrones: function (t) { let n = 0; for (const e of enemies) if (e.goldDrone && !e.dead) { e.capT = Math.min(e.capT, t || 0.2); n++; } return n; }
      }
    };

    showLobby(); checkAch();
    lastTs = performance.now(); requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

