/* sprites.js — procedural neon sprite factory (pure Canvas, no external assets) */
(function (global) {
  'use strict';
  const TAU = Math.PI * 2;

  function hexA(hex, a) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function sprite(size, drawFn, ss) {
    ss = ss || 2;
    const c = mk(size * ss, size * ss);
    const g = c.getContext('2d');
    g.scale(ss, ss); g.translate(size / 2, size / 2);
    g.lineJoin = 'round'; g.lineCap = 'round';
    drawFn(g);
    return c;
  }
  function whiteOf(src) {
    const c = mk(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function glow(g, r, color, a) {
    const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
    q.addColorStop(0, hexA(color, a));
    q.addColorStop(0.55, hexA(color, a * 0.35));
    q.addColorStop(1, hexA(color, 0));
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  }
  function ell(g, x, y, rx, ry, fill, stroke, lw) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function poly(g, pts, fill, stroke, lw) {
    g.beginPath();
    for (let i = 0; i < pts.length; i++) { if (i) g.lineTo(pts[i][0], pts[i][1]); else g.moveTo(pts[i][0], pts[i][1]); }
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* ---------------- Enemies (all face +x) ---------------- */
  function drawBeetle(g, f) {
    glow(g, 32, '#ff5064', 0.30);
    g.strokeStyle = '#7a2030'; g.lineWidth = 2.6;
    const legX = [-9, 0, 9];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = legX[i] + (f ? (side > 0 ? 2 : -2) : 0);
        const tip = x + (f ? 6 : 2);
        g.beginPath(); g.moveTo(x, side * 10); g.quadraticCurveTo(x + (f ? 4 : -2), side * 17, tip, side * 22); g.stroke();
        g.fillStyle = '#ff8e86'; g.beginPath(); g.arc(tip, side * 22, 1.6, 0, TAU); g.fill();
      }
    }
    const gr = g.createLinearGradient(0, -16, 0, 16);
    gr.addColorStop(0, '#ff857c'); gr.addColorStop(0.55, '#ee4a55'); gr.addColorStop(1, '#b62a3c');
    ell(g, 0, 0, 19, 15, gr, '#3a0c17', 2.6);
    g.strokeStyle = 'rgba(70,10,22,0.55)'; g.lineWidth = 1.8;
    for (const sx of [0, -9]) {
      g.beginPath(); g.moveTo(sx, -14); g.quadraticCurveTo(sx - 5, 0, sx, 14); g.stroke();
    }
    g.save(); g.translate(-5, -6); g.rotate(-0.25);
    ell(g, 0, 0, 8, 3.4, 'rgba(255,235,225,0.38)'); g.restore();
    g.strokeStyle = 'rgba(255,190,170,0.75)'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(0, 0, 16.5, 12.5, 0, Math.PI * 1.05, Math.PI * 1.65); g.stroke();
    ell(g, 17, 0, 6.5, 8.5, '#e0474f', '#3a0c17', 2.2);
    ell(g, 20, -3, 2.1, 2.1, '#fff8e6'); ell(g, 20, 3, 2.1, 2.1, '#fff8e6');
    ell(g, 20.8, -3, 0.95, 0.95, '#3a0c17'); ell(g, 20.8, 3, 0.95, 0.95, '#3a0c17');
    g.strokeStyle = '#7a2030'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(22, -4); g.lineTo(27, -8); g.moveTo(22, 4); g.lineTo(27, 8); g.stroke();
    ell(g, 27, -8, 1.7, 1.7, '#ffe27a'); ell(g, 27, 8, 1.7, 1.7, '#ffe27a');
  }

  function drawRunner(g, f) {
    glow(g, 26, '#22ffc4', 0.34);
    if (f) {
      g.strokeStyle = 'rgba(140,255,230,0.55)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-16, -6); g.lineTo(-24, -6); g.moveTo(-14, 7); g.lineTo(-21, 7); g.stroke();
    }
    poly(g, [[-12, -3], [-22, -10], [-4, -7]], '#0f8f78', '#074a40', 1.8);
    poly(g, [[-12, 3], [-22, 10], [-4, 7]], '#0f8f78', '#074a40', 1.8);
    const gr = g.createLinearGradient(0, -8, 0, 8);
    gr.addColorStop(0, '#c9ffec'); gr.addColorStop(0.5, '#4bf0c2'); gr.addColorStop(1, '#12a98a');
    g.save(); g.scale(f ? 1.04 : 0.97, 1);
    g.beginPath(); g.moveTo(20, 0);
    g.bezierCurveTo(11, -9, -3, -9, -13, -4); g.lineTo(-16, 0); g.lineTo(-13, 4);
    g.bezierCurveTo(-3, 9, 11, 9, 20, 0); g.closePath();
    g.fillStyle = gr; g.fill(); g.strokeStyle = '#074a40'; g.lineWidth = 2.2; g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(15, 0); g.lineTo(-9, 0); g.stroke();
    glow(g, 9, '#ffffff', 0.55);
    ell(g, 2, 0, 4.6, 3.4, '#ffffff', '#0aa587', 1.2);
    ell(g, 12, -3.2, 1.7, 1.7, '#053c34'); ell(g, 12, 3.2, 1.7, 1.7, '#053c34');
    g.fillStyle = '#b8fff0'; g.beginPath(); g.arc(12.5, -3.8, 0.6, 0, TAU); g.fill(); g.beginPath(); g.arc(12.5, 2.6, 0.6, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(210,255,245,0.8)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(15, -4.2); g.quadraticCurveTo(3, -7.5, -8, -4); g.stroke();
  }

  function drawTank(g, f) {
    glow(g, 40, '#3aa8e8', 0.26);
    const o = f ? 1.6 : -1.6;
    g.strokeStyle = '#0a121b'; g.lineWidth = 1.8; g.fillStyle = '#1d2c3c';
    [[-15, -23 + o], [5, -24 - o], [-15, 15 - o], [5, 16 + o]].forEach(function (p) {
      rr(g, p[0], p[1], 11, 8, 3); g.fill(); g.stroke();
    });
    const gr = g.createLinearGradient(0, -26, 0, 26);
    gr.addColorStop(0, '#93b2cc'); gr.addColorStop(0.5, '#557089'); gr.addColorStop(1, '#2a3d51');
    poly(g, [[30, 0], [17, -21], [-10, -23], [-27, -12], [-27, 12], [-10, 23], [17, 21]], gr, '#0b1622', 3);
    poly(g, [[24, 0], [13, -15], [-8, -17], [-21, -9], [-21, 9], [-8, 17], [13, 15]], null, 'rgba(190,225,255,0.28)', 1.5);
    g.fillStyle = '#cfe8ff';
    [[16, -15], [16, 15], [-18, -8], [-18, 8]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 1.7, 0, TAU); g.fill(); });
    g.strokeStyle = '#0b1622'; g.lineWidth = 8; g.beginPath(); g.arc(2, 0, 27, -0.95, 0.95); g.stroke();
    g.strokeStyle = '#9fbcd4'; g.lineWidth = 4.6; g.beginPath(); g.arc(2, 0, 27, -0.95, 0.95); g.stroke();
    g.strokeStyle = 'rgba(230,245,255,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.arc(2, 0, 29.2, -0.8, 0.8); g.stroke();
    g.strokeStyle = 'rgba(10,20,30,0.65)'; g.lineWidth = 1.8;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-21, i * 5); g.lineTo(-12, i * 5); g.stroke(); }
    glow(g, 13, '#4ff2ff', 0.8);
    ell(g, -3, 0, 7, 7, '#d8fdff', '#0a3c4a', 2);
    ell(g, -3, 0, 3.6, 3.6, '#39d9ff');
    g.strokeStyle = 'rgba(200,232,255,0.7)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(17, -19.5); g.lineTo(27, -3); g.stroke();
  }

  function drawDrone(g, f) {
    glow(g, 28, '#b45cff', 0.36);
    g.strokeStyle = 'rgba(215,170,255,0.55)'; g.lineWidth = 1.4;
    g.beginPath(); g.ellipse(0, 0, 22, 9, f ? 0.5 : -0.2, 0, TAU); g.stroke();
    const gr = g.createLinearGradient(0, -19, 0, 19);
    gr.addColorStop(0, '#9a6bff'); gr.addColorStop(1, '#3e2096');
    poly(g, [[0, -20], [20, 0], [0, 20], [-20, 0]], gr, '#1a0d44', 2.4);
    g.fillStyle = '#e3c8ff';
    [[0, -19.5], [19.5, 0], [0, 19.5], [-19.5, 0]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 1.8, 0, TAU); g.fill(); });
    const k = f ? 1.08 : 0.92;
    poly(g, [[0, -11 * k], [11 * k, 0], [0, 11 * k], [-11 * k, 0]], '#c98bff', '#3a1670', 1.8);
    glow(g, 10, '#ffffff', 0.55);
    ell(g, 0, 0, 4, 4, '#ffffff', '#5b24b8', 1.2);
  }

  function drawCrawler(g, f) {
    glow(g, 26, '#ff8a22', 0.34);
    const rot = f ? 0.16 : -0.12, R = f ? 21 : 19;
    g.save(); g.rotate(rot);
    const n = 10; g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = i * Math.PI / n, r = (i % 2) ? R * 0.62 : R;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    const gr = g.createLinearGradient(0, -R, 0, R);
    gr.addColorStop(0, '#ffb54d'); gr.addColorStop(1, '#e2540f');
    g.fillStyle = gr; g.fill(); g.strokeStyle = '#552000'; g.lineWidth = 2; g.stroke();
    g.restore();
    ell(g, 0, 0, 11.5, 11.5, '#ff9a2e', '#552000', 2.2);
    ell(g, 0, 0, 7, 7, '#ffd76b');
    ell(g, 5, -4.6, 2.1, 2.4, '#2a0d00'); ell(g, 5, 4.6, 2.1, 2.4, '#2a0d00');
    g.fillStyle = '#fff'; g.beginPath(); g.arc(5.6, -5.4, 0.8, 0, TAU); g.fill(); g.beginPath(); g.arc(5.6, 3.8, 0.8, 0, TAU); g.fill();
  }

  function hexPts(r, off) {
    const p = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (off || 0) - Math.PI / 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return p;
  }

  function drawBoss(g, f) {
    glow(g, 92, '#ff2e52', 0.36);
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate(i * Math.PI / 3 + (f ? 0.06 : 0));
      const gr = g.createLinearGradient(30, 0, 64, 0);
      gr.addColorStop(0, '#c22a40'); gr.addColorStop(1, '#5c1020');
      g.beginPath(); g.moveTo(36, -11); g.lineTo(58, -7); g.lineTo(64, 0); g.lineTo(58, 7); g.lineTo(36, 11); g.closePath();
      g.fillStyle = gr; g.fill(); g.strokeStyle = '#2a0710'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#ff96a6'; g.beginPath(); g.arc(59, 0, 2.4, 0, TAU); g.fill();
      g.restore();
    }
    const gr = g.createRadialGradient(-12, -14, 4, 0, 0, 48);
    gr.addColorStop(0, '#ff7285'); gr.addColorStop(0.6, '#d63750'); gr.addColorStop(1, '#7c1628');
    poly(g, hexPts(45), gr, '#2a0710', 3.4);
    g.strokeStyle = 'rgba(60,8,20,0.6)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 - Math.PI / 2;
      g.beginPath(); g.moveTo(Math.cos(a) * 31, Math.sin(a) * 31); g.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); g.stroke();
    }
    const gr2 = g.createRadialGradient(0, 0, 2, 0, 0, 30);
    gr2.addColorStop(0, '#3a0b17'); gr2.addColorStop(1, '#20050d');
    poly(g, hexPts(31), gr2, 'rgba(255,150,170,0.55)', 2);
    g.strokeStyle = 'rgba(255,170,190,0.35)'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(0, 0, 24, 0.4, 2.2); g.stroke();
    g.beginPath(); g.arc(0, 0, 24, 3.5, 5.3); g.stroke();
    glow(g, 27, '#ff86a0', 0.85);
    poly(g, hexPts(14 * (f ? 1.06 : 1)), '#ffd6de', '#ff4f70', 2.4);
    poly(g, hexPts(8 * (f ? 1.06 : 1)), '#ffffff', null);
    g.strokeStyle = 'rgba(255,200,210,0.7)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-26, -32); g.lineTo(-8, -42); g.lineTo(6, -44); g.stroke();
  }

  /* ---------------- Weapons / items ---------------- */
  function drawSaw(g) {
    glow(g, 30, '#4fd8ff', 0.36);
    const teeth = 10, R = 21, r = 16;
    g.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * TAU / teeth, a1 = a0 + TAU / teeth * 0.55, a2 = a0 + TAU / teeth * 0.8;
      g.lineTo(Math.cos(a0) * R, Math.sin(a0) * R);
      g.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      g.lineTo(Math.cos(a2) * R, Math.sin(a2) * R);
    }
    g.closePath();
    const gr = g.createRadialGradient(0, 0, 3, 0, 0, R);
    gr.addColorStop(0, '#eaffff'); gr.addColorStop(0.6, '#7fd4f5'); gr.addColorStop(1, '#3b86b8');
    g.fillStyle = gr; g.fill(); g.strokeStyle = '#0d3550'; g.lineWidth = 1.8; g.stroke();
    ell(g, 0, 0, 11, 11, '#12283a', '#6fe6ff', 1.8);
    ell(g, 0, 0, 5, 5, '#0b1826', '#bff4ff', 1.5);
    g.strokeStyle = '#0d3550'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      g.beginPath(); g.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); g.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); g.stroke();
    }
  }

  function drawMiniDrone(g) {
    glow(g, 13, '#5fe4ff', 0.5);
    g.strokeStyle = 'rgba(150,235,255,0.6)'; g.lineWidth = 1.2;
    g.beginPath(); g.ellipse(0, 0, 12, 5, 0.5, 0, TAU); g.stroke();
    poly(g, [[0, -7.5], [7.5, 0], [0, 7.5], [-7.5, 0]], '#d9f8ff', '#2a9fd6', 1.8);
    ell(g, 0, 0, 2.4, 2.4, '#0d3550');
  }

  function drawSawBig(g) {
    glow(g, 34, '#7fe8ff', 0.42);
    drawSawScaled(g, 1.25);
  }
  function drawSawScaled(g, k) {
    g.save(); g.scale(k, k); drawSaw(g); g.restore();
  }

  function drawBox(g) {
    glow(g, 26, '#ffd166', 0.32);
    const gr = g.createLinearGradient(0, -12, 0, 12);
    gr.addColorStop(0, '#1f4768'); gr.addColorStop(1, '#0c2136');
    rr(g, -13, -11, 26, 22, 4); g.fillStyle = gr; g.fill(); g.strokeStyle = '#6fe6ff'; g.lineWidth = 2.2; g.stroke();
    g.strokeStyle = '#ffd166'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.moveTo(0, -11); g.lineTo(0, 11); g.stroke();
    poly(g, [[0, -5], [5, 0], [0, 5], [-5, 0]], '#fff3c4', '#ffb347', 1.4);
    g.strokeStyle = 'rgba(255,209,102,0.8)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-18, -14); g.lineTo(-14, -14); g.moveTo(-18, -14); g.lineTo(-18, -10);
    g.moveTo(18, 14); g.lineTo(14, 14); g.moveTo(18, 14); g.lineTo(18, 10); g.stroke();
  }

  /* ---------------- Bullets (facing +x) ---------------- */
  function drawBolt(g) {
    glow(g, 15, '#5fd8ff', 0.6);
    g.strokeStyle = 'rgba(130,225,255,0.65)'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-15, 0); g.lineTo(-4, 0); g.stroke();
    rr(g, -9, -2.2, 16, 4.4, 2.2); g.fillStyle = '#eaffff'; g.fill(); g.strokeStyle = '#6fe0ff'; g.lineWidth = 1.2; g.stroke();
  }
  function drawPellet(g) {
    glow(g, 10, '#ffe27a', 0.55);
    g.strokeStyle = '#fff6c8'; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(-7, 0); g.lineTo(5, 0); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(6, 0, 1.8, 0, TAU); g.fill();
  }
  function drawDragon(g) {
    glow(g, 17, '#ff8a2a', 0.62);
    const gr = g.createLinearGradient(-12, 0, 12, 0);
    gr.addColorStop(0, '#d9320a'); gr.addColorStop(0.5, '#ff8a1f'); gr.addColorStop(1, '#fff3c0');
    ell(g, 2, 0, 11, 5.6, gr);
    ell(g, 5, 0, 5, 2.6, '#fffbe0');
    g.strokeStyle = 'rgba(255,200,90,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-12, -3.6); g.lineTo(-19, -5.5); g.moveTo(-12, 3.6); g.lineTo(-19, 5.5); g.stroke();
  }
  function drawHoming(g) {
    glow(g, 12, '#6fffe0', 0.55);
    g.strokeStyle = 'rgba(120,255,225,0.55)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(-12, 0); g.lineTo(-4, 0); g.stroke();
    ell(g, 2, 0, 7, 3.8, '#d8fff5', '#2ad9b0', 1.6);
    ell(g, 5, 0, 2, 1.6, '#ffffff');
  }
  function drawMissileShot(g) {
    glow(g, 16, '#ffb347', 0.45);
    poly(g, [[-20, 0], [-10, -3.4], [-10, 3.4]], '#ffd166');
    poly(g, [[-15, 0], [-8, -2], [-8, 2]], '#ffffff');
    rr(g, -9, -3, 17, 6, 3); g.fillStyle = '#e8f4ff'; g.fill(); g.strokeStyle = '#44607a'; g.lineWidth = 1.6; g.stroke();
    poly(g, [[8, -3], [14, 0], [8, 3]], '#ff6a7c', '#7a1420', 1.2);
    poly(g, [[-7, -3], [-12, -6], [-4, -3]], '#5fd8ff');
    poly(g, [[-7, 3], [-12, 6], [-4, 3]], '#5fd8ff');
  }
  function drawLob(g) {
    glow(g, 11, '#ffb347', 0.5);
    ell(g, 0, 0, 5.2, 5.2, '#fff0b8', '#ff8a2a', 2);
    ell(g, -1.4, -1.4, 1.6, 1.6, '#ffffff');
  }
  function drawOrb(g) {
    glow(g, 14, '#ff4fd0', 0.62);
    ell(g, 0, 0, 5.6, 5.6, '#ffd9f5', '#ff4fd0', 2);
    ell(g, 0, 0, 2.4, 2.4, '#ffffff');
  }
  function drawBoom(g) {
    glow(g, 19, '#b57bff', 0.5);
    const gr = g.createLinearGradient(-13, -12, 13, 12);
    gr.addColorStop(0, '#f1e0ff'); gr.addColorStop(1, '#8b4dff');
    poly(g, [[-13, -12], [0, -2], [13, -12], [10, 3], [0, 7], [-10, 3]], gr, '#2a0f66', 2);
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(-9, -9); g.lineTo(0, -1); g.lineTo(9, -9); g.stroke();
  }

  /* ---------------- Gems / coin ---------------- */
  function makeGem(color, light, dark, h) {
    const size = Math.ceil(h * 5.6);
    return sprite(size, function (g) {
      glow(g, h * 2.7, color, 0.48);
      const gr = g.createLinearGradient(-h, -h * 1.4, h, h * 1.4);
      gr.addColorStop(0, light); gr.addColorStop(1, dark);
      poly(g, [[0, -h * 1.45], [h, 0], [0, h * 1.45], [-h, 0]], gr, light, 1.6);
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, -h * 1.45); g.lineTo(0, h * 1.45); g.moveTo(-h, 0); g.lineTo(h, 0); g.stroke();
      poly(g, [[0, -h * 1.4], [h * 0.55, -h * 0.2], [-h * 0.55, -h * 0.2]], 'rgba(255,255,255,0.55)');
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(-h * 0.35, -h * 0.45, Math.max(0.9, h * 0.14), 0, TAU); g.fill();
    });
  }

  function drawCoin(g) {
    glow(g, 13, '#ffd35c', 0.35);
    const gr = g.createLinearGradient(0, -8, 0, 8);
    gr.addColorStop(0, '#fff0a8'); gr.addColorStop(0.5, '#ffcc45'); gr.addColorStop(1, '#d98a12');
    const pts = hexPts(8.5);
    poly(g, pts, gr, '#7a4a00', 1.8);
    poly(g, pts.map(function (p) { return [p[0] * 0.58, p[1] * 0.58]; }), null, 'rgba(120,70,0,0.6)', 1.4);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(-2.6, -3.2, 1.8, 0, TAU); g.fill();
  }

  /* ---------------- Extra enemy sprites (new roster) ---------------- */
  function drawShieldbot(g, f) {
    glow(g, 38, '#4fe0ff', 0.26);
    g.strokeStyle = '#081420'; g.lineWidth = 1.8; g.fillStyle = '#1b2e40';
    rr(g, -22, -25 + (f ? 1.2 : -1.2), 16, 8, 3); g.fill(); g.stroke();
    rr(g, -22, 17 - (f ? 1.2 : -1.2), 16, 8, 3); g.fill(); g.stroke();
    const gr = g.createLinearGradient(0, -21, 0, 21);
    gr.addColorStop(0, '#7da3c4'); gr.addColorStop(0.5, '#3f6482'); gr.addColorStop(1, '#1c344a');
    poly(g, [[16, 0], [8, -18], [-12, -20], [-24, -10], [-24, 10], [-12, 20], [8, 18]], gr, '#0a1622', 2.6);
    poly(g, [[10, 0], [4, -12], [-10, -14], [-19, -6], [-19, 6], [-10, 14], [4, 12]], null, 'rgba(190,235,255,0.25)', 1.4);
    glow(g, 12, '#5fe8ff', 0.8);
    rr(g, 0, -2.6, 12, 5.2, 2.6); g.fillStyle = '#d8fdff'; g.fill();
    ell(g, -12, 0, 3, 6, '#0e2233', '#5fd8ff', 1.4);
    g.strokeStyle = '#0b1a28'; g.lineWidth = 7.5; g.beginPath(); g.arc(4, 0, 29, -1.0, 1.0); g.stroke();
    g.strokeStyle = f ? '#a6f4ff' : '#5fe0ff'; g.lineWidth = 4.4; g.beginPath(); g.arc(4, 0, 29, -1.0, 1.0); g.stroke();
    g.strokeStyle = 'rgba(240,252,255,0.75)'; g.lineWidth = 1.3; g.beginPath(); g.arc(4, 0, 31.2, -0.78, 0.78); g.stroke();
    g.fillStyle = '#c9fbff'; [[30.5, -13], [34.5, 0], [30.5, 13]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 1.6, 0, TAU); g.fill(); });
  }

  function drawBomber(g, f) {
    glow(g, 31, '#ff6a3a', 0.36);
    g.strokeStyle = '#2a0d00'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-3, 11); g.lineTo(-3, 18); g.moveTo(-3, -11); g.lineTo(-3, -18); g.stroke();
    const gr = g.createRadialGradient(-4, -4, 2, 0, 0, 15);
    gr.addColorStop(0, '#ffd27a'); gr.addColorStop(0.55, '#f26a1f'); gr.addColorStop(1, '#8a2a0a');
    g.save(); g.beginPath(); g.arc(0, 0, 14.5, 0, TAU); g.clip();
    g.fillStyle = gr; g.fillRect(-16, -16, 32, 32);
    g.strokeStyle = 'rgba(70,16,0,0.55)'; g.lineWidth = 3.4;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 8 - 8, -16); g.lineTo(i * 8 + 8, 16); g.stroke(); }
    g.restore();
    g.strokeStyle = '#3a1200'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 14.5, 0, TAU); g.stroke();
    ell(g, 7, -4.4, 2.1, 2.3, '#fff3a0'); ell(g, 7, 4.4, 2.1, 2.3, '#fff3a0');
    ell(g, 7.7, -4.4, 0.9, 1, '#3a1200'); ell(g, 7.7, 4.4, 0.9, 1, '#3a1200');
    if (f) glow(g, 9, '#ff3b3b', 0.9);
    ell(g, -9, -9, 3, 3, f ? '#ffd0c0' : '#ff3b3b', '#5a0a0a', 1.4);
    ell(g, -3, -6, 2.2, 2.2, 'rgba(255,235,200,0.5)');
  }

  function drawSpore(g, f) {
    glow(g, 30, '#6dff6a', 0.36);
    const k = f ? 1.06 : 0.95;
    [[0, -18], [16, 9], [-16, 8]].forEach(function (p) {
      g.save(); g.translate(p[0] * (f ? 1.08 : 0.94), p[1] * (f ? 1.08 : 0.94));
      ell(g, 0, 0, 2.6, 2.6, '#d4ff9a'); g.restore();
    });
    const gr = g.createRadialGradient(-4, -4, 2, 0, 0, 16);
    gr.addColorStop(0, '#d2ff96'); gr.addColorStop(0.5, '#44c255'); gr.addColorStop(1, '#17602a');
    g.save(); g.scale(k, 2 - k);
    ell(g, 0, 0, 15, 13, gr, '#0c3315', 2.2);
    g.restore();
    ell(g, -6, 5, 3.4, 2.8, 'rgba(10,60,20,0.5)');
    ell(g, 5, -6, 2.6, 2.2, 'rgba(10,60,20,0.5)');
    ell(g, 4, 6, 2, 1.8, 'rgba(10,60,20,0.5)');
    glow(g, 12, '#eaffb0', 0.6);
    ell(g, 0, 0, 5.4 * k, 5.4 * k, 'rgba(225,255,150,0.85)', '#2f8a3a', 1.4);
    ell(g, 6, -2.4, 1.6, 1.6, '#123a1c'); ell(g, 6, 2.4, 1.6, 1.6, '#123a1c');
  }

  function drawSplitcube(g, f) {
    glow(g, 28, '#5fe8ff', 0.34);
    const gr = g.createLinearGradient(0, -14, 0, 14);
    gr.addColorStop(0, '#d4fcff'); gr.addColorStop(0.5, '#58d0ee'); gr.addColorStop(1, '#1f86b0');
    rr(g, -13, -13, 26, 26, 5); g.fillStyle = gr; g.fill(); g.strokeStyle = '#0b3a4f'; g.lineWidth = 2.2; g.stroke();
    g.strokeStyle = 'rgba(8,50,70,0.6)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(0, -13); g.lineTo(0, 13); g.moveTo(-13, 0); g.lineTo(13, 0); g.stroke();
    g.fillStyle = '#1d6f92';
    [[-13, -5], [-13, 5], [13, -5], [13, 5]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 1.5, 0, TAU); g.fill(); });
    const k = f ? 1.15 : 0.86;
    rr(g, -5.5 * k, -5.5 * k, 11 * k, 11 * k, 2); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#2a9fd6'; g.lineWidth = 1.2; g.stroke();
    ell(g, 0, 0, 2 * k, 2 * k, '#5fe8ff');
  }

  function drawWarper(g, f) {
    glow(g, 28, '#ff4fd0', 0.38);
    g.strokeStyle = f ? '#ffb8f0' : '#ff7ae0'; g.lineWidth = 3.4; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + (f ? 0.5 : 0); g.beginPath(); g.arc(0, 0, 16, a, a + 1.55); g.stroke(); }
    g.strokeStyle = 'rgba(255,170,240,0.6)'; g.lineWidth = 1.5; g.setLineDash([3, 3]);
    g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke(); g.setLineDash([]);
    glow(g, 11, '#ffffff', 0.6);
    ell(g, 0, 0, 4.6, 4.6, '#ffffff', '#ff3fc8', 1.8);
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + (f ? 1.0 : 0.2); const x = Math.cos(a) * 21, y = Math.sin(a) * 21;
      poly(g, [[x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4], [x + Math.cos(a + 2.2) * 2.6, y + Math.sin(a + 2.2) * 2.6], [x + Math.cos(a - 2.2) * 2.6, y + Math.sin(a - 2.2) * 2.6]], '#ffb0ec', '#7a1660', 1.2);
    }
  }

  function drawHealer(g, f) {
    glow(g, 28, '#5dff9a', 0.36);
    g.strokeStyle = f ? '#b8ffd0' : '#7dffb0'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(0, 0, 17, -0.5, 1.1); g.stroke(); g.beginPath(); g.arc(0, 0, 17, 2.5, 4.1); g.stroke();
    poly(g, [[-13, -4], [-21, -8], [-21, 8], [-13, 4]], '#1f8f5a', '#0b4027', 1.6);
    const gr = g.createLinearGradient(0, -12, 0, 12);
    gr.addColorStop(0, '#eafff0'); gr.addColorStop(0.5, '#5fe89a'); gr.addColorStop(1, '#1f9f62');
    poly(g, hexPts(12.5), gr, '#0b4027', 2.2);
    rr(g, -2.2, -7, 4.4, 14, 1.4); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#0b4027'; g.lineWidth = 1.3; g.stroke();
    rr(g, -7, -2.2, 14, 4.4, 1.4); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#0b4027'; g.lineWidth = 1.3; g.stroke();
    ell(g, 0, 0, 2.2, 2.2, '#7dffb0');
  }

  function drawCharger(g, f) {
    glow(g, 36, '#ff4a3a', 0.32);
    g.strokeStyle = '#0d0707'; g.lineWidth = 1.6; g.fillStyle = '#2a1d1d';
    rr(g, -24, -22 + (f ? 1.4 : -1.4), 46, 8, 3); g.fill(); g.stroke();
    rr(g, -24, 14 - (f ? 1.4 : -1.4), 46, 8, 3); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(140,110,110,0.5)'; g.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-18 + i * 9, -22 + (f ? 1.4 : -1.4)); g.lineTo(-18 + i * 9, -14 + (f ? 1.4 : -1.4)); g.stroke(); g.beginPath(); g.moveTo(-18 + i * 9, 14 - (f ? 1.4 : -1.4)); g.lineTo(-18 + i * 9, 22 - (f ? 1.4 : -1.4)); g.stroke(); }
    const gr = g.createLinearGradient(-20, 0, 28, 0);
    gr.addColorStop(0, '#c42a1e'); gr.addColorStop(0.6, '#f26a4f'); gr.addColorStop(1, '#ffb08f');
    poly(g, [[28, 0], [8, -17], [-20, -15], [-26, 0], [-20, 15], [8, 17]], gr, '#2e0705', 2.6);
    poly(g, [[29, 0], [17, -17], [11, -17], [19, 0], [11, 17], [17, 17]], '#ffe0d0', '#5a1408', 1.6);
    g.strokeStyle = 'rgba(60,10,5,0.6)'; g.lineWidth = 1.8;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-22, i * 5); g.lineTo(-12, i * 5); g.stroke(); }
    ell(g, 10, -7, 2.6, 1.9, '#fff3a0'); ell(g, 10, 7, 2.6, 1.9, '#fff3a0');
    ell(g, 10.8, -7, 1, 0.9, '#3a0a05'); ell(g, 10.8, 7, 1, 0.9, '#3a0a05');
    glow(g, 10, '#ff8a6a', 0.5);
  }

  function drawFrostshard(g, f) {
    glow(g, 27, '#8fe6ff', 0.42);
    g.save(); g.rotate(f ? 0.22 : -0.12);
    const gr = g.createLinearGradient(-18, 0, 22, 0);
    gr.addColorStop(0, '#2a86c4'); gr.addColorStop(0.6, '#7fd6f7'); gr.addColorStop(1, '#f4fcff');
    poly(g, [[-21, -4], [-12, -11], [0, -5], [-4, 0], [-18, 2]], '#bfefff', '#0e4566', 1.8);
    poly(g, [[-21, 4], [-12, 11], [0, 5], [-4, 0], [-18, -2]], '#9fe4ff', '#0e4566', 1.8);
    poly(g, [[23, 0], [8, -7.5], [-16, -4], [-21, 0], [-16, 4], [8, 7.5]], gr, '#0e4566', 2.1);
    g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(19, 0); g.lineTo(-14, 0); g.stroke();
    g.restore();
    glow(g, 9, '#ffffff', 0.8);
    ell(g, 2, 0, 3.2, 2.4, '#ffffff');
  }

  function drawSniper(g, f) {
    glow(g, 30, '#ff4a5a', 0.28);
    g.strokeStyle = '#c9d6e6'; g.lineWidth = 3.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(8, 0); g.lineTo(26, 0); g.stroke();
    const gr = g.createLinearGradient(-16, -13, 20, 13);
    gr.addColorStop(0, '#7c8a9c'); gr.addColorStop(1, '#1d2632');
    poly(g, [[20, 0], [-15, -13], [-7, 0], [-15, 13]], gr, '#0a0f16', 2.4);
    poly(g, [[12, 0], [-11, -9], [-5, 0], [-11, 9]], null, 'rgba(200,230,255,0.25)', 1.4);
    poly(g, [[-15, -13], [-22, -16], [-16, -6]], '#2b3644', '#0a0f16', 1.6);
    poly(g, [[-15, 13], [-22, 16], [-16, 6]], '#2b3644', '#0a0f16', 1.6);
    glow(g, 11, '#ff3b4a', 0.85);
    ell(g, 0, 0, 4.4, 4.4, '#1a0a0e', '#ff5a6a', 1.8);
    ell(g, 0.8, 0, 1.7 * (f ? 1.3 : 1), 1.7 * (f ? 1.3 : 1), f ? '#ffffff' : '#ff6070');
    if (f) { glow(g, 8, '#ff3b4a', 0.8); ell(g, 25, 0, 2.4, 2.4, '#ffd0d4'); }
  }

  function drawTreasure(g, f) {
    glow(g, 27, '#ffd166', 0.42);
    g.strokeStyle = '#2a1600'; g.lineWidth = 2.4; g.lineCap = 'round';
    const st = f ? 2.4 : -2.4;
    g.beginPath(); g.moveTo(-8, 11); g.lineTo(-10 + st, 18); g.moveTo(8, 11); g.lineTo(10 + st, 18);
    g.moveTo(-8, -11); g.lineTo(-10 - st, -18); g.moveTo(8, -11); g.lineTo(10 - st, -18); g.stroke();
    const gr = g.createLinearGradient(0, -13, 0, 13);
    gr.addColorStop(0, '#fff2b8'); gr.addColorStop(0.5, '#ffcc45'); gr.addColorStop(1, '#c98411');
    rr(g, -14, -12, 28, 24, 6); g.fillStyle = gr; g.fill(); g.strokeStyle = '#6b3d00'; g.lineWidth = 2.2; g.stroke();
    g.strokeStyle = 'rgba(107,61,0,0.6)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-14, -4); g.lineTo(14, -4); g.stroke();
    ell(g, 3, 4, 5.2, 5.2, '#fff3c4', '#a86a00', 1.6);
    ell(g, 3, 4, 2.2, 2.2, '#ffcc45');
    ell(g, 4, -8, 1.7, 1.7, '#3a2200'); ell(g, 9, -8, 1.7, 1.7, '#3a2200');
    ell(g, -8, -8, 1.4, 1.4, 'rgba(255,255,255,0.8)');
    glow(g, 7, '#ffffff', 0.5);
  }

  /* ---------------- Build caches ---------------- */
  const SPR = { enemies: {}, bullets: {}, dots: {}, tintCache: {} };

  const enemyDefs = {
    beetle: { size: 68, r: 15, draw: drawBeetle },
    runner: { size: 50, r: 12, draw: drawRunner },
    tank: { size: 88, r: 23, draw: drawTank },
    drone: { size: 60, r: 15, draw: drawDrone },
    crawler: { size: 56, r: 13, draw: drawCrawler },
    shieldbot: { size: 84, r: 20, draw: drawShieldbot },
    bomber: { size: 62, r: 14, draw: drawBomber },
    spore: { size: 62, r: 15, draw: drawSpore },
    splitcube: { size: 62, r: 15, draw: drawSplitcube },
    warper: { size: 60, r: 14, draw: drawWarper },
    healer: { size: 60, r: 14, draw: drawHealer },
    charger: { size: 80, r: 19, draw: drawCharger },
    frostshard: { size: 56, r: 13, draw: drawFrostshard },
    sniper: { size: 64, r: 14, draw: drawSniper },
    treasure: { size: 58, r: 14, draw: drawTreasure },
    boss: { size: 190, r: 46, draw: drawBoss, ss: 2 }
  };
  Object.keys(enemyDefs).forEach(function (k) {
    const d = enemyDefs[k];
    const n0 = sprite(d.size, function (g) { d.draw(g, 0); }, d.ss || 2);
    const n1 = sprite(d.size, function (g) { d.draw(g, 1); }, d.ss || 2);
    SPR.enemies[k] = { n: [n0, n1], f: [whiteOf(n0), whiteOf(n1)], size: d.size, r: d.r };
  });

  SPR.bullets = {
    plasma: sprite(34, drawBolt),
    pellet: sprite(24, drawPellet),
    dragon: sprite(38, drawDragon),
    homing: sprite(28, drawHoming),
    missileShot: sprite(40, drawMissileShot),
    lob: sprite(22, drawLob),
    orb: sprite(30, drawOrb),
    boom: sprite(46, drawBoom),
    saw: sprite(62, drawSaw),
    sawBig: sprite(62, drawSawBig),
    minidrone: sprite(30, drawMiniDrone),
    box: sprite(56, drawBox),
    coin: sprite(30, drawCoin)
  };

  SPR.gems = {};
  const gemDefs = [
    ['g0', '#3dff9a', '#c9ffe2', '#12a864', 6.5],
    ['g1', '#3dff9a', '#c9ffe2', '#12a864', 9.5],
    ['g2', '#3dff9a', '#c9ffe2', '#12a864', 12.5],
    ['c0', '#3fe4ff', '#d2f8ff', '#0f8fc4', 6.5],
    ['c1', '#3fe4ff', '#d2f8ff', '#0f8fc4', 9.5],
    ['c2', '#3fe4ff', '#d2f8ff', '#0f8fc4', 12.5]
  ];
  gemDefs.forEach(function (d, i) {
    const c = makeGem(d[1], d[2], d[3], d[4]);
    SPR.gems['g' + (i % 3)] = SPR.gems['g' + (i % 3)] || c;
  });
  // explicit (avoid overwrite bug above)
  SPR.gems = {};
  gemDefs.forEach(function (d) {
    SPR.gems[d[0]] = makeGem(d[1], d[2], d[3], d[4]);
  });
  SPR.gemSize = {}; gemDefs.forEach(function (d) { SPR.gemSize[d[0]] = SPR.gems[d[0]].width / 2; });

  SPR.dot = function (color) {
    let c = SPR.dots[color];
    if (!c) {
      c = mk(64, 64);
      const g = c.getContext('2d');
      const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, hexA(color, 1));
      q.addColorStop(0.25, hexA(color, 0.75));
      q.addColorStop(0.55, hexA(color, 0.28));
      q.addColorStop(1, hexA(color, 0));
      g.fillStyle = q; g.fillRect(0, 0, 64, 64);
      SPR.dots[color] = c;
    }
    return c;
  };

  /* tinted variants (lazy, cached) */
  function tintCanvas(src, color, amt) {
    const c = mk(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    if (color && amt > 0) {
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = amt;
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    return c;
  }
  SPR.tinted = function (key, color, amt) {
    if (!color) return SPR.enemies[key];
    const ck = key + '|' + color + '|' + amt;
    if (SPR.tintCache[ck]) return SPR.tintCache[ck];
    const base = SPR.enemies[key];
    const n0 = tintCanvas(base.n[0], color, amt), n1 = tintCanvas(base.n[1], color, amt);
    const out = { n: [n0, n1], f: [whiteOf(n0), whiteOf(n1)], size: base.size, r: base.r };
    SPR.tintCache[ck] = out;
    return out;
  };

  SPR.hexA = hexA;
  SPR.TAU = TAU;
  SPR.hexPts = hexPts;
  global.SPR = SPR;
})(window);
