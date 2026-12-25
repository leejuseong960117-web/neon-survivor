/* audio.js — NEON ZERO v4.0 sound engine
 *  · CC0 MP3 SFX pack (js/sfx_pack.js base64 → Web Audio decodeAudioData), 29종 + 절차음 폴백
 *  · v3의 4.8kHz 마스터 로우패스 / -4dB airShelf를 제거·완화해 아이폰 스피커 어택 트랜지언트를 살림
 *  · 저역 무거운 SFX(boss/shotgun/rail/nuke/hammer)는 밝은 절차 어택·서브 레이어를 선택 병행
 *  · gem/coin 연속 획득 시 playbackRate(음정) 단계 상승
 *  · 실시간 Web Audio 신스웨이브 BGM 엔진 (외부 파일 0KB): lobby / combat / overdrive / boss
 * API 유지: Sfx.setEnabled(bool), Sfx.unlock(), Sfx.play(name, opt)
 * 추가: Sfx.bgmSetEnabled(bool), Sfx.bgmEnabled(), Sfx.bgmMode(m), Sfx.bgmInfo(), Sfx.packInfo()
 */
(function (global) {
  'use strict';

  let ctx = null;
  let master = null, sfxBus = null, bgmBus = null, bgmLp = null, airShelf = null, comp = null;
  let delaySend = null, delayLp = null, delayWet = null;
  let whiteBuf = null, pinkBuf = null;
  let enabled = true;
  let bgmEnabled = true;
  const last = {};
  /* ---------- v4.0.1: iOS Safari / WKWebView 무음(무음 스위치·interrupted) 대응 상태 ---------- */
  let silentBuf = null;      // 1-sample 무음 AudioBuffer (제스처마다 start(0)로 출력 파이프라인 언락)
  let unlockCount = 0;       // 진단용: unlock() 호출 횟수

  /* ---------- SFX pack state ---------- */
  const buffers = {};       // event name -> AudioBuffer
  let packState = 'idle';   // idle | loading | ready | failed
  let packLoaded = 0, packTotal = 0;
  let loadPromise = null;

  /* ---------- BGM state ---------- */
  const BGM = {
    mode: 'off',            // off | lobby | combat | overdrive | boss
    on: false,
    timer: null,
    step: 0,                // 16th-note step within a 2-bar (32 step) phrase
    nextT: 0,
    bpm: 112,
    beat: 0,
    bar: 0
  };
  const BGM_MODES = {
    lobby:     { bpm: 92,  vol: 0.34, cut: 1500, kick: false, hat: 0.6, snare: false, lead: false, arp: 0.55, pad: 0.060, bass: 0.150 },
    combat:    { bpm: 112, vol: 0.46, cut: 2800, kick: true,  hat: 1.0, snare: true,  lead: true,  arp: 0.85, pad: 0.052, bass: 0.185 },
    overdrive: { bpm: 138, vol: 0.58, cut: 5600, kick: true,  hat: 1.4, snare: true,  lead: true,  arp: 1.00, pad: 0.058, bass: 0.200 },
    boss:      { bpm: 122, vol: 0.54, cut: 3200, kick: true,  hat: 1.2, snare: true,  lead: true,  arp: 1.00, pad: 0.060, bass: 0.215 }
  };

  /* ================= SFX PACK LOADING ================= */

  function b64ToArrayBuffer(dataUri) {
    const i = String(dataUri).indexOf(',');
    const bin = atob(i >= 0 ? dataUri.slice(i + 1) : dataUri);
    const len = bin.length, bytes = new Uint8Array(len);
    for (let k = 0; k < len; k++) bytes[k] = bin.charCodeAt(k);
    return bytes.buffer;
  }

  function decodeOne(ab, ok, err) {
    let settled = false;
    const done = function (b) { if (!settled) { settled = true; ok(b); } };
    const fail = function (e) { if (!settled) { settled = true; err(e); } };
    try {
      const r = ctx.decodeAudioData(ab, done, fail);
      if (r && typeof r.then === 'function') { r.then(done).catch(fail); }
    } catch (e) { fail(e); }
  }

  function loadPack() {
    if (packState === 'loading' || packState === 'ready' || packState === 'failed') return loadPromise;
    if (!ctx) return null;
    const files = global.SFX_PACK && global.SFX_PACK.files;
    if (!files) { packState = 'failed'; return null; }
    const names = Object.keys(files);
    packTotal = names.length; packLoaded = 0; packState = 'loading';
    loadPromise = new Promise(function (resolve) {
      if (!names.length) { packState = 'failed'; resolve(false); return; }
      let finished = 0, okCount = 0;
      names.forEach(function (n) {
        let ab;
        try { ab = b64ToArrayBuffer(files[n]); } catch (e) { finished++; return; }
        decodeOne(ab, function (decoded) {
          if (decoded) { buffers[n] = decoded; okCount++; packLoaded++; }
          finished++;
          if (finished >= names.length) { packState = okCount > 0 ? 'ready' : 'failed'; resolve(okCount > 0); }
        }, function () {
          finished++;
          if (finished >= names.length) { packState = okCount > 0 ? 'ready' : 'failed'; resolve(okCount > 0); }
        });
      });
    });
    return loadPromise;
  }

  function packInfo() {
    return { state: packState, loaded: packLoaded, total: packTotal, names: Object.keys(buffers).sort() };
  }

  /* ================= CORE GRAPH ================= */

  function makeNoiseBuffers(c) {
    const len = Math.max(1, Math.floor(c.sampleRate * 1.0));
    const w = c.createBuffer(1, len, c.sampleRate);
    const wd = w.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    const p = c.createBuffer(1, len, c.sampleRate);
    const pd = p.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    whiteBuf = w;
    pinkBuf = p;
  }

  function initChain(c) {
    master = c.createGain();
    master.gain.value = 0.92;

    sfxBus = c.createGain();
    sfxBus.gain.value = 1.0;

    bgmBus = c.createGain();
    bgmBus.gain.value = 0.0001;
    bgmLp = c.createBiquadFilter();
    bgmLp.type = 'lowpass';
    bgmLp.frequency.value = 2800;
    bgmLp.Q.value = 0.55;

    /* v4: 4.8kHz master low-pass removed; air shelf is now a gentle +2.2dB lift @6.2kHz
       so the CC0 transient attacks reach the iPhone speaker intact. */
    airShelf = c.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.value = 6200;
    airShelf.gain.value = 2.2;

    if (typeof c.createDynamicsCompressor === 'function') {
      comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 24;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      sfxBus.connect(master);
      bgmBus.connect(bgmLp);
      bgmLp.connect(master);
      master.connect(airShelf);
      airShelf.connect(comp);
      comp.connect(c.destination);
    } else {
      comp = null;
      sfxBus.connect(master);
      bgmBus.connect(bgmLp);
      bgmLp.connect(master);
      master.connect(airShelf);
      airShelf.connect(c.destination);
    }

    // short stereo ping-pong feedback delay bus for procedural wet voices
    const delayL = c.createDelay(0.6);
    delayL.delayTime.value = 0.082;
    const delayR = c.createDelay(0.6);
    delayR.delayTime.value = 0.094;
    delaySend = c.createGain();
    delaySend.gain.value = 1;
    delayLp = c.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.value = 3000;
    delayLp.Q.value = 0.5;
    delayWet = c.createGain();
    delayWet.gain.value = 0.14;
    const fbL = c.createGain();
    fbL.gain.value = 0.32;
    const fbR = c.createGain();
    fbR.gain.value = 0.32;
    delaySend.connect(delayL);
    if (typeof c.createStereoPanner === 'function') {
      const panL = c.createStereoPanner();
      panL.pan.value = -0.55;
      const panR = c.createStereoPanner();
      panR.pan.value = 0.55;
      delayL.connect(panL); panL.connect(delayLp);
      delayR.connect(panR); panR.connect(delayLp);
    } else {
      delayL.connect(delayLp);
      delayR.connect(delayLp);
    }
    delayL.connect(fbL); fbL.connect(delayR);
    delayR.connect(fbR); fbR.connect(delayL);
    delayLp.connect(delayWet);
    delayWet.connect(master);
  }

  /* v4.0.1 — iOS 17+ Safari / WKWebView: 아이폰 측면 무음 스위치(벨소리 끔)가 켜져 있어도
     Web Audio가 소리를 내도록 오디오 세션 타입을 'playback'으로 설정한다. */
  function applyAudioSession() {
    try {
      const nav = global.navigator;
      if (nav && nav.audioSession && nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback';
    } catch (e) { }
  }

  /* iOS WebKit 무음 버퍼 언락: 사용자 제스처 안에서 1-sample 무음 버퍼를 즉시 start(0)해
     suspended / interrupted 상태의 오디오 출력 파이프라인을 깨운다. */
  function silentKick(c) {
    if (!c) return;
    try {
      if (!silentBuf) silentBuf = c.createBuffer(1, 1, c.sampleRate || 44100);
      const s = c.createBufferSource();
      s.buffer = silentBuf;
      s.connect(c.destination);
      s.start(0);
    } catch (e) { }
  }

  function resumeContext(c) {
    if (!c) return;
    try {
      const pr = c.resume();
      if (pr && typeof pr.catch === 'function') pr.catch(function () { });
    } catch (e) { }
  }

  function ensure() {
    applyAudioSession();
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        const c = new AC();
        initChain(c);
        makeNoiseBuffers(c);
        ctx = c;
      } catch (e) { ctx = null; master = null; return null; }
    }
    if (ctx.state !== 'running') resumeContext(ctx);
    return ctx;
  }

  /* v4.0.1 — 백그라운드/잠금 복귀: iOS는 컨텍스트가 suspended 또는 interrupted가 된다.
     복귀 시 재개를 시도하고, BGM 모드가 살아 있으면 타이머(gain·모드 그대로)를 다시 보장한다.
     (잠금 해제 후 완전히 풀리는 것은 다음 사용자 제스처의 unlock()이 담당) */
  function onAudioReturn() {
    applyAudioSession();
    if (!ctx) return;
    if (ctx.state !== 'running') resumeContext(ctx);
    if (BGM.mode !== 'off' && bgmEnabled && BGM_MODES[BGM.mode]) {
      if (!BGM.timer) bgmApplyMode();
      else { BGM.nextT = ctx.currentTime + 0.05; }
    }
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () { if (!document.hidden) onAudioReturn(); });
  }
  if (global.addEventListener) {
    global.addEventListener('pageshow', function () { onAudioReturn(); });
    global.addEventListener('focus', function () { onAudioReturn(); });
  }

  /* ================= PROCEDURAL VOICES (fallback + hybrid layers) ================= */

  function shapeGain(param, t0, attack, dur, peak) {
    const a = Math.max(0.002, Math.min(attack, dur * 0.45));
    const pk = Math.max(0.0003, peak);
    try {
      param.cancelScheduledValues(t0);
      param.setValueAtTime(0.0001, t0);
      param.exponentialRampToValueAtTime(pk, t0 + a);
      param.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.008, dur));
    } catch (e) { }
  }

  function route(node, wet, bus) {
    let n = node;
    n.connect(bus || sfxBus);
    if (wet && wet > 0 && delaySend) {
      const s = ctx.createGain();
      s.gain.value = wet;
      n.connect(s);
      s.connect(delaySend);
    }
  }

  function tone(o) {
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (o.t || 0);
      const dur = Math.max(0.012, o.dur || 0.12);
      const osc = ctx.createOscillator();
      osc.type = o.type || 'sine';
      const f0 = Math.max(20, o.f || 440);
      osc.frequency.setValueAtTime(f0, t0);
      if (o.f2) {
        const f1 = Math.max(20, o.f2);
        const gt = o.glide || dur;
        if (o.lin) osc.frequency.linearRampToValueAtTime(f1, t0 + gt);
        else osc.frequency.exponentialRampToValueAtTime(f1, t0 + gt);
      }
      if (o.detune) osc.detune.setValueAtTime(o.detune, t0);
      let node = osc;
      if (o.lp || o.bp || o.hp) {
        const flt = ctx.createBiquadFilter();
        flt.type = o.bp ? 'bandpass' : o.hp ? 'highpass' : 'lowpass';
        flt.frequency.setValueAtTime(Math.max(40, o.lp || o.bp || o.hp), t0);
        if (o.cut2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.cut2), t0 + (o.cutT || dur));
        flt.Q.value = o.q != null ? o.q : 0.7;
        node.connect(flt);
        node = flt;
      }
      const g = ctx.createGain();
      shapeGain(g.gain, t0, o.attack != null ? o.attack : 0.008, dur, o.vol != null ? o.vol : 0.08);
      node.connect(g);
      route(g, o.wet || 0, o.bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) { }
  }

  function noise(o) {
    if (!ctx) return;
    try {
      const buf = o.color === 'pink' ? pinkBuf : whiteBuf;
      if (!buf) return;
      const t0 = ctx.currentTime + (o.t || 0);
      const dur = Math.max(0.015, o.dur || 0.1);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      if (o.rate) src.playbackRate.value = o.rate;
      const flt = ctx.createBiquadFilter();
      flt.type = o.type || 'lowpass';
      flt.frequency.setValueAtTime(Math.max(30, o.f0 || 1200), t0);
      if (o.f1) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1), t0 + (o.glide || dur));
      flt.Q.value = o.q != null ? o.q : 0.8;
      const g = ctx.createGain();
      shapeGain(g.gain, t0, o.attack != null ? o.attack : 0.005, dur, o.vol != null ? o.vol : 0.1);
      src.connect(flt);
      flt.connect(g);
      route(g, o.wet || 0, o.bus);
      src.start(t0, Math.random() * 0.85);
      src.stop(t0 + dur + 0.05);
    } catch (e) { }
  }

  function chime(f, t, dur, vol, wet, lp) {
    tone({ type: 'sine', f: f, t: t, dur: dur, vol: vol, attack: 0.015, wet: wet, lp: lp || 3600 });
    tone({ type: 'triangle', f: f * 2, t: t, dur: dur * 0.72, vol: vol * 0.22, attack: 0.015, wet: wet, lp: 2600 });
    tone({ type: 'sine', f: f * 3, t: t, dur: dur * 0.45, vol: vol * 0.07, attack: 0.012, wet: wet });
  }

  function brass(f, f2, t, dur, vol, cut0, cut1, wet, q) {
    const qv = q != null ? q : 1.1;
    tone({ type: 'sawtooth', f: f, f2: f2, t: t, dur: dur, vol: vol, attack: 0.03, lp: cut0, cut2: cut1, q: qv, wet: wet, detune: -6 });
    tone({ type: 'sawtooth', f: f * 1.008, f2: f2 * 1.008, t: t, dur: dur, vol: vol * 0.85, attack: 0.035, lp: cut0 * 1.05, cut2: cut1, q: qv, wet: wet, detune: 7 });
  }

  function jit(a, b) { return a + Math.random() * (b - a); }

  /* ================= CC0 BUFFER PLAYBACK ================= */

  const SFX_GAIN = {
    shoot_1: 0.40, shoot_2: 0.40, shotgun: 0.66, rail: 0.70, tesla: 0.58, tesla2: 0.56,
    blade: 0.55, lob: 0.50, launch: 0.52, hammer: 0.72, explode: 0.70, nuke: 0.82,
    hit_1: 0.46, hit_2: 0.46, crit: 0.60, kill: 0.52, gem: 0.48, coin: 0.46, heal: 0.52,
    box: 0.55, levelup: 0.60, evolve: 0.62, boss: 0.78, siren: 0.58,
    click: 0.46, deny: 0.52, buy: 0.55, dash: 0.58, sniper: 0.58
  };
  const PITCH_VAR = { shoot_1: 0.05, shoot_2: 0.05, hit_1: 0.06, hit_2: 0.06, crit: 0.04, kill: 0.06, blade: 0.06, tesla: 0.05 };

  /* event -> pack key(s). Names not listed here have no CC0 file and use procedural synth only. */
  const PACK_MAP = {
    shoot: ['shoot_1', 'shoot_2'],
    shotgun: ['shotgun'], rail: ['rail'], tesla: ['tesla'], tesla2: ['tesla2'],
    blade: ['blade'], lob: ['lob'], launch: ['launch'], hammer: ['hammer'],
    explode: ['explode'], nuke: ['nuke'],
    hit: ['hit_1', 'hit_2'], crit: ['crit'], kill: ['kill'],
    gem: ['gem'], coin: ['coin'], heal: ['heal'], box: ['box'],
    levelup: ['levelup'], evolve: ['evolve'],
    boss: ['boss'], siren: ['siren'],
    click: ['click'], deny: ['deny'], buy: ['buy'], dash: ['dash'], sniper: ['sniper']
  };
  const SUB_LAYER = { boss: 1, shotgun: 1, rail: 1, nuke: 1, hammer: 1 };
  let shootFlip = 0, hitFlip = 0;
  let gemStep = 0, gemLast = 0, coinStep = 0, coinLast = 0;
  const GEM_SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 24];
  const COIN_SCALE = [0, 2, 4, 5, 7, 9, 12, 14, 17];

  function playBuffer(key, o) {
    const buf = buffers[key];
    if (!buf || !ctx) return false;
    try {
      const t0 = ctx.currentTime + (o.t || 0);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      let rate = o.rate != null ? o.rate : 1;
      if (o.randomPitch) rate *= 1 + (Math.random() * 2 - 1) * o.randomPitch;
      const rateV = Math.max(0.5, Math.min(2.6, rate));
      src.playbackRate.value = rateV;
      Sfx.diag = { key: key, rate: Math.round(rateV * 1000) / 1000, via: 'buffer' };
      const g = ctx.createGain();
      g.gain.value = o.gain != null ? o.gain : (SFX_GAIN[key] != null ? SFX_GAIN[key] : 0.5);
      src.connect(g);
      if (o.wet) { const s = ctx.createGain(); s.gain.value = o.wet; g.connect(s); s.connect(delaySend); }
      g.connect(sfxBus);
      src.start(t0, 0);
      return true;
    } catch (e) { return false; }
  }

  /* Soft procedural attack/sub layer for bass-heavy CC0 hits so they stay present on iPhone speakers */
  function subLayer(name) {
    if (name === 'shotgun') {
      noise({ type: 'bandpass', f0: 2600, f1: 900, q: 1.1, dur: 0.05, vol: 0.055, attack: 0.001 });
      tone({ type: 'sine', f: 120, f2: 52, dur: 0.14, vol: 0.10, attack: 0.003 });
    } else if (name === 'rail') {
      noise({ type: 'highpass', f0: 3600, f1: 1800, q: 0.9, dur: 0.07, vol: 0.045, attack: 0.001 });
      tone({ type: 'sine', f: 58, f2: 130, glide: 0.1, dur: 0.14, vol: 0.085, attack: 0.008 });
    } else if (name === 'hammer') {
      noise({ type: 'bandpass', f0: 2200, f1: 700, q: 1.0, dur: 0.06, vol: 0.05, attack: 0.001 });
      tone({ type: 'sine', f: 98, f2: 38, dur: 0.24, vol: 0.11, attack: 0.004 });
    } else if (name === 'nuke') {
      noise({ type: 'bandpass', f0: 3200, f1: 620, q: 0.9, dur: 0.28, vol: 0.06, attack: 0.002 });
      tone({ type: 'sine', f: 84, f2: 28, dur: 0.7, vol: 0.12, attack: 0.006 });
    } else if (name === 'boss') {
      noise({ type: 'bandpass', f0: 900, f1: 2400, q: 0.8, dur: 0.24, vol: 0.045, attack: 0.03, wet: 0.2 });
      tone({ type: 'sine', f: 56, f2: 32, dur: 0.9, vol: 0.10, attack: 0.012 });
    }
  }

  function synth(name, opt) {
    opt = opt || {};
    switch (name) {
      /* --- procedural-only events (no CC0 file) --- */
      case 'elite': {
        brass(180, 82, 0, 0.42, 0.105, 950, 600, 0.25, 1.1);
        tone({ type: 'sine', f: 72, f2: 45, dur: 0.46, vol: 0.12, attack: 0.02 });
        noise({ type: 'lowpass', f0: 700, f1: 180, q: 0.8, dur: 0.32, vol: 0.05, attack: 0.01, color: 'pink' });
        break;
      }
      case 'tele': {
        tone({ type: 'sine', f: 700, f2: 1400, dur: 0.14, vol: 0.06, attack: 0.01, wet: 0.3 });
        tone({ type: 'sine', f: 1050, f2: 2100, dur: 0.1, vol: 0.038, attack: 0.01, t: 0.02, wet: 0.3 });
        noise({ type: 'bandpass', f0: 1200, f1: 3200, q: 1.4, dur: 0.12, vol: 0.065, attack: 0.01, wet: 0.25 });
        break;
      }
      case 'awaken': {
        [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { chime(f, i * 0.06, 0.36, 0.068, 0.55, 3800); });
        noise({ type: 'bandpass', f0: 1000, f1: 3800, q: 1.0, dur: 0.6, vol: 0.05, attack: 0.06, t: 0.12, wet: 0.35 });
        tone({ type: 'sine', f: 65.4, dur: 0.7, vol: 0.09, attack: 0.03, wet: 0.2 });
        break;
      }
      case 'clear': {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { chime(f, i * 0.085, 0.42, 0.072, 0.55, 3800); });
        tone({ type: 'sine', f: 130.81, dur: 0.75, vol: 0.07, attack: 0.03, wet: 0.2 });
        noise({ type: 'bandpass', f0: 1200, f1: 4200, q: 0.9, dur: 0.45, vol: 0.035, attack: 0.05, t: 0.15, wet: 0.35 });
        break;
      }
      case 'over': {
        [440, 349.23, 261.63, 196].forEach(function (f, i) { chime(f, i * 0.16, 0.48, 0.07, 0.45, 2400); });
        tone({ type: 'sine', f: 110, f2: 55, dur: 0.8, vol: 0.08, attack: 0.03, wet: 0.2 });
        break;
      }
      case 'relic': {
        [392, 466.16, 587.33, 783.99].forEach(function (f, i) { chime(f, i * 0.065, 0.36, 0.068, 0.55, 3400); });
        tone({ type: 'sine', f: 98, f2: 65.4, dur: 0.55, vol: 0.09, attack: 0.02, wet: 0.2 });
        brass(98, 72, 0, 0.5, 0.055, 500, 360, 0.3, 1.0);
        break;
      }
      case 'rift': {
        chime(880, 0, 0.3, 0.05, 0.5, 3800);
        tone({ type: 'sine', f: 880, f2: 110, dur: 0.32, vol: 0.055, attack: 0.01, wet: 0.4 });
        tone({ type: 'sawtooth', f: 220, f2: 660, dur: 0.6, vol: 0.055, attack: 0.04, t: 0.1, lp: 520, cut2: 1100, q: 1.2, wet: 0.4 });
        noise({ type: 'bandpass', f0: 4200, f1: 500, q: 2.0, dur: 0.5, vol: 0.07, attack: 0.02, t: 0.05, wet: 0.35 });
        tone({ type: 'sine', f: 70, f2: 45, dur: 0.6, vol: 0.08, attack: 0.02, t: 0.08 });
        break;
      }
      case 'capsule': {
        if (!throttle('capsule', 90)) return;
        [659.25, 783.99, 987.77].forEach(function (f, i) { chime(f, i * 0.05, 0.22, 0.052, 0.4, 3600); });
        noise({ type: 'bandpass', f0: 1400, f1: 3600, q: 1.0, dur: 0.14, vol: 0.035, attack: 0.01, wet: 0.25 });
        break;
      }
      case 'void': {
        brass(62, 30, 0, 1.05, 0.135, 720, 180, 0.45, 1.2);
        tone({ type: 'sine', f: 42, f2: 26, dur: 1.0, vol: 0.14, attack: 0.02 });
        tone({ type: 'sawtooth', f: 165, f2: 440, dur: 0.8, vol: 0.05, attack: 0.04, t: 0.1, lp: 600, cut2: 1200, q: 1.2, wet: 0.35 });
        tone({ type: 'sawtooth', f: 220, f2: 110, dur: 0.7, vol: 0.04, attack: 0.04, t: 0.42, lp: 900, cut2: 500, q: 1.2, wet: 0.35 });
        noise({ type: 'lowpass', f0: 420, f1: 52, q: 0.8, dur: 0.85, vol: 0.12, attack: 0.02, t: 0.05, color: 'pink' });
        break;
      }
      case 'bossShot': {
        if (!throttle('bossShot', 90)) return;
        tone({ type: 'triangle', f: jit(250, 280), f2: 100, dur: 0.16, vol: 0.11, attack: 0.004, lp: 1300, cut2: 420, q: 0.9 });
        tone({ type: 'sine', f: 130, f2: 68, dur: 0.15, vol: 0.095, attack: 0.004 });
        noise({ type: 'bandpass', f0: 1300, f1: 400, q: 1.1, dur: 0.1, vol: 0.085, attack: 0.003 });
        break;
      }
      case 'hurt': {
        if (!throttle('hurt', 90)) return;
        tone({ type: 'sawtooth', f: 200, f2: 70, dur: 0.22, vol: 0.14, attack: 0.004, lp: 760, cut2: 260, q: 1.0 });
        tone({ type: 'sine', f: 110, f2: 54, dur: 0.2, vol: 0.17, attack: 0.004 });
        noise({ type: 'lowpass', f0: 820, f1: 200, q: 0.8, dur: 0.14, vol: 0.12, attack: 0.003 });
        break;
      }
      case 'warp': {
        tone({ type: 'sine', f: 1100, f2: 260, dur: 0.13, vol: 0.068, attack: 0.006, wet: 0.22 });
        noise({ type: 'bandpass', f0: 1900, f1: 420, q: 1.5, dur: 0.15, vol: 0.082, attack: 0.006, wet: 0.22 });
        break;
      }
      /* --- v4.0 new procedural events --- */
      case 'just': {
        // 저스트 회피 — 짧은 역재생 스우시 + 반격 네온 차임
        noise({ type: 'bandpass', f0: 5200, f1: 600, q: 1.4, dur: 0.22, vol: 0.14, attack: 0.004, wet: 0.25 });
        [1318.5, 1760, 2637].forEach(function (f, i) { chime(f, i * 0.035, 0.22, 0.065, 0.5, 4200); });
        tone({ type: 'sine', f: 82, f2: 164, dur: 0.26, vol: 0.12, attack: 0.006 });
        break;
      }
      case 'fever': {
        // 오버드라이브 발동 — 상승 라이저 + 강한 임팩트
        tone({ type: 'sawtooth', f: 110, f2: 880, dur: 0.42, vol: 0.10, attack: 0.03, lp: 700, cut2: 5200, q: 1.2, wet: 0.3 });
        tone({ type: 'sine', f: 55, f2: 220, dur: 0.42, vol: 0.14, attack: 0.02 });
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { chime(f, 0.30 + i * 0.05, 0.42, 0.07, 0.55, 4200); });
        noise({ type: 'bandpass', f0: 500, f1: 5200, q: 0.9, dur: 0.42, vol: 0.07, attack: 0.08, wet: 0.3 });
        break;
      }
      case 'jackpot': {
        // 슬롯머신 잭팟 팡파레 — hits 수에 따라 상승 아르페지오 반복
        const hits = opt.hits || 1;
        const base = [523.25, 659.25, 783.99, 1046.5];
        for (let r = 0; r < hits; r++) {
          base.forEach(function (f, i) { chime(f * Math.pow(2, r * 2 / 12), r * 0.16 + i * 0.045, 0.3, 0.06 + r * 0.012, 0.5, 4200); });
        }
        [1318.5, 1568, 2093].forEach(function (f, i) { chime(f, hits * 0.16 + i * 0.05, 0.4, 0.062, 0.55, 4400); });
        tone({ type: 'sine', f: 110, f2: 110, dur: 0.5 + hits * 0.12, vol: 0.08, attack: 0.02 });
        noise({ type: 'bandpass', f0: 2400, f1: 6000, q: 0.9, dur: 0.35, vol: 0.03, attack: 0.05, t: 0.05, wet: 0.35 });
        break;
      }
      case 'golden': {
        // 황금 드론 등장 알림
        [880, 1318.5, 1760].forEach(function (f, i) { chime(f, i * 0.06, 0.26, 0.06, 0.45, 4000); });
        noise({ type: 'bandpass', f0: 4800, f1: 1400, q: 1.2, dur: 0.2, vol: 0.04, attack: 0.01, wet: 0.25 });
        break;
      }
      default: {
        // Unknown/legacy names: tiny neutral tick rather than silence
        noise({ type: 'bandpass', f0: 2400, f1: 1400, q: 1.0, dur: 0.03, vol: 0.05, attack: 0.002 });
      }
    }
  }

  /* Legacy v3 procedural SFX — used only as fallback when the CC0 pack is missing or fails to decode */
  let legacyGemStep = 0;
  const LEGACY_GEM_SCALE = [0, 2, 4, 7, 9, 12, 14];
  const LEGACY_COIN_SCALE = [0, 2, 4, 5, 7, 9];
  function synthLegacy(name, opt) {
    opt = opt || {};
    switch (name) {
      case 'shoot': {
        if (!throttle('shoot', 90)) return;
        const f = jit(600, 665); const v = jit(0.058, 0.074);
        tone({ type: 'triangle', f: f, f2: jit(175, 205), dur: 0.085, vol: v, attack: 0.004, lp: 1900, cut2: 520, q: 0.8 });
        tone({ type: 'sine', f: f * 0.5, f2: 100, dur: 0.075, vol: v * 0.55, attack: 0.005 });
        noise({ type: 'bandpass', f0: jit(2300, 2900), f1: 700, q: 1.3, dur: 0.055, vol: v * 0.42, attack: 0.003 });
        break;
      }
      case 'shotgun': {
        if (!throttle('shotgun', 70)) return;
        noise({ type: 'lowpass', f0: 1700, f1: 280, q: 0.7, dur: 0.17, vol: 0.16, attack: 0.003 });
        noise({ type: 'bandpass', f0: 1500, f1: 500, q: 1.0, dur: 0.06, vol: 0.06, attack: 0.002 });
        tone({ type: 'sine', f: jit(112, 122), f2: 48, dur: 0.17, vol: 0.18, attack: 0.004 });
        tone({ type: 'triangle', f: 230, f2: 90, dur: 0.09, vol: 0.05, attack: 0.004, lp: 900 });
        break;
      }
      case 'lob': {
        if (!throttle('lob', 90)) return;
        tone({ type: 'sine', f: 250, f2: 520, dur: 0.13, vol: 0.105, attack: 0.008, wet: 0.15 });
        noise({ type: 'bandpass', f0: 480, f1: 1500, q: 1.2, dur: 0.11, vol: 0.06, attack: 0.006, color: 'pink', wet: 0.1 });
        break;
      }
      case 'launch': {
        if (!throttle('launch', 90)) return;
        noise({ type: 'bandpass', f0: 520, f1: 1900, q: 0.9, dur: 0.24, vol: 0.11, attack: 0.02, color: 'pink' });
        tone({ type: 'sine', f: 170, f2: 260, dur: 0.2, vol: 0.045, attack: 0.015, lp: 1200 });
        break;
      }
      case 'rail': {
        if (!throttle('rail', 80)) return;
        tone({ type: 'sine', f: 55, f2: 135, glide: 0.12, dur: 0.15, vol: 0.17, attack: 0.01 });
        tone({ type: 'triangle', f: 110, f2: 270, glide: 0.12, dur: 0.14, vol: 0.07, attack: 0.012, lp: 900 });
        tone({ type: 'sawtooth', f: jit(860, 980), f2: 220, dur: 0.28, vol: 0.068, attack: 0.006, t: 0.03, lp: 2600, cut2: 420, q: 1.4, wet: 0.18 });
        noise({ type: 'bandpass', f0: 3800, f1: 520, q: 1.6, dur: 0.22, vol: 0.072, attack: 0.004, t: 0.03, wet: 0.12 });
        break;
      }
      case 'tesla': {
        if (!throttle('tesla', 70)) return;
        noise({ type: 'bandpass', f0: jit(3200, 4200), f1: 1300, q: 2.8, dur: 0.09, vol: 0.24, attack: 0.002 });
        noise({ type: 'bandpass', f0: jit(1800, 2400), q: 3.5, dur: 0.05, vol: 0.12, attack: 0.002, t: 0.02 });
        tone({ type: 'sine', f: 150, f2: 120, dur: 0.1, vol: 0.085, attack: 0.006 });
        tone({ type: 'triangle', f: 300, f2: 240, dur: 0.08, vol: 0.055, attack: 0.006, lp: 900 });
        break;
      }
      case 'tesla2': {
        if (!throttle('tesla2', 90)) return;
        noise({ type: 'bandpass', f0: 4200, f1: 900, q: 2.2, dur: 0.26, vol: 0.22, attack: 0.004 });
        noise({ type: 'bandpass', f0: 1900, f1: 600, q: 3.0, dur: 0.16, vol: 0.12, attack: 0.004, t: 0.035 });
        tone({ type: 'sawtooth', f: 95, f2: 72, dur: 0.24, vol: 0.1, attack: 0.01, lp: 420, q: 1.0 });
        tone({ type: 'triangle', f: 280, f2: 150, dur: 0.2, vol: 0.065, attack: 0.01, lp: 800 });
        break;
      }
      case 'blade': {
        if (!throttle('blade', 60)) return;
        noise({ type: 'bandpass', f0: jit(2400, 3000), f1: 1100, q: 1.4, dur: 0.055, vol: 0.072, attack: 0.003 });
        tone({ type: 'sine', f: jit(1150, 1350), f2: 700, dur: 0.05, vol: 0.05, attack: 0.004 });
        break;
      }
      case 'hammer': {
        if (!throttle('hammer', 60)) return;
        noise({ type: 'lowpass', f0: 720, f1: 90, q: 0.8, dur: 0.3, vol: 0.26, attack: 0.004 });
        noise({ type: 'lowpass', f0: 420, f1: 70, q: 0.8, dur: 0.42, vol: 0.13, attack: 0.01, t: 0.05, color: 'pink' });
        tone({ type: 'sine', f: 96, f2: 36, dur: 0.3, vol: 0.24, attack: 0.004 });
        tone({ type: 'triangle', f: 195, f2: 80, dur: 0.11, vol: 0.08, attack: 0.004, lp: 700 });
        break;
      }
      case 'explode': {
        if (!throttle('explode', 55)) return;
        noise({ type: 'lowpass', f0: 1300, f1: 110, q: 0.8, dur: 0.3, vol: 0.21, attack: 0.004 });
        noise({ type: 'lowpass', f0: 520, f1: 80, q: 0.8, dur: 0.4, vol: 0.1, attack: 0.01, t: 0.04, color: 'pink' });
        tone({ type: 'sine', f: jit(112, 128), f2: 42, dur: 0.26, vol: 0.175, attack: 0.004 });
        tone({ type: 'triangle', f: 230, f2: 75, dur: 0.1, vol: 0.065, attack: 0.004, lp: 700 });
        break;
      }
      case 'nuke': {
        noise({ type: 'lowpass', f0: 1600, f1: 60, q: 0.8, dur: 0.8, vol: 0.3, attack: 0.005 });
        noise({ type: 'lowpass', f0: 600, f1: 55, q: 0.8, dur: 1.0, vol: 0.135, attack: 0.02, t: 0.08, color: 'pink' });
        noise({ type: 'bandpass', f0: 3000, f1: 520, q: 0.9, dur: 0.4, vol: 0.09, attack: 0.004, t: 0.03 });
        tone({ type: 'sine', f: 82, f2: 26, dur: 0.78, vol: 0.25, attack: 0.005 });
        tone({ type: 'triangle', f: 165, f2: 44, dur: 0.24, vol: 0.09, attack: 0.004, lp: 600 });
        break;
      }
      case 'hit': {
        if (!throttle('hit', 55)) return;
        noise({ type: 'lowpass', f0: 1400, f1: 500, q: 0.9, dur: 0.04, vol: 0.115, attack: 0.002 });
        tone({ type: 'sine', f: 190, f2: 110, dur: 0.04, vol: 0.062, attack: 0.002 });
        break;
      }
      case 'kill': {
        if (!throttle('kill', 65)) return;
        tone({ type: 'sine', f: jit(225, 265), f2: 90, dur: 0.08, vol: 0.094, attack: 0.003 });
        noise({ type: 'lowpass', f0: 2000, f1: 600, q: 0.9, dur: 0.06, vol: 0.06, attack: 0.003 });
        break;
      }
      case 'gem': {
        if (!throttle('gem', 30)) return;
        const now = performance.now();
        if (legacyGemStep && now - (Sfx._gemT || 0) < 600) legacyGemStep = Math.min(legacyGemStep + 1, LEGACY_GEM_SCALE.length - 1); else legacyGemStep = 0;
        Sfx._gemT = now;
        const f = 659.25 * Math.pow(2, LEGACY_GEM_SCALE[legacyGemStep] / 12);
        chime(f, 0, 0.14, 0.078, 0.35, 3400);
        break;
      }
      case 'coin': {
        if (!throttle('coin', 55)) return;
        const now = performance.now();
        if (opt.pitch && now - (Sfx._coinT || 0) < 500) Sfx._coinP = Math.min((Sfx._coinP || 0) + 1, LEGACY_COIN_SCALE.length - 1); else Sfx._coinP = 0;
        Sfx._coinT = now;
        const f = 880 * Math.pow(2, LEGACY_COIN_SCALE[Sfx._coinP || 0] / 12);
        chime(f, 0, 0.16, 0.052, 0.42, 3800);
        chime(f * 1.5, 0.062, 0.24, 0.045, 0.42, 3200);
        break;
      }
      case 'heal': {
        chime(659.25, 0, 0.18, 0.05, 0.35, 3600);
        chime(987.77, 0.07, 0.28, 0.048, 0.35, 3400);
        tone({ type: 'sine', f: 523.25, f2: 783.99, dur: 0.2, vol: 0.035, attack: 0.02, wet: 0.25 });
        break;
      }
      case 'box': {
        [783.99, 987.77, 1174.66].forEach(function (f, i) { chime(f, i * 0.06, 0.28, 0.055, 0.4, 3600); });
        noise({ type: 'bandpass', f0: 2600, f1: 4600, q: 1.0, dur: 0.12, vol: 0.022, attack: 0.01, t: 0.02, wet: 0.3 });
        break;
      }
      case 'levelup': {
        [523.25, 659.25, 783.99, 987.77, 1046.5].forEach(function (f, i) { chime(f, i * 0.065, 0.34, 0.068, 0.5, 3600); });
        tone({ type: 'sine', f: 130.81, dur: 0.55, vol: 0.055, attack: 0.03, wet: 0.2 });
        noise({ type: 'bandpass', f0: 1400, f1: 3600, q: 0.9, dur: 0.3, vol: 0.025, attack: 0.03, t: 0.15, wet: 0.3 });
        break;
      }
      case 'evolve': {
        [392, 523.25, 587.33, 659.25, 783.99, 987.77, 1046.5].forEach(function (f, i) { chime(f, i * 0.055, 0.42, 0.07, 0.55, 3800); });
        tone({ type: 'sine', f: 98, f2: 65.4, dur: 0.62, vol: 0.1, attack: 0.02, wet: 0.2 });
        brass(98, 65.4, 0, 0.6, 0.055, 700, 420, 0.3, 1.0);
        noise({ type: 'bandpass', f0: 800, f1: 3500, q: 1.0, dur: 0.5, vol: 0.05, attack: 0.05, t: 0.1, wet: 0.35 });
        break;
      }
      case 'siren': {
        brass(440, 620, 0, 0.5, 0.075, 1100, 850, 0.3, 1.2);
        brass(620, 440, 0.5, 0.5, 0.075, 1100, 850, 0.3, 1.2);
        brass(440, 620, 1.0, 0.5, 0.068, 1100, 850, 0.3, 1.2);
        tone({ type: 'sine', f: 70, f2: 45, dur: 0.85, vol: 0.15, attack: 0.06, t: 0.15, wet: 0.15 });
        break;
      }
      case 'boss': {
        brass(68, 36, 0, 0.95, 0.115, 900, 220, 0.4, 1.2);
        tone({ type: 'sine', f: 52, f2: 30, dur: 1.0, vol: 0.16, attack: 0.012 });
        noise({ type: 'lowpass', f0: 620, f1: 70, q: 0.8, dur: 0.68, vol: 0.12, attack: 0.008, color: 'pink' });
        noise({ type: 'bandpass', f0: 320, f1: 1100, q: 0.8, dur: 0.3, vol: 0.04, attack: 0.04, wet: 0.3 });
        tone({ type: 'triangle', f: 136, f2: 60, dur: 0.5, vol: 0.06, attack: 0.01, lp: 800 });
        break;
      }
      case 'dash': {
        if (!throttle('dash', 110)) return;
        noise({ type: 'bandpass', f0: 2400, f1: 340, q: 1.0, dur: 0.24, vol: 0.18, attack: 0.012, color: 'pink', wet: 0.1 });
        tone({ type: 'sine', f: 210, f2: 80, dur: 0.2, vol: 0.07, attack: 0.012 });
        break;
      }
      case 'sniper': {
        if (!throttle('sniper', 90)) return;
        noise({ type: 'bandpass', f0: 4200, f1: 900, q: 1.5, dur: 0.11, vol: 0.115, attack: 0.003 });
        tone({ type: 'sawtooth', f: 1600, f2: 480, dur: 0.16, vol: 0.09, attack: 0.003, lp: 2500, cut2: 700, q: 1.1, wet: 0.15 });
        tone({ type: 'sine', f: 220, f2: 90, dur: 0.12, vol: 0.1, attack: 0.003 });
        break;
      }
      case 'click': {
        noise({ type: 'lowpass', f0: 2400, f1: 900, q: 0.7, dur: 0.02, vol: 0.12, attack: 0.002 });
        tone({ type: 'sine', f: 680, f2: 520, dur: 0.02, vol: 0.09, attack: 0.002 });
        break;
      }
      case 'buy': {
        chime(587.33, 0, 0.2, 0.055, 0.32, 3600);
        chime(880, 0.07, 0.3, 0.055, 0.32, 3600);
        break;
      }
      case 'deny': {
        tone({ type: 'triangle', f: 220, f2: 165, dur: 0.15, vol: 0.06, attack: 0.006, lp: 620, q: 0.8 });
        tone({ type: 'sine', f: 140, f2: 110, dur: 0.14, vol: 0.05, attack: 0.006 });
        tone({ type: 'triangle', f: 196, f2: 147, dur: 0.16, vol: 0.05, attack: 0.006, t: 0.1, lp: 560, q: 0.8 });
        break;
      }
      default: {
        synth(name, opt);
      }
    }
  }

  function throttle(name, ms) {
    const now = performance.now();
    if (last[name] && now - last[name] < ms) return false;
    last[name] = now;
    return true;
  }

  /* ================= SYNTHWAVE BGM ENGINE ================= */

  const NOTE = function (midi) { return 440 * Math.pow(2, (midi - 69) / 12); };
  // chord roots (MIDI) per bar: Am - F - C - G (combat/overdrive), Am - Am - F - E (boss)
  const PROG_COMBAT = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 60, 64, 67], [43, 55, 59, 62]];
  const PROG_BOSS = [[45, 57, 60, 64], [45, 57, 60, 64], [41, 53, 57, 60], [40, 52, 56, 59]];
  const PROG_LOBBY = [[45, 57, 60, 64], [45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62]];
  // 16th-note bass arpeggio offsets (semitones from root) — 2-bar pattern
  const ARP = [0, 0, 12, 0, 7, 0, 12, 0, 0, 0, 12, 0, 7, 12, 7, 12,
               0, 0, 12, 0, 7, 0, 12, 0, 0, 0, 12, 0, 10, 12, 7, 0];
  const LEAD = [76, 0, 0, 79, 0, 0, 81, 0, 0, 79, 0, 0, 76, 0, 74, 0,
                72, 0, 0, 76, 0, 0, 79, 0, 0, 81, 0, 0, 84, 0, 83, 0];

  function bgmStepDur() { return 60 / BGM.bpm / 4; }

  function bgmScheduleStep(step, t) {
    const cf = BGM_MODES[BGM.mode]; if (!cf) return;
    const barIdx = Math.floor(step / 16) % 4;
    const s16 = step % 16;
    const prog = BGM.mode === 'boss' ? PROG_BOSS : (BGM.mode === 'lobby' ? PROG_LOBBY : PROG_COMBAT);
    const chord = prog[barIdx]; const root = chord[0];

    // --- kick ---
    if (cf.kick && (s16 === 0 || s16 === 4 || s16 === 8 || s16 === 12 || (BGM.mode === 'overdrive' && s16 === 14) || (BGM.mode === 'boss' && s16 === 10))) {
      try {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(138, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.62, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(bgmBus); o.start(t); o.stop(t + 0.2);
      } catch (e) { }
    }
    // --- snare / clap ---
    if (cf.snare && (s16 === 4 || s16 === 12)) {
      noise({ type: 'bandpass', f0: 1900, f1: 1200, q: 0.9, dur: 0.13, vol: 0.24, attack: 0.002, t: t - ctx.currentTime, bus: bgmBus });
      tone({ type: 'triangle', f: 196, f2: 150, dur: 0.06, vol: 0.10, attack: 0.002, t: t - ctx.currentTime, bus: bgmBus });
    }
    // --- hi-hat ---
    if (cf.hat && (s16 % 2 === 0 || cf.hat > 1.2)) {
      const open = (s16 % 4 === 2);
      noise({ type: 'highpass', f0: 7200, q: 0.7, dur: open ? 0.07 : 0.028, vol: 0.075 * cf.hat * (s16 % 2 ? 0.6 : 1), attack: 0.001, t: t - ctx.currentTime, bus: bgmBus });
    }
    // --- arpeggio bass (saw + filtered) ---
    if ((s16 % 2 === 0) || (BGM.mode === 'overdrive' && s16 % 4 === 3)) {
      const off = ARP[step % 32];
      const midi = root + off;
      const f = NOTE(midi);
      try {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
        const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
        flt.frequency.setValueAtTime(Math.min(cf.cut, 500 + cf.cut * 0.18), t);
        flt.frequency.exponentialRampToValueAtTime(Math.min(cf.cut, 1400), t + 0.05);
        flt.frequency.exponentialRampToValueAtTime(220, t + 0.16);
        flt.Q.value = 3.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(cf.bass * (s16 % 4 === 0 ? 1.25 : 0.85), t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
        o.connect(flt); flt.connect(g); g.connect(bgmBus);
        o.start(t); o.stop(t + 0.18);
      } catch (e) { }
    }
    // --- sidechained pad chord at bar start (also 8th-bar pad swell at step 8) ---
    if (s16 === 0 || s16 === 8) {
      const dur = bgmStepDur() * (s16 === 0 ? 8 : 4) * 0.96;
      for (let ci = 1; ci < chord.length; ci++) {
        const f = NOTE(chord[ci] + (s16 === 8 ? 12 : 0));
        for (let d = -1; d <= 1; d += 2) {
          try {
            const o = ctx.createOscillator(); o.type = 'sawtooth';
            o.frequency.setValueAtTime(f, t); o.detune.setValueAtTime(d * 7, t);
            const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
            flt.frequency.setValueAtTime(Math.min(cf.cut, 700 + (s16 === 0 ? 400 : 200)), t);
            flt.frequency.linearRampToValueAtTime(Math.min(cf.cut, 1900), t + dur * 0.6);
            flt.Q.value = 0.9;
            const g = ctx.createGain();
            const peak = cf.pad * (s16 === 0 ? 1 : 0.55);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(peak, t + 0.16);
            // sidechain duck every beat
            const bd = bgmStepDur() * 4;
            for (let k = 0; k < (s16 === 0 ? 2 : 1); k++) {
              g.gain.linearRampToValueAtTime(peak * 0.42, t + k * bd + 0.02);
              g.gain.linearRampToValueAtTime(peak, t + k * bd + bd * 0.72);
            }
            g.gain.linearRampToValueAtTime(0.0001, t + dur);
            o.connect(flt); flt.connect(g); g.connect(bgmBus);
            o.start(t); o.stop(t + dur + 0.05);
          } catch (e) { }
        }
      }
    }
    // --- neon lead ---
    if (cf.lead) {
      const lm = LEAD[step % 32];
      const playLead = (BGM.mode === 'overdrive') || (BGM.mode === 'boss' ? (s16 % 4 === 2) : (barIdx >= 2 && s16 % 4 === 2));
      if (lm && playLead) {
        const f = NOTE(lm + (BGM.mode === 'boss' ? -12 : 0));
        try {
          const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
          const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(f * 1.003, t);
          const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
          flt.frequency.setValueAtTime(Math.min(cf.cut, 2400), t);
          flt.frequency.linearRampToValueAtTime(Math.min(cf.cut, 5200), t + 0.12);
          flt.Q.value = 1.8;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.070, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + bgmStepDur() * 3.2);
          o.connect(flt); o2.connect(flt); flt.connect(g); g.connect(bgmBus);
          const w = ctx.createGain(); w.gain.value = 0.22; g.connect(w); w.connect(delaySend);
          o.start(t); o2.start(t); o.stop(t + bgmStepDur() * 3.4); o2.stop(t + bgmStepDur() * 3.4);
        } catch (e) { }
      }
    }
  }

  function bgmTick() {
    if (!ctx || !bgmEnabled || BGM.mode === 'off' || !BGM_MODES[BGM.mode]) return;
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (BGM.nextT < now - 0.25) BGM.nextT = now + 0.04; // resync after tab throttling
    let guard = 0;
    while (BGM.nextT < now + 0.16 && guard++ < 32) {
      bgmScheduleStep(BGM.step, BGM.nextT);
      BGM.step = (BGM.step + 1) % 32;
      BGM.nextT += bgmStepDur();
    }
  }

  function bgmApplyMode() {
    if (!ctx) return;
    const cf = BGM_MODES[BGM.mode];
    const target = (bgmEnabled && cf) ? cf.vol : 0.0001;
    try {
      bgmBus.gain.cancelScheduledValues(ctx.currentTime);
      bgmBus.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      if (cf) {
        BGM.bpm = cf.bpm;
        bgmLp.frequency.cancelScheduledValues(ctx.currentTime);
        bgmLp.frequency.setTargetAtTime(cf.cut, ctx.currentTime, 0.15);
      }
    } catch (e) { }
    const shouldRun = bgmEnabled && !!cf && ctx;
    if (shouldRun) {
      if (!BGM.timer) { BGM.nextT = ctx.currentTime + 0.06; BGM.timer = setInterval(bgmTick, 28); }
    } else if (BGM.timer) {
      clearInterval(BGM.timer); BGM.timer = null;
    }
  }

  function bgmSetMode(m) {
    if (!BGM_MODES[m]) m = (m === 'off') ? 'off' : 'combat';
    if (BGM.mode === m) return;
    BGM.mode = m;
    BGM.nextT = ctx ? ctx.currentTime + 0.05 : 0;
    bgmApplyMode();
  }

  /* ================= PUBLIC API ================= */

  const Sfx = {
    diag: {},
    setEnabled: function (v) { enabled = !!v; },
    unlock: function () {
      applyAudioSession();
      if (!ensure()) return false;
      unlockCount++;
      // iOS WebKit: resume()만으로는 suspended/interrupted가 안 풀릴 때가 있어
      // 제스처 안에서 1-sample 무음 버퍼를 즉시 start(0)한다 (AAC/무음 WAV <audio> 미사용).
      resumeContext(ctx);
      silentKick(ctx);
      if (packState === 'idle') loadPack();
      if (BGM.mode !== 'off' && bgmEnabled && !BGM.timer) bgmApplyMode();
      return true;
    },
    play: function (name, opt) {
      opt = opt || {};
      if (!enabled && !opt.force) return false;
      applyAudioSession();
      if (!ensure()) return false;
      if (ctx.state !== 'running') silentKick(ctx);
      if (packState === 'idle') loadPack();
      let handledByBuffer = false;
      const pkeys = PACK_MAP[name];
      if (pkeys && pkeys.length) {
        // per-event throttle mirrors the original sound design
        const th = name === 'shoot' ? 55 : name === 'hit' ? 40 : name === 'kill' ? 50 : name === 'gem' ? 22 : name === 'coin' ? 40 : name === 'blade' ? 50 : name === 'tesla' ? 55 : name === 'explode' ? 45 : name === 'shotgun' ? 55 : name === 'hammer' ? 50 : name === 'lob' ? 70 : name === 'launch' ? 70 : name === 'rail' ? 60 : name === 'tesla2' ? 70 : 0;
        if (th && !throttle(name, th)) return false;
        let key;
        if (name === 'shoot') { shootFlip++; key = pkeys[shootFlip % pkeys.length]; }
        else if (name === 'hit') { hitFlip++; key = pkeys[hitFlip % pkeys.length]; }
        else key = pkeys[0];

        const bo = {};
        if (opt.t) bo.t = opt.t;
        if (opt.vol != null) bo.vol = opt.vol;

        if (name === 'gem' || name === 'coin') {
          const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
          if (name === 'gem') {
            if (now - gemLast < 520) gemStep = Math.min(GEM_SCALE.length - 1, gemStep + 1); else gemStep = 0;
            gemLast = now;
            bo.rate = Math.pow(2, GEM_SCALE[gemStep] / 12);
          } else {
            if (now - coinLast < 480) coinStep = Math.min(COIN_SCALE.length - 1, coinStep + 1); else coinStep = 0;
            coinLast = now;
            bo.rate = Math.pow(2, COIN_SCALE[coinStep] / 12);
          }
        } else if (PITCH_VAR[key]) {
          bo.randomPitch = PITCH_VAR[key];
        }
        if (opt.pitch) bo.rate = (bo.rate || 1) * 1.0;

        if (buffers[key]) {
          handledByBuffer = playBuffer(key, bo);
          if (handledByBuffer && SUB_LAYER[name]) subLayer(name);
        }
      }
      if (!handledByBuffer) { if (pkeys && pkeys.length) synthLegacy(name, opt); else synth(name, opt); if (!Sfx.diag || Sfx.diag.via !== 'buffer') Sfx.diag = { key: name, via: 'synth' }; }
      return handledByBuffer;
    },
    bgmSetEnabled: function (v) {
      bgmEnabled = !!v;
      if (ctx) bgmApplyMode();
    },
    bgmEnabled: function () { return bgmEnabled; },
    bgmMode: function (m) {
      if (ctx) ensure();
      if (ctx) bgmSetMode(m);
      else BGM.mode = BGM_MODES[m] ? m : 'combat';
    },
    bgmInfo: function () { return { mode: BGM.mode, enabled: bgmEnabled, on: !!BGM.timer, bpm: BGM.bpm, step: BGM.step }; },
    packInfo: packInfo,
    loadPack: loadPack,
    /* v4.0.1 진단/테스트용 */
    state: function () { return ctx ? ctx.state : 'none'; },
    needsUnlock: function () { return !ctx || ctx.state !== 'running'; },
    unlockCount: function () { return unlockCount; },
    audioSessionType: function () {
      try { return (global.navigator && global.navigator.audioSession) ? global.navigator.audioSession.type : null; } catch (e) { return null; }
    },
    context: function () { return ctx; }
  };

  global.Sfx = Sfx;
})(window);
