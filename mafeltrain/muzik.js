// Müzik: yüklenen dosya / MP3 linki doğrudan çalar; YouTube ve Spotify küçük bir pencerede açılır.
(() => {
  const VARSAYILAN = 'https://open.spotify.com/track/39zu6JGd6tvRNsqyK78RLk';
  const dugme = document.querySelector('#muzikNavBtn');
  const dock = document.querySelector('#muzikDock');
  const cerceve = document.querySelector('#muzikCerceve');
  const ses = document.querySelector('#ozelAudio');
  let kaynak = null, gomulu = '', susturdu = false;

  const durum = () => {
    const acik = gomulu ? !!cerceve.firstChild : !ses.paused;
    dugme.classList.toggle('caliyor', acik);
    dugme.setAttribute('aria-pressed', acik);
  };

  function gomLink(u) {
    const yt = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    if (yt) return { src: `https://www.youtube.com/embed/${yt[1]}?autoplay=1&loop=1&playlist=${yt[1]}&playsinline=1`, boy: 180 };
    const sp = u.match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist)\/(\w+)/);
    if (sp) return { src: `https://open.spotify.com/embed/${sp[1]}/${sp[2]}?theme=0`, boy: sp[1] === 'track' ? 80 : 152 };
    return null;
  }

  function temizle() {
    cerceve.replaceChildren();
    dock.hidden = true;
  }

  function ayarla(u) {
    u = u || VARSAYILAN;
    if (u === kaynak) return;
    kaynak = u;
    temizle();
    ses.pause();
    const g = gomLink(u);
    gomulu = g ? g : '';
    if (g) ses.removeAttribute('src');
    else ses.src = u;
    durum();
  }

  function cal() {
    ses.play().catch(e => {
      if (e.name !== 'NotAllowedError') window.bildir?.('Müzik çalınamadı. Panelden MP3 dosyası yükle.');
    });
  }

  dugme.onclick = () => {
    if (kaynak === null) ayarla('');
    if (gomulu) {
      if (!cerceve.firstChild) {
        const f = document.createElement('iframe');
        Object.assign(f, { src: gomulu.src, height: gomulu.boy, title: 'Müzik oynatıcı', allow: 'autoplay; encrypted-media' });
        cerceve.append(f);
        dock.hidden = false;
      } else dock.hidden = !dock.hidden;       // gizlenince çalmaya devam eder
    } else if (ses.paused) { susturdu = false; cal(); }
    else { susturdu = true; ses.pause(); }
    durum();
  };

  document.querySelector('#muzikKapat').onclick = () => { temizle(); durum(); };
  ses.addEventListener('play', durum);
  ses.addEventListener('pause', durum);

  // tarayıcılar kendiliğinden sese izin vermez: sayfaya ilk dokunuşta başlar
  const ilk = e => {
    if (susturdu || gomulu || !ses.getAttribute('src') || e.target.closest?.('#muzikNavBtn, #admin')) return;
    cal();
    removeEventListener('pointerdown', ilk, true);
    removeEventListener('keydown', ilk, true);
  };
  addEventListener('pointerdown', ilk, true);
  addEventListener('keydown', ilk, true);

  window.Muzik = { ayarla };
})();
