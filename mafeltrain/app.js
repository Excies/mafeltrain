const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

// Metinler güvenli şekilde textContent ile yazılır
function el(tag, ozellik = {}, ...cocuk) {
  const e = Object.assign(document.createElement(tag), ozellik);
  e.append(...cocuk.filter(c => c != null && c !== false));
  return e;
}

let bildirimT;
function bildir(m) {
  const b = $('#bildirim');
  b.textContent = m;
  b.hidden = false;
  (document.querySelector('dialog[open]') || document.body).append(b);
  clearTimeout(bildirimT);
  bildirimT = setTimeout(() => b.hidden = true, 3500);
}

/* ---------- veri katmanı ---------- */
const A = window.AYAR || {};
const CANLI = !!(A.SUPABASE_URL && A.SUPABASE_KEY);

async function rpc(fn, govde = {}) {
  const h = { apikey: A.SUPABASE_KEY, 'Content-Type': 'application/json' };
  if (A.SUPABASE_KEY.startsWith('eyJ')) h.Authorization = 'Bearer ' + A.SUPABASE_KEY;
  const r = await fetch(A.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(govde)
  });
  const t = await r.text();
  if (!r.ok) throw new Error(t.includes('sifre_yanlis') ? 'Şifre yanlış.' : 'Sunucu hatası (' + r.status + ')');
  return t ? JSON.parse(t) : null;
}

// Şifre özeti config.js içindeki ADMIN_SHA256 ile değiştirilebilir (bkz. config.js)
const VARSAYILAN_OZET = 'fcbc9468c9eaf12758dfbbd2da9cffbb54bf007da3e3ba6e8a848c07864e6d74';
const DEMO_OZET = String(A.ADMIN_SHA256 || '').trim().toLowerCase() || VARSAYILAN_OZET;
const yerel = {
  oku() {
    try { return JSON.parse(localStorage.getItem('mt27')) || { k: [], d: [], a: { logo: '', muzik: '', arkaplan: '' } }; }
    catch { return this.bellek || { k: [], d: [], a: { logo: '', muzik: '', arkaplan: '' } }; }
  },
  yaz(v) {
    this.bellek = v;
    try { localStorage.setItem('mt27', JSON.stringify(v)); }
    catch { bildir('Tarayıcı hafızası dolu: büyük dosya yerine link kullan.'); }
  }
};

// Demo modunda logo/müzik/arka plan IndexedDB'de durur (localStorage'a sığmaz)
function ayarKutusu(deger) {
  return new Promise((tamam, hata) => {
    const ac = indexedDB.open('mt27', 1);
    ac.onupgradeneeded = () => ac.result.createObjectStore('a');
    ac.onerror = () => hata(new Error('Tarayıcı depolaması açılamadı.'));
    ac.onsuccess = () => {
      const is = ac.result.transaction('a', deger ? 'readwrite' : 'readonly');
      const istek = deger ? is.objectStore('a').put(deger, 'ayar') : is.objectStore('a').get('ayar');
      is.oncomplete = () => tamam(istek.result);
      is.onerror = is.onabort = () => hata(new Error('Ayarlar kaydedilemedi: dosya çok büyük olabilir.'));
    };
  });
}

