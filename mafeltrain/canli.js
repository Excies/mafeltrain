// El işi hissi: titreyen mürekkep çizgileri ve ipte sallanan sayaç
(() => {
  /* menüde bulunulan bölümün altı çizilir */
  const linkler = [...document.querySelectorAll('.ustbar nav a')];
  const hedefler = linkler.map(a => document.querySelector(a.getAttribute('href')));
  const isaretle = () => {
    let secili = -1;
    hedefler.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * 0.45) secili = i; });
    if (scrollY < 40) secili = -1;
    linkler.forEach((a, i) => i === secili ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', isaretle, { passive: true });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // #el filtresinin tohumu değiştikçe çizimler elle yeniden çizilmiş gibi kıpırdar
  const g = document.querySelector('#el feTurbulence');
  let i = 0;
  if (g && matchMedia('(pointer: fine)').matches) setInterval(() => { if (!document.hidden) g.setAttribute('seed', 1 + (++i % 3)); }, 170);

  /* sarkaç: her etiket kendi ipinin ucunda */
  const etiketler = [...document.querySelectorAll('.pin-sayac')].map((e, n) => ({ e, a: (n % 2 ? 7 : -7), v: 0 }));
  let sonX = null;
  addEventListener('pointermove', ev => {
    const dx = sonX === null ? 0 : ev.clientX - sonX;
    sonX = ev.clientX;
    etiketler.forEach(t => {
      const r = t.e.getBoundingClientRect();
      if (Math.abs(ev.clientX - r.left - r.width / 2) < r.width / 2 && ev.clientY > r.top - 40 && ev.clientY < r.bottom + 10)
        t.v += Math.max(-1.5, Math.min(1.5, -dx * 0.08));
    });
  }, { passive: true });
  addEventListener('scroll', () => etiketler.forEach(t => { if (Math.abs(t.v) < 0.3) t.v += (Math.random() - 0.5) * 0.3; }), { passive: true });
  let gorunur = true;
  const sayac = document.querySelector('#sayac');
  new IntersectionObserver(([x]) => { gorunur = x.isIntersecting; }).observe(sayac);
  (function salla(z) {
    if (gorunur) etiketler.forEach((t, n) => {
      t.v += -t.a * 0.006 + Math.sin(z / 900 + n * 1.7) * 0.006;
      t.v *= 0.99;
      t.a += t.v;
      t.e.style.rotate = t.a.toFixed(2) + 'deg';
    });
    requestAnimationFrame(salla);
  })(0);
})();
