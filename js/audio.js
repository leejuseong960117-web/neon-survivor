/* audio.js — procedural Web Audio SFX (no external files)
 * v3 sound engine: warm, low-passed sci-fi palette ("띡띡" square beeps removed).
 * Signal flow: voice -> masterGain(0.38) -> toneLP(4.8kHz) -> airShelf -> compressor -> destination
 *              voices with wet > 0 -> stereo ping-pong feedback delay (82/94ms, wet 0.14) -> toneLP
 * API kept 100%: Sfx.setEnabled(bool), Sfx.unlock(), Sfx.play(name, opt)
 */
(function (global) {
  'use strict';

  let ctx = null;
  let master = null, toneLP = null, airShelf = null, comp = null;
  let delayL = null, delayR = null, delayLp = null, delayWet = null, delaySend = null;
  let whiteBuf = null, pinkBuf = null;
  let enabled = true;
  const last = {};

  /* ---------- one-time setup ---------- */

  function makeNoiseBuffers(c) {
    const len = Math.max(1, Math.floor(c.sampleRate * 1.0));
    const w = c.createBuffer(1, len, c.sampleRate);
    const wd = w.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    // Pink-ish noise (Paul Kellet filter approximation)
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
    master.gain.value = 0.38;

    toneLP = c.createBiquadFilter();
    toneLP.type = 'lowpass';
    toneLP.frequency.value = 4800;
    toneLP.Q.value = 0.45;

    airShelf = c.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.value = 5600;
    airShelf.gain.value = -4;

    if (typeof c.createDynamicsCompressor === 'function') {
      comp = c.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 22;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.24;
      master.connect(toneLP);
      toneLP.connect(airShelf);
      airShelf.connect(comp);
      comp.connect(c.destination);
    } else {
      comp = null;
      master.connect(toneLP);
      toneLP.connect(airShelf);
      airShelf.connect(c.destination);
    }

    // Short stereo ping-pong feedback delay bus (wet 0.14)
    delayL = c.createDelay(0.6);
    delayL.delayTime.value = 0.082;
    delayR = c.createDelay(0.6);
    delayR.delayTime.value = 0.094;
    delaySend = c.createGain();
    delaySend.gain.value = 1;
    delayLp = c.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.value = 2200;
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
      delayL.connect(panL);
      panL.connect(delayLp);
      delayR.connect(panR);
      panR.connect(delayLp);
    } else {
      delayL.connect(delayLp);
      delayR.connect(delayLp);
    }
    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);
    delayLp.connect(delayWet);
    delayWet.connect(toneLP);
  }

  function ensure() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        const c = new AC();
        initChain(c);
        makeNoiseBuffers(c);
        ctx = c;
      } catch (e) {
        ctx = null;
        master = null;
        return null;
      }
    }
    if (ctx.state !== 'running') {
      try {
        const pr = ctx.resume();
        if (pr && typeof pr.catch === 'function') pr.catch(function () {});
      } catch (e) {}
    }
    return ctx;
  }

  /* ---------- scheduling helpers (safe against suspended/interrupted ctx) ---------- */

  function shapeGain(param, t0, attack, dur, peak) {
    const a = Math.max(0.002, Math.min(attack, dur * 0.45));
    const pk = Math.max(0.0003, peak);
    try {
      param.cancelScheduledValues(t0);
      param.setValueAtTime(0.0001, t0);
      param.exponentialRampToValueAtTime(pk, t0 + a);
      param.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.008, dur));
    } catch (e) {}
  }

  function route(node, wet) {
    let n = node;
    n.connect(master);
    if (wet && wet > 0 && delaySend) {
      const s = ctx.createGain();
      s.gain.value = wet;
      n.connect(s);
      s.connect(delaySend);
    }
  }

  /* tone: sine / triangle / sawtooth (always filtered when sawtooth). Never square. */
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
      route(g, o.wet || 0);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) {}
  }

  /* noise: plays a random slice of the pre-generated shared white/pink buffer */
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
      route(g, o.wet || 0);
      src.start(t0, Math.random() * 0.85);
      src.stop(t0 + dur + 0.05);
    } catch (e) {}
  }

  /* warm bells / arpeggio voices: sine fundamental + soft 2nd/3rd partials, slow 15ms attack */
  function chime(f, t, dur, vol, wet, lp) {
    tone({ type: 'sine', f: f, t: t, dur: dur, vol: vol, attack: 0.015, wet: wet, lp: lp || 3600 });
    tone({ type: 'triangle', f: f * 2, t: t, dur: dur * 0.72, vol: vol * 0.22, attack: 0.015, wet: wet, lp: 2600 });
    tone({ type: 'sine', f: f * 3, t: t, dur: dur * 0.45, vol: vol * 0.07, attack: 0.012, wet: wet });
  }

  /* detuned low-brass pair: sawtooth under a lowpass cutoff sweep */
  function brass(f, f2, t, dur, vol, cut0, cut1, wet, q) {
    const qv = q != null ? q : 1.1;
    tone({ type: 'sawtooth', f: f, f2: f2, t: t, dur: dur, vol: vol, attack: 0.03, lp: cut0, cut2: cut1, q: qv, wet: wet, detune: -6 });
    tone({ type: 'sawtooth', f: f * 1.008, f2: f2 * 1.008, t: t, dur: dur, vol: vol * 0.85, attack: 0.035, lp: cut0 * 1.05, cut2: cut1, q: qv, wet: wet, detune: 7 });
  }

  function jit(a, b) { return a + Math.random() * (b - a); }

  let gemStep = 0;
  const GEM_SCALE = [0, 2, 4, 7, 9, 12, 14];
  const COIN_SCALE = [0, 2, 4, 5, 7, 9];

  function throttle(name, ms) {
    const now = performance.now();
    if (last[name] && now - last[name] < ms) return false;
    last[name] = now;
    return true;
  }

  /* ---------- event table ---------- */

  const Sfx = {
    setEnabled(v) { enabled = !!v; },
    unlock() { ensure(); },
    play(name, opt) {
      if (!enabled) return;
      if (!ensure()) return;
      opt = opt || {};
      switch (name) {
        /* --- player weapons (dry, soft, low in the mix) --- */
        case 'shoot': {
          if (!throttle('shoot', 90)) return;
          const f = jit(600, 665);
          const v = jit(0.058, 0.074);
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
        /* --- impacts --- */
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
        case 'elite': {
          brass(180, 82, 0, 0.42, 0.105, 950, 600, 0.25, 1.1);
          tone({ type: 'sine', f: 72, f2: 45, dur: 0.46, vol: 0.12, attack: 0.02 });
          noise({ type: 'lowpass', f0: 700, f1: 180, q: 0.8, dur: 0.32, vol: 0.05, attack: 0.01, color: 'pink' });
          break;
        }
        /* --- pickups --- */
        case 'gem': {
          if (!throttle('gem', 30)) return;
          const now = performance.now();
          if (gemStep && now - (Sfx._gemT || 0) < 600) gemStep = Math.min(gemStep + 1, GEM_SCALE.length - 1); else gemStep = 0;
          Sfx._gemT = now;
          const f = 659.25 * Math.pow(2, GEM_SCALE[gemStep] / 12);
          chime(f, 0, 0.14, 0.078, 0.35, 3400);
          break;
        }
        case 'coin': {
          if (!throttle('coin', 55)) return;
          const now = performance.now();
          if (opt.pitch && now - (Sfx._coinT || 0) < 500) Sfx._coinP = Math.min((Sfx._coinP || 0) + 1, COIN_SCALE.length - 1); else Sfx._coinP = 0;
          Sfx._coinT = now;
          const f = 880 * Math.pow(2, COIN_SCALE[Sfx._coinP || 0] / 12);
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
        case 'tele': {
          tone({ type: 'sine', f: 700, f2: 1400, dur: 0.14, vol: 0.06, attack: 0.01, wet: 0.3 });
          tone({ type: 'sine', f: 1050, f2: 2100, dur: 0.1, vol: 0.038, attack: 0.01, t: 0.02, wet: 0.3 });
          noise({ type: 'bandpass', f0: 1200, f1: 3200, q: 1.4, dur: 0.12, vol: 0.065, attack: 0.01, wet: 0.25 });
          break;
        }
        /* --- reward / progression arpeggios --- */
        case 'box': {
          [783.99, 987.77, 1174.66].forEach((f, i) => chime(f, i * 0.06, 0.28, 0.055, 0.4, 3600));
          noise({ type: 'bandpass', f0: 2600, f1: 4600, q: 1.0, dur: 0.12, vol: 0.022, attack: 0.01, t: 0.02, wet: 0.3 });
          break;
        }
        case 'levelup': {
          [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => chime(f, i * 0.065, 0.34, 0.068, 0.5, 3600));
          tone({ type: 'sine', f: 130.81, dur: 0.55, vol: 0.055, attack: 0.03, wet: 0.2 });
          noise({ type: 'bandpass', f0: 1400, f1: 3600, q: 0.9, dur: 0.3, vol: 0.025, attack: 0.03, t: 0.15, wet: 0.3 });
          break;
        }
        case 'evolve': {
          [392, 523.25, 587.33, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => chime(f, i * 0.055, 0.42, 0.07, 0.55, 3800));
          tone({ type: 'sine', f: 98, f2: 65.4, dur: 0.62, vol: 0.1, attack: 0.02, wet: 0.2 });
          brass(98, 65.4, 0, 0.6, 0.055, 700, 420, 0.3, 1.0);
          noise({ type: 'bandpass', f0: 800, f1: 3500, q: 1.0, dur: 0.5, vol: 0.05, attack: 0.05, t: 0.1, wet: 0.35 });
          break;
        }
        case 'awaken': {
          [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => chime(f, i * 0.06, 0.36, 0.068, 0.55, 3800));
          noise({ type: 'bandpass', f0: 1000, f1: 3800, q: 1.0, dur: 0.6, vol: 0.05, attack: 0.06, t: 0.12, wet: 0.35 });
          tone({ type: 'sine', f: 65.4, dur: 0.7, vol: 0.09, attack: 0.03, wet: 0.2 });
          break;
        }
        case 'clear': {
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => chime(f, i * 0.085, 0.42, 0.072, 0.55, 3800));
          tone({ type: 'sine', f: 130.81, dur: 0.75, vol: 0.07, attack: 0.03, wet: 0.2 });
          noise({ type: 'bandpass', f0: 1200, f1: 4200, q: 0.9, dur: 0.45, vol: 0.035, attack: 0.05, t: 0.15, wet: 0.35 });
          break;
        }
        case 'over': {
          [440, 349.23, 261.63, 196].forEach((f, i) => chime(f, i * 0.16, 0.48, 0.07, 0.45, 2400));
          tone({ type: 'sine', f: 110, f2: 55, dur: 0.8, vol: 0.08, attack: 0.03, wet: 0.2 });
          break;
        }
        case 'relic': {
          [392, 466.16, 587.33, 783.99].forEach((f, i) => chime(f, i * 0.065, 0.36, 0.068, 0.55, 3400));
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
          [659.25, 783.99, 987.77].forEach((f, i) => chime(f, i * 0.05, 0.22, 0.052, 0.4, 3600));
          noise({ type: 'bandpass', f0: 1400, f1: 3600, q: 1.0, dur: 0.14, vol: 0.035, attack: 0.01, wet: 0.25 });
          break;
        }
        /* --- bosses / siren / void: low detuned brass + deep sub --- */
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
        /* --- player state --- */
        case 'dash': {
          if (!throttle('dash', 110)) return;
          noise({ type: 'bandpass', f0: 2400, f1: 340, q: 1.0, dur: 0.24, vol: 0.18, attack: 0.012, color: 'pink', wet: 0.1 });
          tone({ type: 'sine', f: 210, f2: 80, dur: 0.2, vol: 0.07, attack: 0.012 });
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
        case 'sniper': {
          if (!throttle('sniper', 90)) return;
          noise({ type: 'bandpass', f0: 4200, f1: 900, q: 1.5, dur: 0.11, vol: 0.115, attack: 0.003 });
          tone({ type: 'sawtooth', f: 1600, f2: 480, dur: 0.16, vol: 0.09, attack: 0.003, lp: 2500, cut2: 700, q: 1.1, wet: 0.15 });
          tone({ type: 'sine', f: 220, f2: 90, dur: 0.12, vol: 0.1, attack: 0.003 });
          break;
        }
        /* --- UI --- */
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
      }
    }
  };

  global.Sfx = Sfx;
})(window);
