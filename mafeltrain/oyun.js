// Sokaktaki arabalar: birini vurunca gizli atış oyunu başlar. Her şey elle çizilmiş gibi canvas'a çizilir.
(() => {
  const alan = document.querySelector('#sokak');
  if (!alan) return;
  const tuval = alan.querySelector('canvas'), x = tuval.getContext('2d');
  const son = alan.querySelector('.oyun-son'), cik = alan.querySelector('.oyun-cik');
  const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const KEMIK = '#ece3cf', PIRINC = '#d9b878', KIRMIZI = '#b8303b', MUREKKEP = '#0d0908';
  const SURE = 40;
  let W = 0, H = 0, mod = 'bos', arabalar = [], parcalar = [], izler = [];
  let skor = 0, rekor = 0, mermi = 6, dolum = 0, kalan = SURE, dogum = 0, gorunur = false, kare = 0, once = 0, sars = 0;
  try { rekor = Number(localStorage.getItem('mt27-atis')) || 0; } catch {}

  function boyut() {
    const o = Math.min(2, devicePixelRatio || 1);
    W = alan.clientWidth; H = alan.clientHeight;
    tuval.width = W * o; tuval.height = H * o;
    x.setTransform(o, 0, 0, o, 0, 0);
  }
  new ResizeObserver(boyut).observe(alan);

  /* ---------- titreyen el çizgisi ---------- */
  let tohum = 1, adim = 0;
  const titre = () => { tohum = (tohum * 16807) % 2147483647; return (tohum / 2147483647 - 0.5) * 1.8; };
  function yol(n, kapali) {
    x.beginPath();
    x.moveTo(n[0][0] + titre(), n[0][1] + titre());
    const uc = kapali ? n.length + 1 : n.length;
    for (let i = 1; i < uc; i++) {
      const [ax, ay] = n[i - 1], [bx, by] = n[i % n.length];
      x.quadraticCurveTo((ax + bx) / 2 + titre() * 1.6, (ay + by) / 2 + titre() * 1.6, bx + titre(), by + titre());
    }
  }
  function sekil(n, dolgu, cizgi = PIRINC, kalin = 2) {
    yol(n, true); x.fillStyle = dolgu; x.fill();
    x.lineWidth = kalin; x.strokeStyle = cizgi; x.stroke();
    yol(n, true); x.lineWidth = 0.7; x.globalAlpha *= 0.5; x.stroke(); x.globalAlpha /= 0.5;
  }
  function cizgi(n, renk = PIRINC, kalin = 2) { yol(n); x.strokeStyle = renk; x.lineWidth = kalin; x.lineCap = 'round'; x.stroke(); }
  const daire = (cx, cy, r, n = 11) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * Math.PI * 2) * r, cy + Math.sin(i / n * Math.PI * 2) * r]);

  /* ---------- arabalar (merkez: tekerleklerin ortası) ---------- */
  const TUR = {
    sedan: { boya: '#1d1411', puan: 1 },
    bordo: { boya: '#4d1218', puan: 2 },
    cicek: { boya: '#d8ccae', puan: -3 }          // çiçekçi: vurma!
  };
  function teker(cx, cy, don) {
    sekil(daire(cx, cy, 15), MUREKKEP, PIRINC, 2.5);
    sekil(daire(cx, cy, 6, 8), '#2a1d17', KEMIK, 1);
    for (let i = 0; i < 4; i++) {
      const a = don + i * Math.PI / 4;
      cizgi([[cx - Math.cos(a) * 12, cy - Math.sin(a) * 12], [cx + Math.cos(a) * 12, cy + Math.sin(a) * 12]], PIRINC, 0.8);
    }
  }
  function arabaCiz(a) {
    x.save();
    x.translate(a.x, a.y);
    x.rotate(a.aci);
    x.scale(a.olcek * a.yon, a.olcek);
    tohum = a.no * 97 + adim + 1;
    const t = TUR[a.tur];
    if (a.tur === 'cicek') {
      sekil([[-78, -4], [-80, -66], [18, -66], [20, -4]], t.boya, MUREKKEP);
      sekil([[20, -4], [20, -46], [46, -46], [58, -28], [80, -22], [82, -4]], t.boya, MUREKKEP);
      sekil([[26, -40], [43, -40], [52, -27], [26, -27]], '#3a2c22', MUREKKEP, 1.5);
      [[-52, -36], [-30, -44], [-8, -34]].forEach(([gx, gy]) => {
        cizgi([[gx, gy], [gx - 3, gy + 22]], '#3f5a32', 2);
        sekil(daire(gx, gy, 9, 9), KIRMIZI, MUREKKEP, 1);
        cizgi([[gx - 4, gy - 1], [gx + 1, gy - 4], [gx + 3, gy + 2], [gx - 1, gy + 1]], MUREKKEP, 1);
      });
    } else {
      sekil([[-86, -6], [-84, -26], [-58, -34], [-42, -60], [-4, -64], [24, -60], [38, -36], [74, -31], [88, -16], [86, -4]], t.boya);
      sekil([[-36, -36], [-26, -54], [-7, -56], [-7, -36]], '#8a744d', MUREKKEP, 1.5);
      sekil([[0, -36], [0, -56], [19, -54], [30, -36]], '#8a744d', MUREKKEP, 1.5);
      cizgi([[-4, -31], [-4, -8]], PIRINC, 1);
      cizgi([[6, -26], [14, -26]], KEMIK, 2);
      for (let i = 0; i < 4; i++) cizgi([[50 + i * 6, -26], [47 + i * 6, -14]], PIRINC, 1);
    }
    sekil(daire(84, -20, 5, 8), '#ffe7a8', MUREKKEP, 1);
    cizgi([[-44, -4], [44, -4]], PIRINC, 4);
    if (a.teker) { teker(-55, 0, a.don); teker(56, 0, a.don); }
    x.restore();
  }

  let sayac = 0;
  function araba(tur, yon, serit, hiz) {
    const olcek = (serit ? 1 : 0.76) * (W < 600 ? 0.72 : 1);
    const yer = mod === 'bos' ? H - 18 : serit ? H - 58 : H - 142;
    return { no: ++sayac, tur, yon, serit, hiz, olcek, x: yon > 0 ? -100 : W + 100, y: yer, yer, aci: 0, don: 0, vuruldu: false, teker: true, vx: 0, vy: 0, va: 0 };
  }

  /* ---------- efektler ---------- */
  function sac(px, py, renk, n, guc, tur = 'kivilcim') {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.3), h = rnd(guc * 0.3, guc);
      parcalar.push({ tur, x: px, y: py, vx: Math.cos(a) * h, vy: Math.sin(a) * h - (tur === 'duman' ? 1 : 2), o: 1, r: rnd(2, 5), renk });
    }
  }

  function vur(a, px, py) {
    a.vuruldu = true;
    a.vx = a.yon * a.hiz * 0.4 + rnd(-1.5, 1.5);
    a.vy = -rnd(6, 9);
    a.va = rnd(0.07, 0.15) * (px > a.x ? 1 : -1);
    if (a.teker) {
      a.teker = false;
      [-55, 56].forEach(dx => parcalar.push({ tur: 'teker', x: a.x + dx * a.olcek, y: a.y, vx: rnd(-4, 4), vy: -rnd(3, 8), o: 1, r: a.olcek, don: 0 }));
    }
    sac(px, py, '#ffd36b', 16, 7);
    sac(px, py, '#cfc6b8', 9, 1.6, 'duman');
    if (a.tur === 'cicek') sac(a.x, a.y - 30, KIRMIZI, 22, 5, 'yaprak');
    sars = 10;
  }

  function ates(px, py) {
    if (mod === 'oyun') {
      // silindire (sol alt) dokunmak doldurur
      if (dolum) return;
      if (px < 90 && py < 90) return doldur();
      if (!mermi) { window.Ses?.horoz(); return doldur(); }
      mermi--;
    }
    window.Ses?.ac();
    window.Ses?.ates(0.4);
    const hedef = [...arabalar].reverse().sort((a, b) => b.serit - a.serit).find(a =>
      !a.vuruldu && Math.abs(px - a.x) < 92 * a.olcek && py > a.y - 72 * a.olcek && py < a.y + 20 * a.olcek);
    izler.push({ x: px, y: py, o: 1 });
    if (hedef) {
      vur(hedef, px, py);
      if (mod === 'oyun') {
        const p = TUR[hedef.tur].puan;
        skor = Math.max(0, skor + p);
        parcalar.push({ tur: 'puan', x: px, y: py - 20, vx: 0, vy: -1, o: 1, yazi: (p > 0 ? '+' : '') + p, renk: p > 0 ? PIRINC : KIRMIZI });
      } else if (mod === 'bos') {
        mod = 'geciyor';
        setTimeout(basla, azalt ? 0 : 900);
      }
    }
    if (mod === 'oyun' && !mermi) setTimeout(doldur, 350);
  }
  function doldur() { if (!dolum && mermi < 6 && mod === 'oyun') { dolum = 1; window.Ses?.horoz(); } }

  function basla() {
    mod = 'oyun';
    alan.classList.add('oyunda');
    boyut();
    skor = 0; mermi = 6; dolum = 0; kalan = SURE; dogum = 0;
    arabalar = []; parcalar = []; izler = [];
    son.hidden = true;
    cik.hidden = false;
    tuval.focus({ preventScroll: true });
    alan.scrollIntoView({ block: 'center', behavior: azalt ? 'auto' : 'smooth' });
  }
  function bitir() {
    mod = 'son';
    if (skor > rekor) { rekor = skor; try { localStorage.setItem('mt27-atis', rekor); } catch {} }
    son.querySelector('b').textContent = skor;
    son.querySelector('small').textContent = 'rekor ' + rekor;
    son.hidden = false;
  }
  function kapat() {
    mod = 'bos';
    alan.classList.remove('oyunda');
    boyut();
    arabalar = []; parcalar = []; izler = [];
    son.hidden = true; cik.hidden = true;
  }

  tuval.addEventListener('pointerdown', e => {
    if (mod === 'son') return;
    const r = tuval.getBoundingClientRect();
    ates(e.clientX - r.left, e.clientY - r.top);
  });
  tuval.addEventListener('keydown', e => {
    if (e.key === 'r' || e.key === 'R') doldur();
    else if (e.key === 'Escape') kapat();
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const a = arabalar.find(a => !a.vuruldu && a.x > 0 && a.x < W);
      if (a && mod !== 'son') ates(a.x, a.y - 20);
    }
  });
  son.querySelector('button').onclick = basla;
  cik.onclick = kapat;

  /* ---------- arayüz çizimleri ---------- */
  function silindir() {
    tohum = adim + 5;
    x.save();
    x.translate(46, 46);
    x.rotate((6 - mermi) * Math.PI / 3);
    sekil(daire(0, 0, 32, 14), '#2a1d17', PIRINC, 2.5);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 - Math.PI / 2;
      sekil(daire(Math.cos(a) * 19, Math.sin(a) * 19, 8, 8), i < mermi ? PIRINC : MUREKKEP, KEMIK, 1);
    }
    x.restore();
  }
  // skor: tebeşir çetelesi
  function cetele(n, sx, sy) {
    tohum = 31;
    for (let i = 0; i < Math.min(n, 60); i++) {
      const g = Math.floor(i / 5), k = i % 5;
      const sira = Math.floor(g / (W < 600 ? 4 : 8)), bas = sx - (g % (W < 600 ? 4 : 8)) * 36 - 30, y = sy + sira * 30;
      if (k < 4) cizgi([[bas + k * 7, y], [bas + k * 7 - 2, y + 22]], KEMIK, 2.5);
      else cizgi([[bas - 5, y + 16], [bas + 28, y + 5]], KIRMIZI, 3);
    }
  }
  // süre: yanan fitil
  function fitil() {
    tohum = adim + 9;
    const u = 16 + (W - 32) * Math.max(0, kalan / SURE);
    const n = []; for (let px = 16; px < u; px += 30) n.push([px, H - 10 + Math.sin(px / 40) * 2]);
    n.push([u, H - 10]);
    if (n.length > 1) cizgi(n, '#a8977a', 3);
    for (let i = 0; i < 5; i++) cizgi([[u, H - 10], [u + rnd(-10, 10), H - 10 + rnd(-12, 6)]], i % 2 ? '#ffd36b' : KIRMIZI, 1.5);
  }

  function sokakCiz() {
    tohum = 11 + adim % 2;
    const yerler = mod === 'bos' || mod === 'geciyor' ? [H - 3] : [H - 125, H - 40];
    yerler.forEach(y => {
      const n = []; for (let px = -10; px < W + 40; px += 46) n.push([px, y]);
      cizgi(n, 'rgba(216,185,120,0.45)', 2);
    });
    // sokak lambaları
    for (let px = W * 0.12; px < W; px += Math.max(300, W * 0.36)) {
      const taban = yerler[0], boy = mod === 'oyun' || mod === 'son' ? 130 : 84;
      cizgi([[px, taban], [px, taban - boy], [px + 16, taban - boy - 6]], 'rgba(216,185,120,0.55)', 2.5);
      x.fillStyle = 'rgba(255,225,150,0.06)';
      x.beginPath(); x.moveTo(px + 18, taban - boy - 2); x.lineTo(px - 22, taban); x.lineTo(px + 62, taban); x.fill();
      sekil(daire(px + 18, taban - boy - 3, 5, 8), '#ffe7a8', PIRINC, 1);
    }
  }

  /* ---------- döngü ---------- */
  function ciz(t) {
    kare = requestAnimationFrame(ciz);
    const dt = Math.min(3, (t - once) / 16.7 || 1);
    once = t;
    adim = azalt ? 0 : Math.floor(t / 140) % 3 * 13;   // çizgiler saniyede ~7 kez "kaynar"

    if (mod === 'oyun') {
      kalan -= dt / 60;
      dogum -= dt / 60;
      const zorluk = 1 - kalan / SURE;
      if (dogum <= 0) {
        dogum = rnd(0.55, 1.15) - zorluk * 0.3;
        const sans = Math.random(), tur = sans < 0.14 ? 'cicek' : sans < 0.34 ? 'bordo' : 'sedan';
        const serit = Math.random() < 0.5 ? 0 : 1;
        arabalar.push(araba(tur, serit ? 1 : -1, serit, (rnd(2.4, 3.6) + zorluk * 2.6) * (tur === 'bordo' ? 1.5 : 1) * (W < 600 ? 0.65 : 1)));
      }
      if (dolum) { dolum += dt; if (dolum > 45) { mermi = 6; dolum = 0; window.Ses?.horoz(); } }
      if (kalan <= 0) bitir();
    } else if (mod === 'bos' && !arabalar.length) {
      arabalar.push(araba(Math.random() < 0.3 ? 'bordo' : 'sedan', 1, 1, W < 600 ? 1.2 : 1.8));
      if (azalt) arabalar[0].x = W / 2;
    }

    x.clearRect(0, 0, W, H);
    x.save();
    if (sars > 0.3 && !azalt) { x.translate(rnd(-sars, sars) / 2, rnd(-sars, sars) / 2); sars *= 0.85; }
    sokakCiz();

    arabalar.sort((a, b) => a.serit - b.serit);
    arabalar = arabalar.filter(a => {
      if (a.vuruldu) {
        a.vy += 0.45 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.aci += a.va * dt;
      } else if (!azalt || mod === 'oyun') {
        a.x += a.yon * a.hiz * dt; a.don += a.hiz * 0.08 * dt;
        a.y = a.yer + Math.sin(a.x / 17) * 1.2;
        if (Math.random() < 0.08) parcalar.push({ tur: 'duman', x: a.x - a.yon * 90 * a.olcek, y: a.y - 8, vx: -a.yon * 0.6, vy: -0.3, o: 0.5, r: 3, renk: '#cfc6b8' });
      }
      arabaCiz(a);
      return a.y < H + 120 && a.x > -160 && a.x < W + 160;
    });

    parcalar = parcalar.filter(p => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      x.save();
      if (p.tur === 'duman') { p.r += 0.35 * dt; p.o -= 0.018 * dt; x.globalAlpha = Math.max(0, p.o) * 0.35; tohum = 7 + adim; sekil(daire(p.x, p.y, p.r, 9), p.renk, p.renk, 1); }
      else if (p.tur === 'teker') { p.vy += 0.4 * dt; p.don += p.vx * 0.06 * dt; tohum = 3 + adim; x.translate(p.x, p.y); x.scale(p.r, p.r); teker(0, 0, p.don); }
      else if (p.tur === 'puan') { p.o -= 0.018 * dt; x.globalAlpha = Math.max(0, p.o); x.fillStyle = p.renk; x.font = "700 34px 'Caveat', cursive"; x.textAlign = 'center'; x.fillText(p.yazi, p.x, p.y); }
      else {
        p.vy += (p.tur === 'yaprak' ? 0.09 : 0.3) * dt; p.o -= 0.022 * dt;
        x.globalAlpha = Math.max(0, p.o); x.fillStyle = x.strokeStyle = p.renk;
        if (p.tur === 'yaprak') { x.beginPath(); x.ellipse(p.x, p.y, p.r, p.r * 0.5, p.x / 9, 0, 7); x.fill(); }
        else { x.lineWidth = 2; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); x.stroke(); }
      }
      x.restore();
      return p.o > 0 && p.y < H + 60;
    });

    // kurşun delikleri
    izler = izler.filter(i => {
      i.o -= 0.012 * dt;
      x.save(); x.globalAlpha = Math.max(0, i.o); tohum = Math.round(i.x) + 1;
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i.x; cizgi([[i.x, i.y], [i.x + Math.cos(a) * 14, i.y + Math.sin(a) * 14]], KEMIK, 1); }
      sekil(daire(i.x, i.y, 4, 7), '#000', KEMIK, 1);
      x.restore();
      return i.o > 0;
    });
    x.restore();

    if (mod === 'oyun' || mod === 'son') { silindir(); cetele(skor, W - 16, 58); fitil(); }
  }

  new IntersectionObserver(([g]) => {
    gorunur = g.isIntersecting;
    cancelAnimationFrame(kare);
    if (gorunur) { once = performance.now(); kare = requestAnimationFrame(ciz); }
  }).observe(alan);

  window.Atis = { durum: () => ({ mod, skor, mermi, arabalar: arabalar.filter(a => !a.vuruldu).map(a => ({ x: a.x, y: a.y, tur: a.tur })) }) };
})();
