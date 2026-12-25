/* art.js — NEON SURVIVOR v3 raster art manager
 * Loads offline local PNG sprites from assets/art/<name>.png (with an embedded data-URI fallback
 * from js/art_assets.js). Every tinted variant / white hit-flash silhouette is pre-baked into an
 * offscreen canvas once and cached, so the render loop only does cheap drawImage calls (no shadowBlur).
 */
(function (global) {
  'use strict';

  const LIST = [
    'hull_vanguard', 'hull_stormwing', 'hull_valkyrie', 'hull_phantom', 'hull_admin',
    'enemy_grunt', 'enemy_runner', 'enemy_tank', 'enemy_shooter', 'enemy_elite', 'enemy_swarmer',
    'boss_dreadnought', 'boss_carrier', 'boss_phantom', 'boss_null',
    'tile_deck'
  ];

  const img = {}, st = {}, tcache = {}, wcache = {};
  let pending = 0, loadCb = null;

  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }

  function loadOne(n) {
    if (st[n]) return;
    st[n] = 1; pending++;
    const im = new Image();
    im._alt = false;
    im.onload = function () { img[n] = im; st[n] = 2; pending--; done(); };
    im.onerror = function () {
      const alt = global.ART_DATA && global.ART_DATA[n];
      if (alt && !im._alt) { im._alt = true; im.src = alt; return; }
      st[n] = 3; pending--; done();
    };
    im.src = 'assets/art/' + n + '.png';
  }
  function done() { if (pending <= 0 && loadCb) { const f = loadCb; loadCb = null; f(); } }

  function load(cb) {
    if (cb) loadCb = cb;
    for (let i = 0; i < LIST.length; i++) loadOne(LIST[i]);
    if (pending <= 0 && loadCb) { const f = loadCb; loadCb = null; f(); }
  }

  /* returns the loaded image element or null */
  function get(n) { return st[n] === 2 ? img[n] : null; }

  /* tinted canvas: layers = [[color, alpha], ...] applied source-atop (cached) */
  function tinted(n, layers) {
    const base = get(n); if (!base) return null;
    if (!layers || !layers.length) return base;
    let key = n;
    for (let i = 0; i < layers.length; i++) key += '|' + layers[i][0] + layers[i][1].toFixed(2);
    let c = tcache[key];
    if (!c) {
      c = mk(base.width, base.height);
      const g = c.getContext('2d');
      g.drawImage(base, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < layers.length; i++) {
        g.globalAlpha = layers[i][1];
        g.fillStyle = layers[i][0];
        g.fillRect(0, 0, c.width, c.height);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      tcache[key] = c;
    }
    return c;
  }

  /* white silhouette used for hit-flash (cached offscreen) */
  function white(n) {
    const base = get(n); if (!base) return null;
    let c = wcache[n];
    if (!c) {
      c = mk(base.width, base.height);
      const g = c.getContext('2d');
      g.drawImage(base, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, c.width, c.height);
      wcache[n] = c;
    }
    return c;
  }

  /* ---------------- mappings ---------------- */
  /* enemy: keyed by ETYPES[type].spr (sprKey). n = art name, t = base tint [color, amt],
     s = art draw scale relative to the vector sprite box. All art faces UP; game rotates +PI/2. */
  const ENEMY = {
    beetle:     { n: 'enemy_grunt',   s: 1.08 },
    runner:     { n: 'enemy_runner',  s: 1.06 },
    crawler:    { n: 'enemy_swarmer', s: 1.02 },
    drone:      { n: 'enemy_shooter', s: 1.02, t: ['#b45cff', 0.30] },
    tank:       { n: 'enemy_tank',    s: 0.84 },
    shieldbot:  { n: 'enemy_tank',    s: 0.86, t: ['#5fe4ff', 0.32] },
    bomber:     { n: 'enemy_swarmer', s: 0.84, t: ['#ff8a4a', 0.38] },
    spore:      { n: 'enemy_shooter', s: 0.88, t: ['#7dff7a', 0.10] },
    splitcube:  { n: 'enemy_swarmer', s: 0.94, t: ['#6ff0ff', 0.16] },
    warper:     { n: 'enemy_swarmer', s: 0.94, t: ['#ff5fd0', 0.34] },
    healer:     { n: 'enemy_shooter', s: 0.92, t: ['#7dffa8', 0.20] },
    charger:    { n: 'enemy_elite',   s: 0.95, t: ['#ff5a4a', 0.12] },
    frostshard: { n: 'enemy_shooter', s: 0.90, t: ['#8fe6ff', 0.38] },
    sniper:     { n: 'enemy_shooter', s: 0.94, t: ['#ff5a6a', 0.32] },
    treasure:   { n: 'enemy_runner',  s: 0.92, t: ['#ffd166', 0.40] }
  };

  /* boss art by boss kind (A..K sector bosses, H = S200 NULL // SINGULARITY, X/Y = random hidden) */
  const BOSS = {
    A: { n: 'boss_dreadnought', glow: '#ff5d4a' },
    B: { n: 'boss_carrier',     glow: '#5fd8ff' },
    C: { n: 'boss_dreadnought', glow: '#6fa8ff', t: ['#3f7cff', 0.30] },
    D: { n: 'boss_carrier',     glow: '#8fe6ff', t: ['#7fe0ff', 0.26] },
    E: { n: 'boss_phantom',     glow: '#ff5fd0', t: ['#ff5fd0', 0.20] },
    F: { n: 'boss_dreadnought', glow: '#ff9a3d', t: ['#ff9a3d', 0.26] },
    G: { n: 'boss_phantom',     glow: '#a45cff' },
    K: { n: 'boss_phantom',     glow: '#5dff6a', t: ['#5dff6a', 0.26] },
    I: { n: 'boss_phantom',     glow: '#b06bff', t: ['#b06bff', 0.12] },
    J: { n: 'boss_dreadnought', glow: '#ffd166', t: ['#ffd166', 0.28] },
    H: { n: 'boss_null',        glow: '#8a3cff' },
    X: { n: 'boss_phantom',     glow: '#8a5cff', t: ['#5fd8ff', 0.16] },
    Y: { n: 'boss_carrier',     glow: '#5fd8ff', t: ['#ffd166', 0.22] }
  };

  /* returns {c, w, s} for an enemy (cached canvas, white silhouette, scale) or null while loading */
  function enemyFor(sprKey, varIdx, V) {
    const d = ENEMY[sprKey]; if (!d) return null;
    const base = get(d.n); if (!base) return null;
    let layers = null;
    if (d.t) layers = [d.t];
    if (V && varIdx > 0 && V.color) layers = (layers || []).concat([[V.color, V.coreAura ? 0.30 : 0.15]]);
    const c = layers ? tinted(d.n, layers) : base;
    return { c: c, w: white(d.n), s: d.s || 1 };
  }

  /* returns {c, w, glow, s} for a boss or null while loading */
  function bossFor(e) {
    const kind = e.hidden ? 'H' : (e.kind || 'A');
    const d = BOSS[kind] || BOSS.A;
    const base = get(d.n); if (!base) return null;
    const c = d.t ? tinted(d.n, [d.t]) : base;
    return { c: c, w: white(d.n), glow: d.glow, s: 1 };
  }

  function allReady() { for (let i = 0; i < LIST.length; i++) if (st[LIST[i]] !== 2) return false; return true; }
  function status() { const o = {}; for (let i = 0; i < LIST.length; i++) o[LIST[i]] = st[LIST[i]] || 0; return o; }

  global.ART = { load: load, get: get, img: get, tinted: tinted, white: white, enemyFor: enemyFor, bossFor: bossFor, ENEMY: ENEMY, BOSS: BOSS, allReady: allReady, status: status, LIST: LIST };
})(window);
