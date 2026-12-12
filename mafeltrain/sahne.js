// Açılış sahnesi (silah sesi + kararma) ve sayfa animasyonları
(() => {
  window.SAHNE = true;
  const $ = s => document.querySelector(s);
  const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sahne = $('#acilis');
  let ses = null;          // yalnızca kullanıcı tıklarsa açılır (tarayıcı kuralı)
  let zamanlar = [];
  const sonra = (ms, is) => zamanlar.push(setTimeout(is, ms));
  const temizle = () => { zamanlar.forEach(clearTimeout); zamanlar = []; };

  /* ---------- sesler (dosya gerektirmez) ---------- */
  function sesAc() {
    try {
      ses = ses || new (window.AudioContext || window.webkitAudioContext)();
      ses.resume();
    } catch { ses = null; }
  }
  function gurultu(sure, frekans, guc, gecikme = 0, tur = 'lowpass') {
    const t = ses.currentTime + gecikme;
    const tampon = ses.createBuffer(1, Math.ceil(ses.sampleRate * sure), ses.sampleRate);
    const v = tampon.getChannelData(0);
    for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
    const k = ses.createBufferSource(), f = ses.createBiquadFilter(), g = ses.createGain();
    k.buffer = tampon;
    f.type = tur;
    f.frequency.setValueAtTime(frekans, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, frekans / 12), t + sure);
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + sure);
    k.connect(f).connect(g).connect(ses.destination);
    k.start(t);
  }
  function silahSesi(guc = 1) {
    if (!ses) return;
    gurultu(0.22, 9000, 0.9 * guc);        // patlama
    gurultu(0.7, 1400, 0.6 * guc);         // gövde
    gurultu(1.4, 700, 0.18 * guc, 0.12);   // yankı
    const t = ses.currentTime, o = ses.createOscillator(), g = ses.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(35, t + 0.3);
    g.gain.setValueAtTime(0.9 * guc, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(g).connect(ses.destination);
    o.start(t);
    o.stop(t + 0.42);
  }
  function horozSesi() {
    if (!ses) return;
    gurultu(0.035, 5000, 0.35, 0, 'highpass');
    gurultu(0.045, 3500, 0.45, 0.17, 'highpass');
  }

  window.Ses = { ac: sesAc, ates: silahSesi, horoz: horozSesi };

  /* ---------- kırık cam / kurşun deliği ---------- */
  function delikCiz() {
    const r = (a, b) => a + Math.random() * (b - a);
    const nokta = (a, u) => `${(Math.cos(a) * u).toFixed(1)},${(Math.sin(a) * u).toFixed(1)}`;
    const kollar = Array.from({ length: 13 }, (_, i) => {
      const a = i / 13 * Math.PI * 2 + r(-0.2, 0.2), uz = r(90, 195);
      return { a, uz, yol: `M0,0 L${nokta(a + r(-.1, .1), uz * .35)} L${nokta(a + r(-.1, .1), uz * .68)} L${nokta(a, uz)}` };
    });
    const halka = u => 'M' + kollar.map(k => nokta(k.a, u * r(.8, 1.2))).join(' L') + ' Z';
    return `<svg viewBox="-200 -200 400 400" fill="none" stroke="#efe8da" stroke-linejoin="round">
      <g stroke-width="1.6" opacity=".85">${kollar.map(k => `<path d="${k.yol}"/>`).join('')}</g>
      <g stroke-width="1" opacity=".55"><path d="${halka(40)}"/><path d="${halka(78)}"/></g>
      <circle r="20" fill="#000" stroke="#b9b0a2" stroke-width="4"/></svg>`;
  }

  /* ---------- açılış: siyah perde ve logo ---------- */
  let bitti = false, tur = 0;
  const logo = $('#acLogo');
  function siteyiGoster() {
    document.body.classList.remove('acilis-aktif');
    document.body.classList.add('acilis-hazir');
  }
  function kapat() {
    temizle();
    tur++;
    bitti = true;
    sahne.hidden = true;
    siteyiGoster();
  }
  function perdeAc() {
    if (sahne.classList.contains('ac')) return;
    temizle();
    sahne.classList.add('ac');
    siteyiGoster();
    sonra(1900, kapat);
  }

  async function oynat() {
    temizle();
    const benim = ++tur;
    bitti = false;
    scrollTo({ top: 0, behavior: 'instant' });
    sahne.classList.remove('ac');
    logo.classList.remove('gel');
    logo.hidden = true;
    sahne.hidden = false;
    document.body.classList.add('acilis-aktif');
    document.body.classList.remove('acilis-hazir');

    let kayit = '';
    try { kayit = localStorage.getItem('mt27-logo') || ''; } catch {}
    // ilk ziyarette logo sunucudan gelene kadar en fazla 2,5 sn beklenir
    if (!kayit) await Promise.race([window.ayarHazir, new Promise(s => setTimeout(s, 2500))]);
    const src = kayit || window.siteLogo?.() || '';
    if (src) {
      logo.src = src;
      try { await logo.decode(); } catch {}
    }
    if (benim !== tur) return;
    if (src) { logo.hidden = false; logo.classList.add('gel'); }
    sonra(src ? 2000 : 500, perdeAc);
  }

  sahne.addEventListener('click', perdeAc);       // dokunan beklemeden açar
  $('#acTekrar').addEventListener('click', e => { e.stopPropagation(); oynat(); });

  /* ---------- başlığı harflere böl ---------- */
  const h1 = $('h1');
  if (h1) {
    const metin = h1.textContent.trim();
    h1.setAttribute('aria-label', metin);
    h1.replaceChildren(...[...metin].map((harf, i) => {
      const s = document.createElement('span');
      s.className = 'harf';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = harf;
      s.style.setProperty('--i', i);
      return s;
    }));
  }

  // açılış oturumda bir kez oynar; "Açılışı tekrar izle" her zaman çalışır
  let goruldu = false;
  try { goruldu = !!sessionStorage.getItem('mt27-acilis'); sessionStorage.setItem('mt27-acilis', '1'); } catch {}

  if (azalt || goruldu || location.hash === '#admin') kapat();
  else oynat();

  if (azalt) return;

  /* ---------- kaydırdıkça bölümler canlanır ---------- */
  document.documentElement.classList.add('sahneli');
  const gozcu = new IntersectionObserver(liste => liste.forEach(x => {
    if (x.isIntersecting) { x.target.classList.add('gor'); gozcu.unobserve(x.target); }
  }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.bolum').forEach(b => gozcu.observe(b));

  /* ---------- boş yere tıklayınca kurşun izi ---------- */
  addEventListener('click', e => {
    if (!bitti || e.target.closest('a,button,input,select,textarea,label,dialog,form,.dosya,.kart,.takvim,.sokak,#acilis')) return;
    const iz = document.createElement('div');
    iz.className = 'iz';
    iz.style.left = e.clientX + 'px';
    iz.style.top = e.clientY + 'px';
    iz.innerHTML = delikCiz();
    document.body.append(iz);
    silahSesi(0.25);
    setTimeout(() => iz.remove(), 2600);
  });

  /* ---------- dökülen gül yaprakları ---------- */
  const tuval = $('#gf-yaprak');
  if (!tuval) return;
  const ctx = tuval.getContext('2d');
  const boyut = () => { tuval.width = innerWidth; tuval.height = innerHeight; };
  boyut();
  addEventListener('resize', boyut);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const yapraklar = Array.from({ length: innerWidth < 700 ? 6 : 12 }, () => ({
    x: rnd(0, innerWidth), y: rnd(-innerHeight, innerHeight), s: rnd(6, 12), v: rnd(0.35, 0.9), a: rnd(0, 6), d: rnd(0.008, 0.025)
  }));
  (function ciz() {
    ctx.clearRect(0, 0, tuval.width, tuval.height);
    yapraklar.forEach(p => {
      p.y += p.v;
      p.a += p.d;
      p.x += Math.sin(p.a) * 0.6;
      if (p.y > tuval.height + 20) { p.y = -20; p.x = rnd(0, tuval.width); }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.scale(Math.cos(p.a * 2), 1);
      ctx.fillStyle = 'rgba(176,36,48,0.6)';
      ctx.beginPath();
      ctx.moveTo(0, p.s);
      ctx.bezierCurveTo(-p.s * 1.2, p.s * 0.2, -p.s * 0.8, -p.s, 0, -p.s * 0.5);
      ctx.bezierCurveTo(p.s * 0.8, -p.s, p.s * 1.2, p.s * 0.2, 0, p.s);
      ctx.fill();
      ctx.restore();
    });
    requestAnimationFrame(ciz);
  })();
})();