let sifre = '';
// crypto.subtle yalnızca https, localhost ve file:// üzerinde vardır; http'de yedek hesaplayıcı kullanılır
function sha256Yedek(metin) {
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
  const b = new TextEncoder().encode(metin);
  const n = b.length;
  const toplam = (((n + 9 + 63) >> 6) << 6);
  const m = new Uint8Array(toplam);
  m.set(b);
  m[n] = 0x80;
  const dv = new DataView(m.buffer);
  dv.setUint32(toplam - 8, Math.floor((n * 8) / 4294967296));
  dv.setUint32(toplam - 4, (n * 8) >>> 0);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  const sag = (x, k) => (x >>> k) | (x << (32 - k));
  for (let i = 0; i < toplam; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = sag(w[t - 15], 7) ^ sag(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = sag(w[t - 2], 17) ^ sag(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = sag(e, 6) ^ sag(e, 11) ^ sag(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
      const S0 = sag(a, 2) ^ sag(a, 13) ^ sag(a, 22);
      const maj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
    }
    [a, bb, c, d, e, f, g, h].forEach((v, j) => { H[j] = (H[j] + v) >>> 0; });
  }
  return H.map(v => v.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(metin) {
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  return sha256Yedek(metin);
}

async function kontrol() {
  if (await sha256Hex(sifre) !== DEMO_OZET) throw new Error('Şifre yanlış.');
}

const DB = CANLI ? {
  komiteler: () => rpc('mt_komiteler'),
  dosya: id => rpc('mt_dosya', { p_id: id }),
  sorgu: no => rpc('mt_sorgu', { p_no: no }),
  liste: () => rpc('mt_liste', { p_sifre: sifre }),
  delegeKaydet: s => rpc('mt_delege_kaydet', { p_sifre: sifre, p_satirlar: s }),
  delegeSil: no => rpc('mt_delege_sil', { p_sifre: sifre, p_no: no }),
  komiteKaydet: k => rpc('mt_komite_kaydet', {
    p_sifre: sifre, p_id: k.id, p_ad: k.ad, p_konu: k.konu,
    p_guide: k.guide, p_link: k.link, p_dosya: k.dosya, p_dosya_adi: k.dosya_adi
  }),
  komiteSil: id => rpc('mt_komite_sil', { p_sifre: sifre, p_id: id }),
  ayarlar: async () => {
    try { return (await rpc('mt_ayarlar')) || { logo: '', muzik: '', arkaplan: '' }; }
    catch { return { logo: '', muzik: '', arkaplan: '' }; }
  },
  ayarKaydet: a => rpc('mt_ayar_kaydet', { p_sifre: sifre, p_logo: a.logo, p_muzik: a.muzik, p_arkaplan: a.arkaplan })
} : {
  async komiteler() { return yerel.oku().k; },
  async dosya(id) { return yerel.oku().k.find(k => k.id === id)?.dosya || ''; },
  async sorgu(no) { return yerel.oku().d.find(d => d.no === no) || null; },
  async liste() { await kontrol(); return yerel.oku().d; },
  async delegeKaydet(s) {
    await kontrol();
    const v = yerel.oku();
    s.forEach(x => { v.d = v.d.filter(d => d.no !== x.no); v.d.push(x); });
    yerel.yaz(v);
    return s.length;
  },
  async delegeSil(no) {
    await kontrol();
    const v = yerel.oku();
    v.d = v.d.filter(d => d.no !== no);
    yerel.yaz(v);
  },
  async komiteKaydet(k) {
    await kontrol();
    const v = yerel.oku(), eski = v.k.find(x => x.id === k.id);
    if (k.dosya === null) { k.dosya = eski?.dosya || ''; k.dosya_adi = eski?.dosya_adi || ''; }
    if (eski) Object.assign(eski, k); else v.k.push({ ...k, id: crypto.randomUUID() });
    yerel.yaz(v);
  },
  async komiteSil(id) {
    await kontrol();
    const v = yerel.oku();
    v.k = v.k.filter(k => k.id !== id);
    v.d.forEach(d => { if (d.komite === id) d.komite = null; });
    yerel.yaz(v);
  },
  async ayarlar() {
    try { return (await ayarKutusu()) || yerel.oku().a || { logo: '', muzik: '', arkaplan: '' }; }
    catch { return yerel.oku().a || { logo: '', muzik: '', arkaplan: '' }; }
  },
  async ayarKaydet(a) {
    await kontrol();
    const eski = await this.ayarlar();
    await ayarKutusu({
      logo: a.logo === null ? eski.logo : a.logo,
      muzik: a.muzik === null ? eski.muzik : a.muzik,
      arkaplan: a.arkaplan === null ? eski.arkaplan : a.arkaplan
    });
  }
};

/* ---------- geri sayım ---------- */
const HEDEF = new Date('2027-01-18T09:00:00+03:00');
const ARA = new Date('2027-01-19T00:00:00+03:00');
const OTURUM = new Date('2027-01-20T00:00:00+03:00');
const BITIS = new Date('2027-01-22T00:00:00+03:00');
const kutular = $$('#sayac b');

function say() {
  const f = Math.max(0, HEDEF - Date.now()) / 1000;
  [f / 86400, (f / 3600) % 24, (f / 60) % 60, f % 60].forEach((v, i) => {
    const m = String(Math.floor(v)).padStart(2, '0'), b = kutular[i];
    if (b.textContent !== m) {
      b.textContent = m;
      b.classList.remove('tik');
      void b.offsetWidth;
      b.classList.add('tik');
    }
  });
  if (!f) {
    $('#sayac').hidden = true;
    $('.alt').hidden = false;
    const simdi = Date.now();
    $('.alt').textContent = simdi >= BITIS
      ? 'MAFELTRAIN’27 sona erdi. Katılan herkese teşekkürler.'
      : simdi >= OTURUM
        ? 'Konferans devam ediyor. Oturumlar sürüyor.'
        : simdi >= ARA
          ? 'İlk gün tamamlandı. Oturumlar 20 Ocak’ta devam ediyor.'
          : 'Konferans başladı. Aile masada.';
  }
}
say();
setInterval(say, 1000);

/* ---------- görünüm (açılış sahnesi sahne.js içinde) ---------- */
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
const parilti = $('#gfParilti');
if (parilti && !azalt) {
  addEventListener('pointermove', e => {
    parilti.style.left = e.clientX + 'px';
    parilti.style.top = e.clientY + 'px';
  }, { passive: true });
}

const gozcu = new IntersectionObserver(g => g.forEach(x => x.isIntersecting && x.target.classList.add('gor')), { threshold: 0.05 });
$$('.belir').forEach(e => gozcu.observe(e));

$$('.kapat').forEach(b => b.onclick = () => b.closest('dialog').close());
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

/* ---------- arka plan duman & toz animasyonu ---------- */
const gfTuval = $('#gf-toz');
if (gfTuval && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const ctx = gfTuval.getContext('2d');
  let W = 0, H = 0;
  const boyut = () => { W = gfTuval.width = innerWidth; H = gfTuval.height = innerHeight; };
  boyut();
  addEventListener('resize', boyut);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const duman = Array.from({ length: 7 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(140, 280), v: rnd(0.12, 0.32) }));
  const toz = Array.from({ length: 42 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.5, 1.5), v: rnd(0.08, 0.28), a: rnd(0, 6) }));
  (function ciz() {
    ctx.clearRect(0, 0, W, H);
    duman.forEach(p => {
      p.y -= p.v;
      p.x += Math.sin(p.y / 160) * 0.35;
      if (p.y < -p.s) { p.y = H + p.s; p.x = rnd(0, W); }
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s);
      g.addColorStop(0, 'rgba(216,195,155,0.035)');
      g.addColorStop(1, 'rgba(216,195,155,0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    });
    toz.forEach(p => {
      p.y -= p.v;
      p.a += 0.025;
      if (p.y < 0) p.y = H;
      ctx.fillStyle = `rgba(216,195,155,${0.12 + 0.25 * Math.abs(Math.sin(p.a))})`;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.a) * 5, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(ciz);
  })();
}

/* ---------- komiteler & sorgu ---------- */
let komiteler = [];
let siteAyar = { logo: '', muzik: '', arkaplan: '' };
const guvenliLink = u => /^https?:\/\//i.test(u || '');
const guvenliGorsel = u => guvenliLink(u) || /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(u || '');

function ayarUygula(a) {
  siteAyar = { logo: guvenliGorsel(a?.logo) ? a.logo : '', muzik: a?.muzik || '', arkaplan: a?.arkaplan || '' };
  // bir sonraki açılışta logo beklemeden gelsin
  try { siteAyar.logo ? localStorage.setItem('mt27-logo', siteAyar.logo) : localStorage.removeItem('mt27-logo'); } catch {}

  const arkaVar = guvenliGorsel(siteAyar.arkaplan);
  $('#gfOzel').hidden = !arkaVar;
  if (arkaVar) $('#gfOzel').src = siteAyar.arkaplan;
  else $('#gfOzel').removeAttribute('src');

  if (window.Muzik && typeof window.Muzik.ayarla === 'function') {
    window.Muzik.ayarla(siteAyar.muzik);
  }
}

async function ayarYukle() {
  try { ayarUygula(await DB.ayarlar()); } catch {}
}
window.ayarHazir = ayarYukle();
window.siteLogo = () => siteAyar.logo;

async function pdfIndir(k, dugme) {
  dugme.disabled = true;
  try {
    const veri = await DB.dosya(k.id);
    if (!veri?.startsWith('data:application/pdf')) throw new Error('PDF bulunamadı.');
    const url = URL.createObjectURL(await (await fetch(veri)).blob());
    el('a', { href: url, download: k.dosya_adi || 'study-guide.pdf' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (e) {
    bildir(e.message);
  }
  dugme.disabled = false;
}

function guideAc(k) {
  const pdf = el('button', { type: 'button', className: 'btn', textContent: 'PDF İndir' });
  pdf.onclick = () => pdfIndir(k, pdf);
  const bos = !k.guide && !k.link && !k.dosya_adi;
  $('#guideIc').replaceChildren(...[
    el('h3', { textContent: k.ad }),
    k.konu && el('p', { className: 'not', textContent: k.konu }),
    el('div', { className: 'metin', textContent: bos ? 'Bu komite için henüz study guide eklenmedi.' : (k.guide || '') }),
    el('div', { className: 'dugmeler sol' },
      Boolean(k.dosya_adi) && pdf,
      guvenliLink(k.link) && el('a', { className: 'btn ince', href: k.link, target: '_blank', rel: 'noopener', textContent: 'Linki Aç ↗' })
    )
  ].filter(Boolean));
  $('#guidePencere').showModal();
}

async function yukle() {
  try {
    komiteler = await DB.komiteler();
  } catch (e) {
    $('#komiteListe').replaceChildren(el('div', { className: 'bos-pano', textContent: 'Komiteler yüklenemedi. ' + e.message }));
    return;
  }

  if (!komiteler.length) {
    $('#komiteListe').replaceChildren(el('div', { className: 'bos-pano', textContent: 'Komiteler henüz eklenmedi.' }));
    return;
  }

  $('#komiteListe').replaceChildren(...komiteler.map((k, idx) => {
    // kartın tamamı düğme: bantla masaya yapıştırılmış dosya
    const kart = el('button', { type: 'button', className: 'kart belir-kart', onclick: () => guideAc(k) },
      el('span', { className: 'kart-ad', textContent: k.ad }),
      k.konu && el('span', { className: 'kart-konu', textContent: k.konu }),
      el('span', { className: 'kart-ac', textContent: 'oku' })
    );
    kart.style.setProperty('--stagger', Math.min(idx, 8));
    return kart;
  }));
}
yukle();

$('#sorguForm').onsubmit = async e => {
  e.preventDefault();
  const kutu = $('#sonuc'), no = $('#no').value.trim();
  if (!no) return;
  kutu.replaceChildren(el('p', { className: 'durum-not', textContent: 'Bakılıyor…' }));
  try {
    const [d] = await Promise.all([DB.sorgu(no), yukle(), new Promise(s => setTimeout(s, 350))]);
    if (!d) {
      kutu.replaceChildren(el('p', { className: 'uyari salla', textContent: 'Bu numaraya kayıtlı bir allocation yok. Numaranı kontrol et ya da ekibe sor.' }));
      return;
    }

    const k = komiteler.find(x => x.id === d.komite);
    const guideBtn = k && el('button', { type: 'button', className: 'btn', textContent: 'Study Guide' });
    if (guideBtn) guideBtn.onclick = () => guideAc(k);

    const kopyalaBtn = el('button', { type: 'button', className: 'btn ince', textContent: 'Kopyala' });
    kopyalaBtn.onclick = async () => {
      const ozet = [
        'Okul No: ' + d.no,
        d.isim ? 'Ad Soyad: ' + d.isim : '',
        'Komite: ' + (k ? k.ad : 'Henüz atanmadı'),
        'Allocation: ' + (d.alloc || '—')
      ].filter(Boolean).join('\n');
      try {
        await navigator.clipboard.writeText(ozet);
        bildir('Bilgiler kopyalandı.');
      } catch {
        bildir('Kopyalama desteklenmiyor.');
      }
    };

    const alan = (baslik, deger, sinif = '') =>
      el('div', { className: ('dosya-alan ' + sinif).trim() },
        el('small', { textContent: baslik }),
        el('p', { textContent: deger })
      );

    kutu.replaceChildren(
      el('div', { className: 'dosya' },
        el('div', { className: 'dosya-ust' },
          el('span', { className: 'damga', textContent: 'Kayıtlı' }),
          el('span', { className: 'kart-no', textContent: 'No: ' + d.no })
        ),
        el('div', { className: 'dosya-izgara' },
          d.isim && alan('Ad Soyad', d.isim),
          alan('Komite', k ? k.ad : 'Henüz atanmadı'),
          alan('Ülke / Rol', d.alloc || '—', 'tam'),
          k?.konu && alan('Gündem', k.konu, 'tam')
        ),
        el('div', { className: 'dosya-aksiyon' }, guideBtn, kopyalaBtn)
      )
    );
    kutu.scrollIntoView({ block: 'nearest', behavior: azalt ? 'auto' : 'smooth' });
  } catch (err) {
    kutu.replaceChildren(el('p', { className: 'uyari', textContent: err.message }));
  }
};

/* ---------- admin ---------- */
let delegeler = [], duzenlenen = null;
$('#adminAc').onclick = () => $('#admin').showModal();
if (location.hash === '#admin') $('#admin').showModal();

async function tazele() {
  delegeler = await DB.liste();
  await Promise.all([yukle(), ayarYukle()]);
  ayarFormunuDoldur();
  $('#tabD').textContent = 'Delegeler (' + delegeler.length + ')';
  $('#tabK').textContent = 'Komiteler (' + komiteler.length + ')';
  $('#dKomite').replaceChildren(
    el('option', { value: '', textContent: komiteler.length ? 'Komite seç' : 'Önce Komiteler sekmesinden komite ekle' }),
    ...komiteler.map(k => el('option', { value: k.id, textContent: k.ad }))
  );
  delegeCiz();
  $('#kListe').replaceChildren(...komiteler.map(k =>
    el('tr', {},
      el('td', { textContent: k.ad }),
      el('td', { textContent: k.dosya_adi || '—' }),
      el('td', {}, dugme('Düzenle', () => komiteDuzenle(k)), ' ', dugme('Sil', () => sil(k.ad + ' komitesi', () => DB.komiteSil(k.id))))
    )
  ));
}

function dugme(ad, is) {
  return el('button', { type: 'button', className: 'btn ince kucuk', textContent: ad, onclick: is });
}

// İki tıklamayla silme
let silOnay = '';
async function sil(ad, is) {
  if (silOnay !== ad) {
    silOnay = ad;
    bildir(ad + ' silinsin mi? Onaylamak için Sil’e tekrar bas.');
    setTimeout(() => silOnay = '', 4000);
    return;
  }
  silOnay = '';
  await calistir(is, 'Silindi.');
}

async function calistir(is, mesaj) {
  try {
    await is();
    await tazele();
    if (mesaj) bildir(mesaj);
    return true;
  } catch (e) {
    bildir(e.message);
    return false;
  }
}

function delegeCiz() {
  const q = $('#ara').value.toLocaleLowerCase('tr');
  $('#dListe').replaceChildren(
    ...delegeler
      .map(d => ({ d, k: komiteler.find(k => k.id === d.komite)?.ad || '—' }))
      .filter(({ d, k }) => [d.no, d.isim, d.alloc, k].join(' ').toLocaleLowerCase('tr').includes(q))
      .map(({ d, k }) => el('tr', {},
        ...[d.no, d.isim, k, d.alloc].map(t => el('td', { textContent: t || '' })),
        el('td', {},
          dugme('Düzenle', () => {
            $('#dNo').value = d.no;
            $('#dIsim').value = d.isim || '';
            $('#dKomite').value = d.komite || '';
            $('#dAlloc').value = d.alloc;
            $('#dNo').focus();
          }),
          ' ',
          dugme('Sil', () => sil(d.no + ' numaralı delege', () => DB.delegeSil(d.no)))
        )
      ))
  );
}

$('#ara').oninput = delegeCiz;

$('#giris').onsubmit = async e => {
  e.preventDefault();
  sifre = $('#sifre').value;
  try {
    await tazele();
    $('#giris').hidden = true;
    $('#panel').hidden = false;
    $('#demoUyari').hidden = CANLI;
    $('#sifre').value = '';
  } catch (err) {
    sifre = '';
    bildir(err.message);
  }
};

$$('.sekme button').forEach(b => b.onclick = () =>
  $$('.sekme button').forEach(x => {
    x.classList.toggle('aktif', x === b);
    $('#' + x.dataset.s).hidden = x !== b;
  })
);

$('#dForm').onsubmit = async e => {
  e.preventDefault();
  const x = {
    no: $('#dNo').value.trim(),
    isim: $('#dIsim').value.trim(),
    komite: $('#dKomite').value,
    alloc: $('#dAlloc').value.trim()
  };
  if (await calistir(() => DB.delegeKaydet([x]), x.no + ' kaydedildi.')) $('#dForm').reset();
};

function komiteDuzenle(k) {
  duzenlenen = k.id;
  $('#kAd').value = k.ad;
  $('#kKonu').value = k.konu || '';
  $('#kGuide').value = k.guide || '';
  $('#kLink').value = k.link || '';
  $('#kPdf').value = '';
  $('#kPdfSil').checked = false;
  $('#kSilSatir').hidden = !k.dosya_adi;
  $('#kPdfAd').textContent = k.dosya_adi || '';
  $('#kDuzenleBilgi').textContent = 'Düzenleniyor: ' + k.ad;
  $('#kDuzenleBilgi').hidden = false;
  $('#kAd').focus();
}

$('#kForm').onreset = () => {
  duzenlenen = null;
  $('#kSilSatir').hidden = true;
  $('#kDuzenleBilgi').hidden = true;
};

$('#kForm').onsubmit = async e => {
  e.preventDefault();
  const f = $('#kPdf').files[0];
  if (f && (f.type !== 'application/pdf' || f.size > 4 * 1048576)) {
    return bildir('Yalnızca 4 MB’a kadar PDF yüklenebilir. Büyükse Drive linki ekle.');
  }
  let dosya = null, ad = '';
  if (f) {
    dosya = await new Promise(s => {
      const o = new FileReader();
      o.onload = () => s(o.result);
      o.readAsDataURL(f);
    });
    ad = f.name;
  } else if ($('#kPdfSil').checked) {
    dosya = '';
  }
  const k = {
    id: duzenlenen,
    ad: $('#kAd').value.trim(),
    konu: $('#kKonu').value.trim(),
    guide: $('#kGuide').value,
    link: $('#kLink').value.trim(),
    dosya,
    dosya_adi: ad
  };
  if (await calistir(() => DB.komiteKaydet(k), 'Komite kaydedildi.')) $('#kForm').reset();
};

$('#topluBtn').onclick = async () => {
  const iyi = [], kotu = [];
  $('#toplu').value.split('\n').filter(s => s.trim()).forEach(satir => {
    const [no, kAd, alloc, isim = ''] = satir.split(satir.includes('\t') ? '\t' : ';').map(s => s.trim());
    const k = komiteler.find(x => x.ad.toLocaleLowerCase('tr') === (kAd || '').toLocaleLowerCase('tr'));
    if (no && k && alloc) iyi.push({ no, isim, komite: k.id, alloc });
    else kotu.push(satir);
  });
  const tekil = [...new Map(iyi.map(x => [x.no, x])).values()];
  if (tekil.length && !await calistir(() => DB.delegeKaydet(tekil), '')) return;
  $('#toplu').value = kotu.join('\n');
  bildir(tekil.length + ' delege eklendi' + (kotu.length ? ', ' + kotu.length + ' satır hatalı (kutuda kaldı).' : '.'));
};

function dosyaOku(f) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error('Dosya okunamadı.'));
    r.readAsDataURL(f);
  });
}

// büyük logoları küçültür (şeffaflık korunur)
async function logoHazirla(f) {
  const veri = await dosyaOku(f);
  if (/svg|gif/.test(f.type)) return veri;
  const g = new Image();
  g.src = veri;
  await g.decode();
  const o = Math.min(1, 900 / Math.max(g.width, g.height));
  const t = el('canvas', { width: Math.round(g.width * o), height: Math.round(g.height * o) });
  t.getContext('2d').drawImage(g, 0, 0, t.width, t.height);
  return t.toDataURL('image/png');
}

function ayarFormunuDoldur() {
  const logo = siteAyar.logo;
  $('#aLogoOnizleme').hidden = $('#aLogoSilSatir').hidden = !logo;
  if (logo) $('#aLogoOnizleme').src = logo;
  $('#aLogoDosya').value = '';
  $('#aLogoSil').checked = false;
  $('#aMuzikUrl').value = guvenliLink(siteAyar.muzik) ? siteAyar.muzik : '';
  $('#aMuzikDosya').value = '';
  $('#aMuzikSil').checked = false;
  $('#aMuzikSilSatir').hidden = !siteAyar.muzik;
  $('#aMuzikBilgi').hidden = !siteAyar.muzik.startsWith('data:audio/');
  if (siteAyar.muzik.startsWith('data:audio/')) {
    $('#aMuzikBilgi').textContent = 'Özel ses dosyası yüklü.';
  }

  const arkaVar = guvenliGorsel(siteAyar.arkaplan);
  $('#aArkaOnizleme').hidden = !arkaVar;
  if (arkaVar) $('#aArkaOnizleme').src = siteAyar.arkaplan;
  else $('#aArkaOnizleme').removeAttribute('src');
  $('#aArkaUrl').value = guvenliLink(siteAyar.arkaplan) ? siteAyar.arkaplan : '';
  $('#aArkaDosya').value = '';
  $('#aArkaSil').checked = false;
  $('#aArkaSilSatir').hidden = !siteAyar.arkaplan;
}

$('#aForm').onsubmit = async e => {
  e.preventDefault();
  const muzikF = $('#aMuzikDosya').files[0];
  const arkaF = $('#aArkaDosya').files[0];
  const logoF = $('#aLogoDosya').files[0];
  if (logoF && (!logoF.type.startsWith('image/') || logoF.size > 4 * 1048576)) {
    return bildir('Logo en fazla 4 MB görsel olabilir.');
  }

  if (muzikF && (!muzikF.type.startsWith('audio/') || muzikF.size > 4 * 1048576)) {
    return bildir('Müzik dosyası en fazla 4 MB ses dosyası olabilir.');
  }
  if (arkaF && (!arkaF.type.startsWith('image/') || arkaF.size > 4 * 1048576)) {
    return bildir('Arka plan yalnızca 4 MB’a kadar görsel olabilir.');
  }

  const muzikUrl = $('#aMuzikUrl').value.trim();
  const arkaUrl = $('#aArkaUrl').value.trim();
  if (muzikUrl && !guvenliLink(muzikUrl)) return bildir('Müzik linki http:// veya https:// ile başlamalı.');
  if (arkaUrl && !guvenliLink(arkaUrl)) return bildir('Arka plan linki http:// veya https:// ile başlamalı.');

  let muzik = null;
  if ($('#aMuzikSil').checked) muzik = '';
  else if (muzikF) muzik = await dosyaOku(muzikF);
  else if (muzikUrl) muzik = muzikUrl;
  else if (guvenliLink(siteAyar.muzik)) muzik = '';

  let arkaplan = null;
  if ($('#aArkaSil').checked) arkaplan = '';
  else if (arkaF) arkaplan = await dosyaOku(arkaF);
  else if (arkaUrl) arkaplan = arkaUrl;
  else if (guvenliLink(siteAyar.arkaplan)) arkaplan = '';

  let logo = null;
  try {
    if ($('#aLogoSil').checked) logo = '';
    else if (logoF) logo = await logoHazirla(logoF);
  } catch { return bildir('Logo okunamadı. PNG veya JPG dene.'); }

  await calistir(() => DB.ayarKaydet({ logo, muzik, arkaplan }), 'Ayarlar kaydedildi.');
};
