// Güle basınca mayın tarlası. Telefon: dokun = aç, basılı tut = gül dik.
(() => {
  const pencere = document.querySelector('#mayinModal');
  const tahta = pencere.querySelector('.mayin-tahta');
  const [kalanY, sureY] = pencere.querySelectorAll('.mayin-ust b');
  const yuz = pencere.querySelector('.mayin-yuz'), mod = pencere.querySelector('.mayin-mod'), mesaj = pencere.querySelector('.mayin-mesaj');
  const SUTUN = 8, SATIR = 10, MAYIN = 10;
  let h = [], basladi, bitti, gulModu = false, sure = 0, saat = 0, basili = 0, uzun = false;

  const komsu = i => {
    const x = i % SUTUN, y = i / SUTUN | 0, n = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = y + dy;
      if ((dx || dy) && a >= 0 && a < SUTUN && b >= 0 && b < SATIR) n.push(b * SUTUN + a);
    }
    return n;
  };
  const say = () => { kalanY.textContent = MAYIN - h.filter(c => c.gul).length; sureY.textContent = sure; };

  function kur() {
    clearInterval(saat);
    sure = 0; basladi = bitti = false; yuz.textContent = '🎩'; mesaj.textContent = '';
    h = Array.from({ length: SUTUN * SATIR }, () => {
      const d = document.createElement('button');
      d.type = 'button';
      d.setAttribute('aria-label', 'Kapalı kare');
      return { d, mayin: false, acik: false, gul: false };
    });
    tahta.replaceChildren(...h.map(c => c.d));
    say();
  }

  // ilk dokunulan kare ve çevresi her zaman güvenli
  function dose(ilk) {
    const yasak = new Set([ilk, ...komsu(ilk)]);
    let n = 0;
    while (n < MAYIN) {
      const i = Math.random() * h.length | 0;
      if (!h[i].mayin && !yasak.has(i)) { h[i].mayin = true; n++; }
    }
    basladi = true;
    saat = setInterval(() => { if (!pencere.open) return; sure++; say(); }, 1000);
  }

  function gulDik(i) {
    const c = h[i];
    if (bitti || c.acik) return;
    c.gul = !c.gul;
    c.d.textContent = c.gul ? '🌹' : '';
    c.d.setAttribute('aria-label', c.gul ? 'Güllü kare' : 'Kapalı kare');
    navigator.vibrate?.(30);
    say();
  }

  function bitir(kazandi) {
    bitti = true;
    clearInterval(saat);
    yuz.textContent = kazandi ? '🥂' : '💀';
    if (kazandi) {
      let rekor = 0;
      try {
        rekor = Number(localStorage.getItem('mt27-mayin')) || 0;
        if (!rekor || sure < rekor) localStorage.setItem('mt27-mayin', rekor = sure || 1);
      } catch {}
      mesaj.textContent = sure + ' sn' + (rekor ? ' · rekor ' + rekor + ' sn' : '');
    } else {
      window.Ses?.ac(); window.Ses?.ates(0.6);
      h.forEach(c => { if (c.mayin) { c.d.textContent = '💣'; c.d.classList.add('patladi'); } });
      tahta.classList.remove('salla'); void tahta.offsetWidth; tahta.classList.add('salla');
    }
  }

  function ac(i) {
    if (bitti || h[i].gul) return;
    if (!basladi) dose(i);
    // açık sayıya dokununca, gülleri tamamsa çevresi açılır
    if (h[i].acik) {
      const n = komsu(i);
      if (n.filter(j => h[j].gul).length === n.filter(j => h[j].mayin).length) n.filter(j => !h[j].acik && !h[j].gul).forEach(ac);
      return;
    }
    const c = h[i];
    if (c.mayin) return bitir(false);
    const yigin = [i];
    while (yigin.length) {
      const j = yigin.pop(), k = h[j];
      if (k.acik || k.gul) continue;
      const n = komsu(j), m = n.filter(a => h[a].mayin).length;
      k.acik = true;
      k.d.className = 'acik s' + m;
      k.d.textContent = m || '';
      k.d.setAttribute('aria-label', m ? m + ' mayın komşu' : 'Boş kare');
      if (!m) yigin.push(...n);
    }
    if (h.every(k => k.mayin || k.acik)) bitir(true);
  }

  const sira = e => h.findIndex(c => c.d === e.target.closest('button'));
  tahta.addEventListener('pointerdown', e => {
    const i = sira(e);
    uzun = false;
    clearTimeout(basili);
    if (i >= 0 && e.button === 0) basili = setTimeout(() => { uzun = true; gulDik(i); }, 380);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => tahta.addEventListener(t, () => clearTimeout(basili)));
  tahta.addEventListener('click', e => {
    const i = sira(e);
    if (i < 0 || uzun) { uzun = false; return; }
    gulModu && !h[i].acik ? gulDik(i) : ac(i);
  });
  tahta.addEventListener('contextmenu', e => {        // sağ tık (telefonda basılı tutma zaten dikti)
    e.preventDefault();
    const i = sira(e);
    if (i >= 0 && !uzun && e.pointerType !== 'touch') { clearTimeout(basili); gulDik(i); }
  });

  yuz.onclick = kur;
  mod.onclick = () => {
    gulModu = !gulModu;
    mod.textContent = gulModu ? '🌹 Gül dik' : '⛏️ Kare aç';
    mod.setAttribute('aria-pressed', gulModu);
  };

  // yakalama aşamasında: gülün eski oyunu yerine mayın tarlası açılır
  document.addEventListener('click', e => {
    if (!e.target.closest('#yilanTetik')) return;
    e.stopPropagation();
    if (!h.length || bitti) kur();
    pencere.showModal();
  }, true);
})();
